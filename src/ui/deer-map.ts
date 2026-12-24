import { html, LitElement, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { OrthographicCamera } from 'three'
import type { Deer } from '../gpu/deer-sites'
import type { VideoFeed } from '../gpu/video-monitor'
import { aloft } from '../gpu/window-stage'
import { roleNames } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { ChosenDeer } from './chosen-deer'
import './deer-glass'
import { drawLand, poolArea, type LandArea } from './deer-land'
import type { Pull } from './drag-target'
import './drag-target'
import { emit } from './events'
import { herdingOf, type HeldDeer, type Herding } from './herding'
import { hoofGrip } from './hoof'
import { arrowStep, PressDrag } from './press-drag'
import styles from './styles/deer-map.css'

const degrees = 180 / Math.PI
/** Pixels from a deer to the print that turns it. */
const reach = 46
/** The deer are drawn larger than their ground, to see their poses. Such
 * long legs would not fit the stones, so here they stand on a level place. */
const grown = 1.7
const compass = ['toward you', 'toward you and right', 'right', 'toward the falls and right', 'toward the falls', 'toward the falls and left', 'left', 'toward you and left']
/** Which way a deer faces and where it stands, in words. */
const facing = (heading: number) => compass[Math.round(heading / 45) % 8]!
const whereabouts = ({ x, y, z }: Deer) =>
  `${y < -.02 ? 'in the water' : 'on the bank'}, ${x < -.7 ? 'left' : 'right'}${z < 1 ? ', near the falls' : ''}`
const slotOf = (event: Event) => Number((event.currentTarget as HTMLElement).dataset.slot)
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The scene from above with its deer. Drag one to move it, pull the print
 * before its nose to turn it, press a free spot to add another.
 * @fires tune with the new text of `deer`
 * @fires deer-add with the spot, in meters */
export class DeerMap extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, terrain: { attribute: false }, land: { attribute: false }, watchVideo: { attribute: false },
  }
  declare settings: Settings
  /** Where deer can stand, and what the map shows: that ground with the
   * boulders someone put on it. */
  declare land?: Terrain | undefined
  declare terrain?: Terrain | undefined
  declare watchVideo?: VideoFeed | undefined
  private readonly ring = new ChosenDeer(this)
  private readonly drag = new PressDrag()
  private readonly camera = new OrthographicCamera()
  private size = { w: 0, h: 0 }
  /** What the land on the canvas was drawn from. */
  private painted: { terrain: Terrain, opening: number, size: { w: number, h: number } } | undefined
  private later = 0
  private herding: Herding | undefined
  private herd: readonly Deer[] = []
  private held: HeldDeer | undefined
  /** The next deer takes over the focus of the one that is removed. */
  private passOn = false
  private readonly resize = new ResizeObserver(([entry]) => {
    const { width: w, height: h } = entry!.contentRect
    // A closed window has no size. The map keeps the last one.
    if (w < 1 || h < 1 || w === this.size.w && h === this.size.h) return
    this.size = { w, h }
    this.requestUpdate()
  })

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    clearTimeout(this.later)
    super.disconnectedCallback()
  }
  private get area(): LandArea { return poolArea }
  /** Pixels of a meter. */
  private get unit() { return this.size.w / this.area.across }
  /** Straight down, with the falls at the top. */
  private readonly above = (shape: number) => {
    const { camera, area: { x, z, across } } = this, half = across / 2
    Object.assign(camera, { left: -half, right: half, top: half / shape, bottom: -half / shape, near: 1, far: 30 })
    camera.position.set(x + half, aloft + 12, z + half / shape)
    camera.up.set(0, 0, -1)
    camera.lookAt(x + half, aloft, z + half / shape)
    return camera
  }

  protected override willUpdate() {
    const { settings, land } = this, herding = settings && land ? herdingOf(settings, land) : undefined
    if (herding === this.herding) return
    this.herding = herding
    this.herd = herding?.herd.map((deer) => ({ ...deer, size: deer.size * grown, ground: () => deer.y })) ?? []
  }
  protected override updated(changed: PropertyValues<this>) {
    if (this.passOn && changed.has('settings')) {
      this.passOn = false
      this.renderRoot.querySelector<HTMLElement>('.deer[aria-pressed=true]')?.focus({ preventScroll: true })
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

  private change(deer: string | undefined) {
    if (deer !== undefined && deer !== this.settings.deer) emit(this, 'tune', { deer })
  }
  /** Takes hold of a deer, which also chooses it. */
  private take(slot: number) {
    this.held = this.herding?.hold(slot)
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
  private readonly pull = ({ detail: { across, up } }: CustomEvent<Pull>) => {
    const { held } = this
    if (!held) return
    const angle = held.heading / degrees
    this.change(held.face(Math.atan2(reach * Math.sin(angle) + across, reach * Math.cos(angle) - up) * degrees))
  }
  private sendAway(slot: number) {
    this.passOn = true
    this.change(this.herding?.remove(slot))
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
    emit(this, 'deer-add', { x: area.x + (clientX - left) / unit, z: area.z + (clientY - top) / unit })
  }
  private readonly follow = () => { this.toggleAttribute('drawn', true) }

  private marks(deer: Deer, chosen: boolean) {
    const { slot, animal: { kind, role }, stance } = deer, { area, unit, size: { w, h } } = this
    const name = roleNames[kind][role], x = clamp((deer.x - area.x) * unit, 0, w), y = clamp((deer.z - area.z) * unit, 0, h)
    const heading = this.herding?.slots[slot]?.heading ?? 0
    const beside = (turn: number) => {
      const angle = (heading + turn) / degrees
      return `left:${(x + reach * Math.sin(angle)).toFixed(1)}px;top:${(y + reach * Math.cos(angle)).toFixed(1)}px`
    }
    return html`<button type="button" class="deer" data-slot=${slot} aria-pressed=${chosen} style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"
        aria-label=${`${name}, ${stance.toLowerCase()}, ${whereabouts(deer)}`} aria-description="Arrow keys move it, with Shift further. Delete removes it."
        @pointerdown=${this.grab} @pointermove=${this.drag.move} @pointerup=${this.drag.end} @pointercancel=${this.drag.cancel}
        @keydown=${this.keys} @click=${() => { this.ring.slot = slot }}>${hoofGrip(90 - heading)}</button>
      ${chosen ? html`<drag-target class="turn" style=${beside(0)} label=${`Direction of the ${name.toLowerCase()}`} .value=${Math.round(heading)} .max=${360}
          text=${facing(heading)} hint="Drag to turn it." @pull-start=${() => this.take(slot)} @pull=${this.pull}
          @step=${({ detail: { across, up } }: CustomEvent<Pull>) => this.change(this.take(slot)?.face(heading + 5.625 * (across || up)))}>${hoofGrip(90 - heading)}</drag-target>
        <button type="button" class="off" style=${beside(142)} aria-label=${`Remove this ${name.toLowerCase()}`} @click=${() => this.sendAway(slot)}>
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m1 1 8 8M9 1 1 9"/></svg></button>` : ''}`
  }
  /** The hand's own spot, and a line from there to where the deer stands instead. */
  private elsewhere(slot: number) {
    const { herding, area, unit } = this, hand = herding?.missed(slot, this.ring.hand), deer = herding?.at(slot)
    if (!hand || !deer) return ''
    const [x, y, tx, ty] = [hand.x - area.x, hand.z - area.z, deer.x - area.x, deer.z - area.z].map((meters) => (meters * unit).toFixed(1))
    return html`<svg class="hand" aria-hidden="true"><circle cx=${x!} cy=${y!} r="13"/><path d=${`M${x} ${y}L${tx} ${ty}`}/></svg>`
  }
  protected override render() {
    const { herding, herd } = this, chosen = herding?.chosen(this.ring.slot) ?? -1
    return html`<div class="ground" @click=${this.add}><canvas aria-hidden="true"></canvas>
        <deer-glass quiet outlined level="2" rate="12" .watchVideo=${this.watchVideo} .herd=${herd} .camera=${this.above} .follow=${this.follow} label="The deer from above"></deer-glass></div>
      <div role="group" aria-label="Deer on the map">${repeat(herd, ({ slot }) => slot, (deer) => this.marks(deer, deer.slot === chosen))}</div>${this.elsewhere(chosen)}`
  }
}
customElements.define('deer-map', DeerMap)
