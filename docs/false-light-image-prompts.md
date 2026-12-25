# False Light: image prompts

Art is optional: `assets/index.ts` loads what exists, and a missing file falls back to the emoji card. Paste the STYLE block first in every prompt,
one image per request. Generate the whole set in one session, using the first good card as the reference image, so
palette and brushwork stay consistent. Shrink before adding (roles 384x512, table 1920x1080,
preview 1280x720, `.webp` at quality ~80). No text in the art: names come from the app (en / vi).

Folder: `src/games/false-light/assets/`. Priority: 12 roles + card back, then table, then lobby preview.

## STYLE (prepend to all)
Original storybook illustration for a card game, hand-painted gouache with fine ink linework, stormy 18th-century
lighthouse island at night, palette of midnight navy, sea teal and weathered brass, one warm amber lantern glow as
the only strong light, subtle paper grain, gentle vignette, no text, no letters, no numbers, no watermark, no logo,
no border, no card frame. Not based on any existing game.

## Role cards (12 files, portrait 3:4, 768x1024)
Path: `assets/roles/<id>.webp`. Shown about 96px wide: one large figure from the waist up, bold silhouette, face and
prop in the upper two thirds, calm dark area in the bottom quarter for the name. Same camera distance on every card.

- `echo.webp`: a pale figure holding a large spiral seashell to their ear, their own faint teal double standing
  behind them like a reflection in water, features slightly blurred.
- `wrecker.webp`: a hooded figure on a cliff raising a burning lantern to lure a ship, sly half-smile lit from below,
  a tiny ship's silhouette far behind. The most menacing card.
- `smuggler.webp`: a grinning figure in a long coat leaning on a wooden barrel in a sea cave, one finger to their lips,
  a covered lamp at their feet.
- `bellringer.webp`: a sturdy figure pulling a thick rope beneath a big brass fog bell, determined look, scarf in the wind.
- `lamplighter.webp`: a calm elderly keeper lifting a bright lantern toward the viewer, the great lighthouse lens
  glowing behind them, keen eyes.
- `beachcomber.webp`: a barefoot figure on wet sand with a long iron hook and a sack of finds, pocketing something
  shiny, quick sideways glance.
- `fogcaller.webp`: a robed figure with both arms spread, two thick ribbons of fog curling from their hands and
  crossing each other, eyes closed.
- `drifter.webp`: a dazed, soaked figure slumped in a small drifting rowboat, one oar lost, moon on dark water.
- `watchkeeper.webp`: a tired but wide-awake figure in a heavy coat with a brass telescope, a cold mug beside them,
  the first grey of dawn behind.
- `harpooner.webp`: a broad-shouldered figure gripping a barbed harpoon with a coiled rope around one arm, fierce stare.
- `captain.webp`: a gaunt captain in a torn, once-grand uniform, smiling peacefully at the wheel of a sinking ship,
  water at their waist, a faint violet tint.
- `islander.webp`: an ordinary worried villager in a knitted jumper holding a small candle at a cottage door.

## Card back (1 file, portrait 3:4, 768x1024)
Path: `assets/roles/back.webp`.
STYLE. A symmetrical emblem: a small brass lighthouse in the center, concentric dark-blue waves around it, fully
symmetrical top to bottom and left to right, no figure, no hint of any role.

## Table background (1 file, landscape 16:9, 1920x1080)
Path: `assets/table.webp`.
STYLE. A lonely lighthouse on a rocky headland seen from the sea at night, its beam sweeping across low fog, dark
waves in front. Lighthouse small and near the top; the middle and lower part very dark and low contrast so panels
stay readable. No people.

## Lobby preview (1 file, landscape 16:9, 1280x720)
Path: `assets/tutorial/preview.webp`. Best as a screenshot of the finished table, like the other games. Painted option:
STYLE. Five villagers in a ring on a stormy cliff, each lit by one lantern in the middle and eyeing the others with
suspicion, one hooded figure hiding a second lantern behind their back, a wrecked ship on the rocks far below.
