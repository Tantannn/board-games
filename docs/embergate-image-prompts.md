# Embergate: image prompts

Paste the STYLE block first in every prompt. Generate one asset (or one sheet) per request.
Never write game names, real brands or readable text in the art: all labels are added by the app.

## STYLE (prepend to all)
Original sci-fi board game art, hand-painted gouache look with clean ink outlines, warm ember-orange and
deep indigo palette, soft grain, high contrast, flat readable shapes, no text, no letters, no numbers,
no watermark, no logo, no borders unless asked. Faction-neutral. Not based on any existing game.

## 1. Map background (1 image, 1000x720, landscape 25:18)
STYLE. Top-down map of a circular galaxy region called the Veil: dark indigo space with faint nebula,
six soft-glowing clusters arranged evenly in a ring (like a hexagon, one at top, then clockwise), a small
glowing hub in the centre, thin curved light lanes between clusters. Large calm empty areas so game pieces
can sit on top. Clusters named, in order from top clockwise: Cinder (red embers), Halcyon (pale blue haze),
Verdant (green), Obsidian (black glass, violet), Mirage (gold shimmer), Tidewater (teal). No planets drawn
as discs, only subtle colored glows where each cluster is. No text.
Use at: map background. Aspect 1000:720. Keep luminance low in the middle.

## 2. Suit icons (sheet of 4, square icons, transparent bg)
STYLE. Four emblem icons, centered, equal size, bold silhouette readable at 48px, transparent background:
1 Stewardship = quill crossed with a ledger seal. 2 Warfare = crossed blades over a starburst.
3 Forge = anvil with a spark. 4 Voyage = ringed gate with a ship trail.
Colors: gold, red, brown, light blue. Export each as its own 256x256 PNG.

## 3. Resource icons (sheet of 5, square, transparent)
STYLE. Five chunky token icons, readable at 40px, transparent bg:
Alloy = grey-gold metal ingot. Ember = glowing red coal crystal. Arms = brown stylised rifle/cartridge.
Relic = blue ancient idol fragment. Mind = purple eye with orbit rings. Colors as stated.
Export 256x256 each.

## 4. Piece icons (top-down, transparent, 256x256 each, WHITE/neutral so the app can tint per player)
STYLE but monochrome light grey with strong shading, no color: 1 ship (arrow-like starfighter).
2 city (domed cluster of towers). 3 starport (landing pad with a spire). 4 envoy (small standing figure).
5 damaged variants of ship, city, starport (cracked, tilted, scorched).

## 5. Action card back + frame (2:3 portrait, 600x900)
STYLE. Card back: ornate indigo pattern, central ember sigil of a ringed gate, thin gold frame.
Separate prompt: empty card FRONT frame, 600x900, blank center area, four corner spaces for suit icon and
rank, thin colored border (make 4 variants: gold, red, brown, light blue).

## 6. Senate cards (31): Syndicate (25) and Clamor (6), landscape 4:3, 800x600
STYLE. One illustration per card, no text, central subject, dark vignette edges. Tint by resource:
Alloy=amber, Ember=red, Arms=brown, Mind=purple, Relic=blue; Clamor cards = grey-green crowd scenes.
Subjects (id: subject):
BC01 smelter workers loyal salute; BC02 ore mine tunnels; BC03 alloy ingots stacked in a vault; BC04 stewards at a desk;
BC05 forge hall; BC06 fuel tanks glowing; BC07 pilots at a hangar; BC08 gate guards at a ring gate;
BC09 freight convoy; BC10 travellers at a station; BC11 weapon smiths; BC12 prison wardens and cells;
BC13 raiders in masks; BC14 armored senate enforcers; BC15 marines in drop pods; BC16 hooded whisperers;
BC17 seers with star charts; BC18 masked circle around a flame; BC19 loyal seers meditating; BC20 silver-tongued orator;
BC21 curators with relic cases; BC22 sworn guardians in gold armor; BC23 relic broker at a market;
BC24 shady fence in a back alley; BC25 bards with star lutes.
Clamor: BC26 rising mob with torches; BC27 crowd shouting at a podium; BC28 unrest, burning banners;
BC29 freed city, people singing; BC30 two syndicate leaders arguing; BC31 fleet launching.

## 7. Leaders (8) portraits, 3:4 portrait, 768x1024
STYLE. Waist-up character portrait, no text. Patriarch (elderly beloved ruler), Oracle (veiled mystic),
Flame-Drinker (scarred pilot with glowing ember eyes), Parvenu (young flashy upstart in rich clothes),
Insurgent (rebel with ragged cloak), Champion (armored duelist), Banquet-Lord (jovial feast host),
Tribune (orator with raised hand).

## 8. Lore cards (14) icons, square 512x512
STYLE. One emblem each, centered: Tool-Priests, Galactic Rifles, Sprinter Drives, Mirror Plating, Gate Ports,
Gate Stations, Cloud Cities, Living Structures, Seeker Torpedoes, Seer's Vision, Ancient Holdings,
Repair Drones, Predictive Sensors, Hidden Harbors.

## Checklist after generating
- No text or numbers baked in. - Transparent PNG for icons and pieces. - Same palette across sheets.
- Map: keep center and cluster zones calm; I overlay the systems at fixed coordinates (rules/mapData.ts).
