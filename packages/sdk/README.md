# WaterfallSim SDK

Local development preview for ES module projects. The main entries and their
smaller parts ship as JavaScript with declarations. Only the controls use Lit. The EQ uses
the public audio nodes and mastering modules internally. Larger systems, including the
scene runtime and render passes, live in the optional Studio package.
This package is private. Install the archive built by `npm run sdk:pack` in the
WaterfallSim checkout. The command prints its path. Install from your app
with `npm install /path/to/waterfallsim-sdk-0.1.0-dev.0.tgz`. Add `lit@^3.3.3`
if you use the controls. Bundle the app with an ES2022-compatible bundler.

## Import individual parts

Every name below is relative to `@waterfallsim/sdk/`. The aggregate and
the individual part share one implementation. For example, importing
`rangeField` from `controls/range` returns the same function as `controls`.

| Main entry | Also available individually |
| --- | --- |
| `controls` | `controls/range`, `controls/select`, `controls/toggle`, `controls/color`, `controls/duration` |
| `input` | `input/gamepads`, `input/focus`, `input/names` |
| `history` | `history/tree` |
| `parameters` | `parameters/dials` |
| `audio/eq` | `audio/eq/bands`, `audio/eq/graph`, `audio/eq/presets`, `audio/eq/plot`, `audio/eq/mastering-path` |
| `audio/nodes` | `audio/decibels`, `audio/envelope`, `audio/spectrum`, `audio/stereo-stats` |
| `audio/mastering` | `audio/fourier`, `audio/mastering-worklet`, `audio/module` |
| `presets` | Named snapshots, JSON storage and change notifications |
| `search` | Studio catalog search, diacritic folding and exact hashtag matches |
| `dom` | Single module |
| `sweep` | A/B playback, loop ranges and timing |
| `geometry` | 3D vectors, angles and path length |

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
