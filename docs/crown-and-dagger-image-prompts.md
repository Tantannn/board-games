# Crown & Dagger: image prompts

Art is optional. Drop a file in and the card uses it; with no file the card shows a glyph.
Paste the STYLE block first in every prompt. One asset per request. No text, letters or logos in the art:
all labels come from the app.

## STYLE (prepend to all)
Original medieval court illustration, hand-painted gouache with clean ink outlines, deep burgundy and
antique gold palette, warm candlelight, soft grain, flat readable shapes, no text, no letters, no numbers,
no watermark, no logo. Not based on any existing game.

## Role seals (5 files, square 512x512, circular crop is applied by the app)
Path: `src/games/crown-and-dagger/assets/roles/<role>.webp`. Centered bust or emblem, strong silhouette
readable at 40px, plain dark background.
- `duke.webp`: stern lord in a fur collar holding a heavy coin purse, gold chain.
- `assassin.webp`: hooded figure, one eye visible, dagger held low.
- `knight.webp`: helmeted knight, visor up, sword resting on shoulder, tabard without any crest.
- `envoy.webp`: robed diplomat holding a sealed scroll and a quill.
- `queen.webp`: crowned queen, calm stare, a protective hand raised.

## Card back (1 file, 2:3 portrait, 600x900)
Path: `src/games/crown-and-dagger/assets/back.webp`.
Ornate burgundy damask pattern, central gold crown over crossed daggers, thin gold frame.
