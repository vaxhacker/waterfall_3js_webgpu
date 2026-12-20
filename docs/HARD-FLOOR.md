# Hard floor

Start with **After the Test Card** for a bouncing checkerball on a tiled floor. The waterfall lands at the far end of the board. Water gathers there, spreads in a thin sheet and drains away. The scene starts with the drains 75% open.

In any scene, open **Fluid → Pool & shoreline** and turn on **Hard floor**. This replaces the pool with an initially dry surface. Turn it off to clear the puddles and return to the pool. A checker pattern on its own still follows the water, including in older saved scenes.

## Try a puddle

1. Set **Flow rate** to zero. Let any water already falling land. Leave **Floor drains** at 100% and start **Pour** near the camera. A stream can keep the floor wet with the drains open. Stop pouring to see the last beads land and the film recede.
2. Close **Floor drains** to 0% and pour again. Raise **Low spots** to deepen the hollows or set it to zero for a level floor. Turn on **Continuous pour** in **Fluid → Pour nozzle** to watch the puddles join. To fill faster, increase **Drop scale** and **Pour rate**, or turn the waterfall back on.
3. Use **Drop** to compare cork and steel on the dry floor, in a shallow puddle and in deeper water. A thin film still lets the object hit the solid floor. A light ball can float once enough of it is submerged. Steel settles on the bottom. A fast, low **Skip** needs enough water beneath the stone to lift it.
4. Open the drains and stop the sources to empty the basin. Water leaves faster where it is deeper. A thin film lingers briefly.

**World → Surface** controls the bed material and the bounce and sliding response. **World → Checkerball & floor** adds a checker pattern to the solid surface or to the ordinary pool. Set **Bounce height** and **Bounce travel** to zero to release the checkerball from its repeating path.

## Skip spray and boiling

A skip or a boiling vent lifts water out of the film. The solver withdraws only the volume of the beads it actually launches. Near a dry bank the beads shrink together if less liquid is available. The remaining film keeps its local velocity. The returning beads add water where they land. A heated dry floor cannot eject liquid. The ordinary pool and upstream river still use their own continuous-flow models.

The regression in [hard-floor.test.mjs](../tests/hard-floor.test.mjs) adds the volume of airborne drops to the water on a level floor at every step. In a closed 33 m basin, a 10 m/s skip at 0.45 m depth used to create more than 150 mL in 1.5 seconds. After the fix, the largest absolute error over five seconds was 0.09 mL on the local CPU run. The test allows 1 mL for rounding. The separate boiling test checks a wet floor and a dry one.

## Saving a wet floor

A scene JSON file stores local water depth and horizontal momentum, the solver phase, emission timing, random sequence and objects in flight. A photo exposure gets a private copy of the same state. Short scene links carry the floor and checkerball but omit ordinary airborne droplets and thrown bodies. A broad flood can exceed the link size limit. Save a JSON file to keep the full state.

## How the prototype works

The bed, object contacts and water rendering share an 80 × 80 grid. The field advances at 60 Hz alongside 120 Hz body contacts. A finite-volume shallow-water solver moves water and horizontal momentum between neighboring columns. It keeps a level pond still over a sloping bed and blocks flow across terrain cells above the original pool level. The displaced water receives momentum from object impacts. A fast droplet can shed a smaller bead, which carries its share of the volume until it lands again.

The waterfall feeds the field by discharge and landing footprint. Its decorative spray does not add a second copy of that water. Poured drops contribute their own volume on contact. The renderer draws the solid bed first and adds refraction, wave detail and foam over wet cells.

This is a shallow-water approximation with one water level per cell. It cannot resolve overhangs or individual rivulets narrower than a grid cell. Drains are distributed across the floor. The model limits water depth to 1.5 m per cell and discards excess flow. An edit that moves a bank over a puddle or crops the basin can remove water.

## Checks

Run `node tests/hard-floor.test.mjs` for volume, drainage, pond balance, boundaries, body response, save and restore, and renderer checks.

In a controlled test, a 1.25 m³/s curtain feeds a closed floor for three seconds. The model retains approximately 3.75 m³ after ten seconds of settling. With **Low spots** at 22 cm, over 70% of the water gathers in hollows deeper than 13.2 cm. Opening the drains to 100% empties that test floor within another ten seconds. The time to drain a deeper flood varies with depth and gravity.
