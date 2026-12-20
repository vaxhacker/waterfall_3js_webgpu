import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { busAudible } from '../sim/mixer'
import { steelAngle, steelDegree, steelName, steelPitch, steelPresets, steelStroke } from '../sim/steel-pan-design'
import { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'
import styles from './styles/steel-pan.css'

const playingTip = 'Tap a note or sweep across the steel. Left and right move around a ring, up and down change octave. Space or Enter strikes. Hold Shift for a soft touch.'
const notes = Array.from({ length: 25 }, (_, i) => i)
const outer = 'M-32 149 Q-28 135 -4 136 Q30 134 34 151 L44 189 Q48 210 17 213 Q-3 215 -28 211 Q-49 208 -44 186Z'
const inner = 'M-12 62 Q-11 50 0 50 Q12 50 14 65 L25 109 Q30 129 3 129 Q-28 130 -26 111Z'
const centre = 'M-42 1 A42 41 0 1 1 42 1 A42 41 0 1 1 -42 1Z'
const metal = svg`
  <defs>
    <linearGradient id="polish" x1=".1" x2=".87" y1=".04" y2=".92">
      <stop stop-color="#375462"/><stop offset=".22" stop-color="#f3f9ec"/>
      <stop offset=".38" stop-color="#667681"/><stop offset=".52" stop-color="#203747"/>
      <stop offset=".65" stop-color="#a9c6cf"/><stop offset=".84" stop-color="#fff3cb"/>
      <stop offset="1" stop-color="#677b7f"/>
    </linearGradient>
    <radialGradient id="plate" cx=".48" cy=".39" r=".69">
      <stop stop-color="#0a283d" stop-opacity=".8"/>
      <stop offset=".48" stop-color="#133348" stop-opacity=".75"/>
      <stop offset=".7" stop-color="#426175" stop-opacity=".39"/>
      <stop offset=".81" stop-color="#abc7c5" stop-opacity=".28"/>
      <stop offset=".89" stop-color="#345369" stop-opacity=".66"/>
      <stop offset=".97" stop-color="#092033"/>
    </radialGradient>
    <radialGradient id="gold" cx=".47" cy=".48" r=".58">
      <stop stop-color="#432924"/><stop offset=".6" stop-color="#5d3627"/>
      <stop offset=".8" stop-color="#9f6544"/><stop offset=".87" stop-color="#ffdf96"/>
      <stop offset="1" stop-color="#4e3125"/>
    </radialGradient>
    <radialGradient id="dimple" cx=".5" cy=".34">
      <stop stop-color="#0f1c25"/><stop offset=".53" stop-color="#334655"/>
      <stop offset=".91" stop-color="#dce4de"/><stop offset="1" stop-color="transparent"/>
    </radialGradient>
    <pattern id="peen" width="41" height="41" patternUnits="userSpaceOnUse">
      ${notes.map(i => svg`<circle cx=${(i*13)%41} cy=${(i*i*7)%41} r=${3+(i%4)} fill="url(#dimple)"/>`)}
    </pattern>
    <radialGradient id="tap">
      <stop stop-color="#6e3116"/><stop offset=".68" stop-color="#b35624"/>
      <stop offset=".93" stop-color="#ffc882"/><stop offset="1" stop-color="#fff6da"/>
    </radialGradient>
  </defs>
  <circle r="235" fill="none" stroke="url(#polish)" stroke-width="6"/>
  <circle r="227" fill="none" stroke="#0b2630" stroke-width="4"/>
  <circle r="221" fill="none" stroke="#ffdeac" stroke-width="4" stroke-dasharray="1.6 8.04"/>
  <circle r="215" fill="url(#peen)" opacity=".14"/>
  <circle r="132" fill="none" stroke="#112832" stroke-width="1.4"/>
  <circle r="46" fill="none" stroke="url(#polish)" stroke-width="2"/>
`

function noteField(root: number, note: number, selected: number) {
  const angle = steelAngle(note)
  const top = note === 24
  const low = note < 12
  const shape = top ? centre : low ? outer : inner
  const y = top ? 0 : low ? 175 : 97
  const hz = steelPitch(root, note)
  const name = steelName(hz)
  const label = `${name} · ${hz.toFixed(1)} Hz`
  return svg`<g transform=${`rotate(${angle})`} class=${low ? 'low' : top ? 'top' : 'high'}
      data-note=${note} role="button" aria-label=${`Strike ${label}`} aria-description=${playingTip}
      tabindex=${selected === note ? '0' : '-1'} data-tip=${`${label}. ${playingTip}`}>
    <path d=${shape} stroke="#071923" stroke-width="5" fill="none"/>
    <path d=${shape} stroke="url(#polish)" stroke-width="2" fill=${top ? 'url(#gold)' : 'url(#plate)'}/>
    <path d=${shape} class="flare" fill="url(#tap)" stroke="#ffe5ac" stroke-width="2"/>
    <text transform=${`translate(0 ${y}) rotate(${-angle})`} dy=".34em"
      >${name.slice(0, -1)}<tspan dy=".23em">${name.slice(-1)}</tspan></text>
  </g>`
}

export class SteelPan extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly hands = new Map<number, number>()
  private readonly glow = new Float32Array(25)
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private cursor = 0
  private lastNote = -1
  private step = -1
  private bar = -1
  private reach = -1
  private hits = -1
  private root = 0
  private fields: SVGGElement[] = []
  private ticks: HTMLElement[] = []

  constructor() {
    super()
    new VisibleMeter(this, 42, () => this.running && this.settings.audioSteel > 0, () => this.paint())
  }

  override disconnectedCallback() {
    this.hands.clear()
    super.disconnectedCallback()
  }

  private remember(note: number) {
    const field = this.fields[note]
    if (!field) return
    this.fields[this.cursor]?.setAttribute('tabindex', '-1')
    this.cursor = note
    field.setAttribute('tabindex', '0')
    field.focus({ preventScroll: true })
    this.pitch(note)
  }

  private play(note: number, velocity: number) {
    this.remember(note)
    if (this.settings.audioSteel > 0) this.playNote(note, velocity)
  }

  private key(event: KeyboardEvent) {
    const note = Number((event.target as SVGGElement).dataset.note)
    if (!Number.isInteger(note)) return
    const base = note < 12 ? 0 : 12
    const start = note % 12
    let target = note
    switch (event.key) {
      case 'ArrowLeft': target = base + (start + 5) % 12; break
      case 'ArrowRight': target = base + (start + 7) % 12; break
      case 'ArrowUp': target = note <= 12 ? note + 12 : note; break
      case 'ArrowDown': target = note >= 12 ? note - 12 : note; break
      case 'Home': target = 0; break
      case 'End': target = 24; break
      case ' ':
      case 'Enter': this.play(note, event.shiftKey ? 0.43 : 0.92); break
      default: return
    }
    if (target !== note) this.remember(target)
    event.preventDefault()
    event.stopPropagation()
  }

  private touch(event: PointerEvent) {
    const down = event.type === 'pointerdown'
    if (down ? event.button !== 0 : !this.hands.has(event.pointerId)) return
    const target = this.shadowRoot?.elementFromPoint(event.clientX, event.clientY)
    const key = target?.closest<SVGGElement>('[data-note]')
    if (!key) return
    const note = Number(key.dataset.note)
    if (this.hands.get(event.pointerId) === note) return
    event.preventDefault()
    if (down) (event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId)
    this.hands.set(event.pointerId, note)
    const velocity = event.pointerType === 'pen' ? 0.24 + event.pressure * 0.76 : down ? 0.94 : 0.71
    this.play(note, event.shiftKey ? 0.43 : velocity)
  }

  private pitch(note: number) {
    if (note === this.lastNote && this.root === this.settings.audioRoot) return
    this.root = this.settings.audioRoot
    this.lastNote = note
    const hz = steelPitch(this.root, note)
    const pitch = this.renderRoot.querySelector('.pitch')
    const frequency = this.renderRoot.querySelector('.hz')
    if (pitch) pitch.textContent = steelName(hz)
    if (frequency) frequency.textContent = `${hz.toFixed(1)} Hz`
  }

  // The read head and the plate highlights come from the sounding clock.
  // Keep them independent of the authored controls and keyboard focus.
  private paint() {
    const live = this.running && this.settings.audioSteel > 0
    const voice = live ? this.readVoice?.() : undefined
    const step = live && Math.round(this.settings.audioSteelHits) ? this.beatClock?.() ?? -1 : -1
    const bar = Math.max(0, Math.floor(step / 16))
    if (this.bar !== bar || this.hits !== this.settings.audioSteelHits || this.reach !== this.settings.audioSteelReach) {
      this.bar = bar
      this.hits = this.settings.audioSteelHits
      this.reach = this.settings.audioSteelReach
      this.ticks.forEach((tick, i) => {
        const hit = steelStroke(this.settings, bar * 16 + i)
        tick.style.height = hit ? `${28 + hit.note * 3}%` : '3px'
        tick.toggleAttribute('data-hit', !!hit)
      })
    }
    if (step !== this.step) {
      this.ticks[this.step % 16]?.removeAttribute('data-now')
      this.step = step
      this.ticks[step % 16]?.setAttribute('data-now', '')
    }
    this.glow.fill(0)
    for (const [note, strength] of voice?.points ?? []) {
      this.glow[note] = this.motion.matches ? 0 : Math.max(this.glow[note] ?? 0, strength)
    }
    for (const [note, key] of this.fields.entries()) {
      const level = Math.round((this.glow[note] ?? 0) * 15) / 15
      if (key.style.getPropertyValue('--strike') === String(level)) continue
      key.style.setProperty('--strike', String(level))
    }
    if (voice?.note !== undefined && !this.hands.size) this.pitch(voice.note)
  }

  protected override firstUpdated() {
    this.fields = Array.from(this.renderRoot.querySelectorAll<SVGGElement>('[data-note]'))
    this.ticks = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.pattern i'))
  }

  protected override updated() {
    if (!this.running || !this.settings.audioSteel || this.root !== this.settings.audioRoot) this.pitch(this.cursor)
    this.paint()
  }

  private status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!s.audioSteel) return 'Raise Level to play'
    if (!s.audioLevel) return 'Master volume at zero'
    if (!busAudible(s, 'Steel')) return s.audioMixSteelMute >= 0.5 ? 'Steel pan muted' : 'Another strip soloed'
    return Math.round(s.audioSteelHits) ? 'Rhythm on' : 'Play by hand'
  }

  protected override render() {
    const s = this.settings
    return html`<section>
      <div class="stage">
        <div class="pan">
          <svg viewBox="-240 -240 480 480" role="group" aria-label="Steel pan notes"
            aria-description=${playingTip}
            @pointerdown=${this.touch} @pointermove=${this.touch}
            @lostpointercapture=${(event: PointerEvent) => this.hands.delete(event.pointerId)}
            @keydown=${this.key}
            @click=${(event: MouseEvent) => {
              if (event.detail) return
              const el = (event.target as Element).closest<SVGGElement>('[data-note]')
              if (el) this.play(Number(el.dataset.note), 0.92)
            }}>
            ${metal}
            ${guard([s.audioRoot], () => notes.map(note => noteField(s.audioRoot, note, this.cursor)))}
          </svg>
        </div>
        <div class="tips" data-tip=${playingTip}>
          <strong>Tap or sweep</strong><span>← → ring</span><span>↑ ↓ octave</span><span>Space strikes</span>
        </div>
      </div>
      <div class="desk">
        <preset-picker instant compact .recipes=${steelPresets} .settings=${s} subject="Steel pan"></preset-picker>
        <div class="display">
          <div class="last" data-tip="Pitch and target frequency of the last strike or the selected note. Each inner ring sounds an octave higher.">
            <b class="pitch"></b><span class="hz"></span>
          </div>
          <div class="rhythm" data-tip="One bar at the shared tempo. Tall marks are higher notes. Set Hits per bar to zero to play by hand.">
            <div><strong>${this.status()}</strong><span>${Math.round(s.audioTempo)} BPM</span></div>
            <div class="pattern" aria-hidden="true">${Array.from({ length: 16 }, () => html`<i></i>`)}</div>
          </div>
        </div>
        <div class="bank">
          ${this.dial('audioSteel', 'Level')}
          ${this.dial('audioSteelMallet', 'Mallet')}
          ${this.dial('audioSteelRing', 'Ring')}
          ${this.dial('audioSteelBloom', 'Bloom')}
          ${this.dial('audioSteelHits', 'Hits per bar')}
          ${this.dial('audioSteelReach', 'Reach')}
        </div>
        <div class="caption">
          <span>Set Hits to 0 for manual play</span>
          <span data-tip="The rhythm uses a major pentatonic scale. Reach counts steps above the lowest note.">
            Reach · ${steelName(steelPitch(s.audioRoot, 0))}–${steelName(steelPitch(s.audioRoot, steelDegree(s.audioSteelReach)))}
          </span>
        </div>
      </div>
    </section>`
  }
}
customElements.define('steel-pan', SteelPan)
