import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, html, nothing, type CSSResultArray, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { keyed } from '@waterfallsim/studio/ui/setting-step'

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
export abstract class SettingHandle extends ScenePart {
  static override properties: PropertyDeclarations = { param: {}, value: { type: Number } }
  static override styles: CSSResultArray = [css`
    :host [data-manual-hold], :host([bare][active]) .value[data-manual-hold] {
      box-shadow: inset 0 -3px var(--hold-color, #f5b64b);
    }
  `]
  declare param: Parameter
  /** The saved setting. A moving meter can have a different reading. */
  declare value: number
  protected readonly drag = new PressDrag()
  protected abstract readonly press: () => void
  protected abstract readonly start: (event: PointerEvent) => void
  private movement: GestureAxis | undefined
  /** Groups the changes and possible undo of one pull, for a panel that
   * adjusts another setting with it. A key or a typed value stands alone. */
  get adjustment(): object | undefined { return this.movement }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (this.hasUpdated && changes.has('param')) {
      this.gestures.retire()
      this.hands.endAll()
    }
  }
  protected set(value: number) {
    if (value === this.value) return
    this.hands.move(this.param, value)
    emit(this, 'tune', { [this.param]: value })
  }
  protected pull(event: PointerEvent, project: (dx: number, dy: number) => number, axis?: 'x' | 'y', press = this.press) {
    const { param, value } = this
    if (this.drag.active || !event.isPrimary || !this.hands.begin(event, param, value)) return
    const travel = new GestureAxis(value)
    this.drag.start(event, {
      axis, press,
      begin: () => {
        this.movement = travel
        this.beforeStep()
      },
      move: (dx, dy) => this.set(travel.move(project(dx, dy), this.value)),
      undo: () => this.set(travel.cancel(this.value)),
      end: () => { this.movement = undefined },
    })
    this.gestures.watch(event, () => {
      this.drag.drop()
      this.hands.end(param)
    })
  }
  protected release(event: PointerEvent) {
    // A quick pull may deliver the final distance only on release.
    this.drag.move(event)
    this.drag.end(event)
  }
  protected beforeStep() {}
  protected keys(event: KeyboardEvent) {
    if (this.drag.escape(event)) {
      this.gestures.retire()
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const value = keyed(event, this.param, this.value)
    if (value === undefined) return
    event.preventDefault()
    event.stopPropagation()
    if (this.drag.active || !this.hands.begin(event, this.param, this.value)) return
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
      @pointerdown=${this.start} @pointermove=${this.drag.move} @pointerup=${this.release} @pointercancel=${this.drag.cancel}
      @click=${this.clickKey} @keydown=${inputDispatcher.focused(this.keys)} @dblclick=${reset}>${artwork}</button>`
  }
}
