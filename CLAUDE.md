# elektron-gui: notes for Claude

A bare-bones screen mirror for the user's Elektron **Model:Cycles**: polls the OS's screenshot request over USB
MIDI 10 times a second and draws the 128 x 64 frame at original size. See README.md for the protocol.

## The user's rules (2026-12-21)

- Follow the seqtrak-gui philosophy (the seqtrak-gui repo): plain vanilla HTML and JavaScript, no
  build step, no framework, minimal. **No CSS file** in this project. One inline style on the canvas only.
- Auto-connect on page load, with a Connect button as fallback.
- No settings: always 10 requests a second.
- Display (2026-12-21, after testing): the canvas fills the window width, capped at the window height less room for
  the button line (`object-fit: contain` keeps the shape, `image-rendering: pixelated` keeps it sharp). Browser
  zoom was rejected because it zooms the text too.
- Keep it lighter than the digiscreen repo (third-party, the reference implementation; do not modify it).
- Licence (2026-12-21): GPL-2.0-or-later like digiscreen, full text in `LICENSE`, SPDX headers in `screen.js` and
  `index.html`, credit to irpina/digiscreen at the top of README.md. digiscreen has no copyright line of its own,
  only SPDX headers; keep the credit as "digiscreen by irpina". Public repo https://github.com/woodypianoshack/elektron-gui, live page
  https://woodypianoshack.github.io/elektron-gui/ (GitHub Pages from `main`, root; 2026-12-21).
- Offline (2026-12-29): `sw.js`, a minimal service worker (no manifest, no app install). Network first with
  `no-cache`, so updates arrive on the next online load; saved copy when offline. Add any new page file to its
  precache list.
- Read-only: send only the Screenshot request (cmd 0x04). Never write commands.
- Ask the user before committing or pushing. Update README.md and this file before every push.

## Status

- 2026-12-21: first version. Decoder checked pixel for pixel against digiscreen's captured frames
  (digiscreen's `test/vectors/shots/*.bin` vs `*.txt`, Model:Cycles, Model:Samples, Digitakt) in Chrome with a
  fake Web MIDI device. Tested on the real Model:Cycles the same day: works. Colours were
  inverted at first; a set bitmap bit is a dark pixel.
  Colours (user's choice, 2026-12-31): a random dark colour on each page load (red, green and blue each at most
  half, to keep contrast) on transparent, so the white page shows through (`DARK`, `CLEAR` in screen.js). This
  replaced fixed dark grey #333333. Light grey, and colour URL parameters (bookmarks fix the colour), were tried
  and rejected.

- 2026-12-29: offline support added. Tested in headless Chrome with a local server: offline reload after one visit,
  and an update picked up online then kept offline. The app's built-in browser pane cannot register service workers,
  so test this in Chrome.

## Run

`python3 -m http.server 8738 --bind 127.0.0.1` here, then http://127.0.0.1:8738/ in Chrome.

## Privacy

Never write the owner's real name, contact details or health details into any file, commit message or git author.
Commits use the anonymous GitHub noreply identity in this repo's git config.
