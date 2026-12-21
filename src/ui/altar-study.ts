import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { altarKeys, type AltarSettings } from '../sim/altar'
import { height, projection, width } from './altar-projection'
import { watchMeter } from './window-stack'
import styles from './styles/altar-study.css'

const limit = 48
const pulse = 2*Math.PI/2.4

// Orbiting this local model never writes a scene setting or moves its camera.
export class AltarStudy extends LitElement {
  static override styles = [styles]
  static override properties = {
    settings: {attribute: false}, running: {type: Boolean}, readTime: {attribute: false},
    sample: {type: Boolean}, angle: {state: true},
  }
  declare settings: AltarSettings
  declare running?: boolean
  declare sample?: boolean
  declare readTime?: () => number
  declare angle: number
  private visible = false
  private frame = 0
  private previous?: { state: AltarSettings; angle: number; model: ReturnType<typeof projection> }
  private drag: { id: number; x: number; start: number } | undefined
  private release?: () => void

  constructor() {
    super()
    this.angle = 13
  }
  override connectedCallback() {
    super.connectedCallback()
    this.release = watchMeter(this, visible => {
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  override disconnectedCallback() {
    this.release?.()
    document.removeEventListener('visibilitychange', this.sync)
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
    const animate = !!(active && this.running && this.settings.altarPulse && this.settings.sigil)
    if (animate && !this.hasAttribute('lit')) {
      this.style.setProperty('--phase', -((this.readTime?.() ?? 0) % pulse + pulse*.25) + 's')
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
    const changed = !last || last.state.altarForm !== s.altarForm || last.angle !== this.angle
    const model = changed ? projection(s.altarForm,this.angle) : last.model
    const layer = (selector: string) => this.renderRoot.querySelector<HTMLCanvasElement>(selector)?.getContext('2d')
    if (changed || last.state.altarStone !== s.altarStone) {
      const stone = layer('.stone')
      const gilt = layer('.gilt')
      if (stone && gilt) model.solid(stone,gilt,s)
    }
    if (changed || last.state.sigil !== s.sigil || last.state.altarMark !== s.altarMark ||
      last.state.altarHue !== s.altarHue || last.state.altarStroke !== s.altarStroke ||
      last.state.altarScale !== s.altarScale || last.state.altarTrim !== s.altarTrim) {
      const lamp = layer('.lamp')
      if (lamp) model.lamp(lamp,s)
    }
    this.previous = { state: s, angle: this.angle, model }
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
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private readonly begin = (e: PointerEvent) => {
    if (this.sample || e.button !== 0 || this.drag) return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, start: this.angle, x:e.clientX }
  }
  private readonly move = (e: PointerEvent) => {
    if (this.drag?.id === e.pointerId)
      this.turn(this.drag.start - (e.clientX - this.drag.x)*140/Math.max(1, this.clientWidth))
  }
  private readonly end = (e: PointerEvent) => {
    if (this.drag?.id === e.pointerId) this.drag = undefined
  }
  protected override render() {
    const s = this.settings
    const hint = 'Drag to turn the model. Arrow keys rotate it. Enter centres the view. The scene camera stays put.'
    const access = this.sample ? nothing : 'Turn preview'
    return html`<figure role=${this.sample ? 'img' : 'slider'} tabindex=${this.sample ? nothing : 0}
      aria-label=${access} aria-description=${this.sample ? nothing : hint}
      aria-valuemin=${this.sample ? nothing : -limit} aria-valuemax=${this.sample ? nothing : limit}
      aria-valuenow=${this.sample ? nothing : this.angle}
      aria-valuetext=${this.sample ? nothing : this.angle + ' degrees'}
      @pointerdown=${this.begin} @pointermove=${this.move}
      @pointerup=${this.end} @lostpointercapture=${this.end} @pointercancel=${this.end} @keydown=${this.key}>
        <div class="plate" style=${`--floor:${1-s.altarPulse/50}; --pulse:${pulse}s; --gilt:${s.altarGilt/100};`}>
          <div class="dial"></div>
          <div class="mist"></div>
          <canvas class="stone" width=${width} height=${height}></canvas>
          <canvas class="gilt" width=${width} height=${height}></canvas>
          <canvas class="lamp" width=${width} height=${height}></canvas>
        </div>
        ${this.sample ? nothing : html`<figcaption data-tip=${hint}>
          <i></i><span>‹</span>Turn preview <output>${this.angle}°</output><span>›</span><i></i>
        </figcaption>`}
    </figure>`
  }
}
customElements.define('altar-study',AltarStudy)
