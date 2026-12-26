import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Brush } from '../../placement/formation'
import { Session, type Profile } from '../../placement/session'
import { distance, type Footprint, type Occupant, type Point } from '../../placement/world'
import type { Settings } from '../../sim/settings'
import type { Terrain } from '../../sim/terrain'
import { drawLand, poolArea, type LandArea } from '../deer-land'
import { emit } from '../events'
import { arrowStep, PressDrag } from '../press-drag'
import { pulse } from './pulse'
import { Mask } from './mask'
import styles from './map.css'

type Patch = Partial<Settings>
export interface Piece extends Point { id: number, label: string, art: TemplateResult }
export interface Board extends Profile<Patch> {
  terrain: Terrain
  opening: number
  /** Ignore changes to the dragged coordinates when caching the mask. */
  maskKey: string
  /** Non-position controls that invalidate the gesture's frozen rules. */
  context?: string
  /** A cheaper version of resolve that does not need to encode a scene. */
  valid?(p: Point): boolean
  area?: LandArea
  start: Patch
  pieces: Piece[]
  selected: number
  select(id: number): void
  /** Optional footprint and obstacles for in-panel feedback. */
  socket?: 'orbit' | 'spore'
  footprint?: Footprint
  volumes?: readonly Occupant[]
  stroke?(): Brush<Patch>
  highlighted?: readonly number[]
  blocker?(point: Point): (Point & { radius: number }) | undefined
  overlay?: TemplateResult
  owner?: object | undefined
}
type Drag = { board: Board, last: Patch, invalid: boolean }
/** Resolve only visible, distinct sockets. Use this same set for painting
 * and capture so an off-screen site can never pull a zoomed piece away. */
function sockets(b: Board, unit: number, depth: number) {
  const area = b.area ?? poolArea
  const visible: Point[] = []
  for (const p of b.sites) {
    if (p.x < area.x || p.x > area.x + area.across || p.z < area.z || p.z > area.z + depth) continue
    if (visible.some(q => distance(q, p) * unit < b.snap * 1.6)) continue
    if (b.valid ? b.valid(p) : b.resolve(p)) visible.push(p)
  }
  return visible
}
const pin = (p: Point, area: LandArea, depth: number) =>
  `left:${(p.x - area.x) * 100 / area.across}%;top:${(p.z - area.z) * 100 / depth}%`
const same = (a: Patch, b: Patch) => (Object.keys(a) as (keyof Patch)[]).every(key => a[key] === b[key])

/** The host chooses artwork and can use a completely different inspector.
 * Pointer capture stays on the surface even when a piece changes identity. */
export class PlacementMap extends LitElement {
  static override styles = styles
  static override properties = { board: { attribute: false }, ghost: { state: true }, ratio: { state: true }, inspect: { state: true } }
  declare board: Board
  private declare ghost?: Point | undefined
  private declare ratio: number
  private declare inspect: boolean
  private readonly drag = new PressDrag()
  private active: Drag | undefined
  private precise = false
  private width = 0
  private outside = false
  private brushPoint: Point | undefined
  private readonly track = (event: PointerEvent) => {
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
    this.outside = event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom
    this.precise = event.shiftKey
  }
  private slots: Point[] = []
  private clearContact() {
    this.ghost = this.brushPoint = undefined
    this.removeAttribute('data-snap')
    this.removeAttribute('data-slide')
    this.removeAttribute('data-refused')
  }
  private readonly cancelGesture = () => {
    if (this.active) this.write(this.active.board.start)
    this.abandon()
  }
  private readonly mask = new Mask()
  private painted: { terrain: Terrain, opening: number, shape: string, key: string } | undefined
  private readonly observer = new ResizeObserver(([entry]) => {
    if (entry?.contentRect.width && entry.contentRect.height) {
      const { width, height } = entry.contentRect
      if (this.width && this.width !== width && this.drag.active) this.cancelGesture()
      this.width = width
      this.ratio = height / width
      this.requestUpdate()
    }
  })
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('blur', this.cancelGesture)
    this.observer.observe(this)
    this.painted = undefined
    this.requestUpdate()
  }
  override disconnectedCallback() {
    window.removeEventListener('blur', this.cancelGesture)
    this.observer.disconnect()
    this.mask.stop()
    this.abandon()
    super.disconnectedCallback()
  }
  private abandon() {
    this.active = undefined
    this.drag.drop()
    this.clearContact()
    this.requestUpdate()
  }
  protected override updated(changes: PropertyValues<this>) {
    const { board: b, ratio, painted, active } = this
    // A ghost or brush redraw can run one microtask before the parent
    // reflects our edit. Only a new board can supersede the gesture.
    if (active && changes.has('board') && (b.context !== active.board.context || b.selected !== active.board.selected || b.terrain !== active.board.terrain || b.owner !== active.board.owner || !same(active.last, b.start))) this.abandon()
    if (!ratio) return
    const area = b.area ?? poolArea, shape = [area.x, area.z, area.across, ratio].join()
    const changed = painted?.terrain !== b.terrain || painted.shape !== shape || painted.opening !== b.opening
    if (changed) {
      const canvas = this.renderRoot.querySelector('canvas')!
      canvas.width = 380
      canvas.height = Math.max(1, Math.round(canvas.width * ratio))
      const data = drawLand(b.terrain, area, canvas.width, canvas.height, b.opening)
      canvas.getContext('2d')!.putImageData(new ImageData(data, canvas.width, canvas.height), 0, 0)
    }
    const profile = this.active?.board ?? b
    if (changed || painted.key !== profile.maskKey) {
      this.mask.paint(this.renderRoot.querySelector('canvas.mask')!, area, ratio, profile.valid ?? (p => !!profile.resolve(p)))
    }
    this.painted = { terrain: b.terrain, opening: b.opening, shape, key: profile.maskKey }
  }
  private write(patch: Patch) {
    const previous = this.active?.last ?? this.board.start
    if (this.active) this.active.last = patch
    if (!same(patch, previous)) emit(this, 'tune', patch)
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.board.highlighted || this.drag.active || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    this.outside = false
    this.precise = event.shiftKey
    const board = this.board, area = board.area ?? poolArea
    const surface = event.currentTarget as HTMLElement, rect = surface.getBoundingClientRect()
    const unit = rect.width / area.across
    const hand = { x: area.x + (event.clientX - rect.left) / unit, z: area.z + (event.clientY - rect.top) / unit }
    // Overlapping touch targets used to give the front button every press.
    // Pick the closest centre, with priority for a visibly empty socket.
    const item = board.stroke ? null : (event.target as Element).closest('button')
    const nearest = item && board.pieces.reduce<Piece | undefined>((a, b) =>
      !a || distance(b, hand) < distance(a, hand) ? b : a, undefined)
    const piece = nearest && !this.slots.some(site => distance(site, hand) * unit < board.snap &&
      distance(site, hand) < distance(nearest, hand)) ? nearest : undefined
    if (piece && piece.id !== board.selected) board.select(piece.id)
    const from = piece ?? hand
    const focus = piece ? this.renderRoot.querySelector<HTMLElement>(`[data-id="${piece.id}"]`) ?? surface : surface
    focus.focus({ preventScroll: true })
    const brush = board.stroke?.()
    let session: Session<Patch> | undefined
    let contact: Point | undefined
    let rejected = false, cancelled = false
    const move = (dx: number, dy: number) => {
      if (!session) {
        const b = this.board
        // The scene can change between pointerdown and the first movement,
        // before PressDrag has consumed the initial slack.
        if (b.context !== board.context || b.owner !== board.owner || b.terrain !== board.terrain || !same(board.start, b.start) ||
          b.selected !== (piece?.id ?? board.selected)) {
          this.drag.drop()
          return
        }
        this.slots = sockets(b, unit, rect.height / unit)
        const bound = (p: Point) => p.x >= area.x && p.x <= area.x + area.across &&
          p.z >= area.z && p.z <= area.z + rect.height / unit
        session = new Session<Patch>({ sites: this.slots, snap: b.snap, glide: b.glide ?? 0,
          resolve: q => bound(q) ? b.resolve(q) : undefined }, unit, b.start, piece)
        this.active = { board: b, last: b.start, invalid: false }
      }
      if (!this.active) return
      const p = { x: from.x + dx / unit, z: from.z + dy / unit }
      const inside = !this.outside && p.x >= area.x && p.x <= area.x + area.across && p.z >= area.z && p.z <= area.z + rect.height / unit
      if (brush) {
        this.brushPoint = inside ? p : undefined
        this.requestUpdate()
        if (!inside) { brush.lift(); contact = undefined; return }
        const value = brush.move(p)
        contact = p
        rejected = !value && !this.board.valid?.(p)
        this.toggleAttribute('data-refused', rejected)
        if (value) this.write(value)
        return
      }
      if (!inside) session.leave()
      const { result, snapped, sliding } = inside ? session.move(p, this.precise) :
        { result: undefined, snapped: false, sliding: false }
      this.toggleAttribute('data-slide', sliding)
      this.toggleAttribute('data-snap', snapped)
      this.active.invalid = !result
      rejected = !result
      contact = snapped ? result : !result && inside ? p : undefined
      this.ghost = result ? undefined : {
        x: Math.max(area.x, Math.min(area.x + area.across, p.x)),
        z: Math.max(area.z, Math.min(area.z + rect.height / unit, p.z)),
      }
      if (result) this.write(result.value)
    }
    const finish = () => {
      if (this.active && contact && !cancelled && !this.outside && this.shadowRoot) {
        pulse(this.shadowRoot, (contact.x - area.x) * unit, (contact.z - area.z) * unit, rejected ? '#ff5b72' : 'currentColor')
      }
      if (this.active?.invalid) this.write(this.active.board.start)
      this.active = undefined
      this.requestUpdate()
      this.clearContact()
    }
    this.drag.start(event, {
      absolute: true,
      press: () => { if (!piece) { move(0, 0); finish() } },
      begin: () => { if (brush) move(0, 0) },
      move, undo: () => { cancelled = true; if (this.active) this.active.invalid = true }, end: finish,
    })
  }
  private readonly motion = (e: PointerEvent) => {
    if (!this.drag.owns(e)) return
    this.track(e)
    this.drag.move(e)
  }
  private readonly release = (e: PointerEvent) => {
    if (!this.drag.owns(e)) return
    this.track(e)
    this.drag.end(e)
  }
  private readonly keys = (e: KeyboardEvent) => {
    if (this.drag.escape(e)) return
    const b = this.board, step = arrowStep(e)
    const piece = b.pieces.find(v => v.id === Number((e.target as HTMLElement).dataset.id ?? b.selected))
    if (!step || !piece || this.active || b.stroke || b.highlighted) return
    e.preventDefault()
    e.stopPropagation()
    b.select(piece.id)
    void this.updateComplete.then(() => {
      const stride = Math.max(.05, this.board.terrain.spacing)
      const result = this.board.resolve({ x: piece.x + step[0] * stride, z: piece.z - step[1] * stride })
      if (result && this.board.selected === piece.id) this.write(result.value)
    })
  }
  protected override render() {
    const b = this.board, area = b.area ?? poolArea, depth = area.across * (this.ratio || 1)
    const at = (p: Point) => pin(p, area, depth)
    if (!this.active && this.width) this.slots = sockets(b, this.width / area.across, depth)
    const selected = b.pieces.find(v => v.id === b.selected)
    const spot = this.ghost ?? selected
    const back = this.ghost && this.active?.board.pieces.find(v => v.id === b.selected)
    const hit = this.ghost && b.blocker?.(this.ghost)
    const frame = (p: Point, wide: number, deep: number) =>
      at(p) + ';width:' + 200 * wide / area.across + '%;height:' + 200 * deep / depth + '%'
    return html`<canvas aria-hidden="true"></canvas><canvas class="mask" aria-hidden="true"></canvas>
      <div class="surface" data-socket=${b.socket ?? ''} tabindex="0" role="group" aria-label="Placement map"
        @pointerdown=${this.grab} @pointermove=${this.motion} @pointerup=${this.release}
        @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel} @keydown=${this.keys}>
        <div class="scope" aria-hidden="true"></div>
        ${b.overlay ?? nothing}
        ${this.slots.map(site => html`<i aria-hidden="true" class="site" style=${at(site)}></i>`)}
        ${repeat(b.pieces, v => v.id, p => html`<button type="button" data-id=${p.id} aria-label=${p.label}
          ?data-member=${b.highlighted?.includes(p.id)} aria-pressed=${b.highlighted?.includes(p.id) ?? (p.id === b.selected)} style=${at(p)}
          @click=${(event: MouseEvent) => { if (b.highlighted || !event.detail) b.select(p.id) }}>${p.art}</button>`)}
        ${this.inspect ? b.volumes?.map(v => html`<span class="reserve" aria-hidden="true" data-layer=${v.layer} style=${frame(v,v.box?.wide ?? v.radius,v.box?.deep ?? v.radius)}></span>`) : nothing}
        ${back ? html`<i class="return" aria-hidden="true" style=${at(back)}></i>` : nothing}
        ${this.brushPoint ? html`<i class="brush" aria-hidden="true" style=${at(this.brushPoint)}></i>` : nothing}
        ${spot && !b.stroke && !b.highlighted && b.footprint ? html`<span aria-hidden="true" class="foot" style=${frame(spot,b.footprint.wide,b.footprint.deep)}></span>` : nothing}
        ${hit ? html`<span aria-hidden="true" class="hit" style=${frame(hit,hit.radius,hit.radius)}></span>` : nothing}
        ${this.ghost && selected ? html`<span aria-hidden="true" class="ghost" style=${at(this.ghost)}>${selected.art}</span>` : nothing}
        ${this.ghost ? html`<i class="blocked" style=${at(this.ghost)}></i>` : nothing}
      </div>
      <button type="button" class="inspect" aria-label="Show clearances" aria-pressed=${!!this.inspect}
        @click=${() => { this.inspect = !this.inspect }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>
        </svg>
      </button>`
  }
}
customElements.define('placement-map', PlacementMap)
