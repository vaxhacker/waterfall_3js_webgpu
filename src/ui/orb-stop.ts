import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { controls, defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import '@waterfallsim/studio/ui/precise-value'
import { valueText } from '@waterfallsim/studio/ui/spheres-layout'
import focus from './styles/focus.css'
import styles from './styles/orb-stop.css'

const arrows = {
  x: 'M1 8h14M4.5 4.5 1 8l3.5 3.5M11.5 4.5 15 8l-3.5 3.5',
  y: 'M8 1v14M4.5 4.5 8 1l3.5 3.5M4.5 11.5 8 15l3.5-3.5',
  xy: 'M8 1v14M1 8h14',
}
const inStep = (key: Parameter, raw: number) => {
  const [, min, max, step] = controls[key]
  return Number(Math.min(max, Math.max(min, Math.round(raw / step) * step)).toFixed(String(step).split('.')[1]?.length ?? 0))
}

/** A square stop on the picture for one setting, or for two at once. The
 * owner places it and says what a movement means. Inside are native ranges,
 * so it is a slider for the keyboard and for screen readers. */
export class OrbStop extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    keys: { attribute: false },
    settings: { attribute: false },
    way: { reflect: true },
    hint: {},
  }
  declare keys: readonly Parameter[]
  declare settings: Settings
  declare way: keyof typeof arrows
  declare hint: string
  /** New values after a movement in CSS pixels from the values it began with. */
  haul?: (from: readonly number[], dx: number, dy: number) => readonly number[]
  private grab: { id: number; x: number; y: number; from: number[] } | undefined

  /** In someone's hand. Its place should not change now. */
  get held() { return !!this.grab }

  private send(values: readonly number[]) {
    const patch: Partial<Record<Parameter, number>> = {}
    this.keys.forEach((key, i) => {
      const value = inStep(key, values[i]!)
      if (value !== this.settings[key]) patch[key] = value
    })
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private readonly start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button) return
    event.preventDefault()
    const stop = event.currentTarget as HTMLElement
    stop.querySelector('input')?.focus({ preventScroll: true })
    stop.setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: this.keys.map(key => this.settings[key]) }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const dx = event.clientX - grab.x, dy = event.clientY - grab.y
    // Back where it began, an exact typed value returns.
    this.send(dx || dy ? this.haul?.(grab.from, dx, dy) ?? grab.from : grab.from)
  }
  private readonly drop = () => { this.grab = undefined }
  private readonly key = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape' && this.grab) {
      this.send(this.grab.from)
      this.grab = undefined
    } else {
      const across = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft'), up = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
      if (!across && !up) return
      const times = event.shiftKey ? 10 : 1, both = this.keys.length > 1
      this.send(this.keys.map((key, i) => this.settings[key] + controls[key][3] * times * (both ? i ? up : across : across || up)))
    }
    event.preventDefault()
    event.stopPropagation()
  }
  protected override render() {
    return html`<div class="stop" part="stop" data-tip=${this.hint} @pointerdown=${this.start} @pointermove=${this.move}
      @pointerup=${this.drop} @pointercancel=${this.drop} @lostpointercapture=${this.drop} @keydown=${inputDispatcher.focused(this.key)}
      @dblclick=${() => this.send(this.keys.map(key => defaults[key]))}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d=${arrows[this.way]}/></svg>
      ${this.keys.map(key => {
        const [, min, max, step] = controls[key]
        return html`<input type="range" min=${min} max=${max} step=${step} .value=${String(this.settings[key])}
          aria-label=${`${sliderLabel(key)}, on the picture`} aria-valuetext=${valueText(key, this.settings[key])} aria-description=${this.hint}
          @input=${(event: Event) => emit(this, 'tune', { [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}>`
      })}
    </div>
    <div class="note" part="note">${this.keys.map(key => html`<p data-key=${key}><span>${sliderLabel(key)}</span><precise-value .param=${key}
      .value=${this.settings[key]} .text=${valueText(key, this.settings[key])} .label=${`${sliderLabel(key)}, on the picture`}></precise-value></p>`)}</div>`
  }
}
customElements.define('orb-stop', OrbStop)
