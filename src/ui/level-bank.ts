import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { EditLinks, reconcileStroke } from '@waterfallsim/studio/scene/edit-links'
import { SceneHands } from '@waterfallsim/studio/ui/scene-part'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'

type Levels = Partial<Record<Parameter, number>>
type Change = { before: Levels; after: Levels; links: EditLinks }
type Stroke = Change & {
  id: number
  superseded: Set<Parameter>
  input: HTMLInputElement
  bank: DOMRect
  start: number
  count: number
  offset: number
  index: number
  value: number
}
const min = 0, step = 1
const tip = 'Drag up or across beats. Double-click for 100%. Use ← → to select a beat and ↑ ↓ to change its strength. Escape cancels a stroke.'

/** Shared percentage faders. One captured stroke interpolates missed beats,
 * owns the affected automation holds and can be cancelled or undone as a
 * unit. Hosts supply the row geometry, labels and their own faceplates. */
export abstract class LevelBank extends SettingsPanel {
  protected abstract readonly lanes: readonly Parameter[]
  protected abstract readonly maximum: number
  protected abstract nameAt(index: number): string
  protected abstract tipAt(index: number): string
  protected readonly tip = tip
  private bounded(x: number) { return Math.max(min, Math.min(this.maximum, Math.round(x))) }
  protected row(input: HTMLInputElement, _index: number) {
    const bank = input.closest('.bank')!.getBoundingClientRect()
    return { bank, start: 0, count: this.lanes.length }
  }
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new SceneHands(this)
  declare scene?: object | undefined
  static override properties = {
    scene: { attribute: false }, base: { attribute: false }, selected: { state: true },
  }
  declare base?: Settings
  declare protected selected: number
  private stroke?: Stroke
  private undo?: Change
  private navigation?: string

  constructor() {
    super()
    this.selected = 0
  }

  protected override get sliderVisit() { return this.scene ?? this.editVisit }
  protected get authored() { return this.base ?? this.settings }
  private readonly cancel = () => this.finish(true)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) {
      delete this.navigation
      delete this.undo
      this.discard()
    } else if (changed.has('base') || (!this.base && changed.has('settings'))) {
      // Only the authored values can supersede a stroke. An oscillator
      // moving the live marker leaves both the stroke and Undo intact.
      if (this.stroke) this.reconcile(this.stroke)
      if (this.undo && !this.stroke && !this.reconcile(this.undo)) delete this.undo
    }
  }

  private supersede(change: Change, key: Parameter) {
    if (this.stroke && change === this.stroke) {
      this.stroke.superseded.add(key)
      this.hands.end(key)
    }
    delete change.before[key]
    delete change.after[key]
  }

  private reconcile(change: Change) {
    change.links = reconcileStroke(this.lanes, this.authored, change.after, change.links, key => this.supersede(change, key))
    return Object.keys(change.after).length > 0 || change.links.changed
  }

  private readonly discard = () => {
    const stroke = this.stroke
    if (!stroke) return
    delete this.stroke
    for (const key of this.lanes) if (stroke.before[key] !== undefined) this.hands.end(key)
    if (stroke.input.hasPointerCapture(stroke.id)) stroke.input.releasePointerCapture(stroke.id)
  }

  protected commit(patch: Levels) {
    const before: Levels = {}, after: Levels = {}
    for (const key of this.lanes) {
      const value = patch[key]
      if (value === undefined || !Number.isFinite(value) || value === this.authored[key]) continue
      if (this.stroke?.after[key] !== undefined) this.supersede(this.stroke, key)
      this.hands.move(key, value)
      before[key] = this.authored[key]
      after[key] = value
    }
    if (!Object.keys(after).length) return
    // The local undo can later lose a superseded beat. Keep the patch
    // already sent to the scene independent of that bookkeeping.
    const links = new EditLinks()
    links.record(this.authored, after)
    this.undo = { before, after: { ...after }, links }
    this.tune(after)
  }

  private down(event: PointerEvent, index: number) {
    event.preventDefault()
    if (!event.isPrimary || event.button !== 0 || event.ctrlKey || this.stroke) return
    const input = event.currentTarget as HTMLInputElement
    const { bank, start, count } = this.row(input, index)
    const key = this.lanes[index]
    if (!key || !bank || bank.width <= 0 || bank.height <= 16 ||
      ![bank.left, bank.bottom, bank.width, bank.height, event.clientX, event.clientY].every(Number.isFinite)) return
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    const value = this.authored[key]
    const cap = bank.bottom - 8 - value * (bank.height - 16) / this.maximum
    // Grabbing the edge of a cap preserves that contact point. Hitting
    // the empty track instead sets the level immediately.
    const grab = Math.abs(cap - event.clientY) <= 8
    const offset = grab ? event.clientY - cap : 0
    const stroke: Stroke = { id: event.pointerId, input, bank, start, count, index, value, offset, before: {}, after: {}, links: new EditLinks(), superseded: new Set() }
    this.stroke = stroke
    this.gestures.watch(event, () => { if (this.stroke === stroke) this.discard() }, this.cancel)
    this.requestUpdate()
    if (!grab) this.move(event)
  }

  private owned(event: PointerEvent) {
    const stroke = this.stroke
    return stroke && stroke.input === event.currentTarget && stroke.id === event.pointerId ? stroke : undefined
  }

  private move(event: PointerEvent) {
    const stroke = this.owned(event)
    if (!stroke || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return
    const { bank, index, value, before, after } = stroke
    const x = Math.floor((event.clientX - bank.left) * stroke.count / bank.width)
    const end = stroke.start + Math.max(0, Math.min(stroke.count - 1, x))
    // The 16 px cap leaves 8 px at each end. Adding the grab offset recovers the
    // cap centre, so starting a stroke on either rim gives the same level.
    const level = this.bounded(this.maximum * (bank.bottom - 8 - event.clientY + stroke.offset) / (bank.height - 16))
    // Interpolate across missed columns even on fast swipes.
    // With a vertical drag the distance is zero. One iteration at sign(0) = 0
    // writes the new level to the current beat. Otherwise i/count reaches 1 at the
    // far beat in either direction.
    const count = Math.max(1, Math.abs(end - index))
    const delta: Levels = {}
    for (let i = 1; i <= count; i++) {
      const key = this.lanes[index + Math.sign(end - index) * i]
      if (!key || stroke.superseded.has(key)) continue
      const next = this.bounded(value + (level - value) * i / count)
      if (next === (after[key] ?? this.authored[key])) continue
      const start = before[key] ?? this.authored[key]
      if (!this.hands.begin(event, key, start)) continue
      before[key] = start
      this.hands.move(key, next)
      after[key] = delta[key] = next
    }
    stroke.value = level
    stroke.index = end
    this.selected = end
    if (Object.keys(delta).length) {
      stroke.links.record(this.authored, delta)
      this.tune(delta)
    }
  }

  private finish(cancel: boolean, release?: PointerEvent) {
    if (!this.stroke) return
    this.reconcile(this.stroke)
    // A quick swipe can cross several beats between pointermove and
    // pointerup. The newly sent values will reach us on the next render.
    if (release) this.move(release)
    const { index, before, after, links } = this.stroke
    this.discard()
    for (const key of this.lanes) if (before[key] === after[key]) {
      delete before[key]
      delete after[key]
    }
    if (Object.keys(after).length || links.changed) {
      if (cancel) this.tune(links.include(before))
      else this.undo = { before, after, links }
    }
    if (this.isConnected) this.focusBeat(index)
    this.requestUpdate()
  }

  private focusBeat(index: number) {
    this.renderRoot.querySelector<HTMLInputElement>(`#${this.lanes[index]}`)?.focus({ preventScroll: true })
  }

  private navigate(event: KeyboardEvent, index: number) {
    if (event.key === 'Escape' && this.stroke) {
      event.preventDefault()
      event.stopPropagation()
      this.finish(true)
    } else if (this.stroke) {
      if (/^(Arrow|Page|Home$|End$)/.test(event.key)) {
        event.preventDefault()
        event.stopPropagation()
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      if (event.repeat && event.key !== this.navigation) return
      this.navigation = event.key
      this.focusBeat((index + (event.key === 'ArrowLeft' ? -1 : 1) + this.lanes.length) % this.lanes.length)
    } else if (['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      const key = this.lanes[index]!
      if (!this.hands.begin(event, key, this.authored[key])) event.preventDefault()
      event.stopPropagation()
    }
  }

  override disconnectedCallback() {
    this.discard()
    delete this.navigation
    delete this.undo
    super.disconnectedCallback()
  }

  protected thumb(key: Parameter, index: number) {
    const label = this.nameAt(index)
    const value = this.authored[key]
    const live = this.settings[key]
    const text = value === live ? `${value}%` : `${value}% · Live ${live}%`
    return html`<div class="track" style=${'--level:' + value + '%'} ?data-selected=${this.selected === index} ?data-manual-hold=${this.hands.holding(key)}>
      <span class="slot"></span>
      ${value !== live ? html`<i class="live" style=${`--live:${live / this.maximum}`}></i>` : nothing}
      <input type="range" data-setting=${key} id=${key} min=${min} max=${this.maximum} step=${step}
        .value=${String(value)} aria-orientation="vertical" aria-valuetext=${text}
        aria-label=${label} data-tip=${tip} aria-description=${`${this.tipAt(index)} ${tip}`}
        @focus=${() => { this.selected = index }}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.navigate(e, index))}
        @keyup=${inputDispatcher.focused((e: KeyboardEvent) => { if (this.navigation === e.key) delete this.navigation })}
        @input=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          // Chrome also moves a native range to wherever a finger lands.
          if (this.stroke) input.valueAsNumber = value
          else this.commit({ [key]: input.valueAsNumber })
        }}
        @pointerdown=${(e: PointerEvent) => this.down(e, index)}
        @pointermove=${this.move}
        @pointerup=${(e: PointerEvent) => { if (this.owned(e)) this.finish(false, e) }}
        @pointercancel=${(e: PointerEvent) => { if (this.owned(e)) this.finish(true) }}
        @lostpointercapture=${(e: PointerEvent) => { if (this.owned(e)) this.finish(false) }}
        @dblclick=${(e: MouseEvent) => { if (!this.stroke && !e.ctrlKey) this.commit({ [key]: 100 }) }}/>
    </div>`
  }

  protected exact(index: number) {
    const key = this.lanes[index]!, v = this.authored[key]
    return keyed(key, html`<precise-value .scene=${this.scene} .param=${key} .label=${this.nameAt(index)} .value=${v} .text=${v + '%'}
      @tune=${(event: CustomEvent<Levels>) => {
        event.stopPropagation()
        this.commit(event.detail)
      }}></precise-value>`)
  }

  protected get undoable() {
    const undo = this.undo
    return !!undo && !this.stroke && this.lanes.every(k => undo.after[k] === undefined || undo.after[k] === this.authored[k])
  }
  protected restore() {
    if (!this.undo || this.stroke) return
    if (this.reconcile(this.undo)) this.tune(this.undo.links.include(this.undo.before))
    delete this.undo
    this.requestUpdate()
  }
}
