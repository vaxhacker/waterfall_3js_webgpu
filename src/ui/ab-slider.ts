import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import '@waterfallsim/studio/ui/span-slider'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { faderStyles } from '@waterfallsim/studio/ui/fader-styles'
import slider from './styles/ab-slider.css'

// A normalized A/B control. Native range dragging works with touch, mouse and
// assistive technology. Arrow keys move in whole percentages for fast cueing.
export class ABSlider extends LitElement {
  static override styles = [...keyStyles, slider, faderStyles]
  static override properties = { position: { type: Number }, a: {}, b: {}, range: { attribute: false } }
  declare range?: import('@waterfallsim/studio/ui/span-slider').Span
  declare position: number
  declare a: string
  declare b: string

  private dragging = false
  private release() {
    this.dragging = false
  }
  private move(e: Event) {
    const position = (e.currentTarget as HTMLInputElement).valueAsNumber / 100
    if (this.dragging) emit(this, 'scrub', position)
    else this.seek(position)
  }

  private seek(value: number) {
    emit(this, 'seek', Math.max(0, Math.min(1, value)))
  }

  private key(e: KeyboardEvent) {
    this.release()
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const step = e.shiftKey ? 10 : 1
    const moves: Record<string, number> = {
      ArrowLeft: -step,
      ArrowDown: -step,
      '-': -step,
      ArrowRight: step,
      ArrowUp: step,
      '+': step,
      '=': step,
    }
    const delta = moves[e.key]
    if (delta === undefined) return
    e.preventDefault()
    this.seek((Math.round(this.position * 1000) + 10 * delta) / 1000)
  }

  focusSlider() {
    const handle = this.renderRoot.querySelector('input')
    if (handle) focusWindow(handle)
  }

  protected override render() {
    const b = Math.round(this.position * 100)
    return html`
      <button aria-label=${`Jump to A · ${this.a}`} title="Go to scene A (Home)" @click=${() => this.seek(0)}>
        <b>A</b> ${100 - b}%
      </button>
      <div class="rail">
        ${this.range ? html`<span-slider compact label="Loop" .position=${this.position}
          .from=${this.range.from} .to=${this.range.to}></span-slider>` : null}
        <input
          type="range"
          aria-label="Scene crossfader"
          min="0"
          max="100"
          step=".1"
          aria-valuetext=${`A · ${this.a} ${100 - b}%, B · ${this.b} ${b}%`}
          aria-description="Drag to blend. Use the arrow keys to nudge, hold Shift for 10% or double-click for center."
          .value=${String(this.position * 100)}
          @keydown=${inputDispatcher.focused(this.key)}
          @pointerdown=${() => {
            this.dragging = true
          }}
          @pointercancel=${this.release}
          @change=${this.release}
          @blur=${this.release}
          @input=${this.move}
          @dblclick=${() => this.seek(0.5)}
        />
      </div>
      <button aria-label=${`Jump to B · ${this.b}`} title="Go to scene B (End)" @click=${() => this.seek(1)}>
        ${b}% <b>B</b>
      </button>
    `
  }
}
customElements.define('ab-slider', ABSlider)
