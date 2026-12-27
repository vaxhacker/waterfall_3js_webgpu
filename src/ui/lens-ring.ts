import { html } from 'lit'
import type { SceneHands } from './scene-part'
import type { SceneGesture } from './scene-gesture'
import { controls, defaults, type Settings } from '../sim/settings'
import { advice } from './advice'
import { emit } from './events'

const marks = {
  fStop: [0.7, 0.95, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22],
  lensMm: [0, 4, 8, 14, 20, 28, 35, 50, 70, 100, 135, 200, 300, 400],
  lensZoom: [80, 90, 100, 112, 125, 140, 160, 180, 200],
  focus: [0.5, 1, 1.5, 2, 3, 5, 8, 12, 16, 20, 27, 35],
  macroFocus: [-600, -500, -400, -300, -200, -100, -50, 0, 50, 100, 200, 300, 400, 500, 600],
}
export type Ring = keyof typeof marks
const pitch = { fStop: 78, lensMm: 108, lensZoom: 280, focus: 111, macroFocus: 0.65 }
const origin = { fStop: 0, lensMm: 10, lensZoom: 0, focus: 0.5, macroFocus: 0 }
const position = (key: Ring, x: number) =>
  pitch[key] * (key === 'macroFocus' ? x : Math.log2(x + origin[key]))
const valueAt = (key: Ring, x: number) =>
  key === 'macroFocus' ? x / pitch[key] : 2 ** (x / pitch[key]) - origin[key]

/** A drag turns the engraved scale by the distance travelled. The native
 * range still supports arrow keys and exact entry in the parameter's units. */
export class LensRing {
  constructor(private readonly gestures: SceneGesture, private readonly hands: SceneHands) {}
  private drag?: { id: number; key: Ring; x: number; y: number; position: number; restore: Partial<Settings> }
  private start(event: PointerEvent, key: Ring, value: number, restore: Partial<Settings>) {
    if (this.drag || event.button !== 0 || !event.isPrimary) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    this.hands.begin(event, key, value)
    this.gestures.capture(event, () => {
      this.hands.end(key)
      delete this.drag
    })
    this.drag = { id: event.pointerId, key, restore, position: position(key, value), x: event.clientX, y: event.clientY }
  }
  private readonly move = (event: PointerEvent) => {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    const { key } = drag
    const input = event.currentTarget as HTMLInputElement
    if (input.dataset.setting !== key) return
    const [, min, max, step] = controls[key]
    const delta = (event.clientX - drag.x - event.clientY + drag.y) / (event.shiftKey ? 8 : 1)
    drag.x = event.clientX
    drag.y = event.clientY
    drag.position = Math.max(position(key, min), Math.min(position(key, max), drag.position + delta))
    const next = valueAt(key, drag.position)
    const before = input.valueAsNumber
    input.valueAsNumber = min + step * Math.round((next - min) / step)
    if (input.valueAsNumber !== before) input.dispatchEvent(new Event('input'))
  }
  private readonly finish = (event: Event) => {
    if (!this.drag || (event instanceof PointerEvent && this.drag.id !== event.pointerId)) return
    if ((event.currentTarget as HTMLInputElement).dataset.setting !== this.drag.key) return
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
    }
    this.hands.end(this.drag.key)
    const { restore } = this.drag
    delete this.drag
    if (event.type === 'pointercancel' || event.type === 'keydown')
      emit(event.currentTarget as Element, 'tune', restore)
  }
  render(key: Ring, value: number, live: number, text: string, note: string, follows: boolean, undo?: Partial<Settings>) {
    const [label, min, max, step] = controls[key]
    const help = `${note}${advice[key]} Drag right or up to increase. Shift adjusts finely. Double-click to reset.`
    const offset = position(key, live)
    const manual = (key === 'lensMm' && !value) || follows ? live : value
    const restore: Partial<Settings> = undo ?? { [key]: value }
    if (follows) restore.followFocus = true
    return html`<div class="ring">
      <div class="scale" aria-hidden="true" style="transform:translateX(${-offset}px)">
        ${marks[key].map(x => html`<span style="left:${position(key, x)}px"
          >${key === 'lensMm' && !x ? 'A' : x}</span>`)}
      </div>
      <div class="knurl" style="background-position:${-offset}px 0" aria-hidden="true"></div>
      <input type="range" data-setting=${key} aria-label=${label} id=${key} aria-valuetext=${text}
        aria-description=${help} data-tip=${help} min=${min} max=${max} step=${step} .value=${String(manual)}
        @pointerdown=${(e: PointerEvent) => this.start(e, key, manual, restore)}
        @pointermove=${this.move} @pointerup=${this.finish} @pointercancel=${this.finish}
        @lostpointercapture=${this.finish} @keydown=${(e: KeyboardEvent) => {
          this.hands.begin(e, key, manual)
          this.finish(e)
        }} @blur=${this.finish}
        @input=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          // Chrome also moves a native range to wherever a finger lands.
          if (e.isTrusted && this.drag?.key === key) input.valueAsNumber = manual
          else {
            this.hands.move(key, input.valueAsNumber)
            emit(input, 'tune', { [key]: input.valueAsNumber })
          }
        }}
        @dblclick=${(e: Event) => emit(e.currentTarget as Element, 'tune', { [key]: defaults[key] })}>
    </div>`
  }
}
