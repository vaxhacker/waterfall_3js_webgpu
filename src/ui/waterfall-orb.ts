import { html, LitElement, svg, type PropertyValues } from 'lit'
import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import styles from './styles/waterfall-orb.css'

// Desktop chrome chooses the palette and drawing technique. The silhouette stays round.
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

// Only the landscape uses the pixel grid. Keep the bezel and the clip
// smooth even at the smallest phone size.
const pixels = svg`<g shape-rendering="crispEdges">
  <path fill="var(--sun)" d="M12 3H15V4H16V7H15V8H12V7H11V4H12Z"/>
  <path fill="var(--ridge)" d="M0 9H5V8H6V7H7V6H9V7H10V8H11V9H13V8H15V7H16V6H20V16H0Z"/>
  <path fill="var(--cliff)" d="M0 5H4V6H6V7H10V8H11V9H15V8H17V7H20V17H0Z"/>
  <path fill="var(--ridge)" d="M0 8H3V9H4V11H3V10H0ZM16 10H17V9H20V11H18V12H16ZM4 13H5V15H4Z"/>
  <path fill="var(--lake)" d="M0 15H20V20H0Z"/>
  <path fill="var(--spray)" d="M2 7H10V8H11V10H12V13H13V14H15V15H17V16H3V15H5V14H6V12H7V9H6V8H2Z"/>
  <path fill="var(--stream)" d="M6 7H9V8H10V11H11V13H12V15H10V14H9V12H8V15H6V14H7V12H8V9H7V8H6Z"/>
  <path class="streak" fill="var(--spray)" d="M9 9V11H10V9ZM5 12V13H4V12ZM14 12H15V13H14Z"/>
  <path fill="var(--stream)" d="M0 16H4V17H0ZM6 17H12V18H6ZM14 16H18V17H14ZM13 18H16V19H13Z"/>
</g>`

const flat = svg`<g>
  <circle cx="13.5" cy="5.5" r="2.35" fill="var(--sun)"/>
  <path fill="var(--ridge)" d="M0 10L7 5L12 10L20 5V16H0Z"/>
  <path fill="var(--cliff)" d="M0 5L10 8L13 10L20 7V16H0Z"/>
  <path fill="var(--lake)" d="M0 15H20V20H0Z"/>
  <path fill="var(--spray)" d="M1 7H8C12 7 9 13 16 15H4Q8 13 7 9Q7 8 1 8ZM6 16H14L9 17Z"/>
  <path fill="var(--stream)" d="M7 7Q10 7 10 11L12 15H8Q10 9 7 7Z"/>
</g>`

function desktopOrb(landscape: ReturnType<typeof svg>) {
  return html`<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <defs><clipPath id="face"><circle cx="10" cy="10" r="9"/></clipPath></defs>
    <circle cx="10" cy="10" r="10" fill="var(--bezel-shadow)"/>
    <path fill="var(--bezel-light)" d="M2.93 17.07A10 10 0 0 1 17.07 2.93Z"/>
    <g clip-path="url(#face)">
      <rect width="20" height="20" fill="var(--sky)"/>
      ${landscape}
    </g>
  </svg>`
}

const pixelOrb = desktopOrb(pixels)
const flatOrb = desktopOrb(flat)

/** Image URLs supplied by one desktop. Retro themes can supply a separate image for the circular face. */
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
    const desktop = this.finish && this.finish !== 'glass'
    const url = desktop ? this.artwork?.tile ?? this.artwork?.glass : this.artwork?.glass
    if (url && this.failed !== url) {
      return html`<img alt="" draggable="false" src=${url}
        @error=${() => { this.failed = url; this.requestUpdate() }}>`
    }
    if (this.finish === 'flat') return flatOrb
    if (desktop) return pixelOrb
    return html`<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="glass"><circle cx="48" cy="48" r="45" /></clipPath>
        <radialGradient id="horizon" cx=".68" cy=".32" r=".74">
          <stop stop-color="#fff7bc"/><stop offset=".25" stop-color="var(--orb-light)"/>
          <stop offset=".68" stop-color="var(--orb-horizon)"/><stop offset="1" stop-color="#03557a"/>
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
      <circle cx="48" cy="48" r="45" stroke="var(--orb-light)" stroke-width="1.7" fill="none"/>
    </svg>`
  }
}
customElements.define('waterfall-orb', WaterfallOrb)
