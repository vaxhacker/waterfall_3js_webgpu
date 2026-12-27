import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { controls, type Parameter } from '../sim/settings'
import { emit } from './events'
import { PressDrag } from './press-drag'
import { keyed } from './setting-step'

interface Handle {
  label: string
  text: string
  vertical?: boolean
  expanded?: boolean
  reset?: () => void
}

/** A setting drawn as an instrument part. Keep the native button and its
 * description in the same shadow root as the artwork. Subclasses define
 * how a drag moves the part and what a press opens. */
export abstract class SettingHandle extends LitElement {
  declare param: Parameter
  declare value: number
  protected readonly drag = new PressDrag()
  protected abstract readonly press: () => void
  protected abstract readonly start: (event: PointerEvent) => void

  protected set(value: number) {
    if (value !== this.value) emit(this, 'tune', { [this.param]: value })
  }
  protected beforeStep() {}
  private keys(event: KeyboardEvent) {
    if (this.drag.escape(event)) return
    const value = keyed(event, this.param, this.value)
    if (value === undefined) return
    event.preventDefault()
    this.beforeStep()
    this.set(value)
  }
  private clickKey(event: MouseEvent) {
    if (!event.detail) this.press()
  }
  protected handle({ label, text, vertical, expanded, reset }: Handle, artwork: TemplateResult) {
    const [, min, max] = controls[this.param]
    return html`<button type="button" role="slider" data-setting=${this.param} aria-label=${label}
      aria-orientation=${vertical ? 'vertical' : nothing} aria-expanded=${expanded ?? nothing}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${this.value} aria-valuetext=${text} aria-describedby="how"
      @pointerdown=${this.start} @pointermove=${this.drag.move} @pointerup=${this.drag.end} @pointercancel=${this.drag.cancel}
      @click=${this.clickKey} @keydown=${this.keys} @dblclick=${reset}>${artwork}</button>`
  }
}
