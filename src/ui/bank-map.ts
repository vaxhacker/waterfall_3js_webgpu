import { html, LitElement, nothing, type CSSResultGroup, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit'
import { pulse } from './placement/pulse'
import { Mask } from './placement/mask'
import type { TextSetting } from './catalog'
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
import { apart, type Offer, type Site } from './sites'
import styles from './styles/bank-map.css'

export const degrees = 180 / Math.PI
/** Where something stands, in words. */
export const whereabouts = ({ x, y, z }: Standing, water = 0) =>
  `${y < water - .02 ? 'in the water' : 'on the bank'}, ${x < -.7 ? 'left' : 'right'}${z < 1 ? ', near the falls' : ''}`
const slotOf = (event: Event) => Number((event.currentTarget as HTMLElement).dataset.slot)
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** How far the picture of one gives way to a hand that its ground does not let it follow, in meters. */
const give = (far: number) => 1.1 * far / (2 + far)
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** The scene from above with what somebody put on its banks, and the good
 * places that are free. Drag one a little, or pull it to another place. Press a
 * place to send the chosen one there, and pull the handle on its ring to turn it.
 * @fires tune with the new text of the setting
 * @fires place-add with the place, while there is nobody to send */
export abstract class BankMap<Thing extends Standing> extends LitElement {
  static override styles: CSSResultGroup = styles
  static override properties: PropertyDeclarations = {
    settings: { attribute: false }, terrain: { attribute: false }, land: { attribute: false }, offer: { attribute: false }, watchVideo: { attribute: false },
    why: { state: true },
  }
  declare settings: Settings
  /** Where they can stand, and what the map shows: that ground with the
   * boulders someone put on it. */
  declare land?: Terrain | undefined
  declare terrain?: Terrain | undefined
  /** The good places of this scene, once they are found. */
  declare offer?: Offer<Thing> | undefined
  declare watchVideo?: VideoFeed | undefined
  /** Why the one in the hand stays behind it. */
  declare private why: string | undefined
  private readonly drag = new PressDrag()
  private readonly mask = new Mask()
  private rejected = false
  private snapped: Site | undefined
  private aim: Place | undefined
  protected size = { w: 0, h: 0 }
  /** What the land on the canvas was drawn from. */
  private painted: { terrain: Terrain, opening: number, size: { w: number, h: number } } | undefined
  private later = 0
  protected placing: Placing<Place, Thing> | undefined
  /** The free places, for as long as the same one is chosen. */
  private free: { placing: Placing<Place, Thing>, offer: Offer<Thing>, slot: number, sites: readonly Site[] } | undefined
  /** How far the picture of one gives way to the hand, in meters. */
  protected pulled: { slot: number, across: number, down: number } | undefined
  private spring = 0
  private nextDrag = 0
  private pendingDrag: readonly [number, number] | undefined
  private readonly flushDrag = () => {
    cancelAnimationFrame(this.nextDrag)
    const move = this.pendingDrag
    this.pendingDrag = undefined
    this.nextDrag = 0
    if (move) this.move(...move)
  }
  private cancelDrag() {
    this.pendingDrag = undefined
    this.flushDrag()
  }
  private held: Held | undefined
  /** Companions and old scenes can start between marks. Keep their own
   * starting points through successive grabs until they change places. */
  private readonly homes = new Map<number, Site>()
  /** The list as the hand found it, or wrote it last. */
  private written = ''
  /** Where the handle for turning was, from the middle of its thing, when the hand took it. */
  private grip: readonly [number, number] = [0, 0]
  /** The next one takes over the focus of the one that is removed. */
  private passOn = false
  private readonly resize = new ResizeObserver(([entry]) => {
    const { width: w, height: h } = entry!.contentRect
    // A closed window has no size. The map keeps the last one.
    if (w < 1 || h < 1 || w === this.size.w && h === this.size.h) return
    this.drag.abort()
    this.size = { w, h }
    this.requestUpdate()
  })

  /** The setting that holds them, and what one and all of them are called. */
  protected abstract readonly names: { readonly setting: TextSetting, readonly one: string, readonly all: string }
  protected abstract readonly ring: Chosen
  protected abstract place(settings: Settings, land: Terrain): Placing<Place, Thing>
  /** Told when there is a new list, or one is pulled. */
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
  /** The mark of a free place. */
  protected abstract spot(site: Site): TemplateResult

  constructor() {
    super()
    // Mouse, pen and touch can each have a primary pointer. Ignore a
    // second press and its click, even if the drag ends before that click.
    const blocked = new Map<string, number>()
    this.addEventListener('pointerdown', event => {
      if (!this.drag.active) {
        blocked.delete(event.pointerType)
        return
      }
      if (event.isPrimary) blocked.set(event.pointerType, event.pointerId)
      // Otherwise the browser can move keyboard focus to the second mark.
      event.preventDefault()
      event.stopPropagation()
    }, true)
    this.addEventListener('click', event => {
      if (this.drag.active || event.pointerType && blocked.get(event.pointerType) === event.pointerId) event.stopPropagation()
    }, true)
  }
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('blur', this.drag.abort)
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.letGo()
    window.removeEventListener('blur', this.drag.abort)
    this.resize.disconnect()
    clearTimeout(this.later)
    super.disconnectedCallback()
  }
  protected get area(): LandArea { return poolArea }
  /** Pixels of a meter. */
  protected get unit() { return this.size.w / this.area.across }

  protected override willUpdate(changed: PropertyValues<this>) {
    const { settings, land } = this, placing = settings && land ? this.place(settings, land) : undefined
    // Another scene, or Undo, brings another list. The hand must not write its own over that.
    if (changed.has('land') || changed.has('settings') && settings[this.names.setting] !== this.written ||
        changed.has('offer') && changed.get('offer')?.sites !== this.offer?.sites) {
      this.homes.clear()
      if (this.held) this.letGo()
    }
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

  private change(text: string | undefined, previous = this.settings[this.names.setting]) {
    const { setting } = this.names
    if (text === undefined || text === previous) return
    this.written = text
    emit(this, 'tune', { [setting]: text })
  }
  /** Takes hold of one, which also chooses it. */
  private take(slot: number, turning = false) {
    if (this.drag.active && !turning) return
    this.held = this.offer && this.placing?.hold(slot, this.offer, this.homes.get(slot), site => {
      if (!this.unit) return site
      const [x, y] = this.center(site)
      return { x: this.area.x + x / this.unit, z: this.area.z + y / this.unit }
    })
    if (this.held) {
      this.homes.set(slot, this.held.home)
      this.ring.slot = slot
      this.written = this.held.before
    }
    return this.held
  }
  /** What was in the hand is gone, so its picture does not spring back either. */
  private letGo() {
    cancelAnimationFrame(this.spring)
    this.why = undefined
    this.pulled = undefined
    this.cancelDrag()
    this.held = undefined
    this.drag.drop()
    this.aim = undefined
    this.rejected = false
    this.mask.stop()
  }
  /** Moves it by meters. What its ground does not allow, only its picture does. */
  private move(across: number, down: number) {
    const { held, area, unit, size } = this
    if (!held) return
    // One that a look put beside the map is moved from there, and not from the edge.
    const hand = {
      x: clamp(held.x + across, Math.min(area.x, held.x), Math.max(area.x + area.across, held.x)),
      z: clamp(held.z + down, Math.min(area.z, held.z), Math.max(area.z + size.h / unit, held.z)),
    }
    const move = held.to(hand, true, unit), far = apart(move, hand)
    // A latched piece stands exactly where releasing will put it.
    const part = !move.site && far > .05 ? give(far) / far : 0
    this.homes.set(this.ring.slot, move.site ?? held.home)
    // A queued HUSH move and its rollback may both run before Lit has
    // reflected the first edit. Compare with our last write in this gesture.
    this.change(move.text, this.written)
    this.why = move.why
    this.rejected = far > .32 && !move.site
    this.aim = this.rejected ? hand : undefined
    if (move.site && move.site !== this.snapped && this.shadowRoot) {
      pulse(this.shadowRoot, (move.x - area.x) * unit, (move.z - area.z) * unit, this.names.setting === 'deer' ? '#ffead2' : '#ffcb64')
    }
    this.snapped = move.site
    this.toggleAttribute('snapped', !!move.site)
    this.lean({ slot: this.ring.slot, across: (hand.x - move.x) * part, down: (hand.z - move.z) * part })
  }
  private lean(pulled: BankMap<Thing>['pulled']) {
    this.pulled = pulled
    this.placed()
    this.requestUpdate()
  }
  /** Let go, the picture springs back to where the thing stands. */
  private let() {
    const { pulled } = this, start = performance.now()
    this.why = undefined
    this.mask.stop()
    this.aim = undefined
    this.rejected = false
    this.snapped = undefined
    this.toggleAttribute('snapped', false)
    this.toggleAttribute('held', false)
    if (!pulled) return
    if (!pulled.across && !pulled.down) return this.lean(undefined)
    const back = () => {
      const t = (performance.now() - start) / 1000
      const left = still.matches ? 0 : this.names.setting === 'deer' ? Math.max(0, 1 - t / .15) ** 3
        : t > .45 ? 0 : Math.exp(-11 * t) * Math.cos(15 * t)
      this.lean(left ? { ...pulled, across: left * pulled.across, down: left * pulled.down } : undefined)
      if (left) this.spring = requestAnimationFrame(back)
    }
    back()
  }
  /** Captured pointers keep sending moves even over the main picture. Only
   * listen to motion inside the map, including for the turning handle. */
  private onMap({ clientX, clientY }: PointerEvent) {
    const { left, right, top, bottom } = this.getBoundingClientRect()
    return clientX >= left && clientX < right && clientY >= top && clientY < bottom
  }
  private readonly inside = Object.assign((event: PointerEvent) => {
    if (event.buttons && !this.onMap(event)) event.stopPropagation()
  }, { capture: true })
  private readonly release = (event: PointerEvent) => {
    if (this.onMap(event)) this.drag.end(event)
    else this.drag.cancel(event)
  }
  private readonly grab = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    cancelAnimationFrame(this.spring)
    if (this.pulled) this.lean(undefined)
    const held = this.take(slotOf(event))
    if (!held) return
    const restore = () => {
      this.homes.set(this.ring.slot, held.home)
      this.change(held.before, this.written)
    }
    // A preset can park an animal beyond the visible bank. Its clipped
    // handle makes relative adjustments from the actual authored spot.
    const { area, unit, size } = this
    const visible = held.x >= area.x && held.x <= area.x + area.across &&
      held.z >= area.z && held.z <= area.z + size.h / unit
    this.drag.start(event, {
      absolute: visible,
      begin: () => {
        this.toggleAttribute('held', true)
        const canvas = this.renderRoot?.querySelector<HTMLCanvasElement>('canvas.mask')
        if (canvas) this.mask.paint(canvas, this.area, this.size.h / this.size.w, point => held.accepts(point, this.unit), 44)
      },
      move: (across, down) => {
        if (this.names.setting !== 'deer') return this.move(across / this.unit, down / this.unit)
        this.pendingDrag = [across / this.unit, down / this.unit]
        if (!this.nextDrag) this.nextDrag = requestAnimationFrame(this.flushDrag)
      },
      undo: () => { this.cancelDrag(); restore() },
      end: () => {
        this.flushDrag()
        if (this.rejected && this.held === held) restore()
        this.let()
      },
    })
  }
  /** Turns it toward the hand, which took hold of the handle at `from`. */
  private pull({ across, up }: Pull, from: readonly [number, number]) {
    this.change(this.held?.face(Math.atan2(from[0] + across, from[1] - up) * degrees))
  }
  private sendAway(slot: number) {
    // Keep Delete on the held mark even if focus moves to a neighbour.
    if (this.drag.active && slot !== this.ring.slot) return
    // Its button leaves before it hears the pointer come up.
    this.letGo()
    this.homes.delete(slot)
    this.passOn = true
    this.change(this.placing?.remove(slot))
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.drag.escape(event)) return
    const slot = slotOf(event), step = arrowStep(event)
    if (step) this.walk(slot, step[0], -step[1], event.shiftKey)
    else if (event.key === 'Delete' || event.key === 'Backspace') this.sendAway(slot)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  /** A small step. Only Shift asks to move to another place. */
  private walk(slot: number, across: number, down: number, on: boolean) {
    const { offer, placing } = this, held = this.take(slot)
    if (!offer || !placing || !held) return
    if (!on) {
      const move = held.to({ x: held.x + .2 * across, z: held.z + .2 * down }, false)
      this.why = move.why
      return this.change(move.text)
    }
    const move = placing.beside(slot, across, down, offer, held.home)
    if (move?.site) this.homes.set(slot, move.site)
    this.why = move ? undefined : 'No good place on this side'
    this.change(move?.text)
  }
  /** Sends the chosen one to a place, or puts up the first one there. */
  private send(site: Site) {
    const { offer, placing } = this, slot = placing?.chosen(this.ring.slot) ?? -1
    this.why = undefined
    if (slot < 0) emit(this, 'place-add', site)
    else if (offer) {
      const text = placing?.go(slot, site, offer)
      if (text) this.homes.set(slot, site)
      this.change(text)
    }
  }
  /** Where a handle goes, from the middle of the thing it belongs to: in that
   * direction, or in the nearest that keeps all of it on the map and covers none of these spots. */
  private beside(x: number, y: number, reach: number, direction: number, spots: readonly (readonly [number, number])[] = []): readonly [number, number] {
    const { w, h } = this.size, half = 23
    const ways = Array.from({ length: 37 }, (_, i) => {
      const angle = (direction + 10 * Math.ceil(i / 2) * (i % 2 ? 1 : -1)) / degrees
      return [reach * Math.sin(angle), reach * Math.cos(angle)] as const
    })
    const whole = ways.filter(([across, down]) => x + across >= half && x + across <= w - half && y + down >= half && y + down <= h - half)
    return whole.find(([across, down]) => spots.every(([left, top]) => Math.hypot(x + across - left, y + down - top) > 30)) ?? whole[0] ?? ways[0]!
  }
  private center(site: Site) {
    const { area, unit, size: { w, h } } = this
    return [clamp((site.x - area.x) * unit, 18, w - 18), clamp((site.z - area.z) * unit, 18, h - 18)] as const
  }
  private spots(slot: number) {
    const { placing, offer, free } = this
    if (!placing || !offer) return
    // While a hand holds one, the places stay as they are.
    if (free?.offer !== offer || !this.hasAttribute('held') && (free.placing !== placing || free.slot !== slot)) this.free = { placing, offer, slot, sites: placing.free(slot, offer) }
    return this.free?.sites.map((site) => {
      const [x, y] = this.center(site)
      return html`<button type="button" class="place" tabindex="-1" ?data-snap=${site === this.snapped}
        aria-label=${`${slot < 0 ? 'Put one' : 'Move it'} here: ${site.name}`}
        style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" @click=${() => this.send(site)}>${this.spot(site)}</button>`
    })
  }

  private marks(thing: Thing, chosen: boolean) {
    const { slot } = thing, { area, unit, size: { w, h } } = this, { name, label, facing } = this.words(thing), { body, reach } = this.room(thing)
    const { across, down } = this.pulled?.slot === slot ? this.pulled : { across: 0, down: 0 }
    const x = clamp((thing.x + across - area.x) * unit, 0, w), y = clamp((thing.z + down - area.z) * unit, 0, h)
    const heading = this.placing?.heading(slot) ?? 0
    const others = this.placing?.all.filter((other) => other.slot !== slot).map((other) => [(other.x - area.x) * unit, (other.z - area.z) * unit] as const) ?? []
    const spots = chosen ? this.free?.sites.map(site => this.center(site)) ?? [] : []
    const avoid = [...others, ...spots]
    const turn = this.beside(x, y, reach, heading, avoid)
    const off = this.beside(x, y, reach, heading + 142, [...avoid, [x + turn[0], y + turn[1]]])
    const at = ([across, down]: readonly [number, number]) => `left:${(x + across).toFixed(1)}px;top:${(y + down).toFixed(1)}px`
    return html`<button type="button" class="thing ${this.names.one}" data-slot=${slot} aria-pressed=${chosen}
        style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--body:${body.toFixed(1)}px;--reach:${reach.toFixed(1)}px"
        aria-label=${`${name}, ${label}, ${whereabouts(thing, this.placing?.water)}`} aria-description="Arrow keys move it, with Shift to the next place. Delete removes it."
        @pointerdown=${this.grab} @pointermove=${this.drag.move} @pointerup=${this.release} @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel}
        @keydown=${this.keys} @click=${() => { this.ring.slot = slot }}>${this.mark(heading)}</button>
      ${chosen ? html`<drag-target class="turn" .gesture=${this.drag} @lostpointercapture=${this.drag.cancel}
          style=${at(turn)} label=${`Direction of the ${name.toLowerCase()}`} .value=${Math.round(heading)} .max=${360}
          text=${facing} hint="Drag to turn it." @pull-start=${() => { this.take(slot, true); this.grip = turn }} @pull=${({ detail }: CustomEvent<Pull>) => this.pull(detail, this.grip)}
          @step=${({ detail: { across, up } }: CustomEvent<Pull>) => this.change(this.take(slot)?.face(heading + 5.625 * (across || up)))}>${this.handle(heading)}</drag-target>
        <button type="button" class="off" style=${at(off)} aria-label=${`Remove this ${name.toLowerCase()}`} @click=${() => this.sendAway(slot)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m1 1 8 8M9 1 1 9"/></svg></button>` : ''}`
  }
  protected override render() {
    const { placing } = this, chosen = placing?.chosen(this.ring.slot) ?? -1
    return html`<div class="ground"><canvas aria-hidden="true"></canvas>${this.picture()}</div>
      <canvas class="mask" aria-hidden="true"></canvas>
      ${this.aim ? html`<i class="blocked" aria-hidden="true" style="left:${(this.aim.x - this.area.x) * this.unit}px;top:${(this.aim.z - this.area.z) * this.unit}px"></i>` : nothing}
      <div class="pieces" role="group" @pointermove=${this.inside} aria-label=${`${this.names.all} on the map`}>${this.spots(chosen)}${repeat(placing?.all ?? [], ({ slot }) => slot, (thing) => this.marks(thing, thing.slot === chosen))}</div>
      <output class="why" aria-live="polite">${this.why ?? nothing}</output>`
  }
}
