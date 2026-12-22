import { html, svg } from 'lit'
import { riverCut, stationWidth } from '../sim/channel'
import { riverVelocity } from '../sim/discharge'
import type { Settings } from '../sim/settings'
import { gravel, line, RiverFigure, strata } from './river-figure'
import { cutAt } from './river-plan'

const across = 24, upright = 26, top = 50, middle = 125, tall = 27, base = 40, foot = 118
const steps = Array.from({ length: 41 }, (_, i) => i / 40 - .5)
const smooth = (n: number) => {
  const t = Math.min(1, Math.max(0, n))
  return t * t * (3 - 2 * t)
}
/** Bank drag as channel.ts applies it to the current. */
const pace = (shear: number, u: number) => 1 - .79 * shear * smooth((Math.abs(u) - .13) / .36)

function cut(s: Settings) {
  const d = cutAt * s.riverLength, half = stationWidth(s, d) / 2 * across, { surface } = riverCut(s, d)
  const bed = steps.map((u) => [middle + 2 * u * half, top + (surface - riverCut(s, d, u).bed) * upright] as const)
  return { half, bed, deep: top + (surface - riverCut(s, d).bed) * upright }
}

/** The channel at A–A′, with the speed of the current drawn above it. */
export class RiverSection extends RiverFigure {
  protected readonly width = 250
  protected readonly height = foot

  protected override render() {
    const s = this.water, a = this.settings
    const { half, bed } = cut(s), held = cut(a)
    const left = middle - half, right = middle + half
    const speed = riverVelocity(s), moving = Math.abs(speed) > .005
    const flow = steps.map((u) => [middle + 2 * u * half, base - tall * pace(s.riverShear, u)] as const)
    const basin = `M${left} ${top}L${line(bed)}L${right} ${top}Z`
    const turf = `Q${left / 2} ${top - 8} ${left} ${top - 3}`, rest = `Q${(250 + right) / 2} ${top - 8} 250 ${top - 5}`
    return this.frame('Cross-section of the river at A to A prime', svg`
      <defs>
        <linearGradient id="deep" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#062a3c" stop-opacity=".55"/></linearGradient>
        <linearGradient id="earth" x2="0" y2="1"><stop stop-color="#9b7c52"/><stop offset="1" stop-color="#5a4a37"/></linearGradient>
        ${gravel}
      </defs>
      <rect width="250" height=${foot} fill="#f3f1df"/>
      <path d=${`M0 ${top - 5}${turf}L${line(bed)}L${right} ${top - 3}${rest}V${foot}H0Z`} fill="url(#earth)"/>
      ${strata(0, 250, Math.max(held.deep, 74), foot)}
      <path d=${`M${line(bed.map(([px, py]) => [px, py + 3] as const))}`} fill="none" stroke="url(#gravel)" stroke-width="6"/>
      <path d=${`M0 ${top - 5}${turf}M${right} ${top - 3}${rest}`} fill="none" stroke="#6f8f45" stroke-width="4"/>
      ${s.riverEnabled ? svg`<path d=${basin} fill=${this.tint}/><path d=${basin} fill="url(#deep)"/>
        <path d=${`M${left} ${top}H${right}`} stroke="#e8f8f8" stroke-width="1.2"/>
        <path d=${`M${left} ${base}L${line(flow)}L${right} ${base}Z`} fill="#2b8bab" opacity=${moving ? .24 : .08}/>
        <path d=${`M${line(flow)}M${left} ${base}H${right}`} fill="none" stroke="#17536b" stroke-width="1.2"
          stroke-dasharray=${moving ? 'none' : '2 3'}/>` : ''}`,
    a.riverEnabled ? html`${this.note(moving ? `${Math.abs(speed).toFixed(2)} m/s${speed < 0 ? ' upstream' : ''}` : 'Still water', middle, base - 11)}
      ${this.grip('riverShear', 'Bank drag', 'Pull down to slow the water beside the banks.', 'y', middle - held.half,
        base - tall * pace(a.riverShear, -.5), 1 / (.79 * tall), held.half > 60 ? 'above' : 'left')}
      ${this.grip('riverWidth', 'Width', 'Pull the bank out to widen the river.', 'x', middle + held.half, top + 12,
        a.riverWidth / held.half, held.half > 60 ? 'left' : 'right')}
      ${this.grip('riverDepth', 'Depth', 'Pull the bed down to deepen the river.', 'y', middle, held.deep,
        a.riverDepth / Math.max(1, held.deep - top))}` : '')
  }
}
customElements.define('river-section', RiverSection)
