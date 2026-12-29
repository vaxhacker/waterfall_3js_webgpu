import { html, LitElement, nothing, svg } from 'lit'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/clock-orbit.css'

export const insignia = html`<svg class="insignia" viewBox="0 0 136 69" aria-hidden="true">
  <circle cx="68" cy="35" r="32" fill="#164544"/>
  <path d="M39 35H7M42 41H14M44 47H23M96 35H129M94 41H122M92 47H113"
    stroke="#164544" stroke-width="3"/>
  <path fill="#f9eccf" d="M43 52Q65 23 98 25Q66 33 52 60Z"/>
  <ellipse cx="68" cy="36" rx="57" ry="9" fill="none" stroke="#ae3121" stroke-width="2"
    transform="rotate(-27 68 36)"/>
  <path fill="#d73823" stroke="#f9eccf" stroke-width="1.5"
    d="M55 47L65 29L75 27L89 2L87 31L94 38L91 53L81 39L48 65L70 33Z"/>
  <path fill="#f9eccf" d="M54 10L56 17L63 19L56 21L54 28L52 21L45 19L52 17ZM70 8L71 12L75 13L71 14L70 18L69 14L65 13L69 12Z"/>
  <circle cx="110" cy="18" r="3.4" fill="#ae3121"/>
</svg>`

const navigation = svg`
  <defs>
    <radialGradient id="porthole" cx=".4" cy=".35" r=".65">
      <stop stop-color="#fff6cf" stop-opacity=".2"/>
      <stop offset=".58" stop-color="#21484b" stop-opacity="0"/>
      <stop offset=".8" stop-color="#0e1919" stop-opacity=".25"/>
      <stop offset="1" stop-color="#05191f" stop-opacity=".93"/>
    </radialGradient>
    <clipPath id="globe"><circle r="39"/></clipPath>
  </defs>
  <circle r="57" fill="#183436"/>
  <circle r="41" fill="#e0dabd"/>
  <g clip-path="url(#globe)">
    <circle r="39" fill="#669caa"/>
    <g transform="rotate(-24)">
      <path fill="#f7d188" stroke="#816a40" stroke-width=".65"
        d="M-39-25L-29-20L-21-23L-23-33L-13-39L5-38L14-34L20-38L35-30L42-26L34-15L27-16L23-11L31-9L27-3L20-1L20 8L16 2L11 1L7 11L4 3L-2-1L-4 6L-9 8L-16-6L-22-8L-27-5L-34-7L-24-12L-27-18L-33-13Z
        M-35-4L-22-6L-15-2L-10 8L-5 9L-13 18L-18 29L-23 33L-26 20L-29 12L-39 11Z
        M21 24L31 19L35 23L26 32L20 31Z"/>
      <path fill="none" stroke="#325657" stroke-width=".62" opacity=".82"
        d="M0-40V40M-40 0H40M-39-21Q0-9 39-21M-39 21Q0 9 39 21M-34-33Q0-25 34-33M-34 33Q0 25 34 33"/>
      <ellipse rx="15" ry="39" fill="none" stroke="#325657" stroke-width=".6"/>
      <ellipse rx="29" ry="39" fill="none" stroke="#325657" stroke-width=".6"/>
      <path fill="none" stroke="#9c251c" stroke-width="1.8" d="M-44 12Q-16-5 45-18"/>
      <circle r="2.6" fill="#a52318"/>
    </g>
    <path d="M-40 0H-6M40 0H6M0-40V-6M0 40V6" stroke="#1b3635"/>
    <circle r="6" fill="none" stroke="#1b3635"/>
    <circle r="39" fill="url(#porthole)"/>
    <path d="M-32-6Q-28-33 1-34L-17-23Z" fill="#fff" opacity=".39"/>
  </g>
  ${Array.from({ length: 16 }, (_, i) => svg`<g transform=${`rotate(${i * 22.5})`}>
    ${i % 4 ? svg`<path d="M0-46V-51" stroke="#eadcc1" stroke-width="1.8"/>`
      : svg`<text y="-45" fill="#fff2c9" transform=${`rotate(${-i * 22.5} 0 -49)`}>${i / 4 + 1}</text>`}
  </g>`)}
`

// The orbit indexes the sounding sixteenth, including the sequencer's swing
// and any notes already queued when tempo changes.
class ClockOrbit extends LitElement {
  static override properties = { readStep: { attribute: false }, paused: { type: Boolean } }
  static override styles = [styles]
  declare readStep?: () => number
  declare paused?: boolean
  private step = -1

  constructor() {
    super()
    new VisibleMeter(this, 40, () => !!this.readStep && !this.paused, () => {
      const step = this.position()
      if (step === this.step) return
      this.step = step
      this.requestUpdate()
    })
  }

  private position() {
    return this.paused ? -1 : (this.readStep?.() ?? -1) % 16
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('readStep') || changed.has('paused')) this.step = this.position()
  }

  protected override render() {
    const step = this.step
    const state = this.paused ? 'Paused' : step < 0 ? 'Standby' : `Step ${String(step + 1).padStart(2, '0')}`
    return html`<figure data-tip="One orbit per bar. The marker follows each sounding sixteenth, including swing.">
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        ${navigation}
        ${step < 0 ? nothing : svg`<g transform=${`rotate(${step * 22.5})`}>
          <path d="M-5-39H5L0-27Z" fill="#f43b19" stroke="#fff1ca"/>
          <circle cy="-56" r="2.5" fill="#ff5325" stroke="#ffe1bc"/>
        </g>`}
      </svg>
      <figcaption ?data-live=${step >= 0}>${state}</figcaption>
    </figure>`
  }
}
customElements.define('clock-orbit', ClockOrbit)
