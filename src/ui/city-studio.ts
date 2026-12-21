import { html } from 'lit'
import type { CityFrame } from '../sim/city'
import { cityPresets } from '../sim/city-design'
import { busAudible } from '../sim/mixer'
import { pitchName } from '../sim/note'
import { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'
import { paintStreet, trafficLights } from './city-street'
import styles from './styles/city.css'

const gesture = 'Drag across the street for Traffic and up to move farther from the curb. Shift makes smaller changes. Headlights follow passing cars.'

export class CityStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly change = () => this.requestUpdate()
  private painted = false
  private street?: HTMLCanvasElement
  private notes?: HTMLElement
  private crossings?: HTMLElement
  private drag: { id: number, x: number, y: number, traffic: number, distance: number } | undefined

  constructor() {
    super()
    new VisibleMeter(this, 46, () => {
      // The mixer also mounts hidden sibling editors on this strip.
      if (!this.painted) {
        paintStreet(this.renderRoot.querySelector<HTMLCanvasElement>('.background')!)
        this.painted = true
      }
      return !this.status && !this.reduced.matches
    },
      () => this.paint(this.readVoice?.()), () => this.paint())
  }

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.change)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.change)
    this.drag = undefined
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.street = this.renderRoot.querySelector<HTMLCanvasElement>('.traffic')!
    this.notes = this.renderRoot.querySelector<HTMLElement>('.notes')!
    this.crossings = this.renderRoot.querySelector<HTMLElement>('.crossings')!
  }
  private paint(frame?: CityFrame) {
    if (!this.street || !this.notes || !this.crossings) return
    trafficLights(this.street, frame)
    const keys = frame?.pitches?.map(pitchName).join('  ') ?? ''
    if (this.notes.textContent !== keys) this.notes.textContent = keys
    const count = frame?.cars?.length ?? 0
    const message = count ? (count === 1 ? '1 car' : count + ' cars') : ''
    if (this.crossings.textContent !== message) this.crossings.textContent = message
  }

  private get status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!s.audioLevel) return 'Master at zero'
    if (s.audioMixDroneMute >= 0.5) return 'Drone muted'
    if (!busAudible(s, 'Drone')) return 'Another strip soloed'
    if (!s.audioCity) return s.routes.audioCity ? 'Level at zero' : 'Raise Level to play'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5) return 'Return soloed'
    if (Math.max(s.audioMixDroneDry, s.audioMixDroneTapeA, s.audioMixDroneTapeB) <= -60) return 'Dry and sends off'
    if (!s.audioCitySirens && !s.audioCitySkyline && !s.audioCityChords && (!s.audioCityTraffic || !(s.audioCitySpray || s.audioCityEngines)))
      return 'Raise a sound layer'
    return ''
  }

  private streetDrag(e: PointerEvent) {
    if (!e.isPrimary) return
    const target = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown' && !this.drag && e.button === 0) {
      e.preventDefault()
      target.setPointerCapture(e.pointerId)
      const s = this.settings
      this.drag = {
        id: e.pointerId, x: e.clientX, y: e.clientY, traffic: s.audioCityTraffic, distance: s.audioCityDistance,
      }
      target.classList.add('dragging')
      return
    }
    const d = this.drag
    if (d?.id !== e.pointerId) return
    if (e.type === 'pointermove') {
      const step = e.shiftKey ? 0.25 : 1
      const traffic = Math.round(d.traffic + (e.clientX - d.x) * step * 44 / target.clientWidth)
      const distance = Math.round(d.distance + (d.y - e.clientY) * step * 97 / target.clientHeight)
      const audioCityTraffic = Math.min(30, Math.max(0, traffic))
      const audioCityDistance = Math.min(80, Math.max(4, distance))
      if (audioCityTraffic !== this.settings.audioCityTraffic || audioCityDistance !== this.settings.audioCityDistance)
        this.tune({ audioCityTraffic, audioCityDistance })
      return
    }
    if (e.type === 'pointercancel') this.tune({ audioCityTraffic: d.traffic, audioCityDistance: d.distance })
    target.classList.remove('dragging')
    this.drag = undefined
  }

  protected override render() {
    const s = this.settings
    const status = this.status
    const layers = s.audioCityEngines || s.audioCitySpray
    const sirensOnly = !s.audioCitySkyline && !s.audioCityChords && (!s.audioCityTraffic || !layers)
    return html`<article aria-label="2815">
      <header>
        <div class="panel">
          <h3 aria-label="2815">
            <svg viewBox="0 0 254 72" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
              <path id="digits" d="M16 18Q18 8 27 8H61Q68 8 66 17L64 26Q63 32 54 35L16 45Q10 47 8 56L7 63H58
                M94 8H124Q133 8 131 16L128 28Q126 35 119 35H86Q78 35 80 27L82 16Q84 8 94 8Z
                M86 35Q78 35 76 42L73 55Q71 63 80 63H113Q121 63 123 55L126 43Q128 35 119 35
                M146 19L163 8L150 63M245 8H196L189 35H228Q239 35 236 45L233 55Q231 63 220 63H182"/>
              <use href="#digits" />
            </svg>
          </h3>
          <div class="subtitle">Midnight traffic</div>
          <preset-picker compact instant subject="2815" .settings=${s} .recipes=${cityPresets}></preset-picker>
          <div class="status" ?data-live=${!status}>${status || (sirensOnly ? 'Distant sirens only' : 'Playing on Drone')}</div>
        </div>
        <div class="street" role="img" aria-label="Traffic on wet asphalt" aria-description=${gesture} data-tip=${gesture}
          @pointerdown=${this.streetDrag} @pointermove=${this.streetDrag} @pointerup=${this.streetDrag}
          @pointercancel=${this.streetDrag} @lostpointercapture=${this.streetDrag}>
          <canvas class="background"></canvas>
          <canvas class="traffic" width="720" height="240"></canvas>
          <span class="readout">${s.audioCityTraffic} cars/min · ${s.audioCityDistance} m</span>
        </div>
      </header>
      <div class="banks">
        <section class="motion" aria-label="Passing cars">
          <h4>Passing cars <small>${!s.audioCityTraffic ? 'Traffic off' : 'Speed on next car'}</small></h4>
          <div class="dials">
            ${this.dial('audioCityTraffic', 'Traffic')}
            ${this.dial('audioCitySpeed', 'Speed')}
            ${this.dial('audioCityDistance', 'Distance')}
          </div>
        </section>
        <section class="mix" aria-label="Street mix">
          <h4>Street mix <small class="crossings"></small><small>${!layers ? 'Cars off' : !s.audioCityTraffic ? 'Raise Traffic' : ''}</small></h4>
          <div class="dials">
            ${this.dial('audioCityEngines', 'Engines')}
            ${this.dial('audioCitySpray', 'Spray')}
            ${this.dial('audioCitySkyline', 'Skyline')}
          </div>
        </section>
        <section class="distance" aria-label="In the distance">
          <h4>In the distance <small class="notes"></small><small>${!s.audioCityChords ? 'Chords off' : ''}</small></h4>
          <div class="dials">
            ${this.dial('audioCitySirens', 'Sirens')}
            ${this.dial('audioCityChords', 'Chords')}
            ${this.dial('audioCityDetune', 'Detune')}
          </div>
        </section>
        <section class="output" aria-label="Output">
          <h4>Output <small>Drone strip</small></h4>
          <div class="dials">
            ${this.dial('audioCityTone', 'Tone')}
            ${this.dial('audioCityWidth', 'Width')}
            ${this.dial('audioCity', 'Level')}
          </div>
        </section>
      </div>
    </article>`
  }
}

customElements.define('city-studio', CityStudio)
