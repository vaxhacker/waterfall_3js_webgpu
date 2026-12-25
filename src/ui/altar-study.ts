import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { altarKeys, type AltarSettings } from '../sim/altar'
import { height, projection, width } from './altar-projection'
import { watchMeter } from './window-stack'
import styles from './styles/altar-study.css'

const limit = 48
const pulse = 2*Math.PI/2.4

// Concentric circles and waxing/waning moons are cut into the fixed
// backplate. Only the sight at the rim moves when the model turns.
const heavens = html`<svg aria-hidden="true" viewBox="-240 -240 480 480" class="heavens" fill="none">
  <defs>
    <linearGradient id="leaf" x2=".8" y2=".9">
      <stop stop-color="#875439"/><stop offset=".38" stop-color="#f2c27c"/>
      <stop offset=".59" stop-color="#a45f3a"/><stop offset="1" stop-color="#ffe3a2"/>
    </linearGradient>
  </defs>
  <g stroke="url(#leaf)">
    <circle r="233" stroke-width="2"/>
    <circle r="226"/><circle r="215" stroke-width="6" stroke-dasharray="1.25 4.379"/>
    <circle r="208"/><circle r="166"/><circle r="161"/>
    <circle r="154" stroke-width="5" stroke-dasharray="1.2 6.86"/>
  </g>
  <g stroke="#f6c881">
    ${Array.from({length:24}, (_,i) => svg`<g transform=${`rotate(${i*15})`}>
      <path d="M0-223v13M0-164v13" stroke-width="2"/>
      <path d="M-1-200Q48-184 86-113Q102-164 101-172" stroke-opacity=".17"/>
      ${i%3 ? svg`<path d="M0-196L2-188 8-185 2-183 0-175-2-183-8-185-2-188Z" fill="#e0b779"/>`
      : svg`<circle cy="-186" r="17"/><circle cy="-186" r="13" fill="#261735"/>
        <path d="M3-199a13 13 0 0 0 0 26q-14-13 0-26Z" fill="#f1bd77" stroke="none"/>`}
    </g>`)}
  </g>
</svg>`

// Orbiting this local model never writes a scene setting or moves its camera.
export class AltarStudy extends LitElement {
  static override styles = [styles]
  static override properties = {
    settings: {attribute: false}, running: {type: Boolean}, readTime: {attribute: false},
    sample: {type: Boolean}, angle: {state: true}, detail: {state: true},
  }
  declare settings: AltarSettings
  declare running?: boolean
  declare sample?: boolean
  declare readTime?: () => number
  declare angle: number
  declare private detail: boolean
  private visible = false
  private frame = 0
  private previous?: { state: AltarSettings; angle: number; detail: boolean; ratio: number; model: ReturnType<typeof projection> }
  private drag: { id: number; x: number; start: number } | undefined
  private release?: () => void

  constructor() {
    super()
    this.angle = 13
    this.detail = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.release = watchMeter(this, visible => {
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
    window.addEventListener('blur', this.stop)
  }
  override disconnectedCallback() {
    this.release?.()
    document.removeEventListener('visibilitychange', this.sync)
    window.removeEventListener('blur', this.stop)
    this.visible = false
    this.drag = undefined
    this.sync()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const old = changed.get('settings')
    return changed.size !== 1 || !old || altarKeys.some(key => old[key] !== this.settings[key])
  }
  protected override updated() {
    this.sync()
  }
  private readonly sync = () => {
    const active = this.isConnected && this.visible && !document.hidden && !!this.settings
    if (!active) this.stop()
    const animate = !!(active && this.running && this.settings.altarPulse && this.settings.sigil)
    if (animate && !this.hasAttribute('lit')) {
      this.style.setProperty('--phase', `${-((this.readTime?.() ?? 0) % pulse + pulse*.25)}s`)
    }
    this.toggleAttribute('lit', animate)
    if (active) this.frame ||= requestAnimationFrame(this.paint)
    else {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }
  private readonly paint = () => {
    this.frame = 0
    const s = this.settings
    const last = this.previous
    // Keep moving views responsive. Resize all layers in the paint callback
    // so a change in backing resolution never exposes an empty canvas.
    const ratio = this.sample ? 0.75 : this.drag ? 0.5 : 1
    const changed = !last || last.state.altarForm !== s.altarForm || last.angle !== this.angle ||
      last.detail !== this.detail || last.ratio !== ratio
    const model = changed ? projection(s.altarForm,this.angle,this.detail,ratio) : last.model
    const layer = (selector: string) => {
      const canvas = this.renderRoot.querySelector<HTMLCanvasElement>(selector)
      if (!canvas) return
      if (canvas.width !== width*ratio) canvas.width = width*ratio
      if (canvas.height !== height*ratio) canvas.height = height*ratio
      return canvas.getContext('2d')
    }
    if (changed || last.state.altarStone !== s.altarStone) {
      const stone = layer('.stone')
      const gilt = layer('.gilt')
      if (stone && gilt) model.solid(stone,gilt,s)
    }
    const recut = changed || last.state.altarMark !== s.altarMark ||
      last.state.altarStroke !== s.altarStroke || last.state.altarScale !== s.altarScale
    if (recut) {
      const cut = layer('.cut')
      if (cut) model.engrave(cut,s)
    }
    if (recut || last.state.sigil !== s.sigil || last.state.altarHue !== s.altarHue ||
      last.state.altarTrim !== s.altarTrim) {
      const lamp = layer('.lamp')
      if (lamp) model.lamp(lamp,s)
    }
    this.previous = { state: s, angle: this.angle, detail: this.detail, ratio, model }
  }

  private turn(deg: number) {
    this.angle = Math.min(limit, Math.max(-limit, Math.round(deg)))
  }
  private readonly key = (e: KeyboardEvent) => {
    if (this.sample) return
    const step = e.shiftKey ? 10 : 2
    switch(e.key) {
      case 'ArrowUp': case 'ArrowRight': this.turn(this.angle+step); break
      case 'ArrowDown': case 'ArrowLeft': this.turn(this.angle-step); break
      case 'Home': this.turn(-limit); break
      case 'End': this.turn(limit); break
      case 'Enter': this.turn(0); break
      case 'Escape':
        if (!this.drag) return
        this.turn(this.drag.start)
        this.stop()
        break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private readonly begin = (e: PointerEvent) => {
    if (this.sample || !e.isPrimary || e.button !== 0 || this.drag) return
    const target = this.renderRoot.querySelector('figure')
    if (!target) return
    target.focus({preventScroll:true})
    target.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, start: this.angle, x:e.clientX }
  }
  private readonly move = (e: PointerEvent) => {
    if (this.drag?.id === e.pointerId)
      this.turn(this.drag.start - (e.clientX - this.drag.x)*140/Math.max(1, this.clientWidth))
  }
  private readonly stop = () => {
    if (!this.drag) return
    const figure = this.renderRoot.querySelector('figure')
    if (figure?.hasPointerCapture(this.drag.id)) figure.releasePointerCapture(this.drag.id)
    this.drag = undefined
    if (this.previous?.ratio !== 1) this.requestUpdate()
  }
  private readonly end = (e: PointerEvent) => {
    if (this.drag?.id === e.pointerId) this.stop()
  }
  protected override render() {
    const s = this.settings
    const hint = 'Drag to turn the model. Arrow keys rotate it. Enter centres the view. The scene camera stays put.'
    const access = this.sample ? `${s.altarStone} · ${s.altarForm} · ${s.altarMark}` : 'Turn preview'
    return html`<figure role=${this.sample ? 'img' : 'slider'} tabindex=${this.sample ? nothing : 0}
      aria-label=${access} aria-description=${this.sample ? nothing : hint}
      aria-valuemin=${this.sample ? nothing : -limit} aria-valuemax=${this.sample ? nothing : limit}
      aria-valuenow=${this.sample ? nothing : this.angle}
      aria-valuetext=${this.sample ? nothing : `${this.angle} degrees`}
      @pointerdown=${this.begin} @pointermove=${this.move}
      @pointerup=${this.end} @lostpointercapture=${this.end} @pointercancel=${this.end} @keydown=${this.key}>
        <div class="plate" ?data-detail=${this.detail} style=${`--floor:${1-s.altarPulse/50}; --pulse:${pulse}s; --gilt:${s.altarGilt/100};`}>
          <div class="halo"></div>
          ${heavens}
          <div class="pool"></div>
          ${this.sample ? nothing : html`<div class="sight" style=${`--angle:${this.angle}deg`}></div>`}
          <canvas class="stone"></canvas>
          <canvas class="gilt"></canvas>
          <canvas class="cut"></canvas>
          <canvas class="lamp"></canvas>
        </div>
    </figure>
    ${this.sample ? nothing : html`<div class="tools">
      <button type="button" aria-label="Centre preview" data-tip="Face the altar head on. Enter also centres the view."
        @click=${() => this.turn(0)}>
        <svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5"/>
          <path d="M10 1v5m0 8v5M1 10h5m8 0h5"/><circle cx="10" cy="10" r="1"/></svg>
        <span>Centre</span>
      </button>
      <div class="angle" @pointerdown=${this.begin} data-tip=${hint} aria-hidden="true">
        <svg viewBox="0 0 20 20"><path d="M1 10h18M5 6l-4 4 4 4m10-8 4 4-4 4"/></svg>
        <span>Turn</span> <output>${this.angle}°</output>
      </div>
      <button type="button" aria-label="Inspect engraving" aria-pressed=${this.detail}
        data-tip=${this.detail ? 'Show the whole altar.' : 'Zoom in on the engraving and surface finish.'}
        @click=${() => { this.detail = !this.detail }}>
        <svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="8" cy="8" r="6"/>
          <path d="M12.5 12.5 18 18M5 8h6"/>${this.detail ? nothing : svg`<path d="M8 5v6"/>`}</svg>
        <span>Inspect</span>
      </button>
    </div>`}`
  }
}
customElements.define('altar-study',AltarStudy)
