# Bloom & Thorn: image prompts

Art is optional and not wired in yet: discs are drawn in CSS today. Once generated, drop the files in
`src/games/bloom-and-thorn/assets/` and add an `assets/index.ts` like `sealed-letters/assets/index.ts`.
Paste the STYLE block first in every prompt. One asset per request. No text, letters or logos in the art:
all labels come from the app. Generate the whole set in one session with one reference image so palette
and brushwork stay consistent. Convert to `.webp` before adding. Original art, not based on any existing game.

## STYLE (prepend to all)
Original storybook illustration for a card game, hand-painted gouache with fine ink linework, dusk-garden
palette of deep moss green, charcoal soil brown and petal pink with soft gold highlights, subtle paper grain,
gentle vignette, centered single subject, plain very dark green background, no text, no letters, no numbers,
no watermark, no logo, no border. Not based on any existing game.

## Disc faces (2 files, square 512x512, transparent or dark-green background)
Path: `assets/discs/<id>.webp`. The app crops each into a circle (44px on the table, larger in zoom): keep the
subject centered with margin, bold shapes, little fine detail, readable at thumbnail size.

- `bloom.webp`: a single open pink peony seen from above, soft layered petals, a golden center, two small green leaves.
- `thorn.webp`: a curled dark-green bramble branch with sharp pale thorns and one tiny red berry, menacing but pretty.

A Bloom and a Thorn must be instantly tellable apart: Bloom = pink, round, soft; Thorn = green, spiky, angular.

## Disc back (1 file, square 512x512)
Path: `assets/discs/back.webp`.
STYLE. Identical for every player: a round moss-green medallion with a symmetrical interlaced vine pattern and a
small gold knot in the center. Must reveal nothing about Bloom or Thorn. Seamless circular composition.

## Player mat (2 files, landscape 3:2, 900x600)
Path: `assets/mats/empty.webp` and `assets/mats/won.webp`.
- `empty.webp`: STYLE. A bare garden bed seen from above, dark soil in a wooden frame, a few small pebbles,
  empty space in the middle for discs to sit.
- `won.webp`: the same bed and frame, now with a pink flowering vine climbing the frame corners (this side shows
  the owner has won one challenge). Same composition and soil so the two read as flipped sides of one mat.

## Table background (1 file, landscape 16:9, 1920x1080)
Path: `assets/table.webp`.
STYLE. A moonlit garden path at dusk seen from above, wide soft mossy stone, scattered petals, heavy vignette,
very low contrast and dark in the middle so UI panels stay readable, no focal subject.

## Gardener tokens (optional, 6 files, square 256x256)
Path: `assets/gardeners/<n>.webp`, one per seat color. STYLE. A small round portrait of a different gardener each:
a moss-cloaked old woman with shears, a boy with a watering can, a beekeeper in a veil, a fox in a straw hat,
a hedgehog with a tiny lantern, a heron in a gardener's apron. Same framing, calm faces, centered.
