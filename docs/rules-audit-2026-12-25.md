# Rules, UI and art audit, 2026-12-25

Each game's code, in-game text and card art was compared with its rules CSV. All findings below are fixed unless listed under "Still open".

## Fixed
- **All games:** browsers no longer receive the full starting state or secret move arguments; a throwing move no longer stops the server.
- **Embergate:** 23 rule bugs (hand swap, Initiative carry-over, battles without ships, building damage, seize secrecy, Weapon token, ambition scoring, cartels, Railgun, ransacked Vox cards, full slots and others) and the rules text.
- **Starhold:** 14 rule bugs (Star-Scout, Tariff Droid, Neural Hijacker, Envoy, hidden information, Corporate Spy, Anomaly Zone, turn order of abilities and others), role and sector text, phone layout. "Credit Vault" is now "Gold Reserve", as on the card and in the CSV.
- **Night Market:** face-down tiles and secret coins no longer leak; plot info pays correctly; negative coins refused.
- **Caravan:** drawing a tile ends the turn. **7 Megastructures:** the 7th-card stage plays your own last card; turns left counts it.
- **Sealed Letters:** classic King, Countess and Princess are 6, 7 and 8.
- **Text:** Cloudport, Reliquary, Crown & Dagger, Caravan, 7 Megastructures.
- **UI:** the chat button sits in the header instead of over the board.
- **Art:** Cloudport airships printed the wrong seat costs (Brasswork, Cloudsilk, Aetherium); 58 Reliquary cards printed other guild names than the board and CSV.
- **False Light:** checked against its CSV and played to the end. Every browser was told who acted at night (not what they did), which gave roles away; the server now drops the move log for all games. A player who never pressed Ready blocked the night: the others now wait at most 60 seconds. The log could name the wrong Harpooner.
- **Tutorials (all games, en + vi):** "How to play" has a close button; two tour steps (Bloom & Thorn log, Cloudport fleet) pointed at nothing; Vietnamese wording fixes.

## Still open
- Night Market: the tour step "Your stalls and tiles" has nothing to highlight during Claim and Draw, so its card shows in the middle.
- The Starhold Anomaly Zone image omits "unless constructed on the final round"; the in-game text has it.
- Embergate: an attacker cannot choose between a city and a starport in the same condition.
- Vietnamese text needs a native read.

## Decisions needed
- Sealed Letters: two players reaching the goal together: shared win or higher total?
- Embergate: does the same ambition declared twice pay both markers? Are the skirmish dice faces right? The rule files do not say.
- Reliquary: after someone else completes a Paired Lot, does play continue from them (now) or from the original player?
- Cloudport: may a broke player skip while a free slot is open (now: yes)?
- Crown & Dagger: keep the 1-gold start for 2 players?

## Not checked
Quit and reconnect in every game, phase timers, dice faces and setup tables the CSVs do not contain.
