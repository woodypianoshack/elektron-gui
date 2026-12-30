# elektron-gui

**Based on [digiscreen](https://github.com/irpina/digiscreen) by irpina.** This is a stripped-down rewrite of it:
the screenshot technique, the protocol details and their documentation come from digiscreen; the code here is a
much smaller version with no settings. Like digiscreen, it is licensed GPL-2.0-or-later (see [LICENSE](LICENSE)).

A bare-bones big screen for an Elektron Model:Cycles: a web page that shows the device's own 128 x 64 screen,
refreshed 10 times a second, scaled to fill the window (sharp pixels, same shape). Resize the window to resize it. Each page load picks a new random dark color for the
pixels; reload for another one.
It should also work with a Model:Samples, Digitakt or Digitone (same request), but only the Model:Cycles is in
use here.

No firmware mod and nothing to install. The Elektron OS answers a read-only screenshot request over USB MIDI
(part of the SysEx RPC that Elektron Transfer uses), and the page asks for one with Web MIDI.

## Use it

**Live page: https://woodypianoshack.github.io/elektron-gui/**

Open it in Chrome or Edge on a computer (or Chrome on Android) with the device plugged in over USB, and allow MIDI
access. Nothing to install. Close Elektron Transfer and Overbridge first, if they hold the MIDI port.

To run it locally instead:

```bash
python3 -m http.server 8738 --bind 127.0.0.1
```

Then open http://127.0.0.1:8738/ (Chrome remembers the MIDI permission there). The page connects by itself, also
when the device is plugged in later; press **Connect** if it does not. Safari has no Web MIDI.

After one visit the page also opens and reloads without an internet connection. When you are online it loads the
latest version.

## Files

| File | What it is |
|---|---|
| `index.html` | A Connect button, a status line and a 128 x 64 canvas. No stylesheet; one inline style on the canvas makes it fill the window width (and fit its height) without stretching or blurring |
| `screen.js` | All the script: finds the device, asks for a screenshot every 100 ms, decodes and draws it |
| `sw.js` | A small service worker for offline use: network first, the saved copy when there is no connection |

## How it works

- Request (18 bytes, always the same apart from the seq byte):
  `F0 00 20 3C 10 00 00 00 <seq> 00 00 04 00 00 00 00 00 F7`.
- Answer: `F0 00 20 3C 10 00`, then 7-bit packed data (each group of 8 bytes: one byte with the top bits, then 7
  bytes), then `F7`. Unpacked: u16 seq, u16 ref (= the request's seq), u8 cmd `84`, u8 format, u16 width 128,
  u16 height 64, u32 length 1024, then the bitmap. Each column is 8 bytes, the bottom band of 8 rows first;
  bit k of a byte is row k of its band, from the band's top. A set bit is a dark pixel.
- The page asks on every MIDI output whose name looks like an Elektron device, each with its own seq, and keeps
  only the one whose seq comes back. It listens on all matching inputs.
- It sends the next request only once the last one is answered (or after a second), and not while the tab is
  hidden.
- Each request holds the device's incoming MIDI for roughly 12 ms (measured in an emulator), queued, not lost.
  At 10 requests a second, keep an ear on timing if the device follows MIDI clock.

Lighter than digiscreen on purpose: no Ping or version handshake, no settings, no themes, no change detection;
the request is a fixed byte list and the page draws straight from the answer.

## Credits and licence

The technique and the protocol details come from [digiscreen](https://github.com/irpina/digiscreen) by irpina,
which worked out and tested the request in an emulator on five Elektron OSes. Changes from digiscreen: rewritten as
a few small files; dropped the stylesheet, Ping/version handshake, settings, adaptive rate, demo device, app
install, full screen and keep-awake; the screen fills the window in a random dark color, new on each page load, on a transparent background.

GPL-2.0-or-later: free to use, share and change under the GNU General Public License, version 2 or any later
version, with no warranty. The full text is in [LICENSE](LICENSE).

An unofficial fan project by [Woody Piano Shack](https://www.youtube.com/@WoodyPianoShack). Not affiliated with
or endorsed by Elektron. Model:Cycles is a trademark of Elektron Music Machines.
