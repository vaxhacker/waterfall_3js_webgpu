# Donut Simulator

Build from the WaterfallSim checkout with Node 22 or 24.

```sh
npm ci --ignore-scripts
npm run sdk:donut -- --browser
```

Open `.cache/sdk/donut.html`. The single file works offline. Use a browser with WebGL 2 for the surface.
Drag the big donut to turn it. Scroll or pinch to zoom. Press **Pan** and drag to move the picture,
or use the middle mouse button or two fingers. **Home** or a double-click resets the view.
The camera icon opens Surface at the Camera tab. Type an exact angle, zoom or offset there.
With the picture focused, arrows and WASD turn it, Shift plus arrows pans, and + or − zooms.
Escape cancels a drag.

Open **Apps** and search by app or tool name. Press Enter to open the matching tab.
Use the eye to hide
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

Press `/` to open A/B mix. Choose Saw wave and Square wave, or use A and B next to results in Presets.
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

## Find a tool

Each of the nine apps has one window and remembers its selected tab during the session.
The launcher searches all 38 tools. For example, searching for Compass goes straight to
Measure → Compass. Switching tabs leaves the document and running experiments alone.

| App | Tools |
| --- | --- |
| Wave Lab | Numbers, Waves, Number Chart, Operations, Codes |
| Surface | Shape, Camera, Paint, Relief, Spread |
| Presets | Presets, A/B mix |
| Measure | Ruler, Arc, Compass, Protractor, Path (Measure) |
| Inspector | Inspector, Position, Plane (Complex Plane), Working (The Maths) |
| Graphs | Scope, X-Y, Corkscrew, Path coil (Path Corkscrew), Length (Path Length), Turns (Direction & Count) |
| Maths | Calculator, Calculus, Read Back, Pull a Number, Research |
| Library | Encyclopedia, Guides |
| Workspace | Explorer, Files, History, Appearance |

Pick points inside Position, Spread, Inspector or Path. Drop number chips on the Numbers preview.
The large picture is the camera view. Moving it keeps the waves and probes intact.
Each instrument has a local explanation. The encyclopedia covers every tool and registered setting,
plus a surface atlas, diagrams, comparisons, a calculator and a research notebook.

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
