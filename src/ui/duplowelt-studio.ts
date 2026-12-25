import { html, nothing, type PropertyValues } from 'lit'
import { printBar, type DuploReading } from '../sim/duplowelt'
import { duploGrooves, rotate, trackKeys, tracks, type Duplo } from '../sim/duplowelt-design'
import { duploCard, duploSound } from '../sim/duplowelt-sounds'
import { sampleRate, type LocalSample } from '../sim/local-samples'
import type { Settings } from '../sim/settings'
import { emit, type Field } from './fields'
import { InstrumentPanel } from './instrument-panel'
import { monitorStatus } from './monitor-status'
import { openStrip } from './open-strip'
import './sample-card'
import { VisibleMeter } from './visible-meter'
import styles from './styles/duplowelt.css'

const patterns = [...trackKeys.map(k => k.steps), 'audioDuploweltAccent'] as const
const steps = Array.from({ length: 16 }, (_, i) => i)
const names = [...tracks.map(id => `Track ${id}`), 'Accent']
const plots = new WeakMap<LocalSample, string>()

/** Peak envelope in source time. Consecutive notes share the same drawing. */
function picture(sound: LocalSample) {
  let path = plots.get(sound)
  if (path) return path
  const { pcm } = sound
  path = ''
  for (let i = 0; i < 160; i++) {
    let low = 0, high = 0
    for (let p = Math.floor(i * pcm.length / 160); p < Math.floor((i + 1) * pcm.length / 160); p++) {
      low = Math.min(low, pcm[p]!)
      high = Math.max(high, pcm[p]!)
    }
    path += `M${i} ${17 - Math.round(18 * high)}V${18 - Math.round(18 * low)}`
  }
  plots.set(sound, path)
  return path
}

export class DuploweltStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    lane: { state: true }, step: { state: true }, status: { state: true }, message: { state: true },
  }
  private declare lane: number
  private declare step: number
  private declare status: DuploReading['state'] | undefined
  private declare message: string
  private releaseCard?: () => void

  constructor() {
    super()
    this.lane = 0
    this.step = -1
    this.message = ''
    this.addEventListener('tune', event =>
      this.switchOn((event as CustomEvent<Partial<Settings>>).detail, 'audioDuplowelt', 'audioMixDuploweltMute'))
    new VisibleMeter(this, 45, () => !!(this.running && this.settings.audioDuplowelt), () => {
      const reading = this.readVoice?.() as DuploReading | undefined
      this.step = reading?.phase ?? -1
      this.status = reading?.state
    })
  }

  override connectedCallback() {
    super.connectedCallback()
    this.releaseCard = duploCard.watch(() => {
      this.message = ''
      this.requestUpdate()
    })
  }
  override disconnectedCallback() {
    this.releaseCard?.()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioDuplowelt', this.own.audioDuplowelt)
    if (!this.running || !this.settings.audioDuplowelt) {
      this.step = -1
      this.status = undefined
    }
  }
  openSetting(key: Field) {
    const lane = trackKeys.findIndex(row => Object.values(row).some(k => k === key))
    if (lane >= 0) this.lane = lane
  }
  private get blocked() { return monitorStatus(this.settings, this.running, 'Duplowelt', 'Strip') }
  private get on() { return !!this.settings.audioDuplowelt && !this.blocked }
  private get groove() {
    const s = this.settings
    return duploGrooves.find(g => Object.entries(g.patch).every(([k, v]) => s[k as keyof Duplo] === v))
  }
  private power() {
    if (this.on) {
      this.tune({ ...this.switchOff('audioDuplowelt', 'audioMixDuploweltMute'), audioMixDuploweltSolo: 0 })
      return
    }
    this.tune({
      ...this.bringBack('audioDuplowelt', 'audioMixDuploweltMute', this.groove?.name ?? ''),
      ...openStrip(this.settings, 'Duplowelt'),
    })
    if (!this.running) emit(this, 'wake-voice', 'Duplowelt')
  }
  private print() {
    try {
      duploCard.print(printBar(this.settings))
      this.lane = 3
    } catch (err) {
      this.message = err instanceof Error ? err.message : 'Unable to print this bar.'
    }
  }

  private screen() {
    const s = this.settings, i = this.lane, clip = duploSound(i), keys = trackKeys[i]!
    const backwards = !!(Math.round(s.audioDuploweltReverse) & (1 << i))
    const start = (backwards ? 100 - s[keys.start] : s[keys.start]) * 1.59
    const status = this.status === 'unavailable' ? 'Audio unavailable' : !s.audioDuplowelt ? 'Ready' :
      this.blocked || (this.status === 'loading' ? 'Starting' : this.step < 0 ? 'Waiting' : `Step ${String(this.step + 1).padStart(2, '0')}`)
    return html`<div class="lcd">
      <div><b>${tracks[i]}</b><strong>${clip.name}</strong><span>${(clip.pcm.length / sampleRate).toFixed(2)} s</span></div>
      <svg viewBox="-1 0 162 35" preserveAspectRatio="none" aria-hidden="true">
        <path d=${picture(clip)}></path>
        <rect x=${backwards ? start : 0} width=${backwards ? 159 - start : start} height="35"></rect>
        <path class="cursor" d=${`M${start} 0V35`}></path>
      </svg>
      <div><strong>${status}</strong><span>${Math.round(s.audioTempo)} BPM</span></div>
    </div>`
  }

  private flipBit(key: keyof Duplo, bit: number) {
    this.editOwn({ [key]: Math.round(this.own[key]) ^ (1 << bit) })
  }
  private move(event: KeyboardEvent, row: number, column: number) {
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
    if (!dx && !dy) return
    event.preventDefault()
    event.stopPropagation()
    const next = ((row + dy + 5) % 5) * 16 + (column + dx + 16) % 16
    this.renderRoot.querySelectorAll<HTMLButtonElement>('.step')[next]?.focus()
  }
  private row(key: (typeof patterns)[number], i: number) {
    const s = this.settings, label = names[i]!, muted = !!(Math.round(s.audioDuploweltMute) & (1 << i))
    return html`<div class="lane" data-track=${tracks[i] ?? 'accent'} ?data-muted=${muted}>
      ${i === 4 ? html`<span class="accent">Accent</span>` : html`
        <div class="pads">
          <button class="pad" aria-pressed=${i === this.lane} aria-label=${`${label}, ${duploSound(i).name}`}
            data-tip="Select this track for editing. Tap to hear a hit while the sampler plays."
            @click=${() => { this.lane = i; if (this.on) this.playNote(i) }}>${tracks[i]}</button>
          <button class="mute" aria-pressed=${muted} aria-label=${`Mute ${label}`}
            data-tip="Silence this track and keep its steps." aria-description="Silence this track and keep its steps."
            @click=${() => this.flipBit('audioDuploweltMute', i)}>M</button>
        </div>`}
      <div class="sequence" data-setting=${key} role="group" aria-label=${`${label} steps`}>
        ${steps.map(j => html`<button class="step" aria-pressed=${!!(Math.round(s[key]) & (1 << j))}
          aria-label=${`${label}, step ${j + 1}`} ?data-now=${j === this.step && this.on}
          data-tip=${i === 4 ? 'Emphasise every sound on this step.' : 'Add or remove a hit. Use arrow keys to move between steps.'}
          @keydown=${(e: KeyboardEvent) => this.move(e, i, j)}
          @click=${() => { if (i < 4) this.lane = i; this.flipBit(key, j) }}>${j + 1}</button>`)}
      </div>
    </div>`
  }
  private controls() {
    const lane = this.lane, keys = trackKeys[lane]!, reverse = (Math.round(this.settings.audioDuploweltReverse) & (1 << lane)) !== 0
    const shift = (right: boolean) => this.editOwn({ [keys.steps]: rotate(this.own[keys.steps], right) })
    return html`<div class="tools">
      <b>Track ${tracks[lane]}</b>
      <button data-setting="audioDuploweltReverse" aria-label=${`Reverse track ${tracks[lane]}`}
        aria-description="Read this track backwards on its next hit."
        data-tip="Read this track backwards on its next hit." aria-pressed=${reverse}
        @click=${() => this.flipBit('audioDuploweltReverse', lane)}>Reverse</button>
      <button aria-label="Rotate left" data-tip="Shift this track one step earlier, wrapping at the ends." @click=${() => shift(false)}>◀</button>
      <button aria-label="Rotate right" data-tip="Shift this track one step later, wrapping at the ends." @click=${() => shift(true)}>▶</button>
      <button data-tip="Erase only this track’s steps." @click=${() => this.editOwn({ [keys.steps]: 0 })}>Clear</button>
      <span></span>
      <button class="print" data-tip="Bounce this pattern and its effects into a new local sample on D. Leaves the step grid intact."
        @click=${this.print}>Print bar → D</button>
      ${duploCard.canUndo ? html`<button data-tip="Put the previous sound back on D." @click=${() => duploCard.undo()}>Undo print</button>` : nothing}
    </div>
    ${this.message ? html`<p role="alert">${this.message}</p>` : nothing}
    <div class="mix">
      ${trackKeys.map(({ pitch, start, gate, gain }, i) => html`<div class="dials" ?hidden=${i !== lane}>
        ${this.slider(pitch, 'Pitch', undefined, true)}${this.slider(start, 'Start', undefined, true)}
        ${this.slider(gate, 'Gate', undefined, true)}${this.slider(gain, 'Level', undefined, true)}
      </div>`)}
      <div class="dials all">
        ${this.slider('audioDuploweltSweep', 'Sweep', undefined, true)}
        ${this.slider('audioDuploweltWear', 'Wear', undefined, true)}
        ${this.slider('audioDuploweltEcho', 'Echo', undefined, true)}
        ${this.slider('audioDuplowelt', 'Volume', undefined, true)}
      </div>
    </div>`
  }

  protected override render() {
    const groove = this.groove
    return html`<article aria-label="Duplowelt sampler" data-track=${tracks[this.lane]}>
      <header>
        <div class="brand">
          <span aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <h2>DUPLO<em>WELT</em></h2>
          <small>4 TRACK SAMPLER</small>
        </div>
        ${this.screen()}
        <button class="power" aria-pressed=${this.on} data-tip="Start the sampler on the shared clock or stop this instrument."
          @click=${this.power}>${this.on ? '■ Stop' : '▶ Play'}</button>
      </header>
      <div class="grooves">
        <b>Pattern</b>
        ${duploGrooves.map(g => html`<button aria-pressed=${g === groove}
          data-tip="Recall the steps and effects. Keep the samples, tuning and mutes."
          @click=${() => this.editOwn(g.patch)}>${g.name}</button>`)}
      </div>
      <section class="bank" data-setting="audioDuploweltMute" role="group" aria-label="Track mutes">
        ${patterns.map((key, i) => this.row(key, i))}
      </section>
      ${this.controls()}
      <sample-card .card=${duploCard} purpose="A and B play at native speed. C and D follow the root"></sample-card>
      <details><summary data-tip="Connect the step patterns, accent, mutes and reverse switches to modulation sources.">Step routing</summary>
        ${[...patterns, 'audioDuploweltMute', 'audioDuploweltReverse'].map((key, i) => html`<div class="routes">
          <span>${names[i] ?? (i === 5 ? 'Mutes' : 'Reverse')}</span>${this.routing(key as keyof Duplo)}
        </div>`)}
      </details>
    </article>`
  }
}
customElements.define('duplowelt-studio', DuploweltStudio)
