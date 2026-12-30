// SPDX-License-Identifier: GPL-2.0-or-later
// elektron-gui, a stripped-down rewrite of digiscreen by irpina (https://github.com/irpina/digiscreen).
// This program is free software under the GNU General Public License, version 2 or (at your option) any later
// version, WITHOUT ANY WARRANTY. See the LICENSE file.
// Mirrors the 128 x 64 screen of an Elektron Model:Cycles (also Model:Samples, Digitakt, Digitone) over USB MIDI.
// The device's OS answers a read-only screenshot request, part of the SysEx RPC that Elektron Transfer uses.
// The page asks 10 times a second and draws each frame at its original size, one canvas pixel per screen pixel.
// The technique comes from digiscreen (https://github.com/irpina/digiscreen, see its NOTES.md).

const DEVICE = /elektron|model.?cycles|model.?samples|digitakt|digitone/i;   // MIDI port names to use
const DARK = 0xFF000000 | (Math.random() * 0x1000000 & 0x7F7F7F), CLEAR = 0x00000000;   // canvas pixels (ABGR): random dark, transparent

const info = document.getElementById("status");
const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
let image = ctx.createImageData(canvas.width, canvas.height);

let access = null;   // Web MIDI
let outputs = [];    // the Elektron outputs found
let output = null;   // the one that answers
let sent = 0;        // when the request still unanswered was sent (0: none)
let late = false;    // the status says the device does not answer

// Screenshot request: F0 00 20 3C 10 00, then 7-bit packed u16 seq, u16 ref 0, cmd 04, 4 unused bytes, then F7.
// seq is the output's number (1, 2 ...), and the answer's ref is the seq, so it tells which output answered.
const request = seq => [0xF0, 0x00, 0x20, 0x3C, 0x10, 0x00, 0x00, 0x00, seq, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00,
  0x00, 0xF7];

// Connect when the page opens (Chrome asks for MIDI permission the first time only), and again when a MIDI device is
// plugged in. The button is there in case that does not happen.
document.getElementById("connect").onclick = connect;
connect();
setInterval(ask, 100);
navigator.serviceWorker?.register("sw.js");   // works offline, see sw.js

async function connect() {
  if (!navigator.requestMIDIAccess) {
    info.textContent = "This browser has no Web MIDI. Use Chrome or Edge.";
    return;
  }
  try {
    access ??= await navigator.requestMIDIAccess({ sysex: true });
  } catch (e) {
    info.textContent = "No MIDI access: " + e.message;
    return;
  }
  access.onstatechange = () => { if (!output || output.state !== "connected") find(); };
  find();
}

// The OS takes requests on some of its ports and answers on one, so listen on every Elektron input and ask on every
// Elektron output until one answers.
function find() {
  const inputs = [...access.inputs.values()].filter(p => p.state === "connected" && DEVICE.test(p.name));
  outputs = [...access.outputs.values()].filter(p => p.state === "connected" && DEVICE.test(p.name));
  output = null;
  sent = 0;
  late = false;
  if (!outputs.length) {
    info.textContent = "No Elektron device found. Plug it in.";
    return;
  }
  for (const p of inputs) p.onmidimessage = onMessage;
  info.textContent = "Asking " + outputs.map(p => p.name).join(", ") + " ...";
}

// Ten times a second: ask for a screenshot, unless the last one is not answered yet (wait up to a second for it) or
// the page is hidden. Each request holds the device's incoming MIDI for a few milliseconds.
function ask() {
  if (!outputs.length || document.hidden) return;
  const now = performance.now();
  if (sent && now - sent < 1000) return;
  if (sent) {
    late = true;
    info.textContent = "No answer. Close Elektron Transfer, Overbridge or any app that uses the MIDI port.";
  }
  sent = now;
  try {
    for (const p of output ? [output] : outputs) p.send(request(outputs.indexOf(p) + 1));
  } catch {
    find();   // unplugged
  }
}

function onMessage(e) {
  const d = e.data;
  if (d[0] !== 0xF0 || d[1] !== 0x00 || d[2] !== 0x20 || d[3] !== 0x3C || d[4] !== 0x10 || d[5] !== 0x00) return;
  const m = unpack7(d, 6, d.length - 1);
  if (m[4] !== 0x84) return;   // not a screenshot answer (cmd 04 | 80)
  if (!output || late) {
    output ??= outputs[((m[2] << 8) | m[3]) - 1];
    if (!output) return;
    late = false;
    info.textContent = "Connected: " + output.name;
  }
  sent = 0;
  draw(m);
}

// 8-bit bytes from 7-bit SysEx data: in each group of 8 bytes the first holds the top bits of the next 7.
function unpack7(d, start, end) {
  const out = new Uint8Array(end - start);
  let n = 0;
  for (let i = start; i < end; i += 8) {
    for (let k = 1; k < 8 && i + k < end; k++) out[n++] = d[i + k] | ((d[i] << k) & 0x80);
  }
  return out.subarray(0, n);
}

// Answer: u16 seq, u16 ref, u8 cmd, u8 format, u16 width, u16 height, u32 length, then the bitmap. Each column is
// height / 8 bytes, the bottom band of 8 rows first; bit k of a byte is row k of its band, counted from its top.
// A set bit is a dark pixel (checked on the real Model:Cycles).
function draw(m) {
  const w = (m[6] << 8) | m[7], h = (m[8] << 8) | m[9], bands = h >> 3;
  if (!w || m.length < 14 + w * bands) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    image = ctx.createImageData(w, h);
  }
  const px = new Uint32Array(image.data.buffer);
  for (let x = 0; x < w; x++) {
    const col = 14 + x * bands + bands - 1;
    for (let y = 0; y < h; y++) px[y * w + x] = (m[col - (y >> 3)] >> (y & 7)) & 1 ? DARK : CLEAR;
  }
  ctx.putImageData(image, 0, 0);
}
