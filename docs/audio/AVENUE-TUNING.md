# Waterfall Avenue tuning

A program describes dial positions. A tuning describes how those dials behave.
The DSP Lab editor works on an isolated insert. A saved tuning is independent
of program names, song files, strip automation and the running audio graph.

## Reuse a calibration

The processor accepts sparse edits. Unspecified values use the stock profile.
Build the snapshot once per configuration and reuse it. Each kernel owns its
filter histories, detector and meter state.

```ts
import { avenueTuning } from '@waterfallsim/studio/scene/avenue-tuning'
import { avenueKernel } from '@waterfallsim/studio/scene/avenue-kernel'
import { avenueProgram } from '@waterfallsim/studio/scene/avenue'
import { tunedAvenueInsert } from '@waterfallsim/studio/scene/avenue-insert'

const profile = avenueTuning.create({
  rounded: { lowScale: 0.92 },
  original: { kneeDb: 8 },
  originalTimes: { attack3Us: 3000, release3Ms: 180 },
})
const file = avenueTuning.write(profile)
const recovered = avenueTuning.read(file)
const patch = { ...avenueProgram('Cobalt lacquer'), power: 1, rounded: 1 }
const offline = avenueKernel(48000, patch, { tuning: recovered })
const mount = tunedAvenueInsert(recovered)
```

For a Web Audio host, call `mount(destination)`, call `update(patch, true)`
on the returned insert, await its `ready` promise and check `processing`.
Call `close()` when finished. Reuse the same mount function across strips
with the same calibration. Each custom factory has its own worklet registration.
Changing tuning requires a fresh processor. Ordinary dial edits still use
`update`. The offline trial options remain separate.

## Reuse one section in another device

```ts
import { defineTuning } from '@waterfallsim/studio/scene/dsp-tuning'
import { avenueTuning } from '@waterfallsim/studio/scene/avenue-tuning'
import { dialOptions } from '@waterfallsim/sdk/parameters'

const eq = defineTuning('my-eq', 1, { voice: avenueTuning.groups.rounded })
const selected = eq.create({ voice: { pivotDb: 2.8 } })
const field = dialOptions(eq.banks.voice, 'pivotDb', selected.voice.pivotDb, console.log)
```

The new device decides which numbers to use. For example, `selected.voice.bellQ`
is the base Q of a blunt bell. To transfer an existing section, pass
`{ voice: recovered.rounded }` to `eq.create`. The complete file stays specific
to its processor and schema version. Change the version if a key, unit or
meaning changes. Keep stock values and the version together in source control.

Import `@waterfallsim/studio/ui/dsp-tuning` to register both Lit elements.
Pass the schema and complete immutable snapshot as properties. The owner
stores the next snapshot and supplies it on the next render.

```ts
html`<dsp-tuning-editor .schema=${eq} .values=${this.values}
  @tuning-change=${(event: CustomEvent<typeof eq.defaults>) => {
    this.values = event.detail
  }}></dsp-tuning-editor>`
```

For a single field, use `<dsp-parameter>` with `.parameter` set to a descriptor
such as `eq.groups.voice.parameters.pivotDb` and `.value` set to a number.
Listen on that element for `value-change`. Its detail is the new number.
Slider steps guide pointer and keyboard edits. Numeric entry and JSON preserve
values between steps. Imports are atomic and require every setting.

## What the groups affect

| Group | Effect |
| --- | --- |
| Rounded Tone | Small-gain focus, bell spacing, shelf placement and finite bandwidth. Select Rounded Tone to hear these settings. |
| Classic Tone | Three bell widths and shelf damping. The shelf solo filters also use those widths. |
| Filters | High and low pass resonance, presence width and sidechain bell width. |
| Original, Modern, Limit | Knee centre and width, gain reduction slope, lift, saturation and response to the ratio dial. |
| Recovery for each type | Six independent attack times in microseconds and six release times in milliseconds. Times are exponential time constants. A measured halfway point also depends on peak hold and the input. |
| Tape EQ | IEC and NAB time constants and the low frequency floor. Flat tape bypasses these filters. |
| Timing | Peak hold, parameter smoothing, engine and mono fades, quadrature frequency anchor. |
| Meters | Needle, peak, correlation and reduction time constants. The audio samples remain unchanged. |

Intensity is `(ratio − start) / (100 − start)`. The threshold moves by
`travelDb × (1 − intensity)`. Slope and lift scale by intensity raised to their
respective exponents. A nonzero reduction cap scales linearly with intensity.
At stock settings travel and cap are disabled and both exponents are one.

Use a fresh measurement after changing a value. Meter-only or transition
settings can leave a steady-state spectrum unchanged. The lab labels each
measurement with the setup and edit in effect when it ran. Routing, frequency
selectors, oversampling, filter stability limits, latency and the all-pass
pole ratios stay in the processor.
