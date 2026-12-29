import { html, LitElement, svg } from 'lit'
import type { FieldRegion } from '@waterfallsim/studio/scene/field-design'
import type { FieldReading } from '@waterfallsim/studio/scene/field-monitor'
import { chassis, fittings, headBlock } from '@waterfallsim/studio/ui/field-capsules'
import styles from './styles/field-transport.css'

type Loop = Extract<FieldReading, { state: 'loop' }>
const hub = 38, full = 113
const area = full * full - hub * hub
const radius = (fraction: number) => Math.sqrt(hub * hub + area * fraction)

// Feed the tape from the outer tangent of each changing pack to the
// guide, around the guide to the pinch wheel, then under the head cover.
function tape(x: number, side: number, r: number) {
  const distance = Math.hypot(104, 134)
  const a = (r - 12) / distance
  const b = Math.sqrt(1 - a * a)
  const dx = side * (104 * a + 134 * b) / distance
  const dy = (134 * a - 104 * b) / distance
  return `M${x+r*dx} ${132+r*dy}L${x+104*side+12*dx} ${266+12*dy}
    A12 12 0 0 ${side < 0 ? 0 : 1} ${x+104*side} 278H290`
}

function reel(x: number, side: number, pack: number, angle: number) {
  return svg`<path class="tape" d=${tape(x, side, pack)} stroke="#371d0d" fill="none" stroke-width="2.7"/>
  <g class="reel" transform=${`translate(${x} 132)`}>
    <circle class="winding" r=${pack} fill="url(#oxide)" stroke="#271409" stroke-width="1.5"/>
    <circle r=${pack} fill="url(#sheen)"/>
    <use class="flange" href="#plate" transform=${`rotate(${angle})`}/>
    <circle r="122" fill="url(#glint)" pointer-events="none"/>
  </g>`
}

/** Source position, including trims, controls pack area. The angular
 * change per second varies inversely with radius. Only the real audio
 * clock can move the reels. The loop counter remains in seconds. */
class FieldTransport extends LitElement {
  static override styles = styles
  static override properties = { loop: { attribute: false }, region: { attribute: false } }
  declare loop?: Loop
  declare region: FieldRegion
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly redraw = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.redraw)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.redraw)
    super.disconnectedCallback()
  }
  protected override render() {
    const loop = this.loop
    const { start, end } = this.region
    const progress = loop && !this.reduced.matches ? Math.max(0, Math.min(1, loop.position / loop.duration)) : 0
    const position = (start + (end - start) * progress) / 100
    const left = radius(1 - position), right = radius(position)
    // One full tape carries eight illustrative turns. Reading the
    // absolute position avoids cumulative drift across repeated wraps.
    const rate = 8 * 360 / (full - hub)
    const count = loop ? loop.position.toFixed(1).padStart(4, '0') : '––.–'
    return html`<svg ?data-playing=${!!loop} viewBox="0 0 580 320" role="img"
      aria-label=${loop ? `Tape counter ${count} seconds` : 'Tape at loop start'}
      data-tip="Reels follow the source tape. The counter shows seconds into the loop. Lowering Field level or muting the strip leaves the tape running.">
      ${fittings}${chassis}
      ${reel(150, -1, left, -16 - (full - left) * rate)}
      ${reel(430, 1, right, 27 - (right - hub) * rate)}
      ${headBlock}
      <g class="counter" transform="translate(290 228)">
        <rect x="-39" y="-22" width="78" height="31" rx="3" fill="url(#head)" stroke="#131311"/>
        <rect x="-34" y="-18" width="68" height="23" rx="1" fill="url(#drum)" stroke="#000"/>
        <path d="M-12 -18V5M13 -18V5" stroke="#000" stroke-width="2"/>
        <text y="1" font-size="21" text-anchor="middle" letter-spacing="2.5" fill="#fff7e2">${count}</text>
        <text y="23" text-anchor="middle" font-size="10" font-weight="bold" letter-spacing="2" fill="#252624">SECONDS</text>
      </g>
      <g class="head" transform="translate(290 282)">
        <circle cx="-34" r="5.5" fill=${loop ? '#ff5d23' : '#59251d'} stroke="#050706"/>
        <circle cx="-35.3" cy="-1.4" r="1.5" fill="#fff" opacity=".64"/>
        <text x="7" y="4.8" fill="#fff5db" text-anchor="middle" letter-spacing="2.2" font-size="13">${loop ? 'LOOP' : 'CUE'}</text>
      </g>
    </svg>`
  }
}
customElements.define('field-transport', FieldTransport)
