import { html, LitElement, nothing, svg, type TemplateResult } from 'lit'
import type { Wallpaper } from '../sim/macro-look'
import styles from './styles/panel-surface.css'

const f = (n: number) => Math.round(n * 100) / 100
/** One fitting repeated in each corner of a panel. */
const corners = (draw: () => TemplateResult) =>
  html`${['tl', 'tr', 'bl', 'br'].map(place => html`<div class=${'corner ' + place}>${draw()}</div>`)}`

const slotted = (turn: number) => () => html`<svg viewBox="0 0 12 12"><circle cx="6.5" cy="7" r="4.6" fill="#0007"/>
  <circle cx="6" cy="6" r="4.4" fill="#8c8f8e"/><path d="M2.6 7.6A3.9 3.9 0 0 1 7.6 2.6" stroke="#fff" stroke-width="1.1" fill="none" opacity=".8"/>
  <path d="M2.4 6H9.6" transform=${`rotate(${turn} 6 6)`} stroke="#252827" stroke-width="1.4"/></svg>`
const socket = () => html`<svg viewBox="0 0 14 14"><circle cx="7.4" cy="7.8" r="5.8" fill="#0005"/><circle cx="7" cy="7" r="5.6" fill="#a4a7a9"/>
  <circle cx="7" cy="7" r="5.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/><path d="M7 3.8L9.8 5.4V8.6L7 10.2 4.2 8.6V5.4Z" fill="#17191b"/></svg>`

const bead = svg`<defs><radialGradient id="bead" cx=".38" cy=".3" r=".8"><stop stop-color="#dff2f7" stop-opacity=".5"/><stop offset=".5" stop-color="#5d7d88" stop-opacity=".25"/><stop offset="1" stop-color="#05090b" stop-opacity=".65"/></radialGradient></defs>`
/** Water beads. They keep to the edges, clear of the panel's small print. */
const drops = (places: [x: number, y: number, r: number][]) => places.map(([x, y, r]) => svg`
  <ellipse cx=${f(x + r * 0.3)} cy=${f(y + r * 0.5)} rx=${r} ry=${f(r * 0.94)} fill="#000" opacity=".4"/><circle cx=${x} cy=${y} r=${r} fill="url(#bead)"/>
  <circle cx=${f(x - r * 0.36)} cy=${f(y - r * 0.4)} r=${f(r * 0.2)} fill="#fff"/><path d=${`M${f(x - r * 0.4)} ${f(y + r * 0.68)}A${f(r * 0.8)} ${f(r * 0.8)} 0 0 0 ${f(x + r * 0.7)} ${f(y + r * 0.3)}`} stroke="#cfe9f1" stroke-width=${f(r * 0.18)} fill="none" opacity=".7"/>`)

const fittings: Partial<Record<Wallpaper, () => TemplateResult>> = {
  'Mixing desk': () => html`${corners(slotted(24))}
    <svg class="ring" viewBox="0 0 100 100"><g fill="none" stroke="#1d1005"><circle cx="50" cy="50" r="42" stroke-width="2.2" stroke-dasharray="118 9 60 4 40 14" opacity=".55"/><circle cx="51" cy="49" r="40" stroke-width="1" stroke-dasharray="70 20 90 30" opacity=".5"/><circle cx="49.4" cy="50.6" r="44" stroke-width=".7" stroke-dasharray="30 40 80 26" opacity=".6"/></g></svg>`,
  'Road case': () => html`<i class="extrusion"></i>${corners(() => html`<svg viewBox="0 0 40 40">
      <defs><radialGradient id="ball" cx=".32" cy=".28" r=".9"><stop stop-color="#fdfefe"/><stop offset=".35" stop-color="#c3c8cb"/><stop offset=".75" stop-color="#767c81"/><stop offset="1" stop-color="#3c4145"/></radialGradient></defs>
      <path d="M0 0H38C38 9 30 13 24 15 18 18 14 24 13 38H0Z" fill="#000" opacity=".45" transform="translate(1.2 1.8)"/>
      <path d="M0 0H37C37 8 30 12 23 15 17 18 13 24 12 37H0Z" fill="url(#ball)" stroke="#33383b" stroke-width=".7"/>
      ${[[30, 5.4], [5.4, 30], [9.6, 9.6]].map(([x, y]) => svg`<circle cx=${x} cy=${y} r="2.6" fill="#5d6266"/><circle cx=${x! - 0.6} cy=${y! - 0.7} r="1.5" fill="#eef1f2"/>`)}</svg>`)}`,
  'Brushed steel': () => html`${corners(socket)}`,
  'Hammered green': () => html`${corners(slotted(-38))}`,
  Walnut: () => html`<i class="inlay"></i>`,
  'Control room': () => html`${corners(slotted(70))}`,
  Slate: () => html`<svg class="drops top" viewBox="0 0 170 34">${bead}${drops([[164, 7, 3.4], [151, 12, 6], [139, 5, 2.4], [122, 8, 4], [112, 14, 1.8], [96, 5, 2.6], [58, 7, 3.2], [49, 12, 1.6], [166, 24, 2.2]])}</svg>
    <svg class="drops bottom" viewBox="0 0 170 34">${bead}${drops([[7, 8, 2.6], [6, 20, 3.8], [15, 27, 4.8], [28, 29, 2.2], [46, 28, 3.4], [82, 29, 2.8], [90, 26, 1.5], [141, 28, 4]])}</svg>`,
  Tolex: () => html`<i class="piping top"></i><i class="piping bottom"></i>`,
  Blueprint: () => html`<i class="frame"></i>`,
  'Organ loft': () => html`<i class="arcade"></i><i class="moulding"></i>`,
  Blacklight: () => html`<i class="neon"></i>`,
  'Star chart': () => html`<svg class="sky" viewBox="0 0 560 420" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke="#d8b765" stroke-width=".7" opacity=".5"><circle cx="280" cy="210" r="196"/><circle cx="280" cy="210" r="188"/><circle cx="280" cy="210" r="120"/><ellipse cx="280" cy="210" rx="188" ry="74" transform="rotate(-23 280 210)"/><ellipse cx="280" cy="210" rx="74" ry="188" transform="rotate(-23 280 210)"/><path d="M84 210H476M280 14V406"/>
      <circle cx="280" cy="210" r="192" stroke-width="6" stroke-dasharray="1 6.54" opacity=".75"/></g>
    <g fill="none" stroke="#f0d58f" stroke-width=".8" opacity=".55"><path d="M62 52L104 38 138 66 126 104 84 96 62 52M126 104L160 128M436 60L468 84 462 122 500 142 520 116M44 300L78 330 122 322 150 356M430 318L470 300 506 330 488 372 446 366 430 318"/></g>
    <g fill="#fff4cf">${[[62, 52, 2.6], [104, 38, 1.8], [138, 66, 2.2], [126, 104, 1.7], [84, 96, 1.5], [160, 128, 2.4], [436, 60, 2], [468, 84, 2.8], [462, 122, 1.6], [500, 142, 2.2], [520, 116, 1.5], [44, 300, 2], [78, 330, 2.6], [122, 322, 1.6], [150, 356, 2.2], [430, 318, 1.6], [470, 300, 2.6], [506, 330, 1.8], [488, 372, 2.2], [446, 366, 1.5]].map(([x, y, r]) => svg`<path d=${`M${x} ${y! - r! * 2.1}L${x! + r! * 0.5} ${y! - r! * 0.5} ${x! + r! * 2.1} ${y} ${x! + r! * 0.5} ${y! + r! * 0.5} ${x} ${y! + r! * 2.1} ${x! - r! * 0.5} ${y! + r! * 0.5} ${x! - r! * 2.1} ${y} ${x! - r! * 0.5} ${y! - r! * 0.5}Z`}/>`)}</g></svg>`,
  Concrete: () => html`${corners(() => html`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.4" fill="#5d5a54"/><path d="M2.4 8A5.6 5.6 0 0 1 12 4" stroke="#2f2d29" stroke-width="1.8" fill="none"/><path d="M13.8 7A6 6 0 0 1 5 13.4" stroke="#d9d5cb" stroke-width="1.3" fill="none"/></svg>`)}`,
  Cardboard: () => html`<i class="flap"></i><svg class="care" viewBox="0 0 74 34"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M4 14C6 5 24 5 26 14M15 6V27C15 30 10 30 10 27M4 14Q8 11 11.4 14 15 11 18.6 14 22 11 26 14"/><path d="M36 28H70M42 22V6M38 11L42 5 46 11M64 22V6M60 11L64 5 68 11"/></g></svg>`,
  Lacquer: () => html`<svg class="waves" viewBox="0 0 280 120"><defs><radialGradient id="gold" cx=".9" cy="1" r="1"><stop stop-color="#ffe7a4"/><stop offset=".55" stop-color="#c99a3c"/><stop offset="1" stop-color="#8a641c" stop-opacity="0"/></radialGradient>
      <pattern id="sea" width="28" height="14" patternUnits="userSpaceOnUse"><g fill="#0b0909" stroke="#fff" stroke-width="1.1">${[[14, 14], [0, 21], [28, 21]].map(([x, y]) => [13.4, 9.4, 5.4].map(r => svg`<circle cx=${x} cy=${y} r=${r}/>`))}</g></pattern>
      <mask id="tide"><rect width="280" height="120" fill="url(#sea)"/></mask></defs><rect width="280" height="120" fill="url(#gold)" mask="url(#tide)"/></svg>`,
  Workstation: () => html`<i class="vents"></i>`,
  Sandstone: () => html`<i class="frieze top"></i><i class="frieze bottom"></i>`,
  Capsule: () => html`${corners(slotted(45))}`,
}

/** What a panel is made of. It fills the space behind its content, prints
 * the panel's hardware and gives everything on it a readable ink. */
export class PanelSurface extends LitElement {
  static override styles = styles
  static override properties = { kind: { reflect: true } }
  declare kind: Wallpaper
  protected override render() {
    return html`<div class="wall" aria-hidden="true">${fittings[this.kind]?.() ?? nothing}</div><slot></slot>`
  }
}
customElements.define('panel-surface', PanelSurface)
