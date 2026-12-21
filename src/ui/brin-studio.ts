import { html } from 'lit'
import { brinParts, brinPresets, brinScales, type BrinPart } from '../sim/brin-design'
import { phrases } from '../sim/brin-score'
import { pitchName } from '../sim/note'
import type { BrinFrame } from '../sim/brin'
import { busAudible } from '../sim/mixer'
import { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'
import { cover, mark } from './brin-print'
import styles from './styles/brin.css'

const scales = brinScales.map(scale => scale.name)
const noteHint = 'Each ridge follows one phrase. The dots mark its notes. Lights show the position and ringing notes on the audio clock.'
const timing = 'Cycle, Attack, Scale, Seed, Drift and Tail affect new notes. Held notes ring through scene changes with matching root, scale and seed.'

interface Lights {
  part: BrinPart
  head: HTMLElement
  name: HTMLElement
  dots: HTMLElement[]
}

export class BrinStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private lights: Lights[] = []
  private lit = false
  private readonly meter = new VisibleMeter(this, 100, () => this.motion, () => this.paint())

  private get status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!s.audioLevel) return 'Master at zero'
    if (s.audioMixDroneMute >= 0.5) return 'Drone muted'
    if (!busAudible(s, 'Drone')) return 'Another strip soloed'
    if (!s.audioBrin) return s.routes.audioBrin ? 'Level at zero' : 'Raise Level to play'
    if (!brinParts.some(part => s[`audioBrin${part}`])) return 'Raise a part level'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5) return 'Return soloed'
    if (Math.max(s.audioMixDroneDry, s.audioMixDroneTapeA, s.audioMixDroneTapeB) <= -60)
      return 'Dry and sends off'
    return ''
  }

  private get motion() {
    return !this.reduced.matches && !this.status
  }

  private readonly motionChanged = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motionChanged)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motionChanged)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.lights = brinParts.map(part => ({
      part,
      dots: Array.from(this.renderRoot.querySelectorAll<HTMLElement>(`.${part} .beat`)),
      head: this.renderRoot.querySelector<HTMLElement>(`.${part} .playhead`)!,
      name: this.renderRoot.querySelector<HTMLElement>(`.${part} .pitch`)!,
    }))
  }
  protected override updated() {
    // Live refresh belongs to VisibleMeter, never the render loop.
    if (this.lit && !this.motion) this.paint()
  }

  // The graphics report scheduled notes, not a level meter. Leave the
  // engraved dots still when the transport or reduced motion calls for it.
  private paint() {
    const frame: BrinFrame | undefined = this.meter.shown && this.motion ? this.readVoice?.() : undefined
    this.lit = !!frame
    for (const { part, dots, head, name } of this.lights) {
      const live = this.settings[`audioBrin${part}`]
      let step = -1
      let phase = 0
      let label = live ? '—' : 'Off'
      let mask = 0
      if (frame?.notes && live) {
        for (const note of frame.notes) {
          if (part !== note.part) continue
          mask |= 1 << (note.index % dots.length)
          if (note.index <= step) continue
          step = note.index
          phase = (frame.time - note.time) / note.spacing
          label = pitchName(note.pitch)
        }
      }
      head.hidden = step < 0 || phase > 1
      if (!head.hidden) Object.assign(head.style, mark(part, ((step + 0.5 + phase) % dots.length) / dots.length))
      if (name.textContent !== label) name.textContent = label
      dots.forEach((dot, i) => { dot.classList.toggle('held', !!(mask & (1 << i))) })
    }
  }

  private phrase(part: BrinPart) {
    return html`<section class=${'phrase ' + part} aria-label=${part}>
      <h4><span class="symbol"></span>${part}
        <span class="count">${phrases[part].melody.length} notes</span><span class="pitch">—</span>
      </h4>
      <div class="trio">
        ${this.dial(`audioBrin${part}`, 'Mix')}
        ${this.dial(`audioBrin${part}Cycle`, 'Cycle')}
        ${this.dial(`audioBrin${part}Attack`, 'Attack')}
      </div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    return html`<article aria-label="Brïn Éo">
      <header>
        <div class="liner">
          <div class="title">
            <h3>Brïn Éo</h3>
            <span data-tip="Root pitch comes from Орбита. The three phrases run in seconds at any tempo.">
              <b>${pitchName(s.audioRoot)}</b>${s.audioRoot.toFixed(0)} Hz
            </span>
          </div>
          <preset-picker instant compact subject="Brïn Éo" .recipes=${brinPresets} .settings=${s}></preset-picker>
          ${this.indexed('audioBrinScale', 'Scale', scales)}
          <div class="status">${this.status || 'Drone · Strata and Brïn Éo'}</div>
        </div>
        <div class="cover" role="img" aria-label="Glass, Felt and Bows" aria-description=${noteHint}
          data-tip=${noteHint}>${cover}</div>
      </header>
      <div class="parts">${brinParts.map(part => this.phrase(part))}</div>
      <div class="ensemble">
        <section aria-label="Next notes">
          <h4 data-tip=${timing}>Next notes</h4>
          <div class="trio">
            ${this.dial('audioBrinSeed', 'Seed')}
            ${this.dial('audioBrinDrift', 'Drift')}
            ${this.dial('audioBrinTail', 'Tail')}
          </div>
        </section>
        <section aria-label="Live mix">
          <h4>Live mix</h4>
          <div class="trio">
            ${this.dial('audioBrinLight', 'Light')}
            ${this.dial('audioBrinWidth', 'Width')}
            ${this.dial('audioBrin', 'Level')}
          </div>
        </section>
      </div>
    </article>`
  }
}
customElements.define('brin-studio', BrinStudio)
