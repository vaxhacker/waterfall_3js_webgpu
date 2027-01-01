import { css, html } from 'lit'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import {
  crossesNoteRange,
  curveVelocity,
  defaultMidiEffects,
  midiEffectFields,
  type MidiEffectField,
  type MidiEffects,
} from '@waterfallmusic/sdk/midi-effects'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

const ticks = Array.from({ length: 17 }, (_, i) => 'M' + 8 * i + ' 17v' + (i % 2 ? '4' : '8')).join('')
const defaults = defaultMidiEffects()
const fields = Object.keys(midiEffectFields) as MidiEffectField[]
const configured = (rack: MidiEffects) => fields.some(key => rack[key] !== defaults[key])

export class MidiEffectsPanel extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    track: { attribute: false },
    titled: { type: Boolean },
  }
  /** Stay on this PX track. Without one the panel follows the selected channel. */
  declare track?: number | undefined
  /** The bar around it has the name and the bypass. */
  declare titled?: boolean
  private field(track: number, rack: MidiEffects, key: MidiEffectField) {
    const field = midiEffectFields[key]
    // Bound the two editors against each other so every intermediate drag
    // remains a legal inclusive interval, including a single-note filter.
    const min = key === 'highNote' ? rack.lowNote : field.min
    const max = key === 'lowNote' ? rack.highNote : field.max
    const conflict = (v: number) => crossesNoteRange(key, v, this.sequence.effects(track))
    const change = (v: number) => {
      if (!conflict(v)) this.sequence.setEffects(track, { [key]: v })
    }
    const label = field.unit ? field.label + ' ' + field.unit : field.label
    return html`<div class="field" data-control=${key}>
      ${numberField(label, rack[key], min, max, field.tip, change, true, v =>
        conflict(v) ? 'Low note must not exceed high note' : '',
      )}
      ${rangeInput({ response: 'slider', ...field, min, max, value: rack[key], step: 1, change })}
    </div>`
  }

  private notes(track: number, rack: MidiEffects) {
    const { lowNote, highNote } = rack
    const width = highNote - lowNote + 1
    return html`<section>
      <h3><span>01</span> Note filter</h3>
      <div class="display">
        <svg viewBox="0 0 128 34" preserveAspectRatio="none" aria-hidden="true">
          <rect x=${lowNote} y="6" width=${width} height="22" fill="currentColor" opacity=".3"/>
          <path d=${`M${lowNote} 4v26M${highNote + 1} 4v26`} stroke="currentColor" stroke-width="2"/>
          <path d=${ticks} stroke="currentColor" fill="none"/>
        </svg>
        <div><b>${lowNote} – ${highNote}</b><span>${width} ${width === 1 ? 'note' : 'notes'}</span></div>
      </div>
      ${this.field(track, rack, 'lowNote')}
      ${this.field(track, rack, 'highNote')}
      <p>Pass notes inside the range after transposition. Match both limits to isolate one note.</p>
    </section>`
  }

  private velocity(track: number, rack: MidiEffects) {
    const path = Array.from(
      { length: 128 },
      (_, v) => (v ? 'L' : 'M') + v + ' ' + (127 - curveVelocity(v, rack.curve)),
    ).join('')
    const response = curveVelocity(64, rack.curve)
    return html`<section class="velocity">
      <h3><span>02</span> Velocity</h3>
      <div class="display">
        <svg viewBox="0 0 127 127" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 127L127 0" stroke="currentColor" stroke-dasharray="3 4" opacity=".5"/>
          <path d=${path} fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
          <path d=${`M64 127V${127 - response}H0`} stroke="currentColor" opacity=".7" fill="none"/>
        </svg>
        <div><b>64 → ${response}</b><span>${rack.curve > 0 ? 'Lift' : rack.curve < 0 ? 'Soften' : 'Linear'}</span></div>
      </div>
      ${this.field(track, rack, 'curve')}
      <p>Shape velocity after scaling. Lift quiet hits or soften them while keeping the loudest hits intact.</p>
    </section>`
  }

  private timing(track: number, rack: MidiEffects) {
    // This timing ruler represents one full sixteenth at the current tempo.
    // It doesn't schedule events or claim a step has been played.
    const source = 15000 / this.sequence.tempo
    const length = (source * rack.gateScale) / 100
    const width = 200 + 2 * source
    return html`<section>
      <h3><span>03</span> Timing</h3>
      <div class="display">
        <svg viewBox=${`0 0 ${width} 40`} preserveAspectRatio="none" aria-hidden="true">
          <path d=${`M100 0v40M${100 + source} 0v40`} fill="none" stroke="currentColor" stroke-dasharray="2 2"/>
          <rect x="100" y="5" width=${source} height="10" fill="currentColor" opacity=".4"/>
          <rect x=${100 + rack.offsetMs} y="24" width=${length} height="10" fill="currentColor"/>
        </svg>
        <div><b>1/16 → ${Number(length.toFixed(1))} ms</b><span>${rack.offsetMs > 0 ? '+' : ''}${rack.offsetMs} ms</span></div>
      </div>
      ${this.field(track, rack, 'gateScale')}
      ${this.field(track, rack, 'offsetMs')}
      <p>Scale each gate and shift its start. Early hits stay on the downbeat. Late hits stop at the loop edge.</p>
    </section>`
  }

  protected override render() {
    const track = this.track ?? this.sequence.editorSource
    const channel = this.sequence.selectedChannel
    if (!track) return html`<p>No source assigned to MIDI channel ${channel} in this song.</p>`
    const rack = this.sequence.effects(track)
    const active = configured(rack)
    const sections = html`<main ?data-bypass=${rack.bypass}>
        ${this.notes(track, rack)}
        ${this.velocity(track, rack)}
        ${this.timing(track, rack)}
      </main>`
    if (this.titled) return html`<article aria-label="MIDI effects rack">${sections}</article>`
    return html`<article aria-label="MIDI effects rack">
      <header><strong>M / FX</strong><b>MIDI EFFECTS</b></header>
      <div class="routing">
        <div role="status">
          <b>MIDI ${this.sequence.channelLabel(channel)}</b>
          <span>${rack.bypass ? 'Bypassed · showing stored settings' : active ? 'Effects active' : 'Neutral'}
          ${this.sequence.enabled(track) ? '' : ' · Muted'}</span>
        </div>
        ${toggleButton(
          {
            text: rack.bypass ? 'Bypassed' : 'Bypass',
            label: 'Bypass MIDI effects',
            pressed: rack.bypass,
          },
          () => this.sequence.setEffects(track, { bypass: !rack.bypass }),
        )}
        <button type="button" ?disabled=${!active && !rack.bypass} aria-label="Reset channel effects"
          @click=${() => this.sequence.setEffects(track, defaultMidiEffects())}>Reset FX</button>
      </div>
      ${sections}
    </article>`
  }

  static override styles = [
    ...foundation,
    css`
      :host {
        display:block; container-type:inline-size; color:#eeeae2; font:12px Arial,sans-serif;
        --panel:#24292e; --screen:#b6ded7; --ink:#103b40; --accent:#ffbe86;
        --mono:ui-monospace,monospace;
      }
      article {
        background:linear-gradient(150deg,#55595d,#303238); border:1px solid #111317;
        padding:12px 14px 18px; border-radius:8px;
        box-shadow:inset 0 2px #ffffff40,inset 0 -5px #191a1e;
      }
      header,.routing,h3,.display div,.field,label { display:flex; align-items:center; gap:8px }
      header,.routing { flex-wrap:wrap }
      header { padding:0 2px 9px }
      header b { letter-spacing:.1em }
      strong { color:var(--accent); font:italic 900 21px Arial,sans-serif }
      button {
        min-width:0; min-height:42px; padding:5px 8px; gap:2px; background:linear-gradient(#f4f2ea,#b4b5ba);
        color:#202229; border:1px solid #121419; border-radius:4px;
        box-shadow:inset 0 1px white,0 2px 2px #12151b; font:bold 12px var(--mono);
      }
      button:enabled:hover { color:#142328; background:#e8fff6 }
      button:disabled { background:#b8b8b8; color:#50535a; box-shadow:none; cursor:default }
      button[aria-pressed=true] { color:#2f2015; background:#ffc698; box-shadow:inset 0 2px 3px #9a5c39 }
      button:focus-visible,input:focus-visible { outline:2px solid #ffce84; outline-offset:2px }
      .routing { padding:12px 0 }
      [role=status] { flex:1 1 180px; display:grid; gap:3px }
      [role=status] b { overflow-wrap:anywhere; font:bold 14px var(--mono); color:var(--accent) }
      main { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px }
      section { background:var(--panel); border:1px solid #13161a; border-radius:5px; box-shadow:0 1px #ffffff25; padding:9px }
      h3 { margin:0 0 8px; font:bold 13px Arial,sans-serif; letter-spacing:.04em }
      h3 span { color:var(--accent); font:bold 12px var(--mono) }
      .display { background:var(--screen); color:var(--ink); box-shadow:inset 0 2px 5px #0006; border-radius:4px; padding:8px; font:12px var(--mono) }
      [data-bypass] .display { background:#c5c6c5; color:#393d43 }
      .display div { margin-top:6px; justify-content:space-between; flex-wrap:wrap; gap:3px }
      svg { width:100%; height:54px; background-image:linear-gradient(#23555930 1px,transparent 1px),linear-gradient(90deg,#23555930 1px,transparent 1px); background-size:12.5% 25%; border-block-end:1px solid #23555935 }
      .field { margin-top:8px; display:grid; grid-template-columns:minmax(0,1fr); gap:0 }
      label { font-weight:bold; justify-content:space-between }
      input[type=number] { color:#beeee2; background:#121c1e; border:1px solid #51696a; border-radius:4px; font:14px var(--mono); width:8ch; min-height:38px; text-align:center; padding:3px }
      input[type=range] { display:block; width:100%; min-width:0; margin:0; height:36px; accent-color:var(--accent); cursor:pointer }
      p { margin:5px 0 0; color:#d9dbdd; line-height:1.45 }
      @container(max-width:750px) {
        main { grid-template-columns:minmax(0,1fr) }
        section { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); column-gap:12px }
        h3,.display,p { grid-column:1 / -1 }
        .velocity .field { grid-column:1 / -1 }
        svg { height:40px }
      }
      @container(max-width:450px) {
        article { padding:9px 9px 15px }
        section { display:block }
        .field { grid-template-columns:1fr; gap:0 }
        input[type=range] { height:42px }
        input[type=number] { min-height:40px }
        .routing { gap:7px }
        [role=status] { flex-basis:100% }
      }
    `,
  ]
}

if (!customElements.get('midi-effects-panel')) customElements.define('midi-effects-panel', MidiEffectsPanel)

export function midiEffectsApp(sequence: StepSequence): DesktopApp {
  return {
    id: 'midi-effects',
    title: 'MIDI Effects',
    description:
      'Filter notes, shape velocity and adjust gate or timing separately for the selected MIDI channel.',
    icon: 'sliders',
    width: 820,
    view: () => html`<midi-effects-panel .sequence=${sequence}></midi-effects-panel>`,
  }
}
