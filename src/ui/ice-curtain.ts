import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { riverFlow } from '../sim/discharge'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { emit } from './events'
import { drop, iceChanged, icicleRow, noise, openWater, smooth, type Icicle } from './ice-forms'
import './reference/drag-handle'
import styles from './styles/ice-curtain.css'

// Picture units. The curtain spans the same width at every lip setting.
const high = 340, left = 120, width = 400, lip = 78, pool = 300
const unit = (pool - lip) / drop
/** Width of one percent of ice on each bank. A narrow lead stays between
 * the two edges at 100%, so both can still be taken hold of. */
const bank = 1.88
const at = (across: number) => left + width * (across + .5)
const fixed = (x: number) => x.toFixed(1)

const mix = (a: readonly number[], b: readonly number[], t: number) =>
  `rgb(${a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t)).join(' ')})`

const rock = svg`
  <rect width="640" height="340" fill="url(#night)"/>
  <path d="M112 68H528V310H112Z" fill="#0a1720"/>
  <path d="M150 80V300M196 80V290M247 80V300M301 80V294M352 80V300M409 80V290M462 80V300" stroke="#142a36" stroke-width="7"/>
  <g fill="url(#stone)">
    <path d="M0 60L52 52L120 70L131 110L120 178L130 250L113 320H0Z"/>
    <path d="M640 54L590 48L520 70L510 116L521 182L511 256L528 320H640Z"/>
  </g>
  <g fill="none" stroke="#070f15" stroke-width="2.5" stroke-linejoin="round">
    <path d="M31 56L36 142L27 222L34 320M76 59L83 126L72 210L82 320M0 142L36 142L83 126L125 138M0 222L27 222L72 210L126 222"/>
    <path d="M604 51L598 134L609 228L600 320M560 58L553 144L566 218L556 320M640 150L602 142L553 144L515 150M640 230L609 228L566 218L516 214"/>
  </g>
  <g fill="none" stroke="#50707f" stroke-opacity=".55" stroke-width="1.2">
    <path d="M34 58L39 140M79 61L86 125M2 145L36 145L82 129M29 225L36 316M75 213L85 316"/>
    <path d="M601 53L595 132M557 60L550 142M600 145L554 147M563 221L553 316M606 231L597 316"/>
  </g>`

function taper({ across, length, radius, mass, seed }: Icicle, broad: number) {
  const x = at(across), long = length * unit
  const sharp = .68 - .3 * Math.min(1, mass)
  const near: string[] = [], far: string[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const ridge = 1 + smooth(0, .2, t) * (.08 * Math.sin(24 * t + seed) + .07 * Math.sin(10 * t + 2 * seed))
    const r = radius * broad * (.02 + (1 - t) ** sharp) * ridge
    const cx = x + radius * broad * t * (1 - t) * Math.sin(8 * t + seed)
    const y = lip - 4 + (long + 4) * t
    near.push(`${fixed(cx + r)} ${fixed(y)}`)
    far.unshift(`${fixed(cx - r)} ${fixed(y)}`)
  }
  return `M${near.join('L')}L${far.join('L')}Z`
}

// Running and frozen parts share one grid of short pieces. Pieces of equal
// strength share one path, so the whole curtain is a few dozen elements.
const columns = 48, rows = 6, levels = 6
function curtain(s: Settings) {
  const flow = riverFlow(s)
  const strength = flow > 0 ? Math.min(1, .3 + .5 * Math.sqrt(flow / 10.5)) : 0
  const sheet = Array<string>(levels + 1).fill(''), solid = Array<string>(levels + 1).fill('')
  const runs = []
  for (let i = 0; i < columns; i++) {
    const across = (i + .5) / columns - .5, x = fixed(at(across))
    let whole = 1
    for (let j = 0; j < rows; j++) {
      const top = lip - 8 + j * (pool + 11 - lip) / rows, end = top + (pool + 11 - lip) / rows + .6
      const open = openWater(across, s.freeze, drop * (1 - (j + .5) / rows))
      whole = Math.min(whole, open)
      const piece = `M${x} ${fixed(top)}V${fixed(end)}`
      sheet[Math.round(levels * open * strength * (.55 + .45 * noise(i * .83)))] += piece
      solid[Math.round(levels * (1 - open) * smooth(.12, .5, s.freeze / 100) * (.6 + .4 * noise(i * .61 + j * 9)))] += piece
    }
    if (whole * strength > .08) runs.push(svg`<path d=${`M${x} ${lip - 14}V${pool + 3}`} opacity=${(whole * strength * .85).toFixed(2)}
      stroke-dasharray=${`${16 + Math.round(34 * noise(i * 3.1))} ${12 + Math.round(26 * noise(i * 1.7))}`}/>`)
  }
  const layer = (name: string, paths: string[], most: number) => svg`<g class=${name}>${paths.map((d, i) =>
    i ? svg`<path d=${d} opacity=${(most * i / levels).toFixed(2)}/>` : nothing)}</g>`
  return svg`${layer('sheet', sheet, .85)}${layer('solid', solid, .62)}<g class="run">${runs}</g>`
}

function poolIce(s: Settings) {
  // Sheltered water at both shores glazes first. The landing stays open.
  const reach = 286 * smooth(.04, .78, s.iceGlaze * s.freeze / 100)
  if (reach < 3) return nothing
  const edge = (side: 1 | -1) => [0, 15, 4, 22, 9].map((d, i) =>
    `${fixed(320 - side * (320 - reach + d * Math.min(1, reach / 80)))} ${302 + i * 9.5}`).join('L')
  const cracks = [1, -1].map(side => {
    let d = ''
    for (let x = 34; x < reach - 14; x += 26 + 30 * s.iceGrain)
      d += `M${fixed(side > 0 ? x : 640 - x)} 303l${side * 9} 12l${-side * 5} 10l${side * 13} 15`
    return d
  }).join('')
  return svg`<g class="floe"><path d=${`M0 302L${edge(1)}H0ZM640 302L${edge(-1)}H640Z`}
      fill-opacity=${(.94 - .45 * s.translucency / 100).toFixed(2)}/>
    <path class="crack" d=${cracks} opacity=${Math.min(1, s.iceFissure / 1.3).toFixed(2)}/></g>`
}

/** The front of the falls with its ice. It draws the ice that results and
 * marks the ice that was asked for. Each grip sits on the ice and moves the
 * whole row: the frozen edge, the hanging tips and an icicle's side.
 *
 * @fires tune the changed setting */
export class IceCurtain extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean, reflect: true },
    preview: { type: Boolean },
  }
  declare settings: Settings
  declare live?: Settings
  declare running: boolean
  declare preview: boolean

  private grip(key: Parameter, name: string, at: readonly [number, number], along: readonly [number, number], hint: string) {
    const [, min, max, step, sign] = controls[key]
    const value = this.settings[key]
    return html`<drag-handle data-grip=${key} .label=${name} .hint=${hint} .text=${`${value}${sign}`}
      .value=${value} .min=${min} .max=${max} .step=${step} .at=${at} .along=${along} .width=${640} .height=${high}
      @adjust=${(e: CustomEvent<number>) => {
        e.stopPropagation()
        emit(this, 'tune', { [key]: Number(e.detail.toFixed(2)) })
      }}></drag-handle>`
  }

  private picture(s: Settings, row: readonly Icicle[], broad: number) {
    const air = Math.min(1, s.iceVeins * .8 + s.frost / 500)
    const body = mix([164, 214, 232], [36, 116, 172], Math.min(1, s.iceScatter / 2))
    const cloudy = `color-mix(in srgb, #eef9fd ${Math.round(air * 62)}%, ${body})`
    const seen = row.filter(ice => ice.radius > .004 && ice.length > .05).sort((a, b) => a.radius - b.radius)
    const drips = s.iceDrip > 0 && s.freeze < 99.5 ? seen.filter((_, i) => i % 5 === 2) : []
    return svg`<svg viewBox="0 0 640 340" aria-hidden="true">
      <defs>
        <linearGradient id="night" x2="0" y2="1"><stop stop-color="#1d3a4c"/><stop offset="1" stop-color="#0b1822"/></linearGradient>
        <linearGradient id="stone" x2=".3" y2="1"><stop stop-color="#33505f"/><stop offset="1" stop-color="#13242e"/></linearGradient>
        <linearGradient id="basin" x2="0" y2="1"><stop stop-color="#2b7189"/><stop offset="1" stop-color="#0d3143"/></linearGradient>
        <linearGradient id="ice">
          <stop stop-color="#e9f8ff"/><stop offset=".2" stop-color=${cloudy}/>
          <stop offset=".52" stop-color=${body}/><stop offset=".7" stop-color="#f6fdff"/><stop offset="1" stop-color=${cloudy}/>
        </linearGradient>
      </defs>
      ${guard([], () => rock)}
      <path d="M118 62H522V80H118Z" fill="#2d7f9c" opacity=${riverFlow(s) > 0 && s.freeze < 99.5 ? .9 : .25}/>
      ${curtain(s)}
      <rect y="300" width="640" height="40" fill="url(#basin)"/>
      ${poolIce(s)}
      <g class="row" fill="url(#ice)" fill-opacity=${(1 - .66 * s.translucency / 100).toFixed(2)}>
        ${seen.map(ice => svg`<path d=${taper(ice, broad)}/>`)}
      </g>
      <path class="crack" opacity=${Math.min(1, s.iceFissure / 1.4).toFixed(2)} d=${seen.slice(-18).map(ice => {
        const r = ice.radius * broad * .5, x = at(ice.across)
        let d = ''
        for (let y = 14 + ice.seed % 13; y < ice.length * unit * .6; y += 16 * s.iceGrain + 10)
          d += `M${fixed(x - r * .8)} ${fixed(lip + y)}l${fixed(r * .7)} 5l${fixed(r * .6)}-3`
        return d
      }).join('')}/>
      ${s.frost ? svg`<path class="frost" opacity=${(.35 + s.frost / 155).toFixed(2)}
        d=${`M0 ${fixed(61 - s.frost / 12)}L52 ${fixed(53 - s.frost / 9)}L120 ${fixed(70 - s.frost / 10)}L128 76L112 77L52 59L0 67Z
          M640 ${fixed(55 - s.frost / 12)}L590 ${fixed(49 - s.frost / 9)}L520 ${fixed(70 - s.frost / 10)}L512 76L530 77L590 55L640 61Z`}/>` : nothing}
      ${drips.map((ice, i) => svg`<circle class="drip" cx=${fixed(at(ice.across))} cy=${fixed(Math.min(pool - 8, lip + ice.length * unit + 5))} r="2"
        style=${`animation-duration:${(1.5 / s.iceDrip).toFixed(2)}s;animation-delay:${-(i * .41).toFixed(2)}s`}/>`)}
    </svg>`
  }

  protected override render() {
    const set = this.settings, s = this.live ?? set
    const broad = width / (3.9 * Math.min(1.7, Math.max(.7, s.lip)))
    // The length grip stays on the average tip, so ice and pointer travel
    // together. Without ice it keeps its place for the stored length.
    const shape = icicleRow({ freeze: Math.max(20, s.freeze), icicles: 1, iceRidge: 1 })
    const slope = shape.reduce((sum, ice) => sum + ice.length, 0) / shape.length * unit
    const tip = lip + slope * set.icicles
    // The radius grip rides on the side of the broadest icicle by the bank.
    const thick = shape.slice(-9).reduce((a, b) => a.radius > b.radius ? a : b)
    const spread = Math.max(14, thick.radius * broad)
    const side = at(thick.across) + spread * set.iceRidge
    const from = left + bank * set.freeze, to = left + width - bank * set.freeze
    const state = s.freeze < .5 ? 'No ice' : s.freeze > 99.5 ? 'Frozen solid' : riverFlow(s) > 0 ? 'Water still running' : 'No water'
    const inward = 'Drag toward the middle to freeze more of the falls.'
    return html`${this.picture(s, icicleRow(s), broad)}
      <svg class="marks" viewBox="0 0 640 340" aria-hidden="true">
        <path class="edge" d=${`M${fixed(from)} ${lip}V${pool}M${fixed(to)} ${lip}V${pool}`}/>
        <g class=${s.freeze < 1 ? 'stored' : ''}>
          <path class="tips" d=${`M126 ${fixed(tip)}H514`}/>
          <path class="caliper" d=${`M${fixed(at(thick.across))} 118V142M${fixed(at(thick.across))} 130H${fixed(side)}`}/>
        </g>
      </svg>
      <span class="tag frozen" style=${`left:${fixed(from / 6.4)}%`}>↔ Frozen ${Math.round(set.freeze)}%</span>
      <span class="tag length" style=${`top:${fixed(tip / 3.4)}%`}>↕ Length ${set.icicles.toFixed(2)}×</span>
      <span class="tag radius">↔ Radius ${set.iceRidge.toFixed(2)}×</span>
      <span class="state">${state}</span>
      ${this.preview ? nothing : html`
        ${this.grip('icicles', 'Length of all icicles', [164, tip], [0, slope], 'Drag down to lengthen every icicle.')}
        ${this.grip('freeze', 'Frozen edge, left', [from, 262], [bank, 0], inward)}
        ${this.grip('freeze', 'Frozen edge, right', [to, 262], [-bank, 0], inward)}
        ${this.grip('iceRidge', 'Radius of all icicles', [side, 130], [spread, 0], 'Drag outward to thicken every icicle.')}`}`
  }
}
customElements.define('ice-curtain', IceCurtain)
