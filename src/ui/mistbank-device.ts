import { html, svg } from 'lit'
import {
  mistbank, mistbankFields, mistbankPresets, mistbankTimes, type MistbankKey,
} from '@waterfallsim/studio/scene/mistbank-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import '@waterfallsim/studio/ui/studio-meter'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import column from './styles/column-face.css'
import chassis from './styles/valve-bank.css'
import panel from './styles/studio-inserts.css'

const lockedPresets = Object.fromEntries(Object.entries(mistbankPresets)
  .map(([name, { audioMistMix: _mix, ...patch }]) => [name, patch]))
const duration = (t: number) => t < 1 ? Math.round(t * 1000) + ' ms' : t.toFixed(2) + ' s'

// A timing sketch, not an impulse measurement. Compress the time axis so
// both the early cluster and a many-second decay remain legible.
function timeline(pre: number, early: number, late: number, buildup: number, earlyBuildup: number) {
  const end = pre + early + late + buildup
  const x = (seconds: number) => 6 + 344 * Math.log1p(seconds * 20) / Math.log1p(end * 20)
  function decay(start: number, length: number, rise: number, spread: number, color: string) {
    // Buildup moves the peak while pre-delay moves the entire envelope.
    const peak = length * rise + spread
    const points = [x(start) + ',65']
    for (let n = 1; n <= 60; n++) {
      const t = n / 60 * (length + spread)
      const y = t < peak ? Math.sin(t / peak * Math.PI / 2) : Math.exp(-4.5 * (t - peak) / length)
      points.push(x(start + t).toFixed(1) + ',' + (65 - 54 * y).toFixed(1))
    }
    return svg`<polyline points=${points.join(' ')} stroke=${color} stroke-width="1.7" fill=${color} fill-opacity=".16"/>`
  }
  return html`<div class="timeline" data-tip="Estimated reflection envelopes on a compressed time scale. Tone and low cut can shorten the audible tail.">
    <svg viewBox="0 0 356 70" aria-hidden="true">
      <path stroke="currentColor" opacity=".2" d="M4 12H352M4 30H352M4 48H352M4 65H352"/>
      <path stroke="currentColor" stroke-dasharray="3 3" d=${'M' + x(pre) + ' 5V65'}/>
      ${decay(pre, early, .12, earlyBuildup, 'var(--clean)')}
      ${late > 0 && decay(pre + .15 * early, late + .85 * early, .075, buildup, 'var(--drive)')}
    </svg>
    <div class="times">
      <span>Pre <b>${duration(pre)}</b></span>
      <span>Early <b>${duration(early)}</b></span>
      <span>Late <b>${late ? duration(late) : '1 pass'}</b></span>
    </div>
  </div>`
}

// Use a common time scale across the list so a longer room draws a
// longer tail. The tempo-dependent pre-delay moves both envelopes.
function roomDiagrams(audioTempo: number) {
  const x = (t: number) => 4 + 64 * Math.log1p(20 * t) / Math.log1p(20 * 30)
  return Object.fromEntries(Object.entries(mistbankPresets).map(([name, patch]) => {
    const { pre, early, late, buildup, earlyBuildup } = mistbankTimes({ ...mistbank.defaults, ...patch, audioTempo })
    const start = x(pre), wall = x(pre + earlyBuildup + early), end = x(pre + buildup + early + late)
    const tail = x(pre + early * .15), rise = x(pre + earlyBuildup)
    return [name, html`<svg aria-hidden="true" viewBox="0 0 72 38" width="72" height="38">
      <rect width="72" height="38" rx="4" fill="#0c1c29"/>
      <path d="M4 32H68M20 5V32M36 5V32M52 5V32" stroke="#2a4254"/>
      <path d=${`M${tail} 32Q${wall} 1 ${end} 32Z`} stroke="#c4b8ff" fill="#c4b8ff45"/>
      <path d=${`M${start} 32L${rise} 7Q${rise + 3} 29 ${wall} 32Z`} stroke="#81ece0" fill="#81ece05c"/>
    </svg>`]
  }))
}

class MistbankDevice extends MeteredInsert<MistbankKey> {
  static override properties = { ...super.properties, locked: { state: true } }
  static override styles = [...super.styles, chassis, panel, column]
  declare private locked?: boolean
  private rooms?: { tempo: number, diagrams: ReturnType<typeof roomDiagrams> }
  protected readonly design = mistbank
  protected get powerKey() { return 'audioMistBypass' as const }
  protected get unit() { return this.audio?.studioEffect?.(this.track, 'MISTBANK') }
  protected override get mix() { return this.settings[this.keys.audioMistMix] }

  private reflections(stage: 'Early' | 'Late') {
    const stem = `audioMist${stage}` as const, early = stage === 'Early'
    const ms = this.settings[this.keys.audioMistMode] >= .5
    return html`<section class="section" ?data-clean=${early}>
      <h3>${stage} <small>${early ? 'Wall reflections' : 'Diffuse tail'}</small></h3>
      <div class="dials">
        ${this.knob(`${stem}Size`, 'Size')}${this.knob(`${stem}Cut`, 'Low cut')}
        ${this.knob(early ? 'audioMistCross' : 'audioMistFeedback')}
        ${this.knob(`${stem}Light`, 'Brightness')}${this.knob(`${stem}Diffusion`, 'Diffusion')}
        ${this.knob(`${stem}Motion`, 'Motion')}
      </div>
      <div class="sub">
        ${this.indexed(this.keys[`${stem}Shape`], stage + ' EQ')}
        <div class="dials">
          ${this.knob(`${stem}Gain`, 'Gain')}${this.knob(`${stem}Hz`, 'Frequency')}${this.knob(`${stem}Width`, 'Bandwidth')}
        </div>
      </div>
      <div class="dials two">
        ${this.knob(`${stem}Level`)}${this.knob(`${stem}Balance`, ms ? 'Mid / side' : 'Left / right')}
      </div>
    </section>`
  }

  protected override render() {
    const k = this.keys, s = this.settings
    const frame = { ...mistbank.defaults, audioTempo: s.audioTempo }
    for (const key of mistbankFields) frame[key] = s[k[key]]
    const { pre, early, late, buildup, earlyBuildup } = mistbankTimes(frame)
    if (this.rooms?.tempo !== frame.audioTempo) {
      this.rooms = { tempo: frame.audioTempo, diagrams: roomDiagrams(frame.audioTempo) }
    }
    const lock = html`<button class="lock" type="button" aria-label="Lock mix" aria-pressed=${!!this.locked}
      data-tip="Keep the current Mix when recalling a preset in this panel."
      @click=${() => { this.locked = !this.locked }}>Lock mix · ${+this.writtenDials[k.audioMistMix].toFixed(1)}%</button>`
    return html`<section class="chassis mist">
      ${this.strip('MISTBANK', this.locked ? lockedPresets : mistbankPresets, lock, this.rooms.diagrams)}
      <div class="screen display">
        <div><strong>Diffusion reverb</strong> <small>Estimated times</small>
          ${timeline(pre, early, late, buildup, earlyBuildup)}
        </div>
        <studio-meter effect="MISTBANK" .active=${this.active} .status=${this.status} .sample=${this.sample}></studio-meter>
      </div>
      <div class="dials four dial-bank rest-dials" ?data-rest=${Math.round(s[k.audioMistClock]) !== 0}>
        ${this.knob('audioMistPre', 'Free delay')}
        ${this.indexed(k.audioMistClock, 'Pre-delay clock')}
        ${this.indexed(k.audioMistFeel, 'Note timing')}
        ${this.indexed(k.audioMistMode, 'Balance mode')}
      </div>
      <div class="returns">${this.reflections('Early')}${this.reflections('Late')}</div>
      ${valveBank([{ label: 'SEND', model: s[k.audioMistValve], drive: s[k.audioMistGrid] }],
        s[k.audioMistCathode], s[k.audioMistSag], this.valveReader,
        this.indexed(k.audioMistValve, 'Valve'), ...this.knobs('audioMistGrid', 'audioMistCathode', 'audioMistSag'))}
      <div class="dials four dial-bank">
        ${this.knobs('audioMistBuildup', 'audioMistFocus', 'audioMistDuck', 'audioMistSpeed')}
        ${this.knobs('audioMistMatch', 'audioMistCurve', 'audioMistMix', 'audioMistOutput')}
      </div>
    </section>`
  }
}
customElements.define('mistbank-device', MistbankDevice)
