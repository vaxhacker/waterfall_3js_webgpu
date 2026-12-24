import { html, LitElement, svg } from 'lit'
import { Vector3, type Ray } from 'three'
import { rigOf } from '../gpu/deer-rig'
import type { Deer } from '../gpu/deer-sites'
import type { CameraRig } from '../sim/camera'
import { roleNames } from '../sim/placed-deer'
import { inPicture } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { ChosenDeer } from './chosen-deer'
import { eachFrame } from './each-frame'
import { emit } from './events'
import { herdingOf } from './herding'
import { hoofGrip } from './hoof'
import { PressDrag } from './press-drag'
import styles from './styles/deer-grip.css'

interface Spot { x: number, y: number }
const nowhere = new Vector3()
/** Where a ray meets the ground, or nowhere. */
export function meetGround(ray: Ray, ground: Deer['ground'], reach = 45) {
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

/** The deer of the scene itself, while HUSH is open: press one to choose it,
 * drag it to another place, or pull the print on its ring to turn it. The map
 * in the window does the same for the keyboard and for screen readers.
 * @fires tune with the new text of `deer` */
export class DeerGrip extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, land: { attribute: false }, camera: { attribute: false } }
  declare settings: Settings
  declare land?: Terrain | undefined
  declare camera: CameraRig
  private readonly ring = new ChosenDeer(this)
  private readonly drag = new PressDrag()
  private stop: (() => void) | undefined
  private seen = ''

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
  private get herding() { return this.land && herdingOf(this.settings, this.land) }

  /** Where a point of the scene shows, in pixels. */
  private show(x: number, y: number, z: number): Spot | undefined {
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
  private under(x: number, y: number, ground: Deer['ground']) {
    const point = this.camera.pick(x / this.clientWidth, y / this.clientHeight, (ray) => meetGround(ray, ground))
    return point === nowhere ? undefined : point
  }
  private change(deer: string | undefined) {
    if (deer !== undefined && deer !== this.settings.deer) emit(this, 'tune', { deer })
  }
  private start(event: PointerEvent, { slot, ground, x, y, z }: Deer, turning = false) {
    const held = this.herding?.hold(slot), { clientX, clientY } = event, from = this.under(clientX, clientY, ground)
    this.ring.slot = slot
    if (!held) return
    // A press high on the deer looks past it. Then the hooves are what moves.
    const foot = from && Math.hypot(from.x - x, from.z - z) < 1 ? undefined : this.show(x, y, z)
    const [px, py] = foot ? [foot.x, foot.y] : [clientX, clientY], origin = foot || !from ? { x, z } : from
    this.drag.start(event, {
      begin: () => this.toggleAttribute('held', true),
      move: (across, down) => {
        const now = this.under(px + across, py + down, ground)
        if (!now) return
        if (turning) this.change(held.face(Math.atan2(now.x - x, now.z - z) * degrees))
        else {
          const hand = { x: x + now.x - origin.x, z: z + now.z - origin.z }
          this.change(held.to(hand.x, hand.z))
          this.ring.hand = hand
        }
      },
      undo: () => this.change(held.before),
      end: () => {
        this.ring.hand = undefined
        this.toggleAttribute('held', false)
      },
    })
  }

  private readonly mark = (deer: Deer, chosen: boolean) => {
    const { animal, size, x, y, z, heading } = deer, tall = size * rigOf(animal).at.bladeL[1], wide = .85 * tall
    // Level with the hooves, whatever the stones around them do, or on the water they stand in.
    const at = (angle: number) => this.show(x + wide * Math.sin(angle), above(y), z + wide * Math.cos(angle))
    const turns = chosen ? 48 : 12, rim = Array.from({ length: turns }, (_, i) => at(heading + 2 * Math.PI * i / turns)), back = this.show(x, y + 1.2 * tall, z)
    if (!back || !rim.every((spot) => spot !== undefined)) return
    const xs = rim.map((spot) => spot.x), left = Math.min(...xs), right = Math.max(...xs), foot = Math.max(...rim.map((spot) => spot.y))
    const width = Math.max(44, right - left), height = Math.max(44, foot - back.y), [nose] = rim, name = roleNames[animal.kind][animal.role].toLowerCase()
    const drag = this.drag
    return html`<div class="deer" data-slot=${deer.slot} data-tip=${`Drag to move this ${name}.`}
        style=${`left:${((left + right - width) / 2).toFixed(1)}px;top:${(foot - height).toFixed(1)}px;width:${width.toFixed(1)}px;height:${height.toFixed(1)}px;z-index:${Math.round(foot)}`}
        @pointerdown=${(e: PointerEvent) => this.start(e, deer)} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}></div>
      ${chosen ? html`<svg class="ring">${svg`<path d=${`M${rim.map((spot) => `${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`).join('L')}Z`}/>`}</svg>
        <div class="turn" data-tip="Drag to turn it." style=${`left:${nose!.x.toFixed(1)}px;top:${nose!.y.toFixed(1)}px`}
          @pointerdown=${(e: PointerEvent) => this.start(e, deer, true)} @pointermove=${drag.move} @pointerup=${drag.end} @pointercancel=${drag.cancel}
        >${hoofGrip(this.toward(deer))}</div>${this.elsewhere(deer)}` : ''}`
  }
  /** The hand's own spot, and a line from there to where the deer stands instead. */
  private elsewhere({ slot, ground, x, y, z }: Deer) {
    const hand = this.herding?.missed(slot, this.ring.hand)
    if (!hand) return ''
    const level = above(ground(hand.x, hand.z))
    const rim = Array.from({ length: 24 }, (_, i) => this.show(hand.x + .3 * Math.sin(Math.PI * i / 12), level, hand.z + .3 * Math.cos(Math.PI * i / 12)))
    const from = this.show(hand.x, level, hand.z), to = this.show(x, above(y), z), line = (spots: readonly (Spot | undefined)[]) =>
      spots.every((spot) => spot !== undefined) ? `M${spots.map((spot) => `${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`).join('L')}` : ''
    return html`<svg class="ring hand">${svg`<path d=${`${line(rim)}Z${line([from, to])}`}/>`}</svg>`
  }
  /** Which way the print points in the picture, in degrees. */
  private toward({ x, y, z, heading }: Deer) {
    const a = this.show(x, y, z), b = this.show(x + .3 * Math.sin(heading), y, z + .3 * Math.cos(heading))
    return a && b ? Math.atan2(b.y - a.y, b.x - a.x) * degrees : -90
  }
  protected override render() {
    const { herding } = this, chosen = herding?.chosen(this.ring.slot)
    return html`<div aria-hidden="true">${herding?.herd.map((deer) => this.mark(deer, deer.slot === chosen))}</div>`
  }
}
customElements.define('deer-grip', DeerGrip)
