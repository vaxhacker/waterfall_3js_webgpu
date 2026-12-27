import { EditLinks } from '../sim/edit-links'
import { SceneHands } from './scene-part'
import { SceneGesture } from './scene-gesture'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { drumDials, drumVelocityKeys, type DrumVelocity } from '../sim/break-score'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import styles from './styles/break-velocity.css'

type Levels = Partial<Record<DrumVelocity, number>>
type Change = { before: Levels; after: Levels; links: EditLinks }
type Stroke = Change & {
  id: number
  superseded: Set<DrumVelocity>
  input: HTMLInputElement
  bank: DOMRect
  offset: number
  index: number
  value: number
}
const keys = drumVelocityKeys
const [, min, max, step] = drumDials.controls.audioBreakVelocity1
const flat = Object.fromEntries(keys.map(key => [key, drumDials.defaults[key]]))
const tip = 'Drag up or across beats. Double-click for 100%. Use ← → to select a beat and ↑ ↓ to change its strength. Escape cancels a stroke.'
const bounded = (value: number) => Math.max(min, Math.min(max, Math.round(value)))

/** The same eight native ranges take pointer strokes, keyboard edits
 * and search jumps. Selecting an amount or routing it leaves the kit alone. */
class BreakVelocity extends SettingsPanel {
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new SceneHands(this)
  declare scene?: object | undefined
  static override properties = {
    scene: { attribute: false }, base: { attribute: false }, selected: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare base?: Settings
  declare private selected: number
  private stroke?: Stroke
  private undo?: Change
  private navigation?: string

  constructor() {
    super()
    this.selected = 0
  }

  protected override get sliderVisit() { return this.scene ?? this.editVisit }
  private get authored() { return this.base ?? this.settings }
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

  private supersede(change: Change, key: DrumVelocity) {
    if (this.stroke && change === this.stroke) {
      this.stroke.superseded.add(key)
      this.hands.end(key)
    }
    delete change.before[key]
    delete change.after[key]
  }

  private reconcile(change: Change) {
    const s = this.authored, { after, links } = change
    // A swipe can cover unrelated beats as well as both ends of one
    // mapping. A later edit to an arm retires just the linked group.
    for (const key of keys) {
      if (after[key] !== undefined && after[key] !== s[key] && !links.related(s, key)) this.supersede(change, key)
    }
    if (!links.current(s, after)) {
      for (const key of keys) {
        if (after[key] !== undefined && links.related(s, key)) this.supersede(change, key)
      }
      change.links = new EditLinks()
    } else {
      // A previously touched beat may have followed a later input.
      for (const key of keys) if (after[key] !== undefined) after[key] = s[key]
    }
    return Object.keys(after).length > 0 || change.links.changed
  }

  private readonly discard = () => {
    const stroke = this.stroke
    if (!stroke) return
    delete this.stroke
    window.removeEventListener('blur', this.cancel)
    for (const key of keys) if (stroke.before[key] !== undefined) this.hands.end(key)
    if (stroke.input.hasPointerCapture(stroke.id)) stroke.input.releasePointerCapture(stroke.id)
  }

  private commit(patch: Levels) {
    const before: Levels = {}, after: Levels = {}
    for (const key of keys) {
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
    const bank = this.renderRoot.querySelector('.bank')?.getBoundingClientRect()
    const key = keys[index]
    if (!key || !bank || bank.width <= 0 || bank.height <= 16 ||
      ![bank.left, bank.bottom, bank.width, bank.height, event.clientX, event.clientY].every(Number.isFinite)) return
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    const value = this.authored[key]
    const cap = bank.bottom - 8 - value * (bank.height - 16) / max
    // Grabbing the edge of a cap preserves that contact point. Hitting
    // the empty track instead sets the level immediately.
    const grab = Math.abs(cap - event.clientY) <= 8
    const offset = grab ? event.clientY - cap : 0
    const stroke: Stroke = { id: event.pointerId, input, bank, index, value, offset, before: {}, after: {}, links: new EditLinks(), superseded: new Set() }
    this.stroke = stroke
    window.addEventListener('blur', this.cancel)
    this.gestures.watch(event, () => { if (this.stroke === stroke) this.discard() })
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
    const x = Math.floor((event.clientX - bank.left) * keys.length / bank.width)
    const end = Math.max(0, Math.min(keys.length - 1, x))
    const level = bounded(max * (bank.bottom - 8 - event.clientY + stroke.offset) / (bank.height - 16))
    // Interpolate across missed columns even on fast swipes.
    const count = Math.max(1, Math.abs(end - index))
    const delta: Levels = {}
    for (let i = 1; i <= count; i++) {
      const key = keys[index + Math.sign(end - index) * i]
      if (!key || stroke.superseded.has(key)) continue
      const next = bounded(value + (level - value) * i / count)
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

  private finish(cancel: boolean) {
    if (!this.stroke) return
    const { index, before, after } = this.stroke
    this.reconcile(this.stroke)
    const { links } = this.stroke
    this.discard()
    for (const key of keys) if (before[key] === after[key]) {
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
    this.renderRoot.querySelector<HTMLInputElement>(`#${keys[index]}`)?.focus({ preventScroll: true })
  }

  private keys(event: KeyboardEvent, index: number) {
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
      this.focusBeat((index + (event.key === 'ArrowLeft' ? -1 : 1) + keys.length) % keys.length)
    } else if (['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      const key = keys[index]!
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

  private thumb(key: DrumVelocity, index: number) {
    const label = drumDials.controls[key][0]
    const value = this.authored[key]
    const live = this.settings[key]
    const text = value === live ? `${value}%` : `${value}% · Live ${live}%`
    return html`<div class="track" ?data-selected=${this.selected === index}>
      <span class="slot"></span>
      ${value !== live ? html`<i class="live" style=${`--live:${live / max}`}></i>` : nothing}
      <input type="range" data-setting=${key} id=${key} min=${min} max=${max} step=${step}
        .value=${String(value)} aria-orientation="vertical" aria-valuetext=${text}
        aria-label=${label} data-tip=${tip} aria-description=${`${drumDials.advice[key]} ${tip}`}
        @focus=${() => { this.selected = index }}
        @keydown=${(e: KeyboardEvent) => this.keys(e, index)}
        @keyup=${(e: KeyboardEvent) => { if (this.navigation === e.key) delete this.navigation }}
        @input=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          // Chrome also moves a native range to wherever a finger lands.
          if (this.stroke) input.valueAsNumber = value
          else this.commit({ [key]: input.valueAsNumber })
        }}
        @pointerdown=${(e: PointerEvent) => this.down(e, index)}
        @pointermove=${this.move}
        @pointerup=${(e: PointerEvent) => { if (this.owned(e)) this.finish(false) }}
        @pointercancel=${(e: PointerEvent) => { if (this.owned(e)) this.finish(true) }}
        @lostpointercapture=${(e: PointerEvent) => { if (this.owned(e)) this.finish(false) }}
        @dblclick=${(e: MouseEvent) => { if (!this.stroke && !e.ctrlKey) this.commit({ [key]: flat[key] }) }}/>
    </div>`
  }

  protected override render() {
    const s = this.authored
    const key = keys[this.selected]
    if (!key) return nothing
    const label = drumDials.controls[key][0]
    const live = this.settings[key]
    const undo = this.undo
    const undoable = !!undo && !this.stroke && keys.every(k => undo.after[k] === undefined || undo.after[k] === s[k])
    return html`<section aria-label="Kit velocity">
      <div class="face">
        <div class="scale"><b>Velocity</b><span>0–125%</span></div>
        <div class="bank">${keys.map((k, i) => this.thumb(k, i))}</div>
        <div class="numbers">
          ${keys.map((k, i) => html`<label for=${k} ?data-selected=${this.selected === i}
            ?data-routed=${!!this.settings.routes[k]} data-tip=${`Select ${drumDials.controls[k][0]} for exact entry or modulation.`}>${s[k]}<span>%</span></label>`)}
        </div>
      </div>
      <div class="detail">
        <div class="amount">
          <span>Beat ${this.selected + 1}</span>
          ${keyed(key, html`<precise-value .scene=${this.scene} .param=${key} .label=${label} .value=${s[key]} .text=${`${s[key]}%`}
            @tune=${(event: CustomEvent<Levels>) => {
              event.stopPropagation()
              this.commit(event.detail)
            }}></precise-value>`)}
        </div>
        ${this.routing(key, label)}
        <span class="guide" data-tip=${tip}>${live !== s[key]
          ? html`<output aria-live="off">Live ${live}%</output>` : 'Drag across beats to shape the kit'}</span>
        <div class="actions">
          <button type="button" aria-label="Undo velocity change" data-tip="Restore the last velocity stroke or reset."
            ?disabled=${!undoable} @click=${() => {
              if (!this.undo || this.stroke) return
              if (this.reconcile(this.undo)) this.tune(this.undo.links.include(this.undo.before))
              delete this.undo
              this.requestUpdate()
            }}>Undo</button>
          <button type="button" data-tip="Reset all eight kit velocities to 100%. Keep trims and mappings."
            ?disabled=${keys.every(k => s[k] === flat[k])} @click=${() => this.commit(flat)}>Reset velocity</button>
        </div>
      </div>
    </section>`
  }
}
customElements.define('break-velocity', BreakVelocity)
