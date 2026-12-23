import { html, svg } from 'lit'
import { riverCut, riverPoint, stationVelocity } from '../sim/channel'
import type { Settings } from '../sim/settings'
import { line, RiverFigure, stationsTo } from './river-figure'

/** Ten drawing units to the metre, shared with the section along the river. */
export const scale = 10, lip = 217, sheet = 262
/** Where the cross-section is taken, as a share of the length. */
export const cutAt = .55
const middle = 75
// The axis of the falls and the lip, as channel.ts has them.
const axisX = -.72, axisZ = -3.26

const at = (s: Settings, d: number, u = 0): readonly [number, number] => {
  const p = riverPoint(s, d, u)
  return [lip + (p.z - axisZ) * scale, middle - (p.x - axisX) * scale]
}
const fraction = (n: number) => n - Math.floor(n)
// A fixed wood. A tree makes way when the river comes through it.
const wood = Array.from({ length: 74 }, (_, i) => ({
  x: 4 + fraction(Math.sin(i * 127.1 + 3) * 43758.5453) * 204,
  y: 5 + fraction(Math.sin(i * 311.7 + 9) * 24634.6345) * 140,
  r: 2.6 + (i * 7 % 5) * .42,
})).sort((a, b) => a.y - b.y)

/** The channel from above, source on the left and falls on the right. */
export class RiverPlan extends RiverFigure {
  protected readonly width = sheet
  protected readonly height = 150

  /** Each arrow is the simulated current at that spot, longer when faster. */
  private current(s: Settings) {
    return [.2, .42, .64, .86].flatMap((part) => [-.42, -.21, 0, .21, .42].map((u) => {
      const d = part * s.riverLength, speed = stationVelocity(s, d, u).advance
      if (Math.abs(speed) < .01) return ''
      const way = Math.sign(speed), reach = way * Math.min(13, 2.4 + 5 * Math.sqrt(Math.abs(speed)))
      const [x, y] = at(s, d, u), [nx, ny] = at(s, d - .3, u)
      const turn = Math.atan2(ny - y, nx - x) * 180 / Math.PI
      return svg`<path transform=${`translate(${x} ${y})rotate(${turn})`}
        d=${`M${-reach / 2} 0H${reach / 2}m${-way * 2.2}-1.7L${reach / 2} 0l${-way * 2.2} 1.7`}/>`
    }))
  }
  private riffles(s: Settings) {
    const marks = []
    for (let d = .8; d < s.riverLength; d += .36) for (const u of [-.4, -.24, -.08, .08, .24, .4]) {
      const { shoal } = riverCut(s, d, u)
      if (shoal < .1) continue
      const [x, y] = at(s, d, u)
      marks.push(svg`<path d=${`M${x - 1} ${y - 3.2}q3 3.2 0 6.4`} opacity=${Math.min(1, .3 + shoal) * this.white}
        stroke-width=${.7 + 1.5 * s.rapids}/>`)
    }
    return marks
  }
  protected override render() {
    const s = this.water, a = this.settings
    const along = stationsTo(s.riverLength, .4)
    const shape = `M${line([...along.map((d) => at(s, d, .5)), ...along.map((d) => at(s, d, -.5)).reverse()])}Z`
    const crest = Array.from({ length: 13 }, (_, i) => at(s, 0, .5 - i / 12))
    const spine = along.map((d) => ({ on: at(s, d), edge: at(s, d, .5)[1] }))
    const trees = wood.filter((tree) => spine.every(({ on: [x, y], edge }) =>
      Math.abs(tree.x - x) > 5 || Math.abs(tree.y - y) > Math.abs(edge - y) + 6))
    const cut = cutAt * a.riverLength
    const [bendX, bendY] = at(a, .314 * a.riverLength), [endX, endY] = at(a, a.riverLength)
    const [cutX, near] = at(a, cut, .5), [, core] = at(a, cut), [, far] = at(a, cut, -.5)
    return this.frame('Plan of the river above the falls', svg`
      <defs>
        <linearGradient id="land" x2="0" y2="1"><stop stop-color="#a9bb78"/><stop offset="1" stop-color="#8ba65f"/></linearGradient>
        <linearGradient id="pool"><stop stop-color="#1d6079"/><stop offset="1" stop-color="#0f3f57"/></linearGradient>
        <radialGradient id="leaf" cx=".35" cy=".3"><stop stop-color="#7fa14c"/><stop offset="1" stop-color="#355f2f"/></radialGradient>
      </defs>
      <rect width=${sheet} height="150" fill="url(#land)"/>
      <path d="M221 0c5 20-3 34 1 52s-4 36 0 52 3 30-1 46H262V0Z" fill="#6d6a58"/>
      <path d="M228 0c5 20-3 34 1 52s-4 36 0 52 3 30-1 46H262V0Z" fill="url(#pool)"/>
      <path d=${shape} fill="none" stroke="#7d9553" stroke-width="13" stroke-linejoin="round"/>
      <path d=${shape} fill="none" stroke="#d9c994" stroke-width="6.5" stroke-linejoin="round"/>
      ${trees.map(({ x, y, r }) => svg`<ellipse cx=${x + 1.4} cy=${y + 1.6} rx=${r} ry=${r * .85} fill="#3f562f" opacity=".42"/>
        <circle cx=${x} cy=${y} r=${r} fill="url(#leaf)"/>`)}
      ${s.riverEnabled ? svg`
        <path d=${shape} fill=${this.tint} stroke="#23566a" stroke-width=".7"/>
        <g fill="none" stroke="#f7fdfb" stroke-linecap="round">${this.riffles(s)}</g>
        <g fill="none" stroke="#0a3448" stroke-linecap="round" stroke-linejoin="round">${this.current(s)}</g>`
        : svg`<path d=${shape} fill="#c5b88b" stroke="#8b815f" stroke-width=".7"/>`}
      <path d=${`M${line([...crest, ...crest.map(([x, y]) => [x + 15, y] as const).reverse()])}Z`} fill="#eef8f8" opacity=".93"/>
      <path d=${crest.map(([x, y]) => `M${x + 1} ${y}h13`).join('')} stroke="#9fc4cf" stroke-width=".7"/>
      ${a.riverEnabled ? svg`<path d=${`M${cutX} ${near - 9}V${far + 9}`} stroke="#163f63" stroke-dasharray="3 2"/>` : ''}
      <path d="M8 143h50M8 141v4M58 141v4" stroke="#16272d" stroke-width=".8" fill="none"/>`,
    html`${this.note('5 m', 33, 136)}<span class="note" data-pale style="left:94%;top:94%">Falls</span>
      ${a.riverEnabled ? html`${this.note('A', cutX, near - 14)}${this.note('A′', cutX, far + 14)}
        ${this.grip('riverLength', 'Length', 'Pull the source away from the falls to lengthen the river.', 'x', endX, endY, -1 / scale)}
        ${this.grip('riverWidth', 'Width', 'Pull the bank out to widen the river.', 'y', cutX, near,
          -a.riverWidth / Math.max(1, core - near), 'left')}
        ${this.grip('meander', 'Bend', 'Pull the bend toward either bank.', 'y', bendX, bendY,
          -1 / (scale * Math.min(1, a.riverLength / 12)), 'below')}` : ''}`)
  }
}
customElements.define('river-plan', RiverPlan)
