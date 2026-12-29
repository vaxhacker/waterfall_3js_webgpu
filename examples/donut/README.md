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

## Where the original tools went

| Task | Apps |
| --- | --- |
| Drop a number, change wave size and phase, inspect factors | Numbers, Waves, Number Chart |
| Change all waves or run Shift and Smear | Operations, Codes |
| Choose the geometry and the pin, paint it, lift the mesh and frame it | Shape, Spread, Paint, Relief, Camera |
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
