import { requiredElements } from './required-element'
import { html, LitElement, type PropertyValues } from 'lit'
import type { Settings } from '../sim/settings'
import { watchMeter } from './window-stack'
import { growroomKeys, details } from './growroom-settings'
import { specimen } from './growroom-leaf'
import { glasshouse, height } from './growroom-glass'
import { paintBank } from './growroom-bank'
import styles from './styles/growroom-view.css'

// Layers have different dependencies. Editing a bank never redraws the
// specimen or the metalwork. The small sway is composited by the browser.
export class GrowroomView extends LitElement {
  static override properties = {
    settings: { attribute: false },
    running: { type: Boolean },
  }
  static override styles = [styles]
  declare settings: Settings
  declare running?: boolean
  private visible = false
  private release: (() => void) | undefined
  private resize = new ResizeObserver(() => this.sync())
  private frame = 0
  private previous?: Settings

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.release = watchMeter(this, visible => {
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    this.release?.()
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.sync()
    super.disconnectedCallback()
  }
  protected override updated() {
    this.sync()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const old = changes.get('settings')
    return !old || changes.size !== 1 || growroomKeys.some(key => this.settings[key] !== old[key]) ||
      old.sway !== this.settings.sway || old.breeze !== this.settings.breeze || old.hempFlex !== this.settings.hempFlex
  }

  private readonly sync = () => {
    const showing = this.visible && this.isConnected && !document.hidden
    const s = this.settings
    this.toggleAttribute('moving', !!(showing && this.running && s?.foliage && s.sway && s.breeze &&
      (s.hemp || s.shrubs || s.grass || s.foreground)))
    if (showing && s) this.frame ||= requestAnimationFrame(this.paint)
    else {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }
  private readonly paint = () => {
    this.frame = 0
    const s = this.settings
    const previous = this.previous
    const width = this.clientWidth
    if (!width || !this.clientHeight) return
    const scale = Math.min(2, Math.max(1.5, devicePixelRatio), 1440 / width, 480 / this.clientHeight)
    const w = Math.round(width * scale)
    const h = Math.min(480, Math.round(this.clientHeight * scale))
    const resize = (canvas: HTMLCanvasElement, width: number, height: number) => {
      if (canvas.width === width && canvas.height === height) return false
      canvas.width = width
      canvas.height = height
      return true
    }
    const layer = requiredElements(this.renderRoot)<HTMLCanvasElement>
    const glass = layer('.glass')
    if (resize(glass, w, h) || !previous) {
      const c = glass.getContext('2d', { alpha: false })
      if (c) {
        c.setTransform(h / height, 0, 0, h / height, 0, 0)
        glasshouse(c, w / h * height)
      }
    }
    const bank = layer('.bank')
    if (resize(bank, w, h) || !previous || growroomKeys.some(key => s[key] !== previous[key])) {
      const c = bank.getContext('2d')
      if (c) {
        c.resetTransform()
        c.clearRect(0, 0, w, h)
        c.setTransform(h / height, 0, 0, h / height, 0, 0)
        paintBank(c, w / h * height, s)
      }
    }
    if (!previous || previous.hempForm !== s.hempForm || details.some(key => s[key] !== previous[key])) {
      const c = layer('.specimen').getContext('2d')
      if (c) {
        c.setTransform(2, 0, 0, 2, 0, 0)
        c.clearRect(0, 0, 240, 240)
        specimen(c, s)
      }
    }
    this.previous = s
  }

  protected override render() {
    const s = this.settings
    const sway = Math.min(1.8, s.sway * (0.55 + 0.64 * s.hempFlex))
    const period = 5 / Math.max(0.24, s.breeze)
    const state = !s.foliage ? 'Vegetation off' : s.plantLayout + ', hemp density ' + s.hemp + '%'
    return html`<div role="img" aria-label=${'Illustrated bank. ' + state + '. Leaf sample. ' + s.hempForm}>
      <canvas class="glass"></canvas>
      <canvas class="bank" style=${`--bend:${sway}deg;--period:${period}s`}></canvas>
      <canvas class="specimen" width="480" height="480"></canvas>
    </div>`
  }
}
customElements.define('growroom-view', GrowroomView)
