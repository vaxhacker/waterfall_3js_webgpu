# WaterfallSim SDK

Local development preview. Use the original WaterfallSim controls and audio
processor from a separate ES module project. The two entry points are independent.
This package is private. Install the archive built by `npm run sdk:pack` in the
WaterfallSim checkout. The command prints its path.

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
schema 1 setup of kind `waterfall.eq` to `readEQSetup`. Invalid values
throw before any update. This format is distinct from a saved scene.

Licensed under AGPL-3.0-only. See LICENSE in this archive.
