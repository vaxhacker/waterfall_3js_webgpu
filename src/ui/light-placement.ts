import { LitElement, html, svg, nothing } from 'lit'
import { Detent } from '../placement/feel'
import { fixtureAxis } from '../sim/ballast'
import { riverFlow } from '../sim/discharge'
import { type Lamp, type LightPad, type LightPatch, lampExample, nudgeLight, placeLight } from '../sim/light-edit'
import { fixtures, type LampKey, lampControls } from '../sim/lighting'
import type { Settings } from '../sim/settings'
import { waterMark } from '../sim/shot'
import { emit } from './events'
import styles from './styles/light-placement.css'

const radians = Math.PI / 180
const metres = (x: number) => `${x.toFixed(1)} m`
const degrees = (x: number) => `${Math.round(x)}°`
const names = { key: 'Key', fill: 'Fill', rim: 'Rim' }
const hints = {
  source: 'Select another lamp by its initial. Drag the selected lamp or use arrows. White marks the mean lip and blue marks the impact. The map stays fixed when you orbit. Shift takes larger steps. Escape cancels a drag.',
  height: 'Drag up to raise the lamp or use arrow keys. The water plane is at 0 m.',
  bearing: 'Drag around the compass or use arrow keys. Zero points upstream. A quarter turn clockwise faces +X.',
  tilt: 'Drag the beam up or down or use arrow keys. Zero points horizontally. Negative angles point down.',
}

type Drag = {
  pointer: number
  lamp: Lamp
  target: SVGSVGElement
  pad: LightPad
  stops: [Detent, Detent]
  original: LightPatch
  grab?: { x: number, y: number }
  dx: number
  dy: number
}

// Vertical cut through the beam axis. Half-angle is measured on both
// sides of that axis. A full sphere cannot be drawn with one SVG arc.
function sector(cone: number) {
  if (cone === 180) return svg`<circle class="sector" r="23"/>`
  const x = 23 * Math.sin(cone * radians)
  const y = -23 * Math.cos(cone * radians)
  return svg`<path class="sector" d=${`M0 0L${-x} ${y}A23 23 0 ${cone > 90 ? 1 : 0} 1 ${x} ${y}Z`}/>`
}

/** SVG uses metres for placement and an independent local frame for each
 * aim dial. A pointer stays with its pad even when dragged past the edge. */
class LightPlacement extends LitElement {
  static override properties = { settings: { attribute: false }, lamp: {} }
  static override styles = styles
  declare settings: Settings
  declare lamp: Lamp
  private drag?: Drag
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.refresh)
    this.finish()
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.drag && this.drag.lamp !== this.lamp) this.finish()
  }
  private tune(patch: LightPatch) {
    for (const k of Object.keys(patch) as LampKey[]) {
      if (this.settings[k] === patch[k]) delete patch[k]
      else if (this.drag) this.drag.original[k] ??= this.settings[k]
    }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private finish = () => {
    const drag = this.drag
    if (!drag) return
    this.removeAttribute('data-caught')
    delete this.drag
    if (drag.target.hasPointerCapture(drag.pointer)) drag.target.releasePointerCapture(drag.pointer)
    window.removeEventListener('blur', this.finish)
  }
  private key(e: KeyboardEvent) {
    if (!(e.target as SVGElement).dataset.pad) return
    if (this.drag && e.key === 'Escape') {
      const { original } = this.drag
      this.finish()
      this.tune(original)
    } else {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const pad = (e.target as SVGSVGElement).dataset.pad as LightPad
      const patch = nudgeLight(this.settings, this.lamp, pad, e.key, e.shiftKey)
      if (!patch) return
      if (!this.drag) this.tune(patch)
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private pointer(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      const target = e.target as SVGSVGElement
      const pad = target.dataset.pad as LightPad
      if (!pad || !e.isPrimary || e.button !== 0 || this.drag) return
      target.focus({ preventScroll: true })
      target.setPointerCapture(e.pointerId)
      this.drag = { pointer: e.pointerId, lamp: this.lamp, target, pad, stops: [new Detent(), new Detent()], original: {}, dx: 0, dy: 0 }
      window.addEventListener('blur', this.finish)
    }
    const drag = this.drag
    if (!drag || e.pointerId !== drag.pointer) return
    if (e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'lostpointercapture') return this.finish()
    const matrix = drag.target.getScreenCTM()
    if (!matrix) return
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    const id = this.lamp
    if (e.type === 'pointerdown') {
      const s = this.settings
      const angle = (drag.pad === 'bearing' ? s[`${id}Azimuth`] : 90 - s[`${id}Tilt`]) * radians
      const handle = drag.pad === 'source' ? { x: s[`${id}X`], y: s[`${id}Z`] } :
        drag.pad === 'height' ? { x, y: -s[`${id}Y`] } :
          { x: 23 * Math.sin(angle), y: -23 * Math.cos(angle) }
      const dx = x - handle.x, dy = y - handle.y
      if (Math.hypot(dx * matrix.a, dy * matrix.d) < 9) {
        drag.grab = handle
        drag.dx = dx
        drag.dy = dy
        return
      }
    }
    const u = x - drag.dx, v = y - drag.dy
    const [a, b] = drag.stops
    const source = drag.pad === 'source'
    const patch = source ? placeLight(id, drag.pad, a.track(u, 6, .24, e.shiftKey), b.track(v, 10, .24, e.shiftKey)) :
      placeLight(id, drag.pad, u, v)
    if (drag.pad === 'bearing' || drag.pad === 'tilt') {
      const key = drag.pad === 'bearing' ? `${id}Azimuth` as const : `${id}Tilt` as const
      const value = patch[key]
      if (value !== undefined) patch[key] = Math.round(a.track(value, 45, 3, e.shiftKey))
    }
    this.toggleAttribute('data-caught', a.caught || b.caught)
    // Preserve exact entries between slider ticks on a stationary axis.
    if (drag.grab && drag.pad === 'source') {
      if (Math.abs(u - drag.grab.x) < .001) patch[`${id}X`] = drag.grab.x
      if (Math.abs(v - drag.grab.y) < .001) patch[`${id}Z`] = drag.grab.y
    }
    this.tune(patch)
  }

  private select(e: KeyboardEvent, id: Lamp) {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    e.stopPropagation()
    emit(this, 'select-fixture', id)
    this.renderRoot.querySelector<SVGSVGElement>('[data-pad="source"]')?.focus({ preventScroll: true })
  }
  private plan() {
    const s = this.settings, id = this.lamp
    const x = s[`${id}X`], z = s[`${id}Z`]
    const az = s[`${id}Azimuth`], tilt = s[`${id}Tilt`]
    const bar = s[`${id}Bar`]
    const [dx,,dz] = fixtureAxis(az, tilt, s[`${id}BarRoll`], bar)
    const reach = 11 * Math.cos(tilt * radians)
    const line = (kind: 'Lip' | 'Impact') => [-1, -.5, 0, .5, 1].map(u => {
      const p = waterMark(s, kind, u)
      return `${p.x},${p.z}`
    }).join(' ')
    return html`<div class="plan">
      <b>Position · +X →</b>
      <svg data-pad="source" tabindex="0" role="group" viewBox="-22 -24 44 48"
        aria-label=${`${names[id]} light position`} aria-describedby="coords"
        aria-description=${hints.source} data-tip=${hints.source}>
        <path class="grid" d="M-18 -20H18V20H-18Z M-12 -20V20 M12 -20V20 M-18 -10H18 M-18 10H18"/>
        <path class="axis" d="M-18 0H18 M0 -20V20"/>
        ${riverFlow(s) > .001 || s.freeze >= 1 ? svg`
          <polyline class="lip" points=${line('Lip')}/>
          <polyline class="impact" points=${line('Impact')}/>` : nothing}
        ${fixtures.map(other => other === id ? nothing : svg`
          <g class="other" role="button" tabindex="0" aria-label=${`Select ${names[other]} on map`}
            transform=${`translate(${s[`${other}X`]} ${s[`${other}Z`]})`} ?data-lit=${s[`${other}Power`] > 0}
            @click=${() => emit(this, 'select-fixture', other)} @keydown=${(e: KeyboardEvent) => this.select(e, other)}>
            <circle r="3.45"/><text text-anchor="middle" y="1.55">${names[other].charAt(0)}</text>
          </g>`)}
        <g transform=${`translate(${x} ${z})`}>
          ${s[`${id}Cone`] === 180 ? svg`<circle class="omni" r="6"/>` :
            svg`<path class="beam" transform=${`rotate(${az})`} d=${`M0 0V${-reach}`}/>`}
          ${bar ? svg`<path class="tube" d=${`M${-dx} ${-dz}L${dx} ${dz}`}/>` : nothing}
          <circle class="point" r="3.5"/><text class="label" text-anchor="middle" y="1.55">${names[id].charAt(0)}</text>
        </g>
      </svg>
      <span>↑ −Z upstream</span>
    </div>`
  }

  private dial(pad: Exclude<LightPad, 'source'>, part: 'Y' | 'Azimuth' | 'Tilt') {
    const field = `${this.lamp}${part}` as const
    const [label, min, max] = lampControls[field]
    const value = this.settings[field]
    const height = pad === 'height', turn = pad === 'bearing'
    const rotation = turn ? value : 90 - value
    return html`<div class=${pad}>
      <b>${height ? 'Y ↑' : `${turn ? 'Aim' : 'Tilt'} ${degrees(value)}`}</b>
      <svg data-pad=${pad} tabindex="0" role="slider"
        viewBox=${height ? '-3 -24 6 28' : '-30 -30 60 60'}
        aria-label=${`${names[this.lamp]} light ${label.toLowerCase()}`}
        aria-orientation=${turn ? 'horizontal' : 'vertical'} aria-description=${hints[pad]} data-tip=${hints[pad]}
        aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${height ? metres(value) : degrees(value)}>
        ${height ? svg`
          <path class="axis" d="M0 -22V2M-1 -22H1M-1 2H1"/>
          <path class="impact" d="M-2 0H2"/>
          <rect class="point" x="-2" y=${-value - .75} width="4" height="1.5" rx=".5"/>` : svg`
          ${turn ? svg`<circle class="axis" r="23"/><path class="grid" d="M-23 0H23M0 -23V23"/>`
            : svg`<path class="axis" d="M0 -23A23 23 0 0 1 0 23"/><path class="grid" d="M0 -23V23M0 0H23"/>`}
          <g transform=${`rotate(${rotation})`}>
            ${turn ? nothing : sector(this.settings[`${this.lamp}Cone`])}
            <path class="beam" d="M0 0V-23"/>
            <circle class="point" r="4.2" cy="-23"/>
          </g>
          <circle class="pivot" r="2.5"/>`}
      </svg>
    </div>`
  }

  private response() {
    const s = this.settings, id = this.lamp
    const { seconds, starting, levels } = lampExample(s, id, this.motion.matches)
    const hint = this.motion.matches ? 'Reduced motion' :
      !s[`${id}Ballast`] ? 'Steady · response off' :
        !s.tubeMotion ? 'Circuit motion off' :
          starting ? 'Failing starts' : s.tubeFlicker ? 'Ballast drift' : 'Steady circuit'
    return html`<div class="response">
      <span>${hint}</span>
      <svg viewBox="0 0 96 20" preserveAspectRatio="none" role="img"
        aria-label=${`Example response over ${seconds} seconds, from ${Math.round(Math.min(...levels) * 100)} to ${Math.round(Math.max(...levels) * 100)} percent of Power`}>
        <polyline points=${levels.map((v, i) => `${i * 96 / (levels.length - 1)},${(18 - v * 16).toFixed(2)}`).join(' ')}/>
      </svg>
      <span>Example · ${seconds.toFixed(1)} s</span>
    </div>`
  }
  protected override render() {
    const id = this.lamp, s = this.settings
    const on = s[`${id}Power`] > 0, cone = s[`${id}Cone`]
    return html`
      <div class="device" ?data-off=${!on}
        @pointerdown=${this.pointer} @pointermove=${this.pointer} @pointerup=${this.pointer}
        @pointercancel=${this.pointer} @lostpointercapture=${this.pointer} @keydown=${this.key}>
        <div class="state">${on ? `Power ${s[`${id}Power`].toFixed(1)}` : 'Power off'}
          <span>${cone === 180 ? 'All directions' : `Half-angle ${degrees(cone)}`}</span></div>
        <div class="pads">${this.plan()}${this.dial('height', 'Y')}
          <div class="aim">${this.dial('bearing', 'Azimuth')}${this.dial('tilt', 'Tilt')}</div>
        </div>
        <div id="coords">${(['X', 'Z', 'Y'] as const).map(part => html`<span>${part} ${metres(s[`${id}${part}`])}</span>`)}</div>
        ${this.response()}
      </div>
    `
  }
}
customElements.define('light-placement', LightPlacement)
