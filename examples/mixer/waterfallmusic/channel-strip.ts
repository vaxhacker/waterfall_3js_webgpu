import { rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { css, html, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { live } from 'lit/directives/live.js'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/channel-controls'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import type { MusicNoteMeter } from '@waterfallmusic/sdk/note-meter'
import '@waterfallmusic/sdk/note-meter'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { midiDials, type MidiDial } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import mixerStyles from './midi-mixer.css'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const reading = (n: number, k: MidiDial) =>
  k === 'pan' ? (n === 64 ? 'C' : n < 64 ? 'L' + digits(64 - n) : 'R' + digits(n - 64)) : digits(n, 3)
const short: Partial<Record<MidiDial, string>> = { program: 'PGM', expression: 'EXP', pan: 'PAN' }

// A grab and a partial wheel step belong to one physical dial. In
// particular, a removed channel may lose capture at the document.
const rotations = new WeakMap<HTMLInputElement, RotaryDrag>()
function rotation(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  let dial = rotations.get(input)
  if (!dial) {
    dial = new RotaryDrag()
    rotations.set(input, dial)
  }
  return dial
}
function lift(event: PointerEvent) {
  const dial = rotations.get(event.currentTarget as HTMLInputElement)
  if (event.type === 'pointerup') dial?.move(event)
  dial?.end(event)
}
export function endChannelKnobs(root: ParentNode) {
  for (const input of root.querySelectorAll<HTMLInputElement>('.knob input')) {
    rotations.get(input)?.end()
    rotations.delete(input)
  }
}

/** One rotary control of a MIDI channel. Both strips of a channel draw this. */
export function channelKnob(
  k: MidiDial,
  options: { label: string; value: number; change: (value: number) => void },
) {
  const { label, value, change } = options
  const [title, cc, reset] = midiDials[k]
  const formatted = reading(value, k)
  return html`<label class="knob" data-control=${k} title=${title + ' · ' + (cc === null ? 'Program change' : 'CC ' + cc) + ' · Double-click to reset'}>
    <i style=${'--turn:' + (value - 64) * 2.1 + 'deg'}></i>
    <input type="range" @keydown=${cc === null ? nothing : rangeKey} data-knob-center=${k === 'pan' ? 64 : nothing} min="0" max="127" step="1" aria-label=${label}
      aria-valuetext=${formatted} .value=${live(String(value))}
      @pointerdown=${(e: PointerEvent) => rotation(e).start(e, value)}
      @pointermove=${(e: PointerEvent) => rotations.get(e.currentTarget as HTMLInputElement)?.move(e)}
      @pointerup=${lift} @pointercancel=${lift} @lostpointercapture=${lift}
      @wheel=${(e: WheelEvent) => rotation(e).wheel(e)}
      @dblclick=${() => change(reset)}
      @input=${(e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber)}>
    <span>${short[k] ?? title}<b>${formatted}</b></span>
  </label>`
}

/** The strip of one MIDI track, lying down on top of its devices. It edits
 * the same channel as the upright strip in the mixer. */
export class MusicChannelStrip extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    project: { attribute: false },
    transport: { attribute: false },
    channel: { type: Number },
    fallback: {},
    program: { type: Boolean },
    input: { attribute: false },
  }
  declare project: MusicProject
  declare transport?: MusicTransport | undefined
  declare channel: number
  declare program: boolean
  /** The name to show until the user types one. */
  declare fallback?: string | undefined
  /** Adds the notes of a MIDI port to the input meter. It opens no port itself. */
  declare input?: MidiInputs | undefined
  private levels?: MidiLevels
  private readonly inputMeter = createRef<MusicNoteMeter>()
  private readonly outputMeter = createRef<MusicNoteMeter>()
  private unsubscribe: (() => void) | undefined

  constructor() {
    super()
    new VisibleMeter(this, 40, () => !!this.levels, this.meter, undefined, sampleTogether)
  }

  private watch() {
    this.unsubscribe?.()
    if (!this.sequence || !this.isConnected) return
    this.levels = new MidiLevels(this.sequence)
    this.unsubscribe = this.input?.monitor(this.levels.observe)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch()
  }
  override disconnectedCallback() {
    this.unsubscribe?.()
    endChannelKnobs(this.renderRoot)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('channel') || changed.has('project')) endChannelKnobs(this.renderRoot)
    if (changed.has('project')) this.sequence = this.project.sequence
    super.willUpdate(changed)
    if (changed.has('project') || changed.has('input')) this.watch()
  }
  private readonly meter = () => {
    if (!this.levels) return
    const { input, output } = this.levels.read(this.transport?.elapsed)[this.channel - 1]!
    const before = this.inputMeter.value
    const after = this.outputMeter.value
    if (before && before.value !== input) before.value = input
    if (after && after.value !== output) after.value = output
  }

  protected override render() {
    const { sequence, channel: n } = this
    const part = sequence.channel(n)
    const label = sequence.channelLabel(n)
    const dial = (key: MidiDial, value: number) => {
      sequence.setChannel(n, { [key]: value })
      // A held control may have masked a repeated native edit.
      this.requestUpdate()
    }
    const knob = (k: MidiDial) =>
      channelKnob(k, {
        label: label + ' ' + midiDials[k][0].toLowerCase(),
        value: part[k],
        change: value => dial(k, value),
      })
    return html`<section role="group" aria-label=${label + ' strip'}>
      <div class="who">
        <b class="lcd">${digits(n)}</b>
        <mixer-channel-name kind="Strip" .channel=${n} .value=${sequence.channelName(n)} .fallback=${this.fallback}
          @channel-name-change=${(e: CustomEvent<ChannelRename>) => {
            e.stopPropagation()
            sequence.renameChannel(n, e.detail.name)
          }}></mixer-channel-name>
        <div class="switches">${(['mute', 'solo'] as const).map(key =>
          toggleButton(
            { text: key === 'mute' ? 'M' : 'S', label: label + ' ' + key, pressed: part[key] },
            () => sequence.setChannel(n, { [key]: !part[key] }),
          ),
        )}</div>
      </div>
      <label class="volume">VOL${rangeInput({
        response: 'fader',
        label: label + ' volume',
        value: part.volume,
        min: 0,
        max: 127,
        step: 1,
        unit: '',
        tip: 'Volume · CC 7',
        change: volume => dial('volume', volume),
      })}<b>${digits(part.volume, 3)}</b></label>
      <div class="knobs">${knob('pan')}${this.program ? knob('program') : nothing}${knob('expression')}</div>
      <div class="levels">
        <span aria-hidden="true">IN</span><music-note-meter ${ref(this.inputMeter)} .label=${label + ' notes in'} .tone=${'in'}></music-note-meter>
        <span aria-hidden="true">OUT</span><music-note-meter ${ref(this.outputMeter)} .label=${label + ' notes out'} .tone=${'out'}></music-note-meter>
      </div>
    </section>`
  }

  static override styles = [
    mixerStyles,
    css`
      section {
        display: grid;
        grid-template-columns: minmax(150px, 1.2fr) minmax(120px, 1.4fr) auto minmax(120px, 1fr);
        gap: 6px 16px;
        align-items: center;
        padding: 6px 10px;
        background: linear-gradient(#474d53, var(--case));
        border: 1px solid #0b0d0e;
        border-radius: 5px;
        box-shadow: inset 0 1px #ffffff26;
        color: #cdd3d6;
        font: 600 11px / 1 monospace;
      }
      .who,
      .volume {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .lcd {
        padding: 6px;
        font-size: 15px;
        color: var(--lcd-ink);
        background: var(--lcd);
        border-radius: 3px;
        box-shadow: inset 0 1px 3px #0007;
      }
      mixer-channel-name {
        flex: 1;
      }
      .switches {
        flex: none;
      }
      .switches button {
        width: 30px;
        min-height: 26px;
      }
      .volume input {
        --thumb: 15px;
        flex: 1;
        min-width: 0;
        height: 26px;
        margin: 0;
        appearance: none;
        cursor: pointer;
        touch-action: pan-y;
        background: linear-gradient(#0b0d0e, #0b0d0e) center / 100% 4px no-repeat;
      }
      .volume input::-webkit-slider-thumb {
        appearance: none;
        width: var(--thumb);
        height: 25px;
        border: 1px solid #0b0d0e;
        border-radius: 3px;
        background:
          linear-gradient(#16211c, #16211c) center / 2px 100% no-repeat,
          var(--key);
        box-shadow: 0 2px 3px #000b;
      }
      .volume input::-moz-range-thumb {
        box-sizing: border-box;
        width: var(--thumb);
        height: 25px;
        border: 1px solid #0b0d0e;
        border-radius: 3px;
        background:
          linear-gradient(#16211c, #16211c) center / 2px 100% no-repeat,
          var(--key);
        box-shadow: 0 2px 3px #000b;
      }
      .volume b {
        color: #f7fafc;
      }
      .knobs {
        display: flex;
        gap: 14px;
      }
      .knob {
        gap: 6px;
        min-width: 70px;
      }
      .levels {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 4px 8px;
        align-items: center;
        font-size: 10px;
      }
      @container (width < 760px) {
        section {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }
        .knobs {
          justify-content: space-between;
        }
      }
      @container (width < 470px) {
        section {
          grid-template-columns: minmax(0, 1fr);
          padding: 6px 8px;
        }
        .knobs {
          justify-content: space-around;
        }
      }
      @media (pointer: coarse) {
        section,
        .knob,
        .levels {
          font-size: 12px;
        }
        .switches button {
          width: 44px;
          min-height: 44px;
        }
        .volume input,
        .knob,
        mixer-channel-name::part(field) {
          height: 44px;
        }
      }
      @media (forced-colors: active) {
        .volume input {
          appearance: auto;
        }
        .switches button[aria-pressed="true"] {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
        }
      }
    `,
  ]
}
if (!customElements.get('music-channel-strip'))
  customElements.define('music-channel-strip', MusicChannelStrip)
