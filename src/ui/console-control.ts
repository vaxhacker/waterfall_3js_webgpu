import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { SettingHold } from '@waterfallsim/studio/scene/drivers'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { retireWhenHidden } from '@waterfallsim/studio/ui/scene-gesture'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'

/** The console owner translates a reading into one or more settings. Keep the
 * input and its rollback with the part that made it, even as the sky turns. */
export abstract class ConsoleControl extends ScenePart {
  static override properties: PropertyDeclarations = { ...super.properties, binding: { attribute: false } }
  static override styles = [css`
    :host([data-manual-hold])::before {
      content: '';
      position: absolute;
      inset: 3% 3% auto auto;
      z-index: 2;
      width: max(6px, calc(8 * var(--part-u)));
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--part-signal);
      box-shadow: 0 0 5px var(--part-signal);
      border: 1px solid currentColor;
      pointer-events: none;
    }
  `]
  /** A setting or mode can change without a change of label. */
  declare binding?: string
  private readonly held = new Set<Parameter>()
  private readonly edits = new Map<Parameter, { before: number, after: number }>()
  private pointer?: { event: PointerEvent, target: HTMLElement, watch: AbortController }
  private readonly keys = new Map<string, KeyboardEvent>()
  private step?: KeyboardEvent

  constructor() {
    super()
    // One light for the whole gesture. The shell announces the setting names.
    this.addEventListener('hold-setting', e => {
      if (e.target !== this) return
      const { key, hold } = (e as CustomEvent<SettingHold>).detail
      if (hold.value === undefined) this.held.delete(key)
      else this.held.add(key)
      if (!this.held.size) this.keys.clear()
      this.toggleAttribute('data-manual-hold', !!this.held.size)
    })
    this.addEventListener('keyup', inputDispatcher.focused(e => this.keys.delete(e.key)))
    this.addEventListener('focusout', () => { if (!this.pointer) this.endHands() })
  }
  protected describe(hint: string) { return this.held.size ? 'Manual hold. ' + hint : hint }

  /** Take just the axes the edit actually changed, before the owner sends tune. */
  record(settings: Settings, edit: Partial<Settings>) {
    const event = this.pointer?.event ?? this.step
    if (!event) return true
    for (const [name, value] of Object.entries(edit)) {
      if (!(name in controls) || typeof value !== 'number') continue
      const key = name as Parameter, now = settings[key]
      if (value === now) continue
      if (!this.hands.begin(event, key, now)) return false
      this.hands.move(key, value)
      if (this.pointer) {
        const last = this.edits.get(key)
        this.edits.set(key, { before: last?.after === now ? last.before : now, after: value })
      }
    }
    return true
  }
  rollback(settings: Settings) {
    const patch: Partial<Settings> = {}
    // A newer edit to the same parameter takes precedence over this drag.
    for (const [key, { before, after }] of this.edits)
      if (settings[key] === after && after !== before) patch[key] = before
    return patch
  }

  protected keyStep(event: KeyboardEvent, act: () => void) {
    event.preventDefault()
    event.stopPropagation()
    // A repeat can reach a new axis (e.g. winding past the year boundary).
    // Only an original key press on this binding may claim it.
    const first = event.repeat ? this.keys.get(event.key) : event
    if (this.pointer || !first) return
    this.step = first
    try { act() } finally {
      if (this.held.size) this.keys.set(event.key, first)
      delete this.step
    }
  }
  private endHands() {
    for (const key of this.held) this.hands.end(key)
  }
  protected press(event: PointerEvent, target = event.currentTarget as HTMLElement) {
    if (this.pointer || !event.isPrimary || event.button !== 0 || event.ctrlKey) return
    this.endHands()
    const watch = new AbortController(), { signal } = watch
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) this.stop(true)
    }
    if (target === event.currentTarget) {
      this.gestures.capture(event, () => { if (this.pointer?.event === event) this.stop(true) })
    } else {
      // A reopened number replaces the original target during the drag.
      target.setPointerCapture(event.pointerId)
      retireWhenHidden(target, signal, () => this.retire())
      target.addEventListener('lostpointercapture', cancel, { signal })
      window.addEventListener('blur', () => this.stop(true), { signal })
    }
    this.pointer = { event, target, watch }
    inputDispatcher.register('drag', e => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      this.stop(true)
    }, signal)
    target.addEventListener('pointercancel', cancel, { signal })
    return signal
  }
  protected abstract stop(cancel?: boolean): void
  protected release(moved: boolean, cancel: boolean) {
    if (!this.pointer) return
    const { watch, event, target } = this.pointer
    delete this.pointer
    watch.abort()
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
    this.endHands()
    if (moved) emit(this, cancel ? 'drag-cancel' : 'drag-end', undefined)
    this.edits.clear()
  }
  protected retire() {
    this.stop()
    this.endHands()
    this.gestures.retire()
  }
  protected override updated() {
    if (this.pointer && !this.pointer.target.isConnected) this.retire()
  }
  protected override willUpdate(changed: PropertyValues) {
    if (this.hasUpdated && (changed.has('scene') || changed.has('binding') || changed.has('label') || changed.has('disabled'))) this.retire()
  }
  override disconnectedCallback() {
    this.retire()
    super.disconnectedCallback()
  }
}
