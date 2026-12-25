import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import earth from '../../../materials/compact/compact-earth.webp'
import mars from '../../../materials/compact/compact-mars-map-0.webp'
import marsEast from '../../../materials/compact/compact-mars-map-1.webp'
import jupiter from '../../../materials/compact/compact-jovian-0.webp'
import jupiterEast from '../../../materials/compact/compact-jovian-1.webp'
import { arc, diamond, glow, metals, point, rotate, times } from './round-parts'
import styles from './sky-body.css'

/** Halves of a map, west first, each one half turn wide. */
const maps: Readonly<Record<string, readonly string[]>> = { Earth: [earth], Mars: [mars, marsEast], Jupiter: [jupiter, jupiterEast] }
/** Light, middle and dark of a globe without a map, and whether it is banded. */
const globes: Readonly<Record<string, readonly [string, string, string, boolean?]>> = {
  'Gas giant': ['#f5dfb8', '#c08f5c', '#5b3318', true], Ocean: ['#c4f1ff', '#2f86ad', '#07293f'], Ember: ['#ffd196', '#c4521e', '#2f0a03'],
  Ice: ['#ffffff', '#a9cbdc', '#3f6073'], Cratered: ['#fbf6de', '#a9b9c5', '#36495c'], Mercury: ['#efe3d2', '#8e8276', '#352e28'],
  Venus: ['#fff3cf', '#d9ab63', '#6e431a', true], Saturn: ['#fff0c8', '#d3b27a', '#6b4f2b', true], Uranus: ['#eaffff', '#8fd0d8', '#2d6470'],
  Neptune: ['#cfe0ff', '#4f7fe0', '#132a70', true],
}

/** The dark part of a globe lit from the side, with its curved edge. */
const night = (r: number, lit: number, right: boolean, fill: string) => {
  const k = 2 * lit - 1
  return svg`<path transform=${right ? 'scale(-1 1)' : 'scale(1)'} fill=${fill}
    d=${`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(k * r).toFixed(2)} ${r} 0 0 ${k < 0 ? 1 : 0} 0 ${-r}Z`}/>`
}

// Bands of weather, always the same: storm tracks and thin trade clouds.
const drift = (n: number, salt: number, long: number) => times(n, i => {
  const x = (i * 61.8 + salt * 37) % 200 - 100, y = [-34, -26, 3, 27, 36, -12, 14][(i + salt) % 7]! + (i * 7.3 + salt) % 6 - 3, l = long * (.5 + (i * .618) % 1)
  return `M${x.toFixed(1)} ${y.toFixed(1)}q${(l / 2).toFixed(1)} ${(y < 0 ? -1 : 1) * (3 + i % 5)} ${l.toFixed(1)} ${(i % 3 - 1) * 3}`
}).join('')
const weather = drift(17, 1, 17), wisps = drift(30, 4, 24)

const teeth = (r: number) => 'M' + times(72, i => i * 5).map(a => `${point(r, a)}L${point(r + 3, a + .6)}L${point(r + 3, a + 2.8)}L${point(r, a + 3.5)}`).join('L') + 'Z'
/** The toothed ring that carries the chosen body around the dial. */
const carriage = (r: number) => svg`<path d=${teeth(r)} fill="url(#metal)" stroke="#533316" stroke-width=".64"/>
  <circle r=${r - 1.5} fill="#090e14" stroke="#ffdda5" stroke-width=".65"/><circle r=${r - 3.4} fill="none" stroke="url(#metal)" stroke-width="1.5"/>
  ${times(8, i => svg`<path d=${diamond(3, 3, 0, 3 - r)} fill="url(#polish)" transform=${rotate(i * 45)}/>`)}
  <circle r=${r + 7} fill="none" stroke="#dcbb7e"/>${times(4, i => svg`<path d=${diamond(2.5, 4.5, 0, -r - 7)} fill="url(#polish)" transform=${rotate(i * 90)}/>`)}`
/** The place of a chosen body that is switched off: a ring with nothing in it. */
const seat = (r: number) => svg`<circle r=${r} fill="#08111b" fill-opacity=".3" stroke="#050d16" stroke-width="3.4"/>
  <circle r=${r} fill="none" stroke="#f0cf90" stroke-width="1.7" stroke-dasharray=${`${(Math.PI * r / 14).toFixed(2)} ${(Math.PI * r / 14).toFixed(2)}`}/>`
const rays = times(16, i => svg`<path d=${diamond(i % 2 ? 1.6 : 2.4, i % 2 ? 4.6 : 10, 0, -35)} fill="url(#metal)" transform=${rotate(i * 22.5)}/>`)

/** One body of the sky as a small turned model: a sun with gilt rays, or a
 * globe showing the part that is lit. Chosen while off, only its empty ring
 * is left. The drawing fills a 120 unit square and a ring or a glow may reach
 * past it. */
export class SkyBody extends LitElement {
  static override properties = {
    star: { type: Boolean }, surface: {}, tone: {}, lit: { type: Number }, right: { type: Boolean }, off: { type: Boolean, reflect: true },
    chosen: { type: Boolean }, scale: { type: Number }, flat: { type: Number }, turn: { type: Number }, tilt: { type: Number }, rings: { type: Number }, clouds: { type: Number }, tint: {},
  }
  static override styles = styles
  declare star?: boolean
  /** The style of a globe, by the names the settings use. */
  declare surface: string
  /** The color of a star's disc. */
  declare tone: string
  declare lit: number
  /** Lit from the right. */
  declare right: boolean
  declare off?: boolean
  declare chosen?: boolean
  /** Size of the globe within its ring, around one. */
  declare scale: number
  declare flat: number
  declare turn: number
  declare tilt: number
  declare rings: number
  /** White clouds over the globe, up to one. */
  declare clouds: number
  /** A color laid over the globe. */
  declare tint?: string | undefined
  constructor() {
    super()
    this.surface = 'Cratered'
    this.tone = '#fffdf2'
    this.lit = this.scale = 1
    this.right = true
    this.flat = this.turn = this.tilt = this.rings = this.clouds = 0
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // The clock moves these by less than anyone can see most of the time.
    const small = (key: 'lit' | 'scale' | 'turn', by: number) => {
      const old = changed.get(key) as number | undefined
      if (old === undefined || Math.abs(this[key] - old) >= by) return false
      this[key] = old
      return changed.delete(key)
    }
    if (this.hasUpdated) {
      small('lit', .004)
      small('scale', .004)
      small('turn', .5)
    }
    return changed.size > 0
  }
  private globe() {
    const map = maps[this.surface], [light, middle, dark, bands] = globes[this.surface] ?? globes['Cratered']!
    const lon = ((this.turn % 360) + 360) % 360 / 360 * 200
    return svg`<g clip-path="url(#limb)"><g transform=${rotate(this.tilt)}>
        ${map ? svg`<g transform=${`translate(${(-lon).toFixed(2)} 0)`}>${times(3, i => map.map((href, half) =>
          svg`<image href=${href} x=${-200 + i * 200 + half * 100} y="-54" width=${200 / map.length + .5} height="108" preserveAspectRatio="none"/>`))}
          ${this.clouds > .02 ? svg`<g fill="none" stroke="#fff" stroke-linecap="round" opacity=${Math.min(.85, this.clouds * .8)} filter="url(#soft)">${times(3, i =>
            svg`<path d=${weather} transform=${`translate(${i * 200 - 200} 0)`} stroke-width="4"/><path d=${wisps} transform=${`translate(${i * 200 - 200} 0)`} stroke-width="1.8"/>`)}</g>` : nothing}</g>`
        : svg`<circle r="50" fill=${middle}/>${bands ? [-34, -21, -5, 8, 25, 37].map((y, i) =>
          svg`<rect x="-50" y=${y} width="100" height=${i % 2 ? 9 : 6} fill=${i % 2 ? dark : light} opacity=".38"/>`)
          : svg`<path d="M-30-14a9 7 0 1 0 1 0ZM8 12a13 10 0 1 0 1 0ZM20-24a7 5 0 1 0 1 0ZM-20 24a6 5 0 1 0 1 0Z" fill=${dark} opacity=".3"/>`}`}</g>
        ${this.tint ? svg`<circle r="50" fill=${this.tint} style="mix-blend-mode:color"/>` : nothing}
        <circle r="50" fill="url(#ball)"/>${this.lit > .995 ? nothing : svg`<g filter="url(#edge)">${night(58, this.lit, this.right, '#050d19')}</g>`}
        <circle r="49" fill="none" stroke=${this.surface === 'Earth' ? '#8cc8ff' : light} stroke-width="2.4" opacity=".34"/></g>`
  }
  protected override render() {
    const { star, chosen, off } = this
    const ring = star ? 27 : 29, body = star ? 21 : 23
    const size = Math.min(1.2, Math.max(.6, this.scale)), k = body / 50 * size
    const [light, , dark] = globes[this.surface] ?? globes['Cratered']!
    if (off && chosen) return html`<svg viewBox="-37 -37 74 74" aria-hidden="true">${seat(ring)}</svg>`
    return html`<svg viewBox="-37 -37 74 74" aria-hidden="true"><defs>${metals}
        ${glow('halo', [[0, '#ffe7a6', .5], [65, '#ffc657', .18], [100, '#ffae4e', 0]])}
        ${glow('ball', [[0, light, .28], [45, light, 0], [80, dark, .35], [100, '#02060c', .8]], .32, .28, .78)}
        <filter id="edge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.4"/></filter>
        <filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".9"/></filter>
        <clipPath id="limb"><circle r="50"/></clipPath></defs>
      <circle cx="1" cy="2" r=${ring + 8} fill="url(#shade)" opacity=".8"/>
      ${star && !off ? svg`<circle r="56" fill="url(#halo)"/>` : nothing}
      ${chosen ? carriage(ring - 1) : star ? nothing : svg`<circle r=${ring} fill="#08111b" stroke="url(#metal)" stroke-width="1.6"/>`}
      ${star && !chosen ? rays : nothing}
      <g transform=${`scale(1 ${(1 - this.flat * .8).toFixed(3)})`}>
        <circle r=${50 * k + .6} fill="#08111b" stroke="url(#metal)" stroke-width="1.4"/>
        ${star ? svg`<circle r=${50 * k} fill=${off ? '#8f9296' : this.tone}/><circle r=${50 * k} fill="url(#ball)" opacity=${off ? .6 : .16}/>`
          : svg`<g transform=${`scale(${k.toFixed(4)})`} opacity=${off ? .55 : 1}>${this.globe()}</g>`}
      </g>
      ${this.rings > .02 && !star ? svg`<path d=${arc(1, 0, 180)} transform=${`rotate(${(this.tilt - 14).toFixed(1)}) scale(${(k * 88).toFixed(2)} ${(k * 22).toFixed(2)}) rotate(90)`}
        vector-effect="non-scaling-stroke" fill="none" stroke="#f3dda6" stroke-width="3" opacity=${Math.min(.9, this.rings)}/>` : nothing}
    </svg>`
  }
}
customElements.define('sky-body', SkyBody)
