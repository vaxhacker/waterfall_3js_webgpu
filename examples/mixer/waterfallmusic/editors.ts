import { css, html, type PropertyValues } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit } from '@waterfallsim/studio/ui/step-values'
import '@waterfallsim/studio/ui/wf33-studio'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import '@waterfallsim/studio/ui/px24-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { Wf33Receiver } from '@waterfallmusic/sdk/receiver'

const styles = [
  ...foundation,
  css`
 :host{display:block;container-type:inline-size;color:#181a1e;background:#d5d6dc;--ink:#1b191c;--mono:monospace;font:12px Arial,sans-serif}
 article{border-block:1px solid #55535c;padding:8px 0;display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
 header,footer,.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
 header{background:#323138;color:#e4e3ea;padding:5px 9px;border-radius:4px;box-shadow:inset 0 2px 5px #0006}
 header b{color:#ffbb7f;letter-spacing:.1em}
 label{display:flex;align-items:center;gap:5px}
 select,button{font:bold 12px Arial,sans-serif;color:#20212a;background:linear-gradient(#fafafa,#bebec5);border:1px solid #63636b;min-height:27px;border-radius:3px;box-shadow:inset 0 1px white,0 1px 1px #24252a88;padding:4px 9px}
 button:hover{background:white}
 button[aria-pressed=true]{background:#28272d;color:white;box-shadow:inset 0 2px 4px #0008}
 .steps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px}
 .steps button{font:12px monospace;min-width:0;padding:0}
 .steps [data-hit]{background:#9ce3d0;color:#091917}
 .steps [aria-pressed=true]{background:#26272d;color:#ffd087}
 step-values{height:68px;--aqua:#278881}
 step-values[dials]{height:55px}
 .row{justify-content:space-evenly;gap:5px}
 .dial-field{display:grid;justify-items:center;gap:4px;--dial-size:62px;min-width:72px}
 .dial-field label{display:grid;text-align:center;font-weight:bold}
 .dial-field input{background:#242326;color:#ffbf87;border:1px solid black;border-radius:4px;font:13px monospace;max-width:70px;text-align:center;padding:3px 0}
 footer{font-size:11px;color:#34363d}
 .add{background:#263433;color:#9bf3cf;box-shadow:inset 0 -2px #0007;min-height:35px}
 .add:hover{background:#172b2c}
 @container(max-width:700px){
   .velocity{min-width:0;overflow-x:auto;overscroll-behavior-x:contain}
   .velocity :is(step-values,.steps){min-width:calc(var(--steps) * 40px)}
   select,button,.add,.dial-field input{min-height:40px}
   .dial-field{--dial-size:48px}
   header b{display:none}
 }
 `,
]
function port(label: string, value: number, change: (n: number) => void) {
  return indexedSelect(
    { label },
    channelNumbers.map(n => 'CH ' + String(n).padStart(2, '0')),
    value,
    change,
    1,
  )
}
function field(
  label: string,
  value: number,
  min: number,
  max: number,
  change: (n: number) => void,
  unit = '',
  step = 1,
) {
  return dialField(label, value, min, max, label + ' ' + unit, change, step)
}

abstract class MusicPanel extends SequencePanel {
  static override styles = styles
  static override properties = {
    ...SequencePanel.properties,
    receiver: { attribute: false },
    print: { attribute: false },
    project: { attribute: false },
    transport: { attribute: false },
  }
  declare receiver: Wf33Receiver
  declare project: MusicProject
  declare transport: MusicTransport
  declare print: () => void
  private message = ''
  private updateVoice = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.receiver?.addEventListener('change', this.updateVoice)
  }
  override disconnectedCallback() {
    this.receiver?.removeEventListener('change', this.updateVoice)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('receiver')) {
      changed.get('receiver')?.removeEventListener('change', this.updateVoice)
      this.receiver.addEventListener('change', this.updateVoice)
    }
  }
  protected footer() {
    return html`<footer><button class="print" @click=${() => {
      try {
        this.print()
        this.message = 'Track 1 updated.'
      } catch (e) {
        this.message = (e as Error).message
      }
      this.requestUpdate()
    }}>Print WF-33 to Track 1</button><span role="status">${this.message || 'Printing captures a copy of the current part.'}</span></footer>`
  }
}

export class MidiSteps extends MusicPanel {
  private track = 1
  private readonly visits = channelNumbers.map(() => ({}))
  private step = 1
  private bars = false
  constructor() {
    super()
    bindTransportDisplay(this, () => this.mark())
  }
  private readTime = () => this.transport.position
  private readTick = () => (this.readTime() * this.sequence.tempo) / 15
  private mark = () => {
    const bar =
      this.renderRoot.querySelector<import('@waterfallsim/studio/ui/step-values').StepValues>('step-values')
    if (bar)
      bar.playhead =
        this.transport.playing && this.sequence.enabled(this.track)
          ? this.project.sequence.playhead(this.track, this.transport.position)
          : -1
  }
  protected override render() {
    const song = this.sequence,
      t = this.track
    const route = song.track(t)
    const row = song.steps(t).slice(0, song.length)
    const i = Math.min(this.step, song.length)
    const selected = row[i - 1]!
    const focus = (index: number) => {
      this.step = index + 1
      this.requestUpdate()
    }
    const values = row.map(s => Math.round((s.velocity * 100) / 127))
    const engine = this.project.sequence
    const active = this.transport.playing || this.transport.starting
    const state = this.transport.describe().state
    return html`<px24-studio model="PX-24M" subtitle="MIDI · 16 tracks" @step-display=${(
      e: CustomEvent<string>,
    ) => {
      this.bars = e.detail === 'Bars'
      this.requestUpdate()
    }} .editVisit=${this.visits[t - 1]} .running=${this.transport.playing && song.enabled(t)}
 .externalTempo=${true} .readTime=${this.readTime} .readTick=${this.readTick}
 .settings=${{ ...this.project.settings, px24: engine.pattern(t) }} @tune=${(
   e: CustomEvent<Partial<Settings>>,
 ) => {
   e.stopPropagation()
   if (e.detail.px24) engine.setPattern(t, e.detail.px24)
   else this.project.tune(e.detail)
 }}>
 <article slot="performance">
 <header><b>MIDI OUT</b>
 ${indexedSelect(
   { label: 'Sequencer track' },
   channelNumbers.map(n => 'Track ' + n),
   t,
   n => {
     this.track = n
     this.requestUpdate()
   },
   1,
 )}
 <label>Send ${port('Send channel', route.channel, channel => song.setTrack(t, { channel }))}</label>
 <label>WF-33 in ${port('WF-33 input', this.receiver.channel, n => this.receiver.receive(n))}</label>
 <button aria-pressed=${route.mute} @click=${() => song.setTrack(t, { mute: !route.mute })}>Mute</button>
 <button aria-pressed=${route.solo} @click=${() => song.setTrack(t, { solo: !route.solo })}>Solo</button>

 <button title="Play or pause the whole mix" @click=${() => this.transport.togglePlayback()}>${active ? 'Pause' : 'Play'}</button>
 <span role="status" aria-label="Mix transport">${state[0]!.toUpperCase() + state.slice(1)}${song.enabled(t) ? '' : ' · Track silent'}</span>
 </header>
 <section class="velocity" aria-label="Step velocity and selection" style=${'--steps:' + song.length}>
 <step-values ?dials=${!this.bars} label="Velocity" .length=${song.length} .values=${values} .selected=${i - 1}
 @step-select=${(e: CustomEvent<number>) => focus(e.detail)}
 @step-edit=${(e: CustomEvent<StepEdit>) => {
   e.detail.values.forEach((v, j) => {
     if (values[j] !== v) song.setStep(t, j + 1, { velocity: Math.round((v * 127) / 100) })
   })
 }}></step-values><div class="steps">${row.map((s, j) => html`<button aria-label=${'Step ' + (j + 1)} aria-pressed=${i === j + 1} ?data-hit=${s.velocity} @click=${() => focus(j)}>${j + 1}</button>`)}</div></section>
 <div class="row">${field('Length', song.length, 1, 24, n => song.clock(song.tempo, n), 'steps')}
 ${field('Note', selected.note, 0, 127, note => song.setStep(t, i, { note }))}
 ${field('Velocity', selected.velocity, 0, 127, velocity => song.setStep(t, i, { velocity }))}
 ${field('Gate', selected.gate, 1, 100, gate => song.setStep(t, i, { gate }), '%')}
 <button class="add" @click=${() => song.setStep(t, i, { velocity: selected.velocity ? 0 : 100 })}>${selected.velocity ? 'Rest' : 'Add note'}</button>
 ${field('Transpose', route.transpose, -48, 48, transpose => song.setTrack(t, { transpose }), 'st')}
 ${field('Velocity scale', route.velocityScale, 0, 200, velocityScale => song.setTrack(t, { velocityScale }), '%')}</div>
 ${this.footer()}</article></px24-studio>`
  }
}

customElements.define('midi-step-editor', MidiSteps)
