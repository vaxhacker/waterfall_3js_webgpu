import { css, html, type PropertyValues } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { indexedSelect, rangeField } from '@waterfallsim/sdk/controls'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit } from '@waterfallsim/studio/ui/step-values'
import '@waterfallsim/studio/ui/wf33-studio'
import type { MappingEdit } from '@waterfallsim/studio/scene/modulation'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { SequencePanel } from './panel.js'
import { channelNumbers } from './sequence.js'
import type { Wf33Receiver } from './receiver.js'

const styles = [
  ...foundation,
  css`
:host{display:block;container-type:inline-size;color:#e8ece9;background:linear-gradient(150deg,#41464c,#24262d);font-size:13px}
header,footer,.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 16px}
header,footer{background:#12161c66}
header b{color:#ffba7c;font-style:italic;font-size:17px}
label{display:flex;align-items:center;gap:6px}
header label:has(input){flex:1;min-width:200px}label input{width:0;flex:1;min-width:0;accent-color:#82edd1}
label output{width:68px;text-align:right;font:13px monospace;color:#b1e9ef}
select,button{background:#181c22;min-height:33px;border:1px solid #626874;border-radius:5px;padding:5px 9px}
button:hover{border-color:var(--aqua)}
button.print{color:#1a2426;background:#95eed1;font-weight:bold}
.row label{flex:1;min-width:203px}
section{margin:6px 16px 0;padding:9px;border-radius:7px;background:#191c20;box-shadow:inset 0 2px 6px #000}
step-values{height:106px}
.steps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px}
.steps button{font:12px monospace;min-width:0;padding:0;border-radius:3px;background:#494d52}
.steps [data-hit]{color:#b1e9ef;background:#286260}
.steps [aria-pressed=true]{background:#ffc083;color:#161a21}
strong{padding-left:16px;font:700 11px monospace;letter-spacing:1.4px;color:#ffd4ad}
footer span{color:#cee3eb}
@container(max-width:540px){.steps button{font-size:10px}section{margin-inline:4px;padding:6px}.row{gap:3px}.row label{min-height:32px}}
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
  return rangeField({ label, value, min, max, step, unit, tip: label, change })
}

abstract class MusicPanel extends SequencePanel {
  static override styles = styles
  static override properties = {
    ...SequencePanel.properties,
    receiver: { attribute: false },
    print: { attribute: false },
  }
  declare receiver: Wf33Receiver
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
        this.message = 'Track 1 updated. Press Play to listen.'
      } catch (e) {
        this.message = (e as Error).message
      }
      this.requestUpdate()
    }}>Print WF-33 to Track 1</button><span role="status">${this.message || 'Print again after edits. Track 2 feeds SC.'}</span></footer>`
  }
}

export class MidiSteps extends MusicPanel {
  private track = 1
  private step = 1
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
    return html`<header><b>STEP</b>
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
 </header>
 <div class="row">${field('Tempo', song.tempo, 30, 300, n => song.clock(n), 'BPM')}
 ${field('Length', song.length, 1, 24, n => song.clock(song.tempo, n), 'steps')}</div>
 <strong>VELOCITY · 1/16</strong>
 <section><step-values label="Velocity" .length=${song.length} .values=${values} .selected=${i - 1}
 @step-select=${(e: CustomEvent<number>) => focus(e.detail)}
 @step-edit=${(e: CustomEvent<StepEdit>) => {
   e.detail.values.forEach((v, j) => {
     if (values[j] !== v) song.setStep(t, j + 1, { velocity: Math.round((v * 127) / 100) })
   })
 }}></step-values><div class="steps">${row.map((s, j) => html`<button aria-label=${'Step ' + (j + 1)} aria-pressed=${i === j + 1} ?data-hit=${s.velocity} @click=${() => focus(j)}>${j + 1}</button>`)}</div></section>
 <div class="row">${field('Note', selected.note, 0, 127, note => song.setStep(t, i, { note }))}
 ${field('Velocity', selected.velocity, 0, 127, velocity => song.setStep(t, i, { velocity }))}
 ${field('Gate', selected.gate, 1, 100, gate => song.setStep(t, i, { gate }), '%')}
 <button @click=${() => song.setStep(t, i, { velocity: selected.velocity ? 0 : 100 })}>${selected.velocity ? 'Rest' : 'Add note'}</button></div>
 <strong>MIDI FX · TRACK ${t}</strong>
 <div class="row">${field('Transpose', route.transpose, -48, 48, transpose => song.setTrack(t, { transpose }), 'st')}
 ${field('Velocity scale', route.velocityScale, 0, 200, velocityScale => song.setTrack(t, { velocityScale }), '%')}</div>
 ${this.footer()}`
  }
}

export class MidiWf33 extends MusicPanel {
  protected override render() {
    const r = this.receiver
    const s = r.settings
    return html`<header><b>MIDI IN</b>${port('Receive channel', r.channel, n => r.receive(n))}
 ${field('Concert A', r.tuning, 400, 480, n => r.tuneA(n), 'Hz', 0.1)}</header>
 <wf33-studio .settings=${s} .base=${s} .running=${true}
 @tune=${(e: CustomEvent<Partial<Settings>>) => r.tune(e.detail)}
 @map-lfo=${(e: CustomEvent<MappingEdit>) => {
   const { key, bit } = e.detail
   r.connect(key, bit, !((s.routes[key] ?? 0) & bit))
 }}
 @route-amount=${(e: CustomEvent<MappingEdit>) => r.route(e.detail)}></wf33-studio>
 ${this.footer()}`
  }
}
customElements.define('midi-step-editor', MidiSteps)
customElements.define('midi-wf33', MidiWf33)
