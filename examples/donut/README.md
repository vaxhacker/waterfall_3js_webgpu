# Donut Simulator

Build from the WaterfallSim checkout with Node 22 or 24.

```sh
npm ci --ignore-scripts
npm run sdk:donut -- --browser
```

Open `.cache/sdk/donut.html`. The single file works offline. Use a browser with WebGL 2 for the surface.
The launcher opens with the Waterfall orb or Apps. Type a name and press Enter. Use the eye to hide
and restore the windows. Escape closes the active window. Drag a title bar to move a window.
Use Ctrl or Command with Z for undo and add Shift for redo.

## A first experiment

1. In Position put the white dot at 90° around the hole. The opening waves add to (0, 1).
2. In Calculator enter `2*cis(90)+cis(270)`. The imaginary part is one.
3. In Calculus keep Y and the first half-turn. The integral is about 267.3803 in degree units.
4. In Encyclopedia choose Research. Open **A cusp between the samples** and try 0°, 30° and 125°.
   The worksheet has its own controls. Back and Forward preserve your reading position.
5. In Files save the scene. Experiment with a preset, then reopen the saved file.

## Mix two presets

Press `/` to open A/B mix. Choose Saw and Square, or use A and B next to results in Presets.
Drag the fader or use the arrows. Shift changes the step to 10%. Double-click for halfway.
Wave morph interpolates complex amounts at matching frequencies. Cascade staggers the rows.
Soft morph and incompatible scenes dissolve between the two pictures. In a dissolve,
the instruments read the nearer end. Swap reverses the rail while keeping the picture.

Choose Sweep for one pass, or trim the range with the markers and press Loop. Keep mix
leaves playback running behind other apps. Files saves both ends and reopens them paused.
Apply waves commits the mix. Cancel mix returns to the original scene.

## Take measurements

Move the endpoints in Ruler and compare the chord with the route over the surface.
Move the pin in Protractor to change the vertex. Set the radius with Compass, then
use Arc to change the starting bearing and sweep. Inspector shows the local surface
directions, area scale and contribution of each wave. Lengths use the base surface,
before relief. Try Encyclopedia → Research → Compass experiment to check the geometry.

## Where the original tools went

| Task | Apps |
| --- | --- |
| Drop a number, change wave size and phase, inspect factors | Numbers, Waves, Number Chart |
| Change all waves or run Shift and Smear | Operations, Codes |
| Choose the geometry and the pin, paint it, lift the mesh and frame it | Shape, Spread, Paint, Relief, Camera |
| Morph or dissolve between presets | A/B mix |
| Measure distances, arcs, angles and surface derivatives | Ruler, Arc, Compass, Protractor, Inspector |
| Pick a point or walk a loop | Position, Measure |
| Inspect sums, traces and turns | Complex Plane, Corkscrew, Scope, X-Y, Path Corkscrew, Path Length, Direction & Count |
| Recover coefficients and put removed waves back | Read Back, Pull a Number |
| Work through the equations and investigate samples | The Maths, Calculus, Calculator, Encyclopedia, Research |
| Try the original 108 presets and 33 guides with 157 steps | Presets, Guides |
| Edit settings, restore changes and save a document | Explorer, History, Files, Appearance |

The background is a view of the shared document. Drop numbers on the preview in Numbers, steer
inside Camera, and pick points in Position, Spread or Measure. Each instrument has a local explanation.
Encyclopedia includes all app descriptions, every registered setting, the mathematical catalog,
a surface atlas, diagrams, a comparison of wave lists, a calculator and a research notebook.

## Build and verify

`main.ts` registers the public desktop. `headless.ts` checks the same mathematics without the UI.
`build.mjs` verifies the installed input files and rejects unexpected dependencies. For an isolated
development project use `npm run sdk:donut -- --keep`. Inside that project run `node build.mjs`
and `node headless.mjs`. Run `node --test tests/sdk-donut.test.mjs` in the checkout for the numerical
regressions, `npm run check:sdk` for the import audit and `npm run sdk:donut -- --browser` for
the two screen sizes. See [the SDK](../../packages/donut/README.md) and [research notes](RESEARCH.md).

## Compare with the original

Use a trusted local checkout of `vaxhacker/math-donuts` at `76149d957` for this optional check.
From the WaterfallSim root run

```sh
node tests/donut-compatibility.mjs /path/to/math-donuts
```

To test the packed installation, append the consumer directory printed by
`npm run sdk:donut -- --keep`. No dependencies need to be installed in the original checkout.

The check compares both implementations at the pin and on a 5 × 5 coordinate grid, including
endpoints. It crosses 108 lists with 11 shapes and six spreads, including combinations outside
the suggested menus. All 185,328 readings must agree on both components. It also compares all
eight operations and six codes on each list, 3,564 preset recalls across every surface and
measurement mode, and the generated text of every step against the
157 expected sentences in the original guide tests. This checks the numerical results and the
guides. The browser check covers the new window controls and gestures separately.
