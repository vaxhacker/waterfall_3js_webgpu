# WaterfallSim SDK

Local development preview for ES module projects. The main entries and their
smaller parts ship as JavaScript with declarations. Only the controls use Lit. The EQ uses
the public audio nodes and mastering modules internally. Larger systems, including the
scene runtime and render passes, live in the optional Studio package.
This package is private. Install the archive built by `npm run sdk:pack` in the
WaterfallSim checkout. The command prints its path. Install from your app
with `npm install /path/to/waterfallsim-sdk-0.1.0-dev.0.tgz`. Add `lit@^3.3.3`
if you use the controls. Add `@babel/parser@^7.28.6` and `@babel/types@^7.29.20`
for `automation` and `script/runtime`. The browser registry, EQ, parameters
and history work without a parser. Bundle the app with an ES2022-compatible bundler.

## Import individual parts

Every name below is relative to `@waterfallsim/sdk/`. The aggregate and
the individual part share one implementation. For example, importing
`rangeField` from `controls/range` returns the same function as `controls`.

| Main entry | Also available individually |
| --- | --- |
| `controls` | `controls/range`, `controls/select`, `controls/toggle`, `controls/duration` |
| `input` | `input/gamepads`, `input/focus`, `input/names` |
| `history` | `history/tree` |
| `parameters` | `parameters/dials` |
| `audio/eq` | `audio/eq/bands`, `audio/eq/graph`, `audio/eq/presets`, `audio/eq/plot`, `audio/eq/mastering-path` |
| `audio/nodes` | `audio/decibels`, `audio/envelope`, `audio/spectrum`, `audio/stereo-stats` |
| `audio/mastering` | `audio/fourier`, `audio/mastering-worklet`, `audio/module` |
| `dom` | Single module |
| `script` | Public connection to WaterfallSim |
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
console.log(sim.commands.find(c => c.name === 'send_surge')?.inputSchema)

const session = sim.session()
await session.run('const strength = 1.5')
const result = await session.run('send_surge({ across: -30, size: strength })')
console.log(result.value, result.lines)
```

Wait for the scene to finish loading before sending actions. `commands` describes the operations on this instance, including argument schemas and the read-only flag. `call(name, options)` invokes a published operation directly, for example `await sim.call('tap_pool', { x: 0, z: 3 })`. Use this path for large results such as scene JSON. `session().run(source)` runs WaterfallScript in its own environment and returns transcript text and a plain data value when available. Reuse a session to keep variables. Submissions in a session run in order.

The SDK and the terminal share live settings, simulation, history and playback. Graphical panels need the terminal. A programmatic session has no window. An invalid request rejects its promise. Removing the host ends the connection. Run only trusted submissions because scripts can change the scene and saved controller assignments.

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

```ts
import { DocumentHistory } from '@waterfallsim/sdk/history'

const note = new DocumentHistory<string>('')
note.edit('D', 'typing')
note.edit('Draft', 'typing')
note.commit()
note.undo()
const saved = JSON.stringify(note.snapshot())
const reopened = DocumentHistory.restore(JSON.parse(saved), value => {
  if (typeof value !== 'string') throw Error('Invalid text')
  return value
})
reopened.redo() // reopened.value is 'Draft'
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

Licensed under AGPL-3.0-only. See LICENSE in this archive.

## Shared audio nodes

Use `@waterfallsim/sdk/audio/nodes` for the Web Audio helpers used by
the studio mixer and EQ. `audioNodes(context)` creates a set of factories
bound to a host context. `hold` and `fadeOut` schedule parameter changes.
The host owns its context, connections and transport.
