import { html, LitElement, type CSSResultGroup, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Chosen, Place } from './chosen'
import { drawLand, poolArea, type LandArea } from './deer-land'
import type { Pull } from './drag-target'
import './drag-target'
import { emit } from './events'
import type { Held, Placing, Standing } from './placing'
import { arrowStep, PressDrag } from './press-drag'
import styles from './styles/bank-map.css'

export const degrees = 180 / Math.PI
/** Where something stands, in words. */
export const whereabouts = ({ x, y, z }: Standing, water = 0) =>
  `${y < water - .02 ? 'in the water' : 'on the bank'}, ${x < -.7 ? 'left' : 'right'}${z < 1 ? ', near the falls' : ''}`
const slotOf = (event: Event) => Number((event.currentTarget as HTMLElement).dataset.slot)
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The scene from above with what somebody put on its banks. Drag one to move
 * it, pull the handle on its ring to turn it, press a free spot to add another.
 * @fires tune with the new text of the setting
 * @fires place-add with the spot, in meters */
export abstract class BankMap<Thing extends Standing> extends LitElement {
  static override styles: CSSResultGroup = styles
  static override properties: PropertyDeclarations = {
    settings: { attribute: false }, terrain: { attribute: false }, land: { attribute: false }, watchVideo: { attribute: false },
  }
  declare settings: Settings
  /** Where they can stand, and what the map shows: that ground with the
   * boulders someone put on it. */
  declare land?: Terrain | undefined
  declare terrain?: Terrain | undefined
  declare watchVideo?: VideoFeed | undefined
  private readonly drag = new PressDrag()
  protected size = { w: 0, h: 0 }
  /** What the land on the canvas was drawn from. */
  private painted: { terrain: Terrain, opening: number, size: { w: number, h: number } } | undefined
  private later = 0
  protected placing: Placing<Place, Thing> | undefined
  private held: Held | undefined
  /** The next one takes over the focus of the one that is removed. */
  private passOn = false
  private readonly resize = new ResizeObserver(([entry]) => {
    const { width: w, height: h } = entry!.contentRect
    // A closed window has no size. The map keeps the last one.
    if (w < 1 || h < 1 || w === this.size.w && h === this.size.h) return
    this.size = { w, h }
    this.requestUpdate()
  })

  /** The setting that holds them, and what one and all of them are called. */
  protected abstract readonly names: { readonly setting: 'deer' | 'xmasTrees', readonly one: string, readonly all: string }
  protected abstract readonly ring: Chosen
  protected abstract place(settings: Settings, land: Terrain): Placing<Place, Thing>
  /** Told when there is a new list. */
  protected abstract placed(): void
  /** What one is, how it stands, and which way it faces, in words. */
  protected abstract words(thing: Thing): { name: string, label: string, facing: string }
  /** Pixels across the round part to press, and from its middle to the handle that turns it. */
  protected abstract room(thing: Thing): { body: number, reach: number }
  /** What stands on the land, all of them in one picture. */
  protected abstract picture(): TemplateResult
  /** What a finger presses, over the picture. */
  protected abstract mark(heading: number): TemplateResult | ''
  protected abstract handle(heading: number): TemplateResult

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    clearTimeout(this.later)
    super.disconnectedCallback()
  }
  protected get area(): LandArea { return poolArea }
  /** Pixels of a meter. */
  protected get unit() { return this.size.w / this.area.across }

  protected override willUpdate() {
    const { settings, land } = this, placing = settings && land ? this.place(settings, land) : undefined
    if (placing === this.placing) return
    this.placing = placing
    this.placed()
  }
  protected override updated(changed: PropertyValues<this>) {
    if (this.passOn && changed.has('settings')) {
      this.passOn = false
      this.renderRoot.querySelector<HTMLElement>('.thing[aria-pressed=true]')?.focus({ preventScroll: true })
    }
    const { terrain, settings, size } = this, last = this.painted
    if (!terrain || !settings || size.w < 1 || size.h < 1 || last?.terrain === terrain && last.opening === settings.opening && last.size === size) return
    clearTimeout(this.later)
    // While somebody resizes the window the old picture stretches.
    if (last?.terrain === terrain && last.size !== size) this.later = window.setTimeout(this.paint, 150)
    else this.paint()
  }
  private readonly paint = () => {
    const { terrain, settings: { opening }, size } = this, canvas = this.renderRoot.querySelector('canvas')
    if (!terrain || !canvas) return
    this.painted = { terrain, opening, size }
    canvas.width = Math.round(size.w)
    canvas.height = Math.round(size.h)
    const { width, height } = canvas
    canvas.getContext('2d')?.putImageData(new ImageData(drawLand(terrain, this.area, width, height, opening), width, height), 0, 0)
  }

  private change(text: string | undefined) {
    const { setting } = this.names
    if (text !== undefined && text !== this.settings[setting]) emit(this, 'tune', { [setting]: text })
  }
  /** Takes hold of one, which also chooses it. */
  private take(slot: number) {
    this.held = this.placing?.hold(slot)
    if (this.held) this.ring.slot = slot
    return this.held
  }
  /** Moves it by meters. It stays on the map. */
  private move(across: number, down: number) {
    const { held, area, unit, size } = this
    if (!held) return
    const x = clamp(held.x + across, area.x, area.x + area.across), z = clamp(held.z + down, area.z, area.z + size.h / unit)
    this.change(held.to(x, z))
    return { x, z }
  }
  private readonly grab = (event: PointerEvent) => {
    const held = this.take(slotOf(event))
    if (!held) return
    this.drag.start(event, {
      begin: () => this.toggleAttribute('held', true),
      move: (across, down) => { this.ring.hand = this.move(across / this.unit, down / this.unit) },
      undo: () => this.change(held.before),
      end: () => {
        this.ring.hand = undefined
        this.toggleAttribute('held', false)
      },
    })
  }
  private pull({ across, up }: Pull, reach: number) {
    const { held } = this
    if (!held) return
    const angle = held.heading / degrees
    this.change(held.face(Math.atan2(reach * Math.sin(angle) + across, reach * Math.cos(angle) - up) * degrees))
  }
  private sendAway(slot: number) {
    // Its button leaves before it hears the pointer come up.
    this.drag.drop()
    this.held = undefined
    this.passOn = true
    this.change(this.placing?.remove(slot))
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.drag.escape(event)) return
    const slot = slotOf(event), step = arrowStep(event)
    if (step) {
      this.take(slot)
      this.move(.2 * step[0], -.2 * step[1])
    } else if (event.key === 'Delete' || event.key === 'Backspace') this.sendAway(slot)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private readonly add = ({ clientX, clientY }: MouseEvent) => {
    const { left, top } = this.getBoundingClientRect(), { unit, area } = this
    emit(this, 'place-add', { x: area.x + (clientX - left) / unit, z: area.z + (clientY - top) / unit })
  }

  private marks(thing: Thing, chosen: boolean) {
    const { slot } = thing, { area, unit, size: { w, h } } = this, { name, label, facing } = this.words(thing), { body, reach } = this.room(thing)
    const x = clamp((thing.x - area.x) * unit, 0, w), y = clamp((thing.z - area.z) * unit, 0, h)
    const heading = this.placing?.heading(slot) ?? 0
    const beside = (turn: number) => {
      const angle = (heading + turn) / degrees
      return `left:${(x + reach * Math.sin(angle)).toFixed(1)}px;top:${(y + reach * Math.cos(angle)).toFixed(1)}px`
    }
    return html`<button type="button" class="thing ${this.names.one}" data-slot=${slot} aria-pressed=${chosen}
        style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--body:${body.toFixed(1)}px;--reach:${reach.toFixed(1)}px"
        aria-label=${`${name}, ${label}, ${whereabouts(thing, this.placing?.water)}`} aria-description="Arrow keys move it, with Shift further. Delete removes it."
        @pointerdown=${this.grab} @pointermove=${this.drag.move} @pointerup=${this.drag.end} @pointercancel=${this.drag.cancel}
        @keydown=${this.keys} @click=${() => { this.ring.slot = slot }}>${this.mark(heading)}</button>
      ${chosen ? html`<drag-target class="turn" style=${beside(0)} label=${`Direction of the ${name.toLowerCase()}`} .value=${Math.round(heading)} .max=${360}
          text=${facing} hint="Drag to turn it." @pull-start=${() => this.take(slot)} @pull=${({ detail }: CustomEvent<Pull>) => this.pull(detail, reach)}
          @step=${({ detail: { across, up } }: CustomEvent<Pull>) => this.change(this.take(slot)?.face(heading + 5.625 * (across || up)))}>${this.handle(heading)}</drag-target>
        <button type="button" class="off" style=${beside(142)} aria-label=${`Remove this ${name.toLowerCase()}`} @click=${() => this.sendAway(slot)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m1 1 8 8M9 1 1 9"/></svg></button>` : ''}`
  }
  /** The hand's own spot, and a line from there to where the thing stands instead. */
  private elsewhere(slot: number) {
    const { placing, area, unit } = this, hand = placing?.missed(slot, this.ring.hand), thing = placing?.at(slot)
    if (!hand || !thing) return ''
    const [x, y, tx, ty] = [hand.x - area.x, hand.z - area.z, thing.x - area.x, thing.z - area.z].map((meters) => (meters * unit).toFixed(1))
    return html`<svg class="hand" aria-hidden="true"><circle cx=${x!} cy=${y!} r="13"/><path d=${`M${x} ${y}L${tx} ${ty}`}/></svg>`
  }
  protected override render() {
    const { placing } = this, chosen = placing?.chosen(this.ring.slot) ?? -1
    return html`<div class="ground" @click=${this.add}><canvas aria-hidden="true"></canvas>${this.picture()}</div>
      <div role="group" aria-label=${`${this.names.all} on the map`}>${repeat(placing?.all ?? [], ({ slot }) => slot, (thing) => this.marks(thing, thing.slot === chosen))}</div>${this.elsewhere(chosen)}`
  }
}
