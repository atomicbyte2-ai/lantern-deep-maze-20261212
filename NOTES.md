# LANTERN DEEP — design notes

## Brainstorm (6 identities, scored 1-5 vs the 5 criteria: complete / depth / feel / look / structure)
1. **Lantern-keeper in a flooded neon catacomb** — oil is light, light is the map.
   Complete 5, Depth 5, Feel 4, Look 5, Structure 5. **Picked.**
2. Clockwork postman delivering letters through gear-mazes — charming, but the
   timer/map/exit all need bolting on; light-as-resource is more native. 4/3/4/4/4.
3. Deep-sea submersible sonar maze — sonar ping reveals map; strong look, but
   movement feel in water reads slow in a still frame. 4/4/3/5/4.
4. Ant colony pheromone trails — chalk marks become the core; exit/map weak. 3/4/3/3/4.
5. Night-market lantern festival maze — pretty, low stakes, wrong turns free. 4/2/4/5/3.
6. Ice-cave mirror-beam maze — beams change routes, but readability at 300px
   suffers and the map story is thin. 3/5/3/3/5.

## Picked twist
Oil burns as you walk, so the light radius — and therefore the fog-of-war
chart — literally shrinks the longer a wrong turn takes. Every system feeds
that loop: flasks are detours, flares buy map, chalk buys memory, rune keys
and pump charges buy shorter routes, wardens hunt the light, and the flood
timer prices hesitation. A dead end is felt three ways: runes dim ahead,
impact text (-6% OIL), and the WRONG TURNS counter.

## Palette (one direction, exit owns its colour)
Teal-black water, pale carved stone walls with cyan rune inlays, warm amber
lantern pool, magenta wardens, chartreuse exit sluice (used for nothing
else), cream-and-brass gauges and a parchment chart.

## Structure
One file per system under game/src/, named for the depth it proves:
mazeGenerator, vaultCatalog, lanternOilModel, fogOfWarMap, minimapChart,
exitBeacon, wardenPathfinding, routeTools, keyAndGateLogic, trapCatalog,
deadEndWarning, wrongTurnCost, risingWaterTimer, runTimer, wallRenderer,
lightingPass, hudGauges, routeBanner, juiceEffects, vaultBoard,
resultsScreen, titleScreen, shots, gameState, main (25 files).
