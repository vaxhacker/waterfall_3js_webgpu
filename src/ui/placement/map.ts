import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { Session, type Profile } from '@waterfallsim/studio/placement/session'
import type { Point } from '@waterfallsim/studio/placement/world'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { drawLand, poolArea, type LandArea } from '@waterfallsim/studio/ui/deer-land'
import { emit } from '@waterfallsim/studio/ui/events'
import { arrowStep, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { Mask } from '@waterfallsim/studio/ui/placement/mask'
import styles from './map.css'

type Patch = Partial<Settings>
export interface Piece extends Point { id: number, label: string, art: TemplateResult }
export interface Board extends Profile<Patch> {
  terrain: Terrain
  opening: number
  /** Ignore changes to the dragged coordinates when caching the mask. */
  maskKey: string
  /** A cheaper version of resolve that does not need to encode a scene. */
  valid?(p: Point): boolean
  area?: LandArea
  start: Patch
  pieces: Piece[]
  selected: number
  select(id: number): void
  overlay?: TemplateResult
  owner?: object | undefined
}
type Drag = { board: Board, last: Patch, invalid: boolean }
const pin = (p: Point, area: LandArea, depth: number) =>
  `left:${(p.x - area.x) * 100 / area.across}%;top:${(p.z - area.z) * 100 / depth}%`
const same = (a: Patch, b: Patch) => (Object.keys(a) as (keyof Patch)[]).every(key => a[key] === b[key])

/** The host chooses artwork and can use a completely different inspector.
 * Pointer capture stays on the surface even when a piece changes identity. */
export class PlacementMap extends LitElement {
  static override styles = styles
  static override properties = { board: { attribute: false }, ghost: { state: true }, ratio: { state: true } }
  declare board: Board
  private declare ghost?: Point | undefined
  private declare ratio: number
  private readonly drag = new PressDrag()
  private active: Drag | undefined
  private precise = false
  private readonly mask = new Mask()
  private painted: { terrain: Terrain, opening: number, shape: string, key: string } | undefined
  private readonly observer = new ResizeObserver(([entry]) => {
    if (entry?.contentRect.width && entry.contentRect.height) this.ratio = entry.contentRect.height / entry.contentRect.width
  })
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    this.painted = undefined
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.mask.stop()
    this.abandon()
    super.disconnectedCallback()
  }
  private abandon() {
    this.active = undefined
    this.drag.drop()
    this.ghost = undefined
    this.removeAttribute('data-snap')
  }
  protected override updated() {
    const { board: b, ratio, painted, active } = this
    if (active && (b.selected !== active.board.selected || b.terrain !== active.board.terrain || b.owner !== active.board.owner || !same(active.last, b.start))) this.abandon()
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
    if (this.active || !event.isPrimary || event.button !== 0) return
    this.precise = event.shiftKey
    const board = this.board, area = board.area ?? poolArea
    const item = (event.target as Element).closest('button')
    const piece = board.pieces.find(v => v.id === Number(item?.dataset.id))
    if (piece && piece.id !== board.selected) board.select(piece.id)
    const surface = event.currentTarget as HTMLElement, rect = surface.getBoundingClientRect()
    const unit = rect.width / area.across
    const from = piece ?? { x: area.x + (event.clientX - rect.left) / unit, z: area.z + (event.clientY - rect.top) / unit }
    const focus = item ?? surface
    focus.focus({ preventScroll: true })
    let session: Session<Patch> | undefined
    const move = (dx: number, dy: number) => {
      if (!session) {
        const b = this.board
        // The scene can change between pointerdown and the first movement,
        // before PressDrag has consumed the initial slack.
        if (b.owner !== board.owner || b.terrain !== board.terrain || !same(board.start, b.start) ||
          b.selected !== (piece?.id ?? board.selected)) {
          this.drag.drop()
          return
        }
        session = new Session(b, unit, b.start)
        this.active = { board: b, last: b.start, invalid: false }
      }
      if (!this.active) return
      const p = { x: from.x + dx / unit, z: from.z + dy / unit }
      const inside = p.x >= area.x && p.x <= area.x + area.across && p.z >= area.z && p.z <= area.z + rect.height / unit
      const { result, snapped } = inside ? session.move(p, this.precise) : { result: undefined, snapped: false }
      this.toggleAttribute('data-snap', snapped)
      this.active.invalid = !result
      this.ghost = result ? undefined : {
        x: Math.max(area.x, Math.min(area.x + area.across, p.x)),
        z: Math.max(area.z, Math.min(area.z + rect.height / unit, p.z)),
      }
      if (result) this.write(result.value)
    }
    const finish = () => {
      if (this.active?.invalid) {
        this.write(this.active.board.start)
        if (this.ghost) emit(this, 'placement-blocked', {})
      }
      this.active = undefined
      this.requestUpdate()
      this.ghost = undefined
      this.removeAttribute('data-snap')
    }
    this.drag.start(event, {
      press: () => { if (!piece) { move(0, 0); finish() } },
      move, undo: () => { if (this.active) this.active.invalid = true }, end: finish,
    })
  }
  private readonly motion = (e: PointerEvent) => {
    this.precise = e.shiftKey
    this.drag.move(e)
  }
  private readonly release = (e: PointerEvent) => {
    // A quick pull can report its last position only on release. The finger
    // may have left the map even if the piece is still inside the drag slack.
    const { left, top, right, bottom } = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return this.drag.cancel(e)
    this.motion(e)
    this.drag.end(e)
  }
  private readonly keys = (e: KeyboardEvent) => {
    if (this.drag.escape(e)) return
    const b = this.board, step = arrowStep(e)
    const piece = b.pieces.find(v => v.id === Number((e.target as HTMLElement).dataset.id ?? b.selected))
    if (!step || !piece || this.active) return
    e.preventDefault()
    e.stopPropagation()
    b.select(piece.id)
    void this.updateComplete.then(() => {
      const stride = Math.max(.05, this.board.terrain.spacing)
      const result = this.board.resolve({ x: piece.x + step[0] * stride, z: piece.z - step[1] * stride })
      if (this.board.selected !== piece.id) return
      if (result) this.write(result.value)
      else emit(this, 'placement-blocked', {})
    })
  }
  protected override render() {
    const b = this.board, area = b.area ?? poolArea, depth = area.across * (this.ratio || 1)
    const at = (p: Point) => pin(p, area, depth)
    return html`<canvas aria-hidden="true"></canvas><canvas class="mask" aria-hidden="true"></canvas>
      <div class="surface" tabindex="0" role="group" aria-label="Placement map"
        @pointerdown=${this.grab} @pointermove=${this.motion} @pointerup=${this.release}
        @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel} @keydown=${inputDispatcher.focused(this.keys)}>
        ${b.sites.map(site => html`<i style=${at(site)}></i>`)}
        ${b.overlay ?? nothing}
        ${repeat(b.pieces, v => v.id, p => html`<button type="button" data-id=${p.id} aria-label=${p.label}
          aria-pressed=${p.id === b.selected} style=${at(p)}
          @click=${(event: MouseEvent) => { if (!event.detail) b.select(p.id) }}>${p.art}</button>`)}
        ${this.ghost ? html`<i class="blocked" style=${at(this.ghost)}></i>` : nothing}
      </div>`
  }
}
customElements.define('placement-map', PlacementMap)
