import { html, LitElement, svg, type CSSResultGroup, type PropertyDeclarations, type TemplateResult } from 'lit'
import { Vector3, type Ray } from 'three'
import type { CameraRig } from '../sim/camera'
import { inPicture } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Chosen, Place } from './chosen'
import { eachFrame } from './each-frame'
import { emit } from './events'
import type { Held, Placing, Standing } from './placing'
import { PressDrag } from './press-drag'
import styles from './styles/scene-grip.css'

export interface Spot { x: number, y: number }
type Ground = (x: number, z: number) => number
const nowhere = new Vector3()
/** Where a ray meets the ground, or nowhere. */
export function meetGround(ray: Ray, ground: Ground, reach = 45) {
  const { origin: o, direction: d } = ray, over = (t: number) => o.y + t * d.y - ground(o.x + t * d.x, o.z + t * d.z)
  let last = over(0)
  for (let t = .1; t < reach; t += .1) {
    const now = over(t)
    if (last > 0 && now <= 0) return ray.at(t - .1 * now / (now - last), new Vector3())
    last = now
  }
  return nowhere
}
const degrees = 180 / Math.PI
/** A mark just over the ground, or over the water. */
const above = (y: number) => Math.max(0, y) + .02

/** What somebody put on the banks, in the scene itself while its app is open:
 * press one to choose it, drag it to another place, or pull the handle on its
 * ring to turn it. The map in the window does the same for the keyboard and
 * for screen readers.
 * @fires tune with the new text of the setting */
export abstract class SceneGrip<Thing extends Standing> extends LitElement {
  static override styles: CSSResultGroup = styles
  static override properties: PropertyDeclarations = { settings: { attribute: false }, land: { attribute: false }, camera: { attribute: false } }
  declare settings: Settings
  declare land?: Terrain | undefined
  declare camera: CameraRig
  protected readonly drag = new PressDrag()
  private stop: (() => void) | undefined
  private seen = ''

  /** The setting that holds them, and what one of them is called. */
  protected abstract readonly names: { readonly setting: 'deer' | 'xmasTrees', readonly one: string }
  protected abstract readonly ring: Chosen
  protected abstract place(settings: Settings, land: Terrain): Placing<Place, Thing>
  /** What one is, the radius of its ring and how far up it takes a press, in meters. */
  protected abstract body(thing: Thing): { name: string, wide: number, tall: number }
  /** Which way one faces, in radians. 0 faces +Z, a left turn is positive. */
  protected abstract heading(thing: Thing): number
  /** The handle on the ring. It points somewhere, in degrees from the right, clockwise. */
  protected abstract handle(toward: number): TemplateResult
  /** More handles on the chosen one. */
  protected more(_: Thing): TemplateResult | '' { return '' }

  override connectedCallback() {
    super.connectedCallback()
    // The camera moves without telling anyone.
    this.stop = eachFrame(() => {
      const seen = `${this.camera.vp.elements.map((x) => Math.round(1e4 * x)).join()} ${this.clientWidth} ${this.clientHeight}`
      if (seen === this.seen) return
      this.seen = seen
      this.requestUpdate()
    }, 0)
  }
  override disconnectedCallback() {
    this.stop?.()
    super.disconnectedCallback()
  }
  private get placing() { return this.land && this.place(this.settings, this.land) }

  /** Where a point of the scene shows, in pixels. */
  protected show(x: number, y: number, z: number): Spot | undefined {
    const { camera, clientWidth: w, clientHeight: h } = this, wanted = inPicture(camera.camera, x, y, z)
    if (!wanted) return
    // A bent lens only says where a pixel looks, so close in on the answer.
    let u = wanted.x, v = wanted.y
    for (let i = 0; i < 3; i++) {
      const got = camera.scenePoint({ x: u, y: v })
      u += wanted.x - got.x
      v += wanted.y - got.y
    }
    return { x: u * w, y: v * h }
  }
  /** The ground under a pixel. */
  private under(x: number, y: number, ground: Ground) {
    const point = this.camera.pick(x / this.clientWidth, y / this.clientHeight, (ray) => meetGround(ray, ground))
    return point === nowhere ? undefined : point
  }
  private change(text: string | undefined) {
    const { setting } = this.names
    if (text !== undefined && text !== this.settings[setting]) emit(this, 'tune', { [setting]: text })
  }
  /** Takes hold of one. `move` turns every distance from the start, in pixels, into the new text. */
  protected take(event: PointerEvent, slot: number, move: (held: Held, across: number, down: number) => string | undefined) {
    const held = this.placing?.hold(slot)
    this.ring.slot = slot
    if (!held) return
    this.drag.start(event, {
      begin: () => this.toggleAttribute('held', true),
      move: (across, down) => this.change(move(held, across, down)),
      undo: () => this.change(held.before),
      end: () => {
        this.ring.hand = undefined
        this.toggleAttribute('held', false)
      },
    })
  }
  private start(event: PointerEvent, { slot, x, y, z }: Thing, turning = false) {
    const { placing } = this, { clientX, clientY } = event
    if (!placing) return
    const { ground } = placing, from = this.under(clientX, clientY, ground)
    // A press high up looks past the thing. Then its foot is what moves.
    const foot = from && Math.hypot(from.x - x, from.z - z) < 1 ? undefined : this.show(x, y, z)
    const [px, py] = foot ? [foot.x, foot.y] : [clientX, clientY], origin = foot || !from ? { x, z } : from
    this.take(event, slot, (held, across, down) => {
      const now = this.under(px + across, py + down, ground)
      if (!now) return
      if (turning) return held.face(Math.atan2(now.x - x, now.z - z) * degrees)
      const hand = { x: x + now.x - origin.x, z: z + now.z - origin.z }
      this.ring.hand = hand
      return held.to(hand.x, hand.z)
    })
  }

  private readonly mark = (thing: Thing, chosen: boolean) => {
    const { slot, x, y, z } = thing, heading = this.heading(thing), { name, wide, tall } = this.body(thing), { drag, names: { one } } = this
    // Level with its foot, whatever the stones around it do, or on the water it stands in.
    const at = (angle: number) => this.show(x + wide * Math.sin(angle), above(y), z + wide * Math.cos(angle))
    const turns = chosen ? 48 : 12, rim = Array.from({ length: turns }, (_, i) => at(heading + 2 * Math.PI * i / turns)), back = this.show(x, y + tall, z)
    if (!back || !rim.every((spot) => spot !== undefined)) return
    const xs = rim.map((spot) => spot.x), left = Math.min(...xs), right = Math.max(...xs), foot = Math.max(...rim.map((spot) => spot.y))
    const width = Math.max(44, right - left), height = Math.max(44, foot - back.y), [front] = rim
    return html`<div class="thing ${one}" data-slot=${slot} data-tip=${`Drag to move this ${name}.`}
        style=${`left:${((left + right - width) / 2).toFixed(1)}px;top:${(foot - height).toFixed(1)}px;width:${width.toFixed(1)}px;height:${height.toFixed(1)}px;z-index:${Math.round(foot)}`}
        @pointerdown=${(e: PointerEvent) => this.start(e, thing)} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}></div>
      ${chosen ? html`<svg class="ring">${svg`<path d=${`M${rim.map((spot) => `${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`).join('L')}Z`}/>`}</svg>
        <div class="turn" data-tip="Drag to turn it." style=${`left:${front!.x.toFixed(1)}px;top:${front!.y.toFixed(1)}px`}
          @pointerdown=${(e: PointerEvent) => this.start(e, thing, true)} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}
        >${this.handle(this.toward(thing, heading))}</div>${this.more(thing)}${this.elsewhere(thing)}` : ''}`
  }
  /** The hand's own spot, and a line from there to where the thing stands instead. */
  private elsewhere({ slot, x, y, z }: Thing) {
    const { placing } = this, hand = placing?.missed(slot, this.ring.hand)
    if (!placing || !hand) return ''
    const level = above(placing.ground(hand.x, hand.z))
    const rim = Array.from({ length: 24 }, (_, i) => this.show(hand.x + .3 * Math.sin(Math.PI * i / 12), level, hand.z + .3 * Math.cos(Math.PI * i / 12)))
    const from = this.show(hand.x, level, hand.z), to = this.show(x, above(y), z), line = (spots: readonly (Spot | undefined)[]) =>
      spots.every((spot) => spot !== undefined) ? `M${spots.map((spot) => `${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`).join('L')}` : ''
    return html`<svg class="ring hand">${svg`<path d=${`${line(rim)}Z${line([from, to])}`}/>`}</svg>`
  }
  /** Which way the handle points in the picture, in degrees. */
  private toward({ x, y, z }: Thing, heading: number) {
    const a = this.show(x, y, z), b = this.show(x + .3 * Math.sin(heading), y, z + .3 * Math.cos(heading))
    return a && b ? Math.atan2(b.y - a.y, b.x - a.x) * degrees : -90
  }
  protected override render() {
    const { placing } = this, chosen = placing?.chosen(this.ring.slot)
    return html`<div aria-hidden="true">${placing?.all.map((thing) => this.mark(thing, thing.slot === chosen))}</div>`
  }
}
