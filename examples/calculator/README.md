# CalculatorSimulator

The hosted app opens at `/examples/calculatorsimulator/` from the `/examples/` directory.

Run `npm run calculator` at the WaterfallSim root. Open `.cache/sdk/CalculatorSimulator.html` directly. It works offline and opens on a graph. Use `npm run test:calculator` to rebuild and run the math, isolated package and Chrome checks.

## Start with the plot

- Select the name above the screen to try a graph. Play advances A through one turn. The angle slider also works while paused.
- Edit a row directly, or press Y= and use the keypad. The colored dot toggles the curve. The three dots change its ink, style and sequence seed. Path and Animate use Play.
- Drag on a curve or use left and right to trace. Up and down switch rows. Turn Trace off or hold Shift while dragging to pan. The wheel zooms around the pointer. Side keys zoom, restore the starting window and expand the graph. Move them left, right or off in Display.
- Mode switches between functions, parametric pairs, polar graphs and sequences. Set bounds and parameter sampling under Window. Use Mode to save a JSON document or open one. The file includes the current graph, display settings, points, Ans and script source. Opening a file never executes its script. Background image files, the calculation tape and memory registers stay local to the session.
- Try **Box with lid**, choose Calculate, select Maximum and use the initial bounds. The maximum lies near X = 3.68119. Open Table and change its start and increment to inspect nearby values. Select any input in the table to trace it.
- Home opens the calculation tape. Press 2nd for alternate keys, including inverses, roots, π, table, matrix, draw and the previous entry. Use Vars to store Ans in a named register for Home. Stat accepts two equal-length lists for scatter and linear regression, or just L1 for a summary. Matrix accepts a square matrix with one row per line.
- Display previews the same hardware with a graph, waveform, spectrum, XY scope and an animated synthetic video input. The previews use generated samples and require no device permissions. On a small screen scroll the display editor for more controls.

## Math

The expression parser supports finite real results, parentheses, implicit multiplication, left-to-right powers, postfix factorial and degrees, comparisons, logic, nCr and nPr. Log is base ten. Ln is natural. Use X, T, θ or n for the independent variable. A is the animation parameter. For example, try `2sin(X+A)`. A sequence first evaluates at the starting index with `prev` set to the seed. It then uses the preceding term. The calculator limits each expression to 320 characters and 128 tokens.

Calculate offers value in every mode and the remaining six graph operations for functions. Zero and Intersect search for a sign change nearest the guess. Minimum and Maximum start with a sampled interval and refine near the best sample. Derivatives and definite integrals are numerical. Narrow the interval to investigate fine features. A finite sampling grid can miss poles, repeated roots and rapid oscillations.

The design draws on Texas Instruments’ TI-83 Graphing Calculator Guidebook, especially Getting Started and chapters 1 through 8, and the TI-84 Plus CE color graph controls. It uses its own renderer and WaterfallScript programs. It does not load ROMs, emulate device transfers or run TI-BASIC. Full complex arithmetic, financial and inferential statistics menus and TI file formats are outside this implementation.

## Choose what to install

The public API uses explicit ES module imports. The archives are private development builds. Run `npm run calculator` in the repository to build them in `.cache/sdk`. Install both tarballs in a TypeScript bundler project targeting ES2022 with package exports enabled. There are no workspace aliases to configure.

| Need                                                                             | Import                                                                          | Additional peers                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------- |
| Indexed drawing, waveform, stereo scope, meters, text, RGBA and display settings | `@waterfallsim/sdk/dot-matrix/frame`                                            | None                                |
| Lit display and side keys                                                        | `@waterfallsim/sdk/dot-matrix`                                                  | Lit                                 |
| Reusable appearance controls                                                     | `@waterfallsim/sdk/dot-matrix/controls`                                         | Lit                                 |
| Calculations, graphs, tape and data                                              | `@calculatorsimulator/sdk/graph`, `/home`, `/math`, `/model`, `/plot`, `/tools` | None                                |
| WaterfallScript interpreter and examples                                         | `@calculatorsimulator/sdk/script`                                               | @babel/parser and @babel/types      |
| Keypad, icons and styles                                                         | `@calculatorsimulator/sdk/keys`, `/icons`, `/style`                             | Lit                                 |
| Full calculator and optional automation catalog                                  | `@calculatorsimulator/sdk/app`, `/automation`                                   | Lit, @babel/parser and @babel/types |

Only Core is needed for the [display](../../packages/waterfall-core/sdk/README.md). Use Lit 3.3.3 or compatible, @babel/parser 7.28.6 or compatible and @babel/types 7.29.20 or compatible when those peers are needed.

## Work without a browser

```ts
import { DotFrame } from "@waterfallsim/sdk/dot-matrix/frame";
import {
	createWorkspace,
	analyze,
	table,
	renderGraph,
} from "@calculatorsimulator/sdk/graph";
import { CalculationTape } from "@calculatorsimulator/sdk/home";

const sheet = createWorkspace("Quadratics");
const root = analyze(sheet, { row: 1, operation: "Zero", guess: 1 });
const values = table(sheet, { start: -2, step: 0.5, count: 9 });
sheet.cursor = root.x;
const frame = new DotFrame(240, 100);
const palette = renderGraph(frame, sheet, 1);
const tape = new CalculationTape();
tape.submit("2(3+4)");
tape.store("B");
const answer = tape.evaluate("B + Ans");
```

Here the root is 2 and the answer is 28. Pass `frame` and `palette` to a dot matrix in a media app or copy its indexed bytes. The frame has no internal clock. To draw many frames, compile the graph once with `series` from `/model`, then reuse those rows with `draw` from `/plot`. Its low-level active index starts at zero. Recompile after changing an equation, angle mode, sampling interval or Ans.

- `/graph` accepts one-based curve numbers. `table` returns column names and row numbers with up to 1024 samples. Each sample has an input and a point or null for each visible column. `analyze` takes an operation, row and optional other row, low, high and guess. `windowBounds` returns a new window. `scatterPlot` returns a fitted graph, points and summary.
- `/model` exposes presets, defaults, per-mode limits, curve creation, sampling, graph domain, zoom, fitting and validation. Use `createWorkspace` for an independent copy of a preset and `readWorkspace` for saved data. Treat the exported preset catalog as read-only.
- `/math` exports `compile`, `calculate`, `operations` and `format`. `/tools` exports `statistics` and `matrix`. `CalculationTape` owns Ans, the last 40 recorded calculations and named registers. `evaluate` reads without recording. `submit` records a successful result. Both accept optional degrees, cursor and phase settings.
- `/script` exports `runScript`, `samples` and `reference`. Use `runScript(sheet, source, sheet.ans)` to stage an edit. Apply the returned state only on success.

## Embed the calculator

```ts
import { defineCalculator } from "@calculatorsimulator/sdk/app";

defineCalculator();
const panel = document.createElement("calculator-simulator");
container.append(panel);
panel.run('clear(); plot(1, "cos(X+A)"); bounds(-7,7,-2,2)');
panel.setDisplay({ skin: "Midnight", rails: "Left", shape: "hex" });
panel.seek(0.5);
const point = panel.trace(1.5, 1);
const png = await panel.toPNG();
const documentData = panel.snapshot;
panel.restore(documentData);
```

For a plain browser module, serve `CalculatorSimulator.js` beside the page and use `import { defineCalculator } from './CalculatorSimulator.js'` in the example. It bundles its peers. The standalone HTML works directly from disk. Registration is explicit. Only the HTML launcher takes initial focus and offers page tools.

Each element owns its shadow DOM, undo history and clock. It observes its container, handles keys locally and stops animation on disconnect. Listen for `calculator-change` on a document edit. The snapshot is a copy. The editor, active panel, playback and local image are transient.

| Host action          | Instance API                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Inspect or load work | `snapshot`, `restore(data)`, `loadPreset(name)`, `run(source)`                                                    |
| Control the plot     | `setWindow([left, right, bottom, top])`, `trace(input, row)`, `seek(radians)`, `setPlaying(boolean)`, `isPlaying` |
| Style or capture     | `setDisplay(patch)`, `await setBackground(blob)`, `await setBackground()` to clear, `await toPNG()`               |
| Edit history         | `canUndo`, `undo()`, `canRedo`, `redo()` for graph and display edits                                              |
| Calculate            | `evaluate(expression)`, `submit(expression)`, `calculations`, `store(name, optionalValue)`, `recall(name)`        |
| Navigate             | `view`, `show(panel)`, `await press(key)` for a physical key, including 2nd and alpha                             |

To host just the keypad, call `defineKeys()` from `/keys`, create `calculator-keys` and listen for `calculator-key`. The event detail is the resolved action. The module exports the list of physical keys as `calculatorKeys`. Use `icon(name)` from `/icons` and `styles` from `/style` in Lit templates and shadow roots.

## WaterfallScript

A mounted calculator implements the public Core scripting interface. Trusted clients can call it without registering page tools.

```ts
import { connectWaterfallScript } from "@waterfallsim/sdk/script";

const api = connectWaterfallScript(panel);
const rows = await api.call("table", { start: 0, count: 3 });
const result = await api.session().run("value(1, 0.5)");
```

Use `api.commands` to discover input schemas. A local call uses an unprefixed command name. Removing the panel closes its catalog and sessions. Reconnect after remounting. For a separately prefixed catalog created with `calculatorAutomation`, the caller owns registration and must call `close()` when finished.

Each Run starts a fresh interpreter with the product's work limits. A successful run makes one undoable graph edit. A diagnostic abandons the staged edits. Each formula uses the calculator grammar.

```ts
mode("Function");
clear();
bounds(-8, 8, -5, 5);
for (let i = 1; i <= 4; i++) {
	plot(i, 5 - i + "*sin(" + i + "*X+A)");
}
visible(4, false);
style(2, 7, "Thick");
screen("Midnight", "round", "Stars");
dots(3.5, 0.9, 0.35, 0.1);
phase(0.5);
trace(1.5);
point(1.5, value(1, 1.5));
print(calc("5 nCr 2"));
```

Use the exact palette, pixel and backdrop names from Display with `screen`. Pass pitch, fill, glow and scanline strength to `dots`. The Amber scope example changes both.

Rows start at 1. For parametric pairs pass Y then X to `plot(row, y, x)`. Choose `"Polar"` or `"Sequence"` for single expressions using θ or n. Set mode before defining rows. Mode resets sampling and selects radians. Clear also removes drawn points.

Use `help()` to list script functions or `help("plot")` for a signature. Ink numbers run from 1 to 10. Strokes are Line, Thick, Dot, Above, Below, Path and Animate.

The standalone launcher uses the Core automation host. Read with `calculator_graph`, `calculator_value`, `calculator_calculate`, `calculator_table`, `calculator_analyze`, `calculator_statistics` and `calculator_matrix`. Edit with `calculator_plot`, `calculator_window`, `calculator_display` and `calculator_run_script`. Automation table requests are capped at 128 rows. Embedding the element alone registers no page tools. An embedder may use `calculatorAutomation(panel, prefix)` from `@calculatorsimulator/sdk/automation` and control the lifetime with an AbortSignal.
