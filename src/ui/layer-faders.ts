import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import { levelUndo } from '@waterfallsim/studio/scene/arrival'
import { fallsStrip } from '@waterfallsim/studio/scene/strip-catalog'
import { controls, defaults, type Parameter } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import type { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import type { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'

type Grip = {
  id: number
  start: number
  last?: number
  cancelled?: boolean
  released?: boolean
  restoreOff?: ReturnType<typeof levelUndo>
}

/** A native vertical range with a visible scale drawn by its instrument.
 * Each input owns its own cancellation so mouse and pen can overlap. */
export class LayerFaders {
  private readonly grips = new WeakMap<HTMLInputElement, Grip>()
  private readonly held: HeldSettings

  constructor(private readonly panel: InstrumentPanel, private readonly gestures: SceneGesture) {
    this.held = new HeldSettings(panel, gestures)
  }
  value(key: Parameter) {
    return this.held.value(key, (this.panel.base ?? this.panel.settings)[key])
  }
  private press(event: PointerEvent, key: Parameter, value: number) {
    if (event.button || event.ctrlKey) return
    const input = event.currentTarget as HTMLInputElement
    const previous = this.grips.get(input)
    // A release outside the native range may have reached only the window.
    if (previous && !previous.released && this.held.owns(key, previous.id)) return event.preventDefault()
    const base = this.panel.base ?? this.panel.settings
    if (!this.held.press(event, key, value)) return
    const grip: Grip = { id: event.pointerId, start: base[key] }
    if (base.fallsOff && fallsStrip.sources.some(source => source === key))
      grip.restoreOff = levelUndo(this.panel.scene)
    this.grips.set(input, grip)
    this.gestures.watch(event, () => {
      if (this.grips.get(input) === grip) this.grips.delete(input)
    })
  }
  private release(event: Event, key: Parameter) {
    const input = event.currentTarget as HTMLInputElement
    const grip = this.grips.get(input)
    if (!grip || (event instanceof PointerEvent && grip.id !== event.pointerId)) return
    if (grip.released) {
      // A new key can arrive before the timer for the old thumb.
      if (event instanceof KeyboardEvent) this.grips.delete(input)
      return
    }
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape' || grip.cancelled) return
      event.preventDefault()
      event.stopPropagation()
    } else if (event.type !== 'pointercancel' && !grip.cancelled) {
      this.grips.delete(input)
      return
    }
    if (!grip.cancelled) {
      grip.cancelled = true
      this.held.end(key)
      const now = this.panel.base ?? this.panel.settings
      if (now[key] === grip.last) {
        // A drag can wake routed Falls even if the thumb ends back at zero.
        // Another layer raised meanwhile owns the new power state.
        if (grip.restoreOff && !now.fallsOff && fallsStrip.sources.every(source => source === key || !now[source]))
          emit(this.panel, 'tune', grip.restoreOff({ [key]: grip.start, fallsOff: true }))
        else if (grip.last !== grip.start) emit(this.panel, 'tune', { [key]: grip.start })
      }
    }
    if (event instanceof KeyboardEvent) return
    // Firefox can deliver a final native input after pointerup.
    grip.released = true
    setTimeout(() => { if (this.grips.get(input) === grip) this.grips.delete(input) }, 0)
  }
  private change(event: Event, key: Parameter, value: number) {
    const input = event.currentTarget as HTMLInputElement
    const grip = this.grips.get(input)
    if (grip?.cancelled) input.valueAsNumber = value
    else if (input.valueAsNumber !== value) {
      if (grip) grip.last = input.valueAsNumber
      this.held.move(key, input.valueAsNumber)
      emit(this.panel, 'tune', { [key]: input.valueAsNumber })
    }
  }
  draw(key: Parameter, hint: string, reset = false) {
    const [label, min, max, step, unit] = controls[key]
    const value = this.value(key)
    const live = this.panel.settings[key]
    const release = (event: Event) => this.release(event, key)
    return html`<input type="range" min=${min} max=${max} step=${step}
      id=${key} data-setting=${key} .value=${String(value)}
      aria-label=${label} aria-valuetext=${Math.round(value) + unit + (value === live ? '' : ' · Live ' + Math.round(live) + unit)} aria-orientation="vertical"
      aria-description=${hint} data-tip=${hint}
      @pointerdown=${(e: PointerEvent) => this.press(e, key, value)}
      @pointerup=${release} @pointercancel=${release} @lostpointercapture=${release}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { this.held.key(e, key, value); release(e) })}
      @input=${(e: Event) => this.change(e, key, value)}
      @dblclick=${reset ? () => emit(this.panel, 'tune', { [key]: defaults[key] }) : nothing}>`
  }
}
