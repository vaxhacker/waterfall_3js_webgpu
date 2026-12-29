import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { lampWhite } from '@waterfallsim/studio/scene/color-temperature'
import type { Lamp, LightPatch } from '@waterfallsim/studio/scene/light-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { swatch } from '@waterfallsim/studio/ui/beam-diagram'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/beam-color.css'

const hint = 'Turn around the wheel for hue, move outward for saturation. Use Left and Right for hue, Up and Down for saturation. Shift moves faster. Escape cancels a drag.'
const radians = Math.PI / 180
const limit = (n: number) => Math.max(0, Math.min(1, n))
const wrap = (n: number) => (n % 360 + 360) % 360

/** A filter over the selected lamp white. The disc displays filter coordinates,
 * the handle shows the resulting fixture color, even with the dimmer off. */
class BeamColor extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    lamp: {},
  }
  declare settings: Settings
  declare lamp: Lamp
  private drag?: { pointer: number; lamp: Lamp; pad: HTMLElement; hue: number; saturation: number }
  private get hue() { return this.settings[`${this.lamp}Hue`] }
  private get saturation() { return this.settings[`${this.lamp}Color`] }

  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.drag && this.drag.lamp !== this.lamp) this.release()
  }
  private release = () => {
    const drag = this.drag
    delete this.drag
    if (drag?.pad.hasPointerCapture(drag.pointer)) drag.pad.releasePointerCapture(drag.pointer)
    window.removeEventListener('blur', this.release)
  }
  private set(hue: number, saturation: number) {
    const patch: LightPatch = {}
    if (hue !== this.hue) patch[`${this.lamp}Hue`] = hue
    if (saturation !== this.saturation) patch[`${this.lamp}Color`] = saturation
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private cancel() {
    const drag = this.drag
    this.release()
    if (drag?.lamp === this.lamp) this.set(drag.hue, drag.saturation)
  }
  private point(event: PointerEvent) {
    if (event.type === 'pointerdown') {
      if (this.drag || event.button !== 0 || !event.isPrimary) return
      const pad = event.currentTarget as HTMLElement
      pad.focus({ preventScroll: true })
      pad.setPointerCapture(event.pointerId)
      this.drag = { pointer: event.pointerId, lamp: this.lamp, pad, hue: this.hue, saturation: this.saturation }
      window.addEventListener('blur', this.release)
    }
    if (!this.drag || this.drag.pointer !== event.pointerId || this.drag.lamp !== this.lamp) return
    const r = this.drag.pad.getBoundingClientRect()
    const x = (event.clientX - r.left) * 2 / r.width - 1
    const y = (event.clientY - r.top) * 2 / r.height - 1
    const radius = Math.hypot(x, y)
    if (radius < .035) this.set(this.hue, 0)
    else this.set(wrap(Math.round(Math.atan2(x, -y) / radians)), Number(limit(radius).toFixed(2)))
  }
  private key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const amount = e.shiftKey ? 10 : 1
    const dx = +('ArrowRight' === e.key) - +('ArrowLeft' === e.key)
    const dy = +('ArrowUp' === e.key) - +('ArrowDown' === e.key)
    if (e.key === 'Escape' && this.drag) this.cancel()
    else if (this.drag) return
    else if (dx) this.set(wrap(this.hue + dx * amount), this.saturation)
    else if (dy) this.set(this.hue, Number(limit(this.saturation + dy * amount / 100).toFixed(2)))
    else if (e.key === 'Home' || e.key === 'End') this.set(this.hue, +(e.key === 'End'))
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  protected override render() {
    const kelvin = this.settings[`${this.lamp}Kelvin`]
    const white = swatch(lampWhite(kelvin, this.settings[`${this.lamp}Tint`]))
    const angle = this.hue * radians
    const radius = 50 * this.saturation
    const position = `left:${50 + radius * Math.sin(angle)}%;top:${50 - radius * Math.cos(angle)}%`
    const values = `${this.hue}° · ${Math.round(100 * this.saturation)}%`
    return html`<div class="display">
      <div class="reading"><b>${this.lamp} color</b><span>${values}</span></div>
      <div class="bezel">
        <div class="wheel" tabindex="0" role="group" style=${`--white:${white}`}
          aria-label=${`${this.lamp} color wheel · ${values}`} aria-description=${hint} data-tip=${hint}
          @pointerdown=${this.point} @pointermove=${this.point} @pointerup=${this.release}
          @pointercancel=${this.cancel} @lostpointercapture=${this.release} @keydown=${inputDispatcher.focused(this.key)}>
        </div>
        <div class="index" style=${`--angle:${this.hue}deg`}></div>
        <div class="pointer"><i style=${position}></i></div>
      </div>
      <div class="reading"><span>White · ${Math.round(kelvin)} K</span>
        <span class="source" ?data-lit=${this.settings[`${this.lamp}Power`] > 0}>
          ${this.settings[`${this.lamp}Power`] ? 'On' : 'Off'}
        </span>
      </div>
    </div>`
  }
}
customElements.define('beam-color', BeamColor)
