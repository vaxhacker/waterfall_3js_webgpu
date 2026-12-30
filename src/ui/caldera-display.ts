import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { calderaFireKeys, calderaKeys } from '@waterfallsim/studio/scene/material-studio'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { calderaRenderer, frame } from '@waterfallsim/studio/ui/caldera-lava'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/caldera-display.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const drop = `--lip:${100 * frame.lip / frame.height}%;--drop:${100 * (frame.pool - frame.lip) / frame.height}%`
const tip = 'Drag between the lip and the pool to set where the lava forms a crust. Use the arrow keys for 1% steps. Double-click to reset.'
const changed = (a?: Settings, b?: Settings) => a !== b && (!a || !b || [...calderaKeys, ...calderaFireKeys].some(key => a[key] !== b[key]))

/** The moving sample is a separate meter. Keep the control under the
 * pointer even when a live mapping moves the solidification boundary. */
class CalderaDisplay extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false, hasChanged: changed },
    target: { type: Number },
    readTime: { attribute: false },
    moving: { type: Boolean },
    sample: { type: Boolean },
  }
  declare settings: Settings
  declare target: number
  declare readTime?: () => number
  declare moving: boolean
  declare sample: boolean

  private draw: ReturnType<typeof calderaRenderer> | undefined
  private elapsed = 0
  private lastTime: number | undefined
  private distance = 0
  private dirty = false
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly motionChanged = () => this.requestUpdate()
  private readonly meter = new VisibleMeter(this, 72, () => this.animating || this.dirty, () => {
    this.paint()
    // Flush a pending edit on reveal, then let an idle meter shut down.
    if (!this.animating) this.requestUpdate()
  }, () => { this.lastTime = undefined })

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motionChanged)
  }

  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motionChanged)
    super.disconnectedCallback()
  }

  private get animating() {
    return !!this.draw && this.moving && !!this.readTime && !this.reduced.matches
  }

  private paint() {
    if (!this.draw) {
      const ctx = this.renderRoot.querySelector('canvas')?.getContext('2d', { alpha: false })
      if (!ctx) {
        this.dirty = false
        return
      }
      this.draw = calderaRenderer(ctx)
    }
    const s = this.settings
    if (this.animating && this.meter.shown && this.readTime) {
      const time = this.readTime()
      const delta = Math.max(0, Math.min(.2, time - (this.lastTime ?? time)))
      this.lastTime = time
      if (!this.dirty && delta === 0) return
      this.elapsed += delta
      this.distance += delta * (19 + 45 * s.fluidity) / (1 + s.viscosity / 32000)
    }
    this.draw(s, this.elapsed, this.distance)
    this.dirty = false
  }

  protected override update(changes: PropertyValues<this>) {
    super.update(changes)
    // Render a static first frame even for an Apps thumbnail. Keep direct
    // manipulation immediate and coalesce live modulation at meter cadence.
    if (changes.has('settings')) this.dirty = true
    if (!this.draw || (this.meter.shown && this.dirty && (!this.moving || changes.has('target')))) this.paint()
  }

  private set(magmaFront: number) {
    if (this.target !== magmaFront) emit(this, 'tune', { magmaFront })
  }

  protected override render() {
    const front = this.settings.magmaFront
    const [, lo, hi, step] = controls.magmaFront
    const tracked = Math.abs(front - this.target) >= .5
    return html`<div class="field" style=${drop}>
      <canvas width=${frame.width} height=${frame.height} aria-hidden="true"></canvas>
      ${this.sample ? html`<span class="sample">Magma preview</span>` : nothing}
      ${tracked ? html`<span class="front-key" aria-hidden="true">
        <b>Saved ${Math.round(this.target)}%</b><b>Live ${Math.round(front)}%</b>
      </span>` : nothing}
      <div class="rail" aria-hidden="true">
        <span class="lip">Lip</span><span class="pool">Pool</span>
        ${tracked ? html`<span class="live" style=${`top:${front}%`}></span>` : nothing}
        <span class="cursor" style=${`top:${this.target}%`}>
          <b><svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 7L6 2L11 7M1 13L6 18L11 13"/>
          </svg>${Math.round(this.target)}%</b>
        </span>
      </div>
      <input type="range" aria-orientation="vertical" aria-label="Cooling front on the falls"
        .value=${String(this.target)} min=${lo} max=${hi} step=${step}
        aria-valuetext=${`${Math.round(this.target)}% from lip to pool` + (tracked ? `, live ${Math.round(front)}%` : '')} aria-description=${tip} data-tip=${tip}
        @input=${(event: Event) => this.set((event.currentTarget as HTMLInputElement).valueAsNumber)}
        @dblclick=${() => this.set(defaults.magmaFront)}>
    </div>`
  }
}
customElements.define('caldera-display', CalderaDisplay)
