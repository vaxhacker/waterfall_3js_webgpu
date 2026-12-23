import { html, svg } from 'lit'
import { riverCut } from '../sim/channel'
import type { Settings } from '../sim/settings'
import { gravel, line, RiverFigure, strata, stationsTo } from './river-figure'
import { lip, scale, sheet } from './river-plan'

const upright = 14, deep = 104
const x = (d: number) => lip - d * scale
// The lip stands at 6.48 m in channel.ts.
const y = (metres: number) => 60 - (metres - 6.48) * upright

/** The tallest step along the middle of the channel. Its place is the same at
 * every height, so look for it with the steps fully raised. */
function tallest(s: Settings) {
  const raised = { ...s, riverRiffles: 1 }
  let place = s.riverLength * .4, rise = 0
  for (let d = place; d < s.riverLength * .72; d += .05) {
    const { shoal } = riverCut(raised, d)
    if (shoal > rise) { rise = shoal; place = d }
  }
  return { place, rise }
}

/** Cut along the middle of the river, on the same stations as the plan. */
export class RiverProfile extends RiverFigure {
  protected readonly width = sheet
  protected readonly height = deep

  protected override render() {
    const s = this.water, a = this.settings
    const cuts = stationsTo(s.riverLength, .12).map((d) => ({ d, ...riverCut(s, d) }))
    const top = cuts.map(({ d, surface }) => [x(d), y(surface)] as const)
    const bed = cuts.map(({ d, bed }) => [x(d), y(bed)] as const)
    const start = riverCut(s, s.riverLength), high = y(start.surface), low = y(start.bed), brink = y(riverCut(s, 0).surface)
    const floor = `M${line(bed)}L0 ${low}V${deep}H${lip}Z`, end = x(s.riverLength)
    const hills = top.map(([px, py], i) => [px, py - 5 - 1.6 * Math.sin(i * .21) - Math.sin(i * .5)] as const)
    const { place, rise } = tallest(a)
    const source = x(a.riverLength)
    return this.frame('Section along the river, down to the lip', svg`
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#cfe3ea"/><stop offset="1" stop-color="#f3f1df"/></linearGradient>
        <linearGradient id="bank" x2="0" y2="1"><stop stop-color="#a5855a"/><stop offset="1" stop-color="#93754e"/></linearGradient>
        <linearGradient id="rock" x2="0" y2="1"><stop stop-color="#a08158"/><stop offset=".4" stop-color="#7e6548"/><stop offset="1" stop-color="#574938"/></linearGradient>
        ${gravel}
      </defs>
      <rect width=${sheet} height=${deep} fill="url(#sky)"/>
      <path d=${`M${line(hills)}L0 ${high - 6}V${deep}H${lip}Z`} fill="#86a05a"/>
      ${s.riverEnabled ? svg`
        <path d=${`M${line(top)}V${low}L${line([...bed].reverse())}Z`} fill=${this.tint}/>
        <path d=${`M${line(top)}`} fill="none" stroke="#e8f8f8" stroke-width="1.1"/>
        <path d=${`M${lip} ${brink}q19 2 23 ${deep - brink}h-15q-1 ${-(deep - brink) * .8} -8 ${-(deep - brink) * .86}Z`} fill="#e3f3f5" opacity=".92"/>
        <g fill="#fff" opacity=${Math.min(1, this.white * 1.3)}>${cuts.filter(({ shoal }) => shoal > .08).map(({ d, surface, shoal }) =>
          svg`<circle cx=${x(d)} cy=${y(surface)} r=${.5 + 1.8 * shoal * s.rapids}/>`)}</g>` : ''}
      <path d=${floor} fill="url(#rock)"/>
      ${strata(0, lip, Math.max(low, 72), deep)}
      <path d=${`M${line(bed.map(([px, py]) => [px, py + 2.6] as const))}`} fill="none" stroke="url(#gravel)" stroke-width="5.2"/>
      <path d=${`M${line(bed)}`} fill="none" stroke="#4b3d2c" stroke-width=".8"/>
      <path d=${`M0 ${high - 6}H${end - 5}Q${end} ${high - 6} ${end} ${high + 2}V${low + 5}Q${end - 4} ${low + 9} 0 ${low + 9}Z`} fill="url(#bank)"/>
      <path d=${`M0 ${high - 6}H${end - 5}Q${end} ${high - 6} ${end} ${high + 1}`} fill="none" stroke="#6f8f45" stroke-width="3"/>`,
    a.riverEnabled ? html`
      ${this.grip('riverGrade', 'Slope', 'Lift the source to steepen the river.', 'y', source, y(riverCut(a, a.riverLength).surface),
        -1 / (upright * a.riverLength), source > 80 ? 'left' : 'right')}
      ${this.grip('riverRiffles', 'Riffles', 'Raise the rocky step in the bed.', 'y', x(place), y(riverCut(a, place).bed),
        -1 / Math.max(2, .68 * a.riverDepth * upright * rise))}` : '')
  }
}
customElements.define('river-profile', RiverProfile)
