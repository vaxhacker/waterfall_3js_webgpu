import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { drumCell, drumLanes, drumScore, drumSignal, drumVelocityKeys, drumVoices } from '@waterfallsim/studio/scene/break-score'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { woodPulse } from '@waterfallsim/studio/scene/soundscape'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/break-roll.css'

const steps = Array.from({ length: 32 }, (_, i) => i)
const rows = [
  svg`<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/><path d="M4 15l-2 5m18-5 2 5"/>`,
  svg`<ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v6a9 4 0 0 0 18 0V9M7 13v5m10-5v5"/>`,
  svg`<path d="M12 3v18M2 10l10-3 10 3zM2 14l10 2 10-2z"/>`,
  svg`<path d="M3 10l11-4 7 3-11 4-7-3v5l7 3 11-4V9m-11 4v5"/>`,
]
const fields = [
  'audioBreakPattern', 'audioBreakShift', 'audioBreakSeed', 'audioBreaks', 'audioBreakGhost',
  'audioBreakKick', 'audioBreakSnare', 'audioBreakHats', 'audioPulse', ...drumVelocityKeys,
] as const
const hint = 'Generated rhythm for the current pair of bars. Height shows strike strength. Outlines are available fills. Clusters are rolls. The three strips under the names show modulation even with Drums muted.'

/** Only the cursor and the three detector strips move between hits.
 * The generated pattern and 17-step wood phase change every two bars. */
class BreakRoll extends LitElement {
  static override properties = {
    settings: { attribute: false }, clock: { attribute: false }, readTick: { attribute: false },
  }
  static override styles = styles
  declare settings: Settings
  declare clock?: () => number
  declare readTick?: () => number | undefined
  private step = -1
  private cursor: HTMLElement | null = null
  private strips: HTMLElement[] = []

  constructor() {
    super()
    new VisibleMeter(this, 32, () => !!this.clock, () => this.advance())
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const old = changed.get('settings')
    return changed.size !== 1 || !old || fields.some(key => old[key] !== this.settings[key])
  }

  private advance() {
    const step = this.clock?.() ?? -1
    const previous = this.step
    this.step = step
    if (step >> 5 !== previous >> 5) this.requestUpdate()
    if (step !== previous) this.moveCursor()
    if (step < 0) return
    const s = this.settings
    const tick = this.readTick?.() ?? step + (step % 2 ? s.audioSwing / 100 : 0)
    for (const voice of drumVoices) {
      const strip = this.strips[voice]
      if (strip) strip.style.transform = `scaleX(${drumSignal(s, tick, drumLanes[voice].id)})`
    }
  }

  private moveCursor() {
    if (!this.cursor) return
    this.cursor.hidden = this.step < 0
    this.cursor.style.transform = `translateX(${100 * (this.step & 31)}%)`
  }

  protected override updated() {
    this.cursor = this.renderRoot.querySelector<HTMLElement>('.cursor')
    this.strips = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.meter'))
    if (!this.clock || this.step < 0) {
      this.step = -1
      for (const strip of this.strips) strip.style.transform = 'scaleX(0)'
    }
    this.moveCursor()
  }

  private rowLabel(voice: number, name: string) {
    return html`<span class="name">
      <svg viewBox="0 0 24 24" aria-hidden="true">${rows[voice]}</svg>
      <span>${name}${voice < 3 ? html`<i class="meter"></i>` : nothing}</span>
    </span>`
  }

  protected override render() {
    const s = this.settings
    const start = this.clock && this.step > 0 ? this.step - (this.step & 31) : 0
    const totals: [number, number, number] = [0, 0, 0]
    const lanes = drumVoices.map(voice => html`<div class=${`row lane${voice}`}>
      ${this.rowLabel(voice, drumLanes[voice].name)}
      ${steps.map(index => {
        const cell = drumCell(s, start + index, voice)
        const kind = cell.hit === 'X' ? 'accent' : cell.hit === 'g' ? 'ghost' : ''
        return html`<span class="slot ${kind}" ?data-fill=${cell.fill && cell.hit === '.'}>
          ${cell.strikes.map(level => {
            if (level) totals[voice]++
            return html`<i ?data-quiet=${!level} style=${`height:${Math.max(12, level / 1.5 * 100)}%`}></i>`
          })}
        </span>`
      })}
    </div>`)
    const counts = drumLanes.map(({name}, i) => `${name} ${totals[i]}`).join(', ')
    const summary = `${drumScore(s).name} over two bars. ${counts}. ${hint}`
    return html`<div class="screen" role="img" aria-label=${summary} data-tip=${hint}>
      <div class="row ruler">
        <span class="pass">Pass ${(start / 32) % 4 + 1}/4</span>
        ${drumVelocityKeys.map((_, i) => html`<span class="beat">${i + 1}</span>`)}
      </div>
      ${lanes}
      <div class="row wood" ?data-off=${!s.audioPulse}
        data-tip="Wood runs on its own 17-step cycle. Its level is independent of kit velocity and Drum level.">
        ${this.rowLabel(3, 'Wood')}
        ${steps.map(index => {
          const hit = woodPulse(start + index)
          if (!hit) return html`<span class="slot"></span>`
          const strength = hit[1] * (s.audioPulse ? s.audioPulse / 100 : 1)
          return html`<span class="slot"><i style=${`height:${12 + 88 * Math.sqrt(strength)}%`}></i></span>`
        })}
      </div>
      <span class="cursor" hidden></span>
    </div>`
  }
}
customElements.define('break-roll', BreakRoll)
