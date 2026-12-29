import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html } from 'lit'
import type { SceneHands } from '@waterfallsim/studio/ui/scene-part'
import type { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { activeProfile } from '@waterfallsim/studio/scene/lens'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'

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
  constructor(
    private readonly gesturesFor: (key: Ring) => SceneGesture,
    private readonly hands: SceneHands,
    private readonly read: () => Settings,
  ) {}
  // Each engraved ring can be held independently, including pen and touch.
  private readonly drags = new Map<Ring, {
    id: number; input: HTMLInputElement; x: number; y: number
    position: number; restore: Partial<Settings>; last?: number
  }>()
  private start(event: PointerEvent, key: Ring, value: number, restore: Partial<Settings>) {
    if (event.button !== 0 || event.ctrlKey) return
    event.preventDefault()
    if (this.drags.has(key) || (!event.isPrimary && event.pointerType !== 'touch')) return
    for (const drag of this.drags.values()) if (drag.id === event.pointerId) return
    const input = event.currentTarget as HTMLInputElement
    if (!input.clientWidth || !input.clientHeight) return
    input.focus({ preventScroll: true })
    const drag = { id: event.pointerId, input, restore, position: position(key, value), x: event.clientX, y: event.clientY }
    this.drags.set(key, drag)
    this.gesturesFor(key).capture(event, () => { if (this.drags.get(key) === drag) this.release(key, false) })
  }
  private move(event: PointerEvent, key: Ring, manual: number, restore: Partial<Settings>) {
    const drag = this.drags.get(key)
    if (!drag || drag.id !== event.pointerId || drag.input !== event.currentTarget) return
    const { input } = drag
    if (input.dataset.setting !== key) return
    const [, min, max, step] = controls[key]
    const delta = (event.clientX - drag.x - event.clientY + drag.y) / (event.shiftKey ? 8 : 1)
    drag.x = event.clientX
    drag.y = event.clientY
    if (!delta) return
    // Relative travel resumes from a newer edit. The stored distance can
    // differ from the visible one under autofocus or a fitted prime.
    if (this.read()[key] !== (drag.last ?? drag.restore[key])) {
      drag.position = position(key, manual)
      drag.restore = restore
    }
    drag.position = Math.max(position(key, min), Math.min(position(key, max), drag.position + delta))
    const next = valueAt(key, drag.position), before = input.valueAsNumber
    input.valueAsNumber = min + step * Math.round((next - min) / step)
    if (input.valueAsNumber === before) return
    if (!this.hands.begin(event, key, manual)) {
      input.valueAsNumber = before
      return
    }
    drag.last = input.valueAsNumber
    this.hands.move(key, drag.last)
    emit(input, 'tune', { [key]: drag.last })
  }
  private release(key: Ring, cancel: boolean) {
    const drag = this.drags.get(key)
    if (!drag) return
    this.drags.delete(key)
    const { input, id, last, restore } = drag
    if (input.hasPointerCapture(id)) input.releasePointerCapture(id)
    if (last === undefined) return
    this.hands.end(key)
    const s = this.read()
    if (!cancel || s[key] !== last) return
    if ((key === 'focus' || key === 'macroFocus') && s.followFocus) return
    if (key === 'lensMm' && activeProfile(s) !== 'Original') return
    emit(input, 'tune', restore)
  }
  private finish(event: PointerEvent, key: Ring) {
    const drag = this.drags.get(key)
    if (drag?.id === event.pointerId && event.currentTarget === drag.input) this.release(key, event.type !== 'pointerup')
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
        @pointermove=${(e: PointerEvent) => this.move(e, key, manual, restore)}
        @pointerup=${(e: PointerEvent) => {
          this.move(e, key, manual, restore)
          this.finish(e, key)
        }}
        @pointercancel=${(e: PointerEvent) => this.finish(e, key)}
        @lostpointercapture=${(e: PointerEvent) => this.finish(e, key)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (this.drags.get(key)?.input !== e.currentTarget) this.hands.begin(e, key, manual)
          else if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            this.release(key, true)
          } else if (/^(Arrow|Page|Home$|End$)/.test(e.key)) e.preventDefault()
        })}
        @input=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          // Chrome also moves a native range to wherever a finger lands.
          if (e.isTrusted && this.drags.has(key)) input.valueAsNumber = manual
          else {
            this.hands.move(key, input.valueAsNumber)
            emit(input, 'tune', { [key]: input.valueAsNumber })
          }
        }}
        @dblclick=${(e: Event) => emit(e.currentTarget as Element, 'tune', { [key]: defaults[key] })}>
    </div>`
  }
}
