# WaterfallSim SDK

Use `@waterfallsim/sdk` for controls, input, document history, EQ or a
connection to a running WaterfallSim page. It ships ES modules with
TypeScript declarations. Only the controls require Lit. To host the
simulation, render a scene or add desktop windows, use the matching
`@waterfallsim/studio` package too.

## Install the local archive

Both packages are private development previews. Use Node.js 20 or newer.
Run these commands at the root of a fresh WaterfallSim checkout.

```sh
npm ci --ignore-scripts
npm run sdk:pack
```

In your app directory, run `npm install /path/to/waterfallsim-sdk-0.1.0-dev.0.tgz`
with the path printed after `Packed`. For controls, also run
`npm install "lit@^3.3.3"`. Bundle browser apps for ES2022.

For a quick install check, save the [document history](#document-history)
example as `check.mjs` in your app and run `node check.mjs`. It prints
`Draft` without a browser. If Node reports `ERR_PACKAGE_PATH_NOT_EXPORTED`,
import a public entry such as `@waterfallsim/sdk/history`. The package has
no root entry and the import paths omit `.js`.

To try the examples from the checkout, run `npm run test:sdk` there.
Open `.cache/sdk/controls.html` and choose **Lagoon** in Gradient Press.
The gradient changes to Cobalt and Mint. The same directory contains
`notes.html` for history, `input.html` for controllers and `mixer.html`
for audio.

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

Licensed under AGPL-3.0-only. See LICENSE in this archive.
