import { html, type PropertyDeclarations } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { type ChamberAir, mistClimb, mistTravel } from './dryft-air'
import { atmosphere, cliff, falls, field, hearth, landings, project, type View } from './dryft-picture'
import { clamp, MotionPad } from './motion-pad'
import './reference/drag-handle'
import styles from './styles/dryft-views.css'

/** Move from the stored value by a distance, to the control's own step. A
 * small move leaves a typed value between two steps alone. */
export function travel(key: Parameter, start: number, distance: number) {
  const [, min, max, step] = controls[key]
  if (Math.abs(distance) < step / 2) return start
  const digits = String(step).split('.')[1]?.length ?? 0
  return Number(clamp(min + Math.round((start + distance - min) / step) * step, min, max).toFixed(digits))
}
/** Brass on a dark casing, readable over white mist and black water. */
function dashed(g: CanvasRenderingContext2D, path: Path2D) {
  g.setLineDash([4, 4])
  g.strokeStyle = '#0a0608b8'
  g.lineWidth = 3
  g.stroke(path)
  g.strokeStyle = '#f7dba0'
  g.lineWidth = 1.2
  g.stroke(path)
  g.setLineDash([])
}
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** One side of the chamber: the picture, a drag surface over all of it and a
 * grip for the third value. It draws the live scene and edits the stored one. */
abstract class ChamberView extends MotionPad {
  static override properties: PropertyDeclarations = {
    air: { attribute: false },
    running: { type: Boolean },
    // A layer that starts, stops or fades redraws a view with no clock.
    phase: {},
    wide: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare air: ChamberAir
  declare running?: boolean
  declare phase?: string
  /** Width in CSS pixels, for the grips that sit on the picture. */
  declare protected wide: number
  protected abstract view: View
  private ground: HTMLCanvasElement | undefined

  constructor() {
    super()
    this.wide = 400
  }
  protected override watch() { return !!this.running && !still.matches }

  protected override draw(g: CanvasRenderingContext2D, w: number, h: number) {
    if (w !== this.wide) this.wide = w
    const { width, height } = g.canvas
    if (this.ground?.width !== width || this.ground.height !== height) {
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const paint = c.getContext('2d')
      paint?.setTransform(width / w, 0, 0, height / h, 0, 0)
      if (paint) cliff(paint, this.view, w, h)
      this.ground = c
    }
    const { air, view } = this
    air.sync()
    g.drawImage(this.ground, 0, 0, w, h)
    if (view === 'profile') falls(g, air, w)
    hearth(g, air, view, w, air.burn)
    atmosphere(g, air, view, w)
    landings(g, air, view, w)
    this.outline(g, w)
  }
  /** The reach of the layer this view shapes. */
  protected abstract outline(g: CanvasRenderingContext2D, w: number): void

  /** Changes in both directions as one patch, or nothing. */
  protected patch(values: Partial<Settings>) {
    const changed = Object.entries(values).filter(([key, value]) => this.settings[key as Parameter] !== value)
    return changed.length ? (Object.fromEntries(changed) as Partial<Settings>) : undefined
  }
  protected grip(key: Parameter, label: string, at: readonly [number, number], along: readonly [number, number], hint: string) {
    const [, min, max, step, unit] = controls[key]
    const value = this.settings[key], w = this.wide, h = w / this.ratio
    return html`<drag-handle .label=${label} .value=${value} .min=${min} .max=${max} .step=${step}
      .text=${`${value} ${unit}`} .hint=${hint} .width=${w} .height=${h}
      .at=${[clamp(at[0], 12, w - 12), clamp(at[1], 12, h - 12)]} .along=${along}
      @adjust=${(e: CustomEvent<number>) => {
        e.stopPropagation()
        const patch = this.patch({ [key]: travel(key, value, e.detail - value) })
        if (patch) this.dispatchEvent(new CustomEvent('tune', { bubbles: true, composed: true, detail: patch }))
      }}></drag-handle>`
  }
  protected abstract ratio: number
}

/** The plan. Drag the bank across the pool, or its rim to spread it. */
class DryftPlan extends ChamberView {
  protected override view = 'plan' as const
  protected override ratio = field.width / (field.front - field.back)
  protected override label = 'Fog bank position'
  protected override help =
    'Seen from above, cliff at the top. Drag to move the ground fog. Arrow keys move it by a metre, with Shift by 0.1 m. The grip on the rim sets its radius.'

  protected override outline(g: CanvasRenderingContext2D, w: number) {
    const s = this.settings, at = project('plan', w)
    const x = at.x(s.fogX), y = at.y(0, s.fogZ), idle = !s.groundFog
    this.readout(`Fog  X ${s.fogX.toFixed(1)}  Z ${s.fogZ.toFixed(1)}  ·  radius ${s.fogRadius.toFixed(1)} m${idle ? '  ·  valve closed' : ''}`)
    g.save()
    if (idle) g.globalAlpha = 0.5
    const rim = new Path2D()
    rim.arc(x, y, s.fogRadius * at.k, 0, 2 * Math.PI)
    dashed(g, rim)
    g.strokeStyle = '#f7dba0'
    g.lineWidth = 1.2
    g.beginPath()
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      g.moveTo(x - 6 * dx, y - 6 * dy)
      g.lineTo(x + 6 * dx, y + 6 * dy)
    }
    g.stroke()
    g.restore()
  }
  protected override drag(x: number, y: number, w: number) {
    const { fogX, fogZ } = this.settings, k = w / field.width
    return (px: number, py: number) => this.patch({
      fogX: travel('fogX', fogX, (px - x) / k),
      fogZ: travel('fogZ', fogZ, (py - y) / k),
    })
  }
  protected override nudge(dx: number, dy: number) {
    const s = this.settings
    return { fogX: travel('fogX', s.fogX, dx), fogZ: travel('fogZ', s.fogZ, -dy) }
  }
  protected override render() {
    const s = this.settings, at = project('plan', this.wide)
    // Keep the grip on the side with more room.
    const side = s.fogX > 0 ? -1 : 1
    return html`${super.render()}${this.grip('fogRadius', 'Fog bank radius',
      [at.x(s.fogX + side * s.fogRadius), at.y(0, s.fogZ)], [side * at.k, 0], 'Drag outward to spread the bank.')}`
  }
}
customElements.define('dryft-plan', DryftPlan)

/** The profile. Drag up to lift the plume and sideways to fan it. */
class DryftProfile extends ChamberView {
  protected override view = 'profile' as const
  protected override ratio = field.width / (field.sky + field.bed)
  protected override label = 'Impact mist lift and fan'
  protected override help =
    'Seen from the front. Drag up to lift the impact mist and away from the falls to fan it. Arrow keys work too, with Shift for fine steps. The left grip raises the ground fog.'

  protected override outline(g: CanvasRenderingContext2D, w: number) {
    const s = this.settings, at = project('profile', w), { site } = this.air
    const reach = site.half + s.mistFan * mistTravel(s.mistLife), top = 0.08 + s.mistRise * mistClimb(s)
    this.readout(`Mist  lift ${s.mistRise.toFixed(2)}  ·  fan ${s.mistFan.toFixed(2)} m/s${s.impactMist ? '' : '  ·  valve closed'}`)
    g.save()
    if (!s.impactMist) g.globalAlpha = 0.5
    const base = at.y(0, 0), crown = at.y(top, 0)
    const plume = new Path2D()
    plume.moveTo(at.x(site.x - site.half), base)
    plume.quadraticCurveTo(at.x(site.x - reach), base + (crown - base) * 0.45, at.x(site.x - reach), crown)
    plume.lineTo(at.x(site.x + reach), crown)
    plume.quadraticCurveTo(at.x(site.x + reach), base + (crown - base) * 0.45, at.x(site.x + site.half), base)
    dashed(g, plume)
    // The authored height of the fog's middle, across its radius.
    g.globalAlpha = s.groundFog ? 0.8 : 0.35
    const bank = new Path2D()
    bank.moveTo(at.x(s.fogX - s.fogRadius), at.y(s.fogHeight, 0))
    bank.lineTo(at.x(s.fogX + s.fogRadius), at.y(s.fogHeight, 0))
    dashed(g, bank)
    g.restore()
  }
  protected override drag(x: number, y: number, w: number) {
    const s = this.settings, { mistRise, mistFan } = s, k = w / field.width
    const side = x < (this.air.site.x - field.left) * k ? -1 : 1
    const climb = mistClimb(s) * k, spread = mistTravel(s.mistLife) * k
    return (px: number, py: number) => this.patch({
      mistFan: travel('mistFan', mistFan, (side * (px - x)) / spread),
      mistRise: travel('mistRise', mistRise, (y - py) / climb),
    })
  }
  protected override nudge(dx: number, dy: number) {
    const s = this.settings
    return { mistFan: travel('mistFan', s.mistFan, dx / 2), mistRise: travel('mistRise', s.mistRise, dy / 2) }
  }
  protected override render() {
    const s = this.settings, at = project('profile', this.wide), { site } = this.air.sync()
    const climb = mistClimb(s), spread = mistTravel(s.mistLife)
    const crown = at.y(0.08 + s.mistRise * climb, 0)
    return html`${super.render()}${this.grip('mistRise', 'Mist lift', [at.x(site.x), crown], [0, -climb * at.k],
      'Drag up to lift the plume.')}${this.grip('mistFan', 'Mist fan', [at.x(site.x + site.half + s.mistFan * spread), crown], [spread * at.k, 0],
      'Drag outward to fan the plume.')}${this.grip('fogHeight', 'Fog bank height',
      [at.x(s.fogX - s.fogRadius), at.y(s.fogHeight, 0)], [0, -at.k], 'Drag up to raise the ground fog.')}`
  }
}
customElements.define('dryft-profile', DryftProfile)
