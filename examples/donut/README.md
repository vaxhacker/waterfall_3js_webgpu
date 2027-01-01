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

Open **Apps** and search for **WaterfallScript**. Run `sample({u: 0.25, v: 0})` on the starting horn torus.
The quarter turn gives x = 0, y = 1 and length = 1. Run `probe()` to compare the current probe.
Both commands leave your view and history intact.

## A first experiment

1. In Position put the white dot at 90° around the hole. The opening waves add to (0, 1).
2. In Calculator enter `2*cis(90)+cis(270)`. The imaginary part is one.
3. In Calculus keep Y and the first half-turn. The integral is about 267.3803 in degree units.
4. In Encyclopedia choose Research. Open **A cusp between the samples** and try 0°, 30° and 125°.
   The worksheet has its own controls. Back and Forward preserve your reading position.
5. In Files save the scene. Experiment with a preset, then reopen the saved file.

## Browse all 108 original presets

Press **P** or choose **Presets** beside Wave Lab. The first screen shows all 74 scenes
and 34 wave lists. Use **All groups** to narrow them down or try a search such as
`mobius`, `rings` or `#brain-teasers`. Hover or focus a name for a live preview. Press
the name to apply it. **Random scene** picks a different complete scene each time.

Scenes set the shape, waves, spread, paint and relief. Lists keep the shape, with one
exception. **A half number** switches to the Möbius strip if needed. Undo works on either.
Star a favorite beside its name and use the star filter to find it later.

**Save / My presets** stores the current surface in this browser, including its waves,
points, paint, relief, orbit and zoom. Rename, update or delete saved entries here.
These are snapshots. A saved preset used in A/B remains in the mix if you later delete it.
For a portable document with the whole mix, use **Workspace → Files**.

## Mix two presets

Press `/`, choose **A/B Morph** in Wave Lab or open **Presets → A/B mix**.
Choose **Pinch the hole** and **Measure across this shape**. The 50% chord is 0.58,
and the half-circle path is about 0.91106. Press `/` again, change to **Unroll** and
drag from A to B. Watch the seam open as a tube becomes a sheet.

Choose wave lists or complete scenes with the preset selectors. The **Shape A**
and **Shape B** menus change just the geometry. The three diagrams show the source,
current surface and destination. Drag, use arrows, Shift for 10% or double-click for halfway.
**Shape morph** moves one grid in 3D. Match points directly, reverse coordinates or
swap axes. Easing changes speed. Start order and Stagger let different regions move
first. Spin, twist, lift, swell and ripples act between the endpoints. **Reset motion**
returns to straight, simultaneous paths. Swap reverses the rail while keeping the picture.

The base grid may fold, overlap or open a seam. Ruler and pins measure it before
display relief. A morph uses the original source chart and survey until the target
endpoint. The original surface scales, contours, four views, Multiplicity lines and
Möbius thickness are endpoint displays. For the equations see **A/B surface geometry**
in the Encyclopedia.

**Wave morph** interpolates complex amounts by frequency. **Cascade morph** staggers the
rows. Both morph the mesh when shapes differ. On identical shapes with incompatible
display settings or too many rows, these modes dissolve. **Soft morph** always dissolves,
and instruments then read the nearer end.

Choose Sweep for one pass, or trim the range with the markers and press Loop. Keep mix
leaves playback running behind other apps. Files saves both ends and reopens them paused.
Use **Keep mix** to retain the in-between geometry. Editing the wave list or choosing
**Waves on** applies the wave rows to a native surface. **Cancel mix** restores the original deck.

## Take measurements

Choose **Pins** beside Camera. Pick a swatch or the custom color square, then tap
the surface once per stop. **Auto** cycles through six colors. Drag to orbit and
choose **Done** to stop dropping. For a hidden point use **Coordinate map**.
Select a number to change the name or color, type exact coordinates, or choose
**Move** and tap its destination. **Edit** also sends the selected point to Inspector,
Compass or Arc.

- **Route** reorders stops, closes the loop, and compares total length with straight
  chords. Closed loops show projected and triangle fan areas in space. A folded fan
  can overlap. These values do not give curved surface area.
- **Calipers** compares any two stops, including slope, azimuth, field difference and
  phase. **Pin at ½** adds a sample halfway in route coordinates. Scrub the
  height profile and pin a percentage to mark a point along the route.
- **3-point** measures the angle at the middle point, triangle and planar circle
  through three pins, including the arc that goes through the vertex.

Every surface keeps its own set of up to 32 pins. **CSV** exports the current set
with readings. **Workspace → Files → Save scene** preserves all sets and the A/B mix.
Switching presets leaves surveys alone. **Clear pins** affects just this surface.

Move the endpoints in Ruler and compare the chord with the route over the surface.
Move the pin in Protractor to change the vertex. Set the radius with Compass, then
use Arc to change the starting bearing and sweep. Inspector shows the local surface
directions, area scale and contribution of each wave. Lengths use the base surface,
before relief. Try Encyclopedia → Research → Compass experiment to check the geometry.

## Find a tool

Each of the nine apps has one window. The Presets button always goes to Browse.
The other apps remember their selected tabs. The launcher searches all 39 tools and
the preset names. Selecting a preset there opens it for inspection. For example, searching for Compass goes straight to
Measure → Compass. Switching tabs leaves the document and running experiments alone.

| App       | Tools                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Wave Lab  | Numbers, Waves, Number Chart, Operations, Codes                                                    |
| Surface   | Shape, Camera, Paint, Relief, Spread                                                               |
| Presets   | Browse 108, A/B mix                                                                                |
| Measure   | Pins, Ruler, Arc, Compass, Protractor, Path (Measure)                                              |
| Inspector | Inspector, Position, Plane (Complex Plane), Working (The Maths)                                    |
| Graphs    | Scope, X-Y, Corkscrew, Path coil (Path Corkscrew), Length (Path Length), Turns (Direction & Count) |
| Maths     | Calculator, Calculus, Read Back, Pull a Number, Research                                           |
| Library   | Encyclopedia, Guides                                                                               |
| Workspace | Explorer, Files, History, Appearance                                                               |

Pick points inside Position, Spread, Inspector or Path. Drop number chips on the Numbers preview.
The large picture is the camera view. Moving it keeps the waves and probes intact.
Each instrument has a local explanation. The encyclopedia covers every tool and registered setting,
plus a surface atlas, diagrams, comparisons, a calculator and a research notebook.

## Which SDK owns each part

The example only registers the desktop. The same packages support a standalone reader,
a custom desktop or the headless experiment. The table records the dependencies reviewed
across all nine apps.

| Area                  | Shared WaterfallSim code                                                                                                        | Donut package responsibilities                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Desktop and Workspace | Studio desktop, windows, tabs, icons, focus routing and text downloads. Core history, parameters, search and fields             | Grouping the tools, ownership of scene values, JSON validation and camera gestures                              |
| Wave Lab and Surface  | Core dials, ranges, toggles and choices. Studio exact numeric input                                                             | Wave rows, phase, shapes, paint, lift, analytic surface coordinates and Three.js rendering                      |
| Presets               | Core preset storage, search and sweep clock. Studio preset editor, stars, library filters and A/B fader                         | Original catalogs, scene versus list behavior, preview, point interpolation, wave blending and surface dissolve |
| Measure and Inspector | Core vectors, angles, path length, chord polygons, three-point circles and color picker. Studio numeric input and CSV downloads | Parameterization, seam crossing, local basis, arcs and surface measurements                                     |
| Graphs and Maths      | Core Fourier transform, projection vectors and controls. Studio chart keyboard navigation                                       | Complex samples, signed plots, calculus, phase, reconstruction and the calculator                               |
| Library               | Core search and fields. Studio reader history, toolbar, chart keys, canvas and CSV downloads                                    | Articles, source records, worked formulas, guided steps and research datasets                                   |

The Waterfall app manager binds to its own app directory, scene settings and legacy files.
Both hosts use `@waterfallsim/sdk/presets` for mutations and `@waterfallsim/studio/ui/preset-editor`
for editing. Waterfall keeps its own validation and folder references. Donut has its own
storage key and saves a validated A/B surface. Selecting an entry copies it into the mix.

The graph tools keep their own plots because they show signed samples, tangent lines, complex
pairs and three-dimensional paths. Keyboard stepping follows the Studio reference charts.
The projection and FFT use pure Core functions. They access no renderer or audio device.
The build rejects undeclared package imports, local implementation files and missing shared
components. The headless build checks the preset bank and mathematics without Studio or a DOM.

## Build and verify

`main.ts` registers the public desktop. `headless.ts` checks the same mathematics without the UI.
`build.mjs` verifies the installed input files and rejects unexpected dependencies. For an isolated
development project use `npm run sdk:donut -- --keep`. Inside that project run `node build.mjs`
and `node headless.mjs`. Run `node --test tests/sdk-donut.test.mjs` in the checkout for the numerical
regressions, `npm run check:sdk` for the import audit and `npm run sdk:donut -- --browser` for
the two screen sizes. See [the SDK](../../packages/waterfall-core/extensions/donut/README.md) and [research notes](RESEARCH.md).

## Compare with the original

Use a trusted local checkout of `vaxhacker/math-donuts` at `76149d957` for this optional check.
From the WaterfallSim root run

```sh
node tests/donut-compatibility.mjs /path/to/math-donuts
```

To test the packed installation, append the consumer directory printed by
`npm run sdk:donut -- --keep`. No dependencies need to be installed in the original checkout.

The check compares names, descriptions, wave rows, display settings and the original
order of all 108 presets in 12 groups. It then compares both implementations at the pin and on a 5 × 5 coordinate grid, including
endpoints. It crosses 108 lists with 11 shapes and six spreads, including combinations outside
the suggested menus. All 185,328 readings must agree on both components. It also compares all
eight operations and six codes on each list, 3,564 preset recalls across every surface and
measurement mode, and the generated text of every step against the
157 expected sentences in the original guide tests. This checks the numerical results and the
guides. The browser check covers the new window controls and gestures separately.
