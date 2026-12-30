import { html, LitElement, type PropertyValues } from 'lit'
import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import styles from './styles/waterfall-orb.css'

// Keep the mark recognizable when the desktop calls for a square start key.
export function launcherFinish(theme: string) {
  switch (desktopFor(theme)?.chrome) {
    case 'cde':
    case 'openlook':
    case 'mwm':
    case 'irix':
    case 'nextstep': return 'workstation'
    case 'news':
    case 'system':
    case 'gem':
    case 'geos': return 'mono'
    case 'workbench': return 'workbench'
    case 'dos': return 'dos'
    case 'metro': return 'flat'
    case 'win1':
    case 'win2':
    case 'win3':
    case 'warp':
    case 'classic':
    case 'platinum':
    case 'motif': return 'pixel'
    default: return 'glass'
  }
}

const tile = html`<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
  <path fill="var(--edge)" d="M0 0H20V20H0Z"/>
  <path fill="var(--relief)" d="M0 0H19V1H1V19H0Z"/>
  <path fill="var(--sky)" d="M1 1H19V19H1Z"/>
  <path fill="var(--sun)" d="M12 3H15V4H16V7H15V8H12V7H11V4H12Z"/>
  <path fill="var(--ridge)" d="M1 9H5V8H6V7H7V6H9V7H10V8H11V9H13V8H15V7H16V6H19V16H1Z"/>
  <path fill="var(--cliff)" d="M1 5H4V6H6V7H10V8H11V9H15V8H17V7H19V17H1Z"/>
  <path fill="var(--ridge)" d="M1 8H3V9H4V11H3V10H1ZM16 10H17V9H19V11H18V12H16ZM4 13H5V15H4Z"/>
  <path fill="var(--lake)" d="M1 15H19V19H1Z"/>
  <path fill="var(--spray)" d="M2 7H10V8H11V10H12V13H13V14H15V15H17V16H3V15H5V14H6V12H7V9H6V8H2Z"/>
  <path fill="var(--stream)" d="M6 7H9V8H10V11H11V13H12V15H10V14H9V12H8V15H6V14H7V12H8V9H7V8H6Z"/>
  <path class="streak" fill="var(--spray)" d="M9 9V11H10V9ZM5 12V13H4V12ZM14 12H15V13H14Z"/>
  <path fill="var(--stream)" d="M1 16H4V17H1ZM6 17H12V18H6ZM14 16H18V17H14ZM13 18H16V19H13Z"/>
</svg>`

/** Image URLs supplied by one desktop. Square themes can use a separate tile. */
export interface OrbArtwork {
  readonly glass: string
  readonly tile?: string
}

/** A small landscape. Each shadow root owns its gradient IDs. */
export class WaterfallOrb extends LitElement {
  static override styles = styles
  static override properties = { finish: { type: String }, artwork: { attribute: false } }
  declare finish?: ReturnType<typeof launcherFinish>
  declare artwork?: OrbArtwork
  private failed: string | undefined

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('artwork') || changed.has('finish')) this.failed = undefined
  }

  private glow?: Animation
  celebrate() {
    if (this.glow?.playState === 'running' || this.glow?.playState === 'paused' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Scale the artwork independently of the button's hover and press transforms.
    this.glow = this.animate([
      { scale: '1', filter: 'none' },
      { scale: this.finish === 'glass' ? '1.055' : '1', filter: 'brightness(1.14) drop-shadow(0 0 5px #78f5e6a6)' },
    ], { id: 'achievement', duration: 560, iterations: 4, direction: 'alternate', easing: 'ease-in-out' })
  }
  override disconnectedCallback() {
    this.glow?.cancel()
    super.disconnectedCallback()
  }

  protected override render() {
    const square = this.finish && this.finish !== 'glass'
    const url = square ? this.artwork?.tile ?? this.artwork?.glass : this.artwork?.glass
    if (url && this.failed !== url) {
      return html`<img alt="" draggable="false" src=${url}
        @error=${() => { this.failed = url; this.requestUpdate() }}>`
    }
    if (square) return tile
    return html`<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="glass"><circle cx="48" cy="48" r="45" /></clipPath>
        <radialGradient id="horizon" cx=".68" cy=".32" r=".74">
          <stop stop-color="#fff7bc"/><stop offset=".25" stop-color="#70f5e1"/>
          <stop offset=".68" stop-color="#0cb0b6"/><stop offset="1" stop-color="#03557a"/>
        </radialGradient>
        <linearGradient id="wall" x2="0" y2="1">
          <stop stop-color="#07586b"/><stop offset=".72" stop-color="#031937"/><stop offset="1" stop-color="#056094"/>
        </linearGradient>
        <linearGradient id="plume" x2="0" y2="1">
          <stop stop-color="#fff"/><stop offset=".52" stop-color="#83f7ff"/>
          <stop offset=".91" stop-color="#22bdea"/><stop offset="1" stop-color="#ddffff"/>
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stop-color="#24cfe5"/><stop offset=".5" stop-color="#005ca5"/><stop offset="1" stop-color="#101e64"/>
        </linearGradient>
        <radialGradient id="lens" cx=".5" cy=".48" r=".52">
          <stop offset=".76" stop-color="#033e7b" stop-opacity="0"/>
          <stop offset=".935" stop-color="#001738" stop-opacity=".42"/>
          <stop offset="1" stop-color="#4ce6ff" stop-opacity=".9"/>
        </radialGradient>
        <linearGradient id="sheen" x2=".25" y2="1">
          <stop stop-color="white" stop-opacity=".74"/><stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="47" fill="#021632"/>
      <g clip-path="url(#glass)">
        <path fill="url(#horizon)" d="M0 0H96V96H0Z"/>
        <circle fill="#fff7bb" cx="64" cy="27" r="13"/>
        <circle fill="#ffb654" cx="64" cy="27" r="10.5"/>
        <path fill="#10838d" d="M21 40L42 18L62 39L83 21L94 45V65H21Z"/>
        <path fill="url(#wall)" d="M0 17L17 18L27 26L35 25L45 30L53 45L66 37L74 38L90 25L99 24V77H0Z"/>
        <path fill="#0b8790" d="M67 38L78 34L89 25L90 31L79 40L76 55L74 42L63 45ZM4 25L29 30L22 42L21 33L4 32Z"/>
        <path fill="#037ec1" d="M11 29H46C69 29 51 57 77 70H26C47 53 32 30 11 29Z"/>
        <path fill="url(#plume)" d="M9 29H43C63 29 48 57 71 69H24C44 53 36 33 9 32Z"/>
        <path fill="#fcffff" d="M10 29H35C53 29 38 55 39 58C39 47 37 32 22 32H10Z
          M40 29C64 27 48 57 74 68C46 62 57 33 40 29ZM23 69C39 57 39 40 31 33C45 42 34 59 23 69Z"/>
        <path fill="#0e9fd2" d="M38 31C50 39 41 53 45 64C37 55 47 43 38 31ZM53 61L50 41L57 61Z"/>
        <g class="ribbons" stroke-linecap="round" stroke="#fff" fill="none" stroke-width="3">
          <path d="M30 30Q43 33 40 47T32 65M42 30C56 31 44 52 60 67"/>
        </g>
        <path fill="url(#water)" d="M1 65Q50 73 95 65V96H1Z"/>
        <path fill="#e8ffff" d="M13 68Q20 66 24 61Q28 59 31 62Q35 53 43 63Q48 60 51 65Q59 55 64 62Q68 60 75 66L85 67Q50 74 13 68Z"/>
        <path fill="#51edff" d="M17 74Q33 71 70 75Q61 78 39 76L54 81Q43 84 31 83L41 81Z"/>
        <circle cx="24" cy="54" r="2.1" fill="#a6fcff"/>
        <circle cx="68" cy="54" r="2.6" fill="#dffffc"/>
        <circle cx="48" cy="48" r="45" fill="url(#lens)"/>
        <path fill="url(#sheen)" d="M10 40A41 41 0 0 1 83 26Q38 15 10 40Z"/>
        <path fill="none" stroke="#f5ffff" stroke-linecap="round" stroke-width="3" d="M18 22Q28 10 45 8"/>
        <path fill="none" stroke="#65e9ff" stroke-linecap="round" stroke-width="2.5" d="M49 89Q66 89 77 76"/>
      </g>
      <circle cx="48" cy="48" r="45" stroke="#98fafa" stroke-width="1.7" fill="none"/>
    </svg>`
  }
}
customElements.define('waterfall-orb', WaterfallOrb)
