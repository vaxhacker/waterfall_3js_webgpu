# Octopus mixer gallery

[Play the Kick and Rain patch](OCTOPUS-SC.md#mix-envelopes). These are captures of the running Octopus component in muted Chrome. The test uses a controlled Rain input and Wind reading with the real drum pattern, mixer and destination calculations. The figures illustrate the controls. They are independent of any live microphone, weather or speaker output.

## Start with a source

| New mixer at 880 px | At 320 px |
| --- | --- |
| ![An empty mixer with five shortcuts and one example](panels/octopus-mix/empty-880.jpg) | ![Source shortcuts in the narrow layout](panels/octopus-mix/empty-320.jpg) |
| ![Kick and Rain mixed and sent to Mist and Spray](panels/octopus-mix/mix-880.jpg) | ![The two sources, combined trace and both endpoint pairs on a phone](panels/octopus-mix/mix-320.jpg) |
| ![Pick a third source from the shared sensor banks or internal controls](panels/octopus-mix/sources-880.jpg) | ![The sensor banks wrap above the trace](panels/octopus-mix/sources-320.jpg) |
| ![Shape the attack and release of Kick while the scope is paused](panels/octopus-mix/shape-880.jpg) | ![Attack and release fields stay together at phone width](panels/octopus-mix/shape-320.jpg) |

## Listen to one part of a patch

Solo isolates the Kick. The other traces remain visible so you can compare their timing with the pulse.

![Kick soloed while the other source strips dim](panels/octopus-mix/solo-880.jpg)

Multiply only passes movement when the contributing signals overlap. A nearly flat result can be correct when two drum patterns alternate.

![Multiply with Kick, Rain and Snare](panels/octopus-mix/multiply-880.jpg)

## Apply it to a sound

Use the same control search as manual routing. Both Tekher and Synth expose FM parameters. Choosing a destination leaves the sound engine and its oscillator timing in charge of synthesis.

![Control picker offering FM depth, FM attack, Crosswind and Flow rate](panels/octopus-mix/choose-880.jpg)

| At 880 px | At 320 px |
| --- | --- |
| ![Three signals feed Mist, Spray and Tekher FM depth](panels/octopus-mix/fm-880.jpg) | ![Three source rows and three destinations at phone width](panels/octopus-mix/fm-320.jpg) |
| ![All eight controls including Synth FM attack](panels/octopus-mix/eight-880.jpg) | ![The eight rows in one narrow column](panels/octopus-mix/eight-320.jpg) |

## Change just one destination

Choose Stairs to move in equal intervals. Reverse swaps the two endpoints.

![Mist reversed and stepped while Spray remains linear](panels/octopus-mix/steps-880.jpg)

The separate SC socket on Mist uses the same sidechain controls as Sens0R. Its wind reading affects only that control.

![Wind on the Mist row with the shared sidechain editor open](panels/octopus-mix/driver-880.jpg)

Bypass leaves the three source readings visible. Direct routes still operate when Octopus releases its destinations.

![Bypass with the independent Wind connection still active](panels/octopus-mix/bypass-880.jpg)

## Manual input

The [original manual view at 880 px](panels/octopus-sc/start-880.jpg) and [320 px](panels/octopus-sc/start-320.jpg) is available under Manual routing. Saved single-input patches still open there.

## Reuse the controls

Each element uses Lit properties for input. Listen on the element for its local events. The host owns edits, undo and scene selection. Mount a new instance for a new scene visit so an old numeric draft cannot follow the user into a different patch.

| Custom element | Inputs | Output |
| --- | --- | --- |
| [signal-scope](../../packages/waterfall-core/src/ui/signal-scope.ts) | A sample with time in seconds and normalized values, a color for each trace, a stable identity, optional small and paused flags | A four-second trace. The last value is the foreground. Change identity on reconnection. |
| [mix-source](../../packages/waterfall-core/src/ui/mix-source.ts) | One source, label, letter, color, sampled value, time, solo, paused and choosing | `source-edit` with a replacement source, `solo-source`, `replace-source` and `remove-source` |
| [signal-mixer](../../packages/waterfall-core/src/ui/signal-mixer.ts) | A SignalMix, a MixReading, optional input mode and device identity | `mix-edit` with the complete next mix. No destination knowledge. |
| [modulation-destination](../../packages/waterfall-core/src/ui/modulation-destination.ts) | MacroTarget, label, current value and optional driver name, notice and expanded state | `target-edit` with a replacement or null, `toggle-driver` and a default slot for a custom editor |
| [route-sources](../../packages/waterfall-core/src/ui/route-sources.ts) | Existing Sens0R lane picker with `pickOnly` for explicit selection | `lane-change` only when a reading is chosen |

For example, another Lit panel can visualize a detector and its follower with just the scope.

```ts
import './signal-scope'

// In render(), seconds comes from the transport. Levels are in [0, 1].
return html`<signal-scope .identity=${this.device}
  .sample=${{ time: seconds, values: [raw, envelope] }}
  .colors=${['#ffbc6b', '#6bdfc1']}></signal-scope>`
```

The [scene adapter](../../packages/waterfall-core/src/ui/octopus-mix.ts) owns Octopus-specific suggestions and assignment limits. The [signal math](../../packages/waterfall-core/src/sim/signal-mix.ts) has no DOM dependency. The same transport sample supplies the scope and the destination evaluator. The display never polls an audio input or advances its own oscillator.
