# WaterfallCore shared SDK

For a complete product, start with the [WaterfallCore guide](../README.md). This library retains its existing public name for consumers of individual modules.

Use `@waterfallsim/sdk` for controls, input, document history, EQ or a
connection to a running WaterfallSim page. It ships ES modules with
TypeScript declarations. Controls and the dot-matrix element use Lit. To host the
simulation, render a scene or add desktop windows, use the matching
`@waterfallsim/studio` package too.

## Install the local archive

Both packages are private development previews. Use Node.js 20 or newer.
Run these commands at the root of a fresh WaterfallSuite checkout.

```sh
npm ci --ignore-scripts
npm run sdk:pack
```

In your app directory, run `npm install /path/to/waterfallsim-sdk-0.1.0-dev.0.tgz`
with the path printed after `Packed`. For controls or the dot-matrix element, add `lit@^3.3.3`. For `automation`
and `script/runtime`, add `@babel/parser@^7.28.6` and `@babel/types@^7.29.20`.
The browser registry, EQ, parameters and history work without a parser.
Bundle browser apps for ES2022.

For a quick install check, save the [document history](#document-history)
example as `check.mjs` in your app and run `node check.mjs`. It prints
`Draft` without a browser. If Node reports `ERR_PACKAGE_PATH_NOT_EXPORTED`,
import a public entry such as `@waterfallsim/sdk/history`. The package has
no root entry and the import paths omit `.js`.

To try the examples from the checkout, run `npm run test:sdk` there.
Open `.cache/sdk/controls.html` and choose **Lagoon** in Gradient Press.
The gradient changes to Cobalt and Mint. The same directory contains
`notes.html` for history, `input.html` for controllers and `mixer.html`
for audio. Open `CalculatorSimulator.html` for the graphing calculator.

## Import individual parts

Every name below is relative to `@waterfallsim/sdk/`. The aggregate and
the individual part share one implementation. For example, importing
`rangeField` from `controls/range` returns the same function as `controls`.

| Main entry | Also available individually |
| --- | --- |
| `controls` | `controls/range`, `controls/select`, `controls/toggle`, `controls/color`, `controls/duration` |
| `input` | `input/gamepads`, `input/focus`, `input/names`, `input/pointer`, `input/slider` |
| `history` | `history/tree` |
| `parameters` | `parameters/dials` |
| `audio/eq` | `audio/eq/bands`, `audio/eq/graph`, `audio/eq/presets`, `audio/eq/plot`, `audio/eq/mastering-path`, `audio/eq/moving-path` |
| `audio/nodes` | `audio/decibels`, `audio/envelope`, `audio/spectrum`, `audio/stereo-stats` |
| `audio/mastering` | `audio/fourier`, `audio/mastering-worklet`, `audio/module` |
| `audio/render` | Track offline processor completion and reject incomplete renders before delivering audio |
| `audio/kernel` | Prepare and share a required Wasm program with AudioWorklets. Subscribe to failure reports and handle a rejected load explicitly. |
| `audio/eq-match` | Average a playing channel, compare two averages and fit EQ bands |
| `audio/eq-collision` | Regions where two playing channels hide each other |
| `audio/section-fit` | Filter sections of a band that glide over its whole range of gains |
| `audio/dynamic-eq` | Bands whose gain follows their own level, and their processor |
| `audio/spectral-eq` | Bands that move only the frequencies over a threshold, and their processor |
| `presets` | Named snapshots, JSON storage and change notifications |
| `search` | Studio catalog search, diacritic folding and exact hashtag matches |
| `dom` | Single module |
| `sweep` | A/B playback, loop ranges and timing |
| `geometry` | 3D vectors, angles and path length |
| `script` | Public connection to WaterfallSim |
| `dot-matrix` | `dot-matrix/frame`, `dot-matrix/controls` |
| `automation` | `script/runtime`, `webmcp` |

## WaterfallScript and WebMCP

A command couples its description and argument schema to a domain operation.
The same handler serves an application call, a browser tool and a bounded
WaterfallScript function. Creating a catalog has no page or device side effects.

```ts
import { appAutomation, command, offerPage, scriptPanel } from '@waterfallsim/sdk/automation'

let gain = 0
const desk = appAutomation({
  prefix: 'monitor',
  commands: [
    command('level', 'Read gain', 'Read gain in dB.', {}, [], () => gain, { readOnly: true }),
    command('adjust', 'Set gain', 'Set gain in dB.',
      { db: { type: 'number', minimum: -12, maximum: 12 } }, ['db'],
      args => { gain = Number(args.db); return gain }),
  ],
})
const revoke = offerPage(desk)
document.querySelector('main')!.append(scriptPanel(desk, 'level()'))
desk.run('let original = level(); adjust({db: original - 3})')
console.log(await desk.call('monitor_level')) // -3
revoke()
```

- `list()` returns detached metadata. Each tool has a title, a description,
  an object input schema, required keys and read/trust annotations. Use unique
  lower-case names. The default interpreter reserves `help` and the catalog
  always adds `<prefix>_run_script`.
- `call(name, args, signal)` returns a promise for a result or `{error}`.
  Incoming values are checked before dispatch. The validator supports JSON
  primitives, finite numbers and integers, enums, min/max bounds, strings
  with length bounds, dense arrays with size and item constraints, and nested
  records with required keys and `additionalProperties: false`. Enforce
  domain invariants in the handler. Do not depend on other schema keywords.
  Handlers must return detached, cloneable data and check the supplied
  signal before publishing asynchronous edits.
- `run(source)` returns a display string or throws a diagnostic. Variables
  belong to this desk until `reset()`. Remote script calls use a fresh
  interpreter on every request. Calls take zero arguments or one named
  record. Try `help()` and `help("adjust")`. Use `help("adjust", "db")` to
  inspect a single field, including its bounds and whether it is required.
  Submissions have an 8,192 character source limit, bounded results and
  a work budget.
- By default, do reads first and submit one direct edit as the final
  statement. It runs only after evaluation and formatting succeed. An edit
  returns `true` in this mode. Read back the state in the next submission.
  A synchronous handler must validate the entire edit before writing it.
  Set `script: false` on asynchronous handlers and page-only actions.
- For atomic batches, provide `session()` returning commands over a private
  copy plus `commit()`. Staged commands can see earlier changes in that
  submission. Only a successful write commits the copy. MapSimulator uses
  this for a single undo step. A custom `interpreter(local)` can implement
  a domain language and use `scriptCommands` to share the command bridge.
- `waterfallScript` connects trusted clients to this running app. Its
  `commands` expose unprefixed names, schemas and read-only flags. Calling
  `waterfallScript.call("level")` returns the same data as
  `call("monitor_level")` and rejects invalid requests. Create a separate
  interpreter with `waterfallScript.session()`. Its `run(source)` returns a
  promise for transcript `lines` and a detached `value` when available.
  Each submission completes in order. Clients share the live app state
  while keeping variables separate from each other and the UI.
- `close()` ends the host, aborts its registrations, clears the local
  prompt and prevents further calls from existing sessions. Call it when
  permanently disposing an embedded app. A page owner does this on exit.
- `offerPage` exposes `window.waterfallAutomation` and offers tools only in
  the top window. Call its returned disposer on teardown. An embedded desk
  can opt in with `desk.offer(abortController.signal)` and its own prefix.
  Register only once for each tool name. Browser support is optional. The
  same public calls and editor work offline without a registry.
- `registerTools` in `@waterfallsim/sdk/webmcp` works independently of the
  script host. The [ToolManager draft](https://webmachinelearning.github.io/webmcp/)
  uses `naturalLanguageProperties` with `{result}` or `{error}` replies. The
  [modelContext interface](https://developer.chrome.com/docs/ai/webmcp)
  receives the original result. Closing a host aborts its entire batch.
  Partial registration failures also revoke accepted tools.
- Use `scriptPanel` to mount a small editor or bind the opener returned by
  `scriptDialog(desk, 'level()')` to a button. Both show text output only.
  No code runs on opening a panel. Keep hardware requests, personal text,
  downloads and host handles out of a tool catalog.

## WaterfallScript

Use `@waterfallsim/sdk/script` from trusted code on a page hosting WaterfallSim. The running app owns the interpreter and simulator. The client imports only the connection helper and its types. It works without a browser agent or WebMCP.

```ts
import { connectWaterfallScript } from '@waterfallsim/sdk/script'

await customElements.whenDefined('cascade-lab')
const sim = connectWaterfallScript(document.querySelector('cascade-lab'))
const status = await sim.call('get_status')
console.log(status)
const session = sim.session()
const report = await session.run('get_status().scene')
console.log(report.value)
```

On a steady scene, the second read prints the first result’s `scene` field.
The element can appear before the simulation starts. Wait for running
water and `loading: false` from `get_status` before sending actions. To
try one push of water left of center, continue in the same module.

```ts
console.log(sim.commands.find(c => c.name === 'send_surge')?.inputSchema)
await session.run('const strength = 1.5')
const result = await session.run('send_surge({ across: -30, size: strength })')
console.log(result.value, result.lines)
```

`commands` lists argument schemas and the read-only flag. Use `call(name, options)`
for a direct operation or a large result such as scene JSON. A session runs
submissions in order, keeps variables between calls and returns transcript
lines plus a plain data value when available.

The SDK and the terminal share live settings, simulation, history and playback. Graphical panels need the terminal. A programmatic session has no window. An invalid request rejects its promise. Removing the host ends the connection. Run only trusted submissions because scripts can change the scene and saved controller assignments.

## Dot-matrix display

Use `@waterfallsim/sdk/dot-matrix/frame` in a worker or Node for an indexed frame and drawing routines. It imports no other modules. The same entry exports the `MatrixAppearance` type for storing display settings without a Lit dependency. The Lit element `wf-dot-matrix` comes from `@waterfallsim/sdk/dot-matrix`. Register it explicitly once. The same entry is available as the self-contained `DotMatrix.js` browser module from `npm run calculator`.

```ts
import { DotFrame, defineDotMatrix, schemes } from '@waterfallsim/sdk/dot-matrix'

defineDotMatrix()
const panel = document.createElement('wf-dot-matrix')
const frame = new DotFrame(192, 80)
panel.style.cssText = 'width:100%;aspect-ratio:192/80'
panel.label = 'Left channel waveform'
panel.frame = frame
panel.palette = schemes.Ice
panel.pattern = 'Contours'
panel.shape = 'hex'
panel.size = 0.88
panel.glow = 0.25
panel.buttons = [
  { side: 'left', id: 'hold', label: 'Hold waveform', face: 'Ⅱ' },
  { side: 'right', id: 'live', label: 'Resume waveform', face: '▶' },
]
let held = false
panel.addEventListener('matrix-action', event => {
  held = (event as CustomEvent<string>).detail === 'hold'
})
container.append(panel)

// Call from the host's existing visual clock.
function paint(samples: Float32Array) {
  if (held) return
  frame.clear().waveform(samples, 4)
  frame.text(3, 3, 'L 01', 3)
  panel.present()
}
```

For a plain JavaScript app, serve `DotMatrix.js` beside a page with this module script. The bundle includes Lit. For projects that already use Lit, import from the SDK to share the host's Lit instance.

```html
<script type="module">
  import { defineDotMatrix, DotFrame, schemes } from './DotMatrix.js'
  defineDotMatrix()
  const meter = document.createElement('wf-dot-matrix')
  meter.style.cssText = 'width:min(100%,640px);aspect-ratio:4'
  meter.label = 'Peak meters'
  meter.frame = new DotFrame(160, 40)
  meter.palette = schemes.Amber
  meter.buttons = [{ id: 'clear', label: 'Clear meters', face: '×' }]
  meter.frame.bars([0.25, 0.65, 0.5, 0.9, 0.25, 0.45, 0.35, 0.55, 0], [1, 2, 3, 4])
  meter.frame.text(3, 3, 'PEAK', 4)
  meter.addEventListener('matrix-action', () => {
    meter.frame.clear()
    meter.present()
  })
  document.body.append(meter)
</script>
```

Import `matrixControls` from `@waterfallsim/sdk/dot-matrix/controls` to reuse the palette, pixel, backdrop, pitch, fill, glow and scanline fields. Pass a `MatrixAppearance` and a callback that merges each partial update into the host's state. Use `schemes[state.skin]` as a base palette, `state.background` for the pattern and `state.lines` for scanlines.

The host determines the displayed width and height. Set the columns and rows on the frame. For a 4 CSS pixel pitch, divide both dimensions by four, round to integers and allocate a new frame on resize. `cellAt(clientX, clientY)` maps a pointer to a cell or returns undefined outside. Each side key takes a text or Lit template face, accessible label, ID, optional disabled and pressed states. The composed `matrix-action` event carries the ID. Style the controls with `--matrix-key`, `--matrix-label`, `--matrix-key-size`, `--matrix-inset` or the `button`, `left` and `right` shadow parts.

- `pixels` is a row-major Uint8Array. Write palette indices directly or use `dot(x,y,ink)` and `line(x0,y0,x1,y1,ink)`. Lines clip before rasterization. Use `text(x,y,label,ink,scale)` for 3 × 5 uppercase text, digits and punctuation. Each character advances four cells. A newline advances six rows. Integer scale ranges from 1 to 32. Set `palette` to packed RGB numbers, for example `[0x132027,0x426065,0xb8fc78]`. Index 0 is unlit and 1 draws the optional pattern. The included `schemes` offer five-step ramps.
- `waveform(samples,ink)` accepts normalized signed samples and retains peaks. `xy(left,right,ink)` takes paired channels. `bars(levels,ramp,gap)` takes normalized levels from 0 to 1 and a bottom-to-top list of indices. `image(imageData,ramp)` samples RGBA into an ordered luminance ramp. These methods read data supplied by the host and never open a device.
- `shape` accepts round, square, diamond, hex, bar, slot, cross or ring. `size` controls the filled fraction from 0.25 to 1. `glow` and `scanlines` range from 0 to 1. Assign a `pattern` from `backgrounds` or put an image, video or custom layer in the `background` slot. `--matrix-glass` sets the color behind the dots.
- Composite dots onto another 2D canvas with `panel.drawTo(context, x, y, width, height)`. Call `await panel.toPNG()` for a Blob of the dots over glass. Side keys, CSS scanlines and slotted media stay out of both paths.
- Assign a new `frame` for occasional changes. For a live buffer update in place, call `present()` after writing each frame. There is no internal animation loop. Frames may contain up to 1,048,576 dots with at most 4,096 per axis. The renderer simplifies very dense grids to squares to bound the canvas size.

## Controls

Install Lit 3.3.3 or a compatible newer 3.x release alongside the archive.
The controls return Lit templates. Your host owns rendering, events and state.

```ts
import { render } from 'lit'
import { rangeField } from '@waterfallsim/sdk/controls'

const target = document.querySelector('main')!
function draw(value: number) {
  render(rangeField({
    label: 'Angle', min: 0, max: 360, step: 1, unit: '°',
    tip: 'Degrees clockwise', value, change: draw,
  }), target)
}
draw(90)
```

Use `rangeInput` for a custom label, `indexedSelect` for numbered choices,
`selectField` for custom options, `durationInput` for seconds and
`toggleButton` for a pressed state. The optional peer Lit is required for
this entry. Importing the templates registers no elements or shortcuts.

## DOM lookup

Use `requiredElements` from `@waterfallsim/sdk/dom` in plain DOM or Lit
projects. `const find = requiredElements(document)` binds the search root.
`find<HTMLTextAreaElement>('#editor')` returns the element or throws with the
missing selector. You can pass a shadow root or component instead of the document.

## Parameters

Declare a dial once for the UI, initial value and bounds check. The host
decides where to store the result. `readDialPatch` checks all supplied
values before returning a partial update. It preserves values between
slider steps and rejects unknown keys, non-finite numbers and out-of-range
values. Use `extendDials` to add controls to a bank.

```ts
import { defineDials, dialOptions, readDialPatch } from '@waterfallsim/sdk/parameters'

const bank = defineDials({ angle: [90, 'Angle', 0, 360, 1, '°', 'Degrees clockwise'] })
let state = bank.defaults
const field = dialOptions(bank, 'angle', state.angle, angle => {
  state = { ...state, ...readDialPatch(bank, { angle }) }
})
// Pass field to rangeField or rangeInput. Recompute it when state changes.
```

## Document history

Use one history per document. Supply immutable values. Each group of
consecutive edits with the same key forms one step. Commit at the end of
a gesture. Editing after undo replaces the remaining redo path.

```js
import { DocumentHistory } from '@waterfallsim/sdk/history'

const note = new DocumentHistory('')
note.edit('D', 'typing')
note.edit('Draft', 'typing')
note.commit()
note.undo()
const saved = JSON.stringify(note.snapshot())
const reopened = DocumentHistory.restore(JSON.parse(saved), value => {
  if (typeof value !== 'string') throw Error('Invalid text')
  return value
})
reopened.redo()
console.log(reopened.value) // Draft
```

The host owns persistence and should use JSON-safe values for JSON files.
A snapshot retains the entire history. Restoration checks every revision,
including the redo path, before returning a replacement document.

## Controller input

```ts
import { GamepadSampler, type PadSnapshot } from '@waterfallsim/sdk/input'

const sampler = new GamepadSampler()
function update(pads: readonly (PadSnapshot | null)[]) {
  const frame = sampler.sample(pads, { deadZone: 0.16 })
  return {
    horizontal: (frame.levels.get('pad:a0+') ?? 0) - (frame.levels.get('pad:a0-') ?? 0),
    pressure: frame.levels.get('pad:b0') ?? 0,
    released: frame.released,
  }
}
```

Call `update` with the result of `navigator.getGamepads()` or your own snapshots.
A source held when connecting must return to neutral before dispatch. Show
`sampler.physical` for feedback, including blocked controls. Pass `preview: true`
to sample without dispatch. Use `rearm()` when changing targets. On blur,
stop polling and clear held actions using the IDs returned by `reset()`.
`dispose()` permanently ends sampling. The host chooses when to poll and
how to handle unavailable hardware.

For keyboard input, `focusedKey` respects a child that has already handled a
press and still delivers key releases. `keySource` and `sourceLabel` map
keys and controller IDs to the studio's common input names.

## Standard output EQ

Audio-only hosts do not need Lit. Presets and curves work without a DOM or
an audio device. Use a host-owned Web Audio context to process sound.

```ts
import { createEqualizer, eqPresets, readEQSetup, writeEQSetup } from '@waterfallsim/sdk/audio/eq'

const wide = eqPresets('audio').find(p => p.name === 'Wide banks')!
const saved = JSON.stringify(writeEQSetup({ ...wide.patch, audioEqLowCut: 80, audioEqTrim: -4.5 }))

function insert(source: AudioNode, destination: AudioNode, json: string) {
  const settings = readEQSetup(JSON.parse(json))
  const eq = createEqualizer(source.context, 'audio')
  eq.update(settings)
  source.connect(eq.input)
  eq.output.connect(destination)
  return () => {
    source.disconnect(eq.input)
    eq.disconnect()
  }
}
```

Supply nodes on the same context. Keep one instance per track. Use
`eq.update(next)` for later edits. The host controls playback and the
destination. The setup contains both curves, disabled bands, blend and
bypass. It excludes rack routing, monitoring and solo. Pass a complete
schema 1 setup of kind `waterfall.eq` to `readEQSetup`. New setups save all
91 settings, including the mastering engine and oversampling. The reader
also accepts a complete original 89-field setup and selects Classic with
oversampling off. Both new choices require integer values. Invalid values
throw before any update. This format is distinct from a saved scene.

## Plot an EQ response

```ts
import { eqCurve, eqPresets, plotCurve, plotFrequencies } from '@waterfallsim/sdk/audio/eq'

const settings = eqPresets('audio').find(p => p.name === 'Wide banks')!.patch
const db = eqCurve('audio', settings, plotFrequencies, 48000, 1)
const d = plotCurve(db)
```

Use `d` on an SVG path in a `0 0 100 100` viewBox. Supply the actual sample
rate. Lane 0 shows the stereo, mid or left response. Lane 1 shows side or
right in split modes. The plot covers 20 Hz to 20 kHz and clamps the display
to ±18 dB. Plotting requires no audio device.

## Shared audio nodes

Use `@waterfallsim/sdk/audio/nodes` for the Web Audio helpers used by
the studio mixer and EQ. `audioNodes(context)` creates a set of factories
bound to a host context. `hold` and `fadeOut` schedule parameter changes.
The host owns its context, connections and transport.

## A/B playback in a headless program

The clock and its range validation are available independently of the Studio desktop.
The Studio entry `@waterfallsim/studio/scene/sweep` re-exports the same class for existing hosts.

```ts
import { SweepClock, fullSweep, mirrorSweep, validSweep } from '@waterfallsim/sdk/sweep'

const sweep = { ...fullSweep, from: 200, to: 800, delay: 0.25 }
if (!validSweep(sweep)) throw Error('Invalid selection')
const transport = new SweepClock(sweep, 4, 0.2)
const half = transport.advance(2) // 0.5
transport.retime(6)
const reverse = mirrorSweep(sweep)
```

Range stops are integer thousandths. Positions run from 0 to 1. Pass time, delay and
the elapsed amount passed to `advance` are seconds. Supply a positive pass time.
A caller owns scheduling, pausing and applying the returned position. Use
`sweepPatterns` to populate the five playback choices. Trimming, mirroring and
retiming work without an audio device, renderer or animation clock.

For hand movement use `glideStep(position, velocity, target, dt, glideMs)` from
`@waterfallsim/sdk/sweep`. Pass the returned position and velocity to the next frame.
`dt` is elapsed time in seconds. From rest the default 110 ms reaches 95% of the
target step. Zero glide snaps to the target. Stop requesting frames at `settled`.

## Measuring a 3D path

```ts
import { angle3, measureCurve } from '@waterfallsim/sdk/geometry'

const corner = angle3([1,0,0], [0,0,0], [0,1,0]) // 90 degrees
const quarter = measureCurve(t => [Math.cos(t * Math.PI / 2), Math.sin(t * Math.PI / 2), 0])
```

The middle point is the vertex. An arm shorter than 1e−12 gives a null angle.
`measureCurve` samples a callback over [0,1] with 512 segments by default. Supply
an even resolution from 2 through 65,536. It reports `chord`, `length`, `segments`
and `change` from halving the resolution. This last quantity is a convergence check.
Also exported are the XYZ tuple and distance, norm, dot, cross, scale and subtract.

`sightLine(a,b)` returns the 3D chord, midpoint, horizontal run, rise, grade in
percent and angles in degrees. `threePointArc(a,b,c)` reports the angle at b,
triangle area and perimeter. Its `circle` includes the arc from a through b to c
in radians. The circle is null if the points repeat or are nearly collinear.
`polygon3(vertices)` sums the signed projected area vector and the unsigned
areas of a triangle fan from the first point.

`colorPicker({label,value,colors}, change)` from `@waterfallsim/sdk/controls`
combines a named palette and a native custom color input. Supply an object
mapping names to six-digit RGB hex strings, including the leading #. The
callback receives the chosen hex string. Style the group with `.color-picker`,
`.swatch` and `.custom-color`.

## Manage named presets

```ts
import { storedPresets, watchPresets } from '@waterfallsim/sdk/presets'

const key = 'example.zoom.v1'
const bank = storedPresets({
  key, factory: () => [{ name: 'Default' }],
  decode(data) {
    if (typeof data !== 'number' || !Number.isFinite(data)) throw Error('Invalid zoom')
    return data
  },
})
const stop = watchPresets(key, () => console.log(bank.list()))
bank.save('Near', 2)
bank.save('Near', 3, 'Near') // explicit replacement
bank.rename('Near', 'Closer')
bank.remove('Closer')
stop()
```

Provide a storage getter to use another key-value store. Each edit reads the current file
and checks it before writing. Reads and writes can throw. Keep the built-in choices
usable when browser storage is blocked. Supply a PresetPort to PresetLibrary for a
custom format. Waterfall's AppPresetLibrary uses that adapter to keep the original
file formats, validation and folder links. See Studio's ui/preset-editor for the shared
Save, Rename, Update and Delete controls.

Licensed under AGPL-3.0-only. See LICENSE in this archive.
