# Sealed Letters: image prompts

Art is optional. Drop a file in and the card uses it; with no file the card shows a glyph.
Paste the STYLE block first in every prompt. One asset per request. No text, letters or logos in the art:
all labels come from the app. Generate the whole set in one session with one reference image so faces,
palette and brushwork stay consistent. Convert to `.webp` before adding.

## STYLE (prepend to all)
Original romantic-era illustration for a card game, hand-painted gouache with fine ink linework, soft candlelight
glow, deep plum and rose-pink palette with antique gold highlights, cream paper grain, gentle vignette, centered
single subject, plain dark plum background, no text, no letters, no numbers, no watermark, no logo, no border.
Not based on any existing game.

## Card emblems (10 files, square 512x512)
Path: `src/games/sealed-letters/assets/cards/<id>.webp`. The app crops each into a circle (64px, 36px on small
cards): keep the subject centered with margin, bold shapes, calm faces, little fine detail.

- `spy.webp`: a hooded informant in a long coat half-hidden behind a pillar, one eye visible, holding a folded note.
- `guard.webp`: a palace sentry in a plumed helmet holding a halberd, stern face, standing at attention.
- `priest.webp`: a kindly confessor in a plain robe, one hand cupped to his ear, a dove on his shoulder.
- `baron.webp`: an appraiser in a fur-trimmed coat holding a brass balance scale with two rings in the pans.
- `handmaid.webp`: a young chaperone in an apron guarding a doorway, holding a single red rose like a shield.
- `prince.webp`: a young heir in a velvet cape with a thin gold circlet, holding a theatrical half-mask.
- `chancellor.webp`: a steward with a ring of keys at his belt, a quill behind his ear, three sealed scrolls in his arms.
- `king.webp`: a sovereign seen from the chest up, heavy crown and ermine collar, one hand extended as if trading something.
- `countess.webp`: a dowager in a high lace collar with a jeweled ring, a knowing smile, a fan held half-open.
- `princess.webp`: the Beloved, a young woman at a candlelit window, a wax-sealed love letter held to her heart.

## Card back (1 file, portrait 2:3, 600x900)
Path: `src/games/sealed-letters/assets/back.webp`.
STYLE. Card back pattern: a wax-sealed envelope in the center, deep plum and rose damask pattern around it, thin
antique-gold frame, symmetrical, no text.
