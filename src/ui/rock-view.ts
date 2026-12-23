import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { controls } from '../sim/settings'
import type { RockPose } from '../sim/placed-rock'
import type { RockView, Strand } from '../sim/rock-view'
import type { Terrain } from '../sim/terrain'
import { emit } from './events'
import styles from './styles/rock-view.css'

export type RockPatch = Partial<Record<'boulderX' | 'boulderY' | 'boulderZ' | 'boulderSize' | 'boulderTilt', number>>
type Grip = 'move' | 'size' | 'tilt'

const scale = 100 // drawing units in a meter
/** What each view shows, in meters. Both share the depth of the pool. */
const frames = {
  plan: { left: -4.4, top: -3.9, width: 7.3, height: 5.2 },
  profile: { left: -4.4, top: -6.9, width: 6.2, height: 7.9 },
}
const clamp = (key: keyof RockPatch, n: number) => {
  const [, lo, hi, step] = controls[key]
  return Math.min(hi, Math.max(lo, Math.round(n / step) * step))
}
const tidy = (patch: RockPatch) => Object.fromEntries((Object.entries(patch) as [keyof RockPatch, number][])
  .map(([key, n]) => [key, Number(clamp(key, n).toFixed(2))])) as RockPatch

/** The falls and the placed rock from above or from the side, to scale. The
 * land is the scene's collision map. Drag the rock, its size or its tilt.
 * @fires rock-edit with the settings to change, at most once a frame */
export class RockViewElement extends LitElement {
  static override styles = styles
  static override properties = {
    plane: { reflect: true }, view: { attribute: false }, land: { attribute: false }, rock: { attribute: false },
    outline: { attribute: false }, still: { type: Boolean },
  }
  declare plane: 'plan' | 'profile'
  declare view?: RockView
  /** The ground without the placed rock. */
  declare land?: Terrain
  declare rock?: RockPose
  declare outline: readonly (readonly [number, number])[]
  /** Show the rock without letting it be moved. */
  declare still: boolean
  private drag: { grip: Grip; id: number; x: number; y: number; from: RockPose } | undefined
  private pending: RockPatch | undefined
  private frame = 0

  constructor() {
    super()
    this.plane = 'plan'
    this.outline = []
    this.still = false
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.drag = this.pending = undefined
  }

  private send(patch: RockPatch) {
    this.pending = { ...this.pending, ...tidy(patch) }
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      const next = this.pending
      this.pending = undefined
      if (next) emit(this, 'rock-edit', next)
    })
  }
  private meters(event: PointerEvent) {
    const box = this.renderRoot.querySelector('svg')!.getBoundingClientRect(), f = frames[this.plane]
    return { x: f.left + (event.clientX - box.left) / box.width * f.width, y: f.top + (event.clientY - box.top) / box.height * f.height }
  }
  /** The rock's center in this view, with down as positive. */
  private spot(rock: RockPose) {
    return this.plane === 'plan' ? { x: rock.x, y: rock.z } : { x: rock.z, y: -rock.y }
  }
  private readonly grab = (event: PointerEvent) => {
    const grip = (event.target as Element).closest<SVGElement>('[data-grip]')?.dataset.grip as Grip | undefined
    if (!grip || !this.rock || this.still || event.button) return
    event.preventDefault()
    this.renderRoot.querySelector<SVGElement>('.rock')?.focus({ preventScroll: true })
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    this.drag = { grip, id: event.pointerId, ...this.meters(event), from: this.rock }
  }
  private readonly pull = (event: PointerEvent) => {
    const { drag } = this
    if (drag?.id !== event.pointerId) return
    const at = this.meters(event), dx = at.x - drag.x, dy = at.y - drag.y, { from } = drag
    if (drag.grip === 'move') this.send(this.plane === 'plan'
      ? { boulderX: from.x + dx, boulderZ: from.z + dy } : { boulderZ: from.z + dx, boulderY: from.y - dy })
    else {
      const c = this.spot(from)
      if (drag.grip === 'size') this.send({
        boulderSize: from.size + Math.hypot(at.x - c.x, at.y - c.y) - Math.hypot(drag.x - c.x, drag.y - c.y),
      })
      else {
        const turn = Math.atan2(at.x - c.x, c.y - at.y) - Math.atan2(drag.x - c.x, c.y - drag.y)
        this.send({ boulderTilt: from.tilt + Math.atan2(Math.sin(turn), Math.cos(turn)) * 180 / Math.PI })
      }
    }
  }
  private readonly release = (event: PointerEvent) => {
    if (this.drag?.id === event.pointerId) this.drag = undefined
  }
  private readonly press = (event: KeyboardEvent) => {
    const { rock } = this
    if (!rock || this.still || event.ctrlKey || event.metaKey || event.altKey) return
    const step = event.shiftKey ? .25 : .05, plan = this.plane === 'plan'
    const patch: RockPatch | undefined = {
      ArrowLeft: plan ? { boulderX: rock.x - step } : { boulderZ: rock.z - step },
      ArrowRight: plan ? { boulderX: rock.x + step } : { boulderZ: rock.z + step },
      ArrowUp: plan ? { boulderZ: rock.z - step } : { boulderY: rock.y + step },
      ArrowDown: plan ? { boulderZ: rock.z + step } : { boulderY: rock.y - step },
      '+': { boulderSize: rock.size + .05 }, '=': { boulderSize: rock.size + .05 }, '-': { boulderSize: rock.size - .05 },
      '[': { boulderTilt: rock.tilt - 5 }, ']': { boulderTilt: rock.tilt + 5 },
    }[event.key]
    if (!patch && event.key !== 'Delete' && event.key !== 'Backspace') return
    event.preventDefault()
    event.stopPropagation()
    if (patch) this.send(patch)
    else emit(this, 'rock-remove', undefined)
  }

  protected override updated(changed: PropertyValues<this>) {
    if (this.plane === 'plan' && (changed.has('land') || changed.has('plane'))) this.survey()
  }
  /** Shade the collision map as a relief, with depth tinted below the pool. */
  private survey() {
    const canvas = this.renderRoot.querySelector('canvas'), { land } = this, f = frames.plan
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !land) return
    const cell = land.spacing, w = Math.round(f.width / cell), h = Math.round(f.height / cell)
    canvas.width = w
    canvas.height = h
    const image = context.createImageData(w, h)
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const x = f.left + (i + .5) * cell, z = f.top + (j + .5) * cell, y = land.at(x, z)
      const sx = (land.at(x + cell, z) - land.at(x - cell, z)) / (2 * cell), sz = (land.at(x, z + cell) - land.at(x, z - cell)) / (2 * cell)
      const light = Math.max(0, (.52 * sx + .45 * sz + .73) / Math.hypot(sx, sz, 1))
      const lit = y > 0 ? .34 + .66 * light : .8 + .2 * light, deep = Math.min(1, Math.max(0, -y / 2.2))
      const tone = y > 0 ? [146, 143, 134] : [92 - 62 * deep, 134 - 66 * deep, 148 - 56 * deep]
      for (let c = 0; c < 3; c++) image.data[k + c] = tone[c]! * lit
      image.data[k + 3] = 255
    }
    context.putImageData(image, 0, 0)
  }

  private project = ([x, y, z]: readonly [number, number, number]) => this.plane === 'plan'
    ? `${(x * scale).toFixed(1)},${(z * scale).toFixed(1)}` : `${(z * scale).toFixed(1)},${(-y * scale).toFixed(1)}`

  /** The strand that passes nearest the rock, so the side view never jumps. */
  private beside() {
    const { rock, view } = this, strands = view?.strands ?? []
    if (!rock) return strands[strands.length >> 1]
    let best: Strand | undefined, near = Infinity
    for (const strand of strands) {
      const at = strand.path[strand.hit ?? Math.floor(strand.path.length * .75)]!, d = Math.abs(at[0] - rock.x)
      if (d < near) [best, near] = [strand, d]
    }
    return best
  }
  private falls() {
    const { view } = this
    if (!view?.strands.length) return nothing
    const side = this.plane === 'profile' && this.beside()
    const strands = side ? [side] : view.strands
    return svg`<g class="water" ?data-idle=${!view.active}>
      ${strands.map(({ path }) => svg`<polyline points=${path.map(this.project).join(' ')}/>`)}
      ${strands.map(({ path }) => {
        const [x, y] = this.project(path.at(-1)!).split(',')
        return svg`<ellipse class="foot" cx=${x} cy=${y} rx=${side ? 34 : 13} ry=${side ? 7 : 11}/>`
      })}
      ${strands.map(({ path, hit }) => {
        if (hit === undefined) return nothing
        const [x, y] = this.project(path[hit]!).split(',')
        return svg`<circle class="hit" cx=${x} cy=${y} r=${side ? 9 : 5}/>`
      })}
    </g>`
  }
  private ground() {
    const { land } = this, f = frames.profile
    if (this.plane === 'plan' || !land) return nothing
    const x = this.rock?.x ?? -.72, points: string[] = []
    for (let z = f.left; z <= f.left + f.width + .05; z += .05) points.push(`${(z * scale).toFixed(0)},${(-Math.max(-3, land.at(x, z)) * scale).toFixed(0)}`)
    const right = (f.left + f.width) * scale
    return svg`<rect class="pool" x=${f.left * scale} y="0" width=${f.width * scale} height="100"/>
      <polygon class="land" points=${`${f.left * scale},120 ${points.join(' ')} ${right + 10},120`}/>
      <path class="level" d=${`M${f.left * scale} 0H${right}`}/>`
  }
  private stone() {
    const { rock } = this
    if (!rock) return nothing
    const c = this.spot(rock), cx = c.x * scale, cy = c.y * scale, r = rock.size * scale, turn = rock.tilt * Math.PI / 180
    const profile = this.plane === 'profile'
    // Drawing units in a pixel at the usual sizes, so grips suit a finger in both.
    const px = profile ? 2.8 : 2, corner = r * .76 + 9 * px, stem = r + 26 * px
    const tx = cx + Math.sin(turn) * stem, ty = cy - Math.cos(turn) * stem
    const where = profile ? `${rock.z.toFixed(2)} m out, ${rock.y.toFixed(2)} m up`
      : `${rock.x.toFixed(2)} m across, ${rock.z.toFixed(2)} m out`
    return svg`<g class="rock" ?data-still=${this.still} tabindex=${this.still ? nothing : 0} role="button"
      aria-roledescription="movable rock" aria-label=${`Rock, ${where}, size ${rock.size.toFixed(2)} m, tilt ${rock.tilt}°`}
      aria-description="Arrow keys move it, with Shift further. Plus and minus resize. Square brackets tilt. Delete removes it."
      @keydown=${this.press}>
      <polygon class="body" data-grip="move" points=${this.outline.map(([x, y]) =>
        `${(x * scale).toFixed(1)},${((profile ? -y : y) * scale).toFixed(1)}`).join(' ')}/>
      ${this.still ? nothing : svg`
        <path class="arrows" transform=${`translate(${cx} ${cy}) scale(${px})`} d="M-11 0h22M0-11v22M-8-3l-3 3 3 3M8-3l3 3-3 3M-3-8l3-3 3 3M-3 8l3 3 3-3"/>
        ${profile ? svg`<path class="stem" d=${`M${cx + Math.sin(turn) * r} ${cy - Math.cos(turn) * r}L${tx} ${ty}`}/>
          <g data-grip="tilt"><circle class="reach" cx=${tx} cy=${ty} r=${22 * px}/><circle class="grip" cx=${tx} cy=${ty} r=${9 * px}/>
          <path class="mark" transform=${`translate(${tx} ${ty}) scale(${px})`} d="M-4 1a4.5 4.5 0 1 1 7 2m0-4v4h-4"/></g>` : nothing}
        <g data-grip="size"><circle class="reach" cx=${cx + corner} cy=${cy + corner} r=${22 * px}/>
          <rect class="grip" x=${cx + corner - 9 * px} y=${cy + corner - 9 * px} width=${18 * px} height=${18 * px} rx=${2 * px}/>
          <path class="mark" transform=${`translate(${cx + corner} ${cy + corner}) scale(${px})`} d="M-5-5 5 5M5 0v5H0M-5 0v-5H0"/></g>`}
    </g>`
  }

  protected override render() {
    const f = frames[this.plane], profile = this.plane === 'profile'
    return html`<div class="frame" style=${`aspect-ratio:${f.width}/${f.height}`}>
      ${profile ? nothing : html`<canvas aria-hidden="true"></canvas>`}
      <svg viewBox=${[f.left, f.top, f.width, f.height].map(n => n * scale).join(' ')}
        @pointerdown=${this.grab} @pointermove=${this.pull} @pointerup=${this.release} @pointercancel=${this.release}>
        ${this.ground()}${this.falls()}${this.stone()}
      </svg>
      <span class="name">${profile ? 'Side' : 'Above'}</span>
      <span class="edge start">Cliff</span><span class="edge end">Pool</span>
    </div>`
  }
}
customElements.define('rock-view', RockViewElement)
