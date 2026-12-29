import { coastalWater } from '@waterfallsim/studio/scene/lake-cliff'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing } from 'lit'
import type { PoolFeed } from '@waterfallsim/studio/graphics/pool-monitor'
import { ripplezKeys } from '@waterfallsim/studio/scene/ripples'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { ripplezMark } from '@waterfallsim/studio/ui/ripplez-mark'
import { previewPicture } from '@waterfallsim/studio/ui/preview-picture'
import puddle from './samples/ripplez.inline.webp'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/pool-basin'
import styles from './styles/ripplez.css'

const previewPool = previewPicture('ripplez', 'puddle', puddle)

type Wave = (typeof ripplezKeys)[number]
type Dial = readonly [key: Wave, name: string]
const main: readonly Dial[] = [['rippleSize', 'Height'], ['rippleBands', 'Spacing'], ['rippleRate', 'Speed'], ['rippleDecay', 'Lifetime']]
const detail: readonly Dial[] = [
  ['rippleSharp', 'Sharpness'], ['rippleSkew', 'Stretch'], ['rippleTwist', 'Twist'], ['rippleEcho', 'Second set'],
  ['rippleDrift', 'Drift'], ['rippleFoam', 'Foam'], ['rippleGlint', 'Glint'], ['rippleScatter', 'Breakup'],
]
const swell: readonly Dial[] = [['waveK', 'Wave number'], ['harmonic', 'Harmonics'], ['phase', 'Phase']]
const pool: readonly Dial[] = [['travel', 'Travel'], ['damping', 'Damping'], ['chop', 'Chop']]

/** Three models add up to the pool's surface: rings from impacts, long
 * swells, and the solver that turns waves back at the banks. Ripple strength
 * scales their sum. */
export class RipplezStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    watchPool: { attribute: false },
    preview: { type: Boolean },
    chosen: { state: true },
  }
  declare live?: Settings
  declare watchPool?: PoolFeed
  declare preview?: boolean
  /** The setting on the patch strip: the last one touched or focused. */
  declare private chosen: Wave

  constructor() {
    super()
    this.chosen = 'rippleSize'
  }
  /** The strip under the puddle holds the routes and the pin of one control
   * at a time, so a dial needs only its name, its knob and its value. */
  private one([key, name]: Dial, kind: 'big' | 'small' | 'fader') {
    const { routes, ripple, rippleFoam, rippleGlint, swell } = this.settings, routed = !!routes[key]
    // These act on another setting, so say so while that one is at zero.
    const idle = key !== 'ripple' && !ripple && !routes.ripple ? 'Turn up Ripple strength first.'
      : key === 'oceanSwell' ? !coastalWater(this.settings) && 'Choose a coast in World → Beach & ocean first.'
      : key === 'rippleScatter' ? !rippleFoam && !rippleGlint && !routes.rippleFoam && !routes.rippleGlint && 'Turn up Foam or Glint first.'
      : (key === 'waveK' || key === 'harmonic' || key === 'phase') && !swell && !routes.swell && 'Turn up the swell’s Height first.'
    const choose = () => { this.chosen = key }
    return html`<div class=${kind} ?data-chosen=${key === this.chosen} ?data-idle=${!!idle} title=${idle || nothing}
      @focusin=${choose} @pointerup=${choose} @tune=${choose}>
      <flow-slider .param=${key} .label=${name} .rotary=${kind !== 'fader'} .compact=${true} .direct=${true} .mask=${0}
        .value=${this.settings[key]}></flow-slider>
      ${routed ? html`<i class="lamp" title="Mapped"></i>` : nothing}
    </div>`
  }
  private strip(key: Wave) {
    const name = sliderLabel(key)
    return html`<div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`}>
      <strong>${name}</strong>${this.routing(key, name)}</div>`
  }
  protected override render() {
    const dials = (list: readonly Dial[], kind: 'big' | 'small') => list.map((dial) => this.one(dial, kind))
    const face = html`
      <h1 slot="mark">${ripplezMark}</h1>
      <div class="panel">
        <maker-mark></maker-mark>
        ${this.strip(this.chosen)}
        <div class="modules">
          <section class="overall" aria-label="All waves">${this.one(['ripple', controls.ripple[0]], 'fader')}</section>
          <section class="rings" aria-label="Rings">
            <h2>Rings</h2>
            <div class="mains">${dials(main, 'big')}</div>
            <div class="details">${dials(detail, 'small')}</div>
          </section>
          <section aria-label="Swell">
            <h2>Swell</h2>
            ${this.one(['swell', 'Height'], 'fader')}
            <div class="trio">${dials(swell, 'small')}</div>
          </section>
          <section aria-label="Pool waves">
            <h2>Pool waves</h2>
            ${this.one(['oceanSwell', 'Ocean'], 'fader')}
            <div class="trio">${dials(pool, 'small')}</div>
          </section>
        </div>
      </div>`
    // Only the open instrument gets the scene's pool feed. Show two taps
    // rendered by the pool shader without scheduling a new pavement painting.
    return html`<section class="slab" aria-label=${appTitles.ripplez}>
      ${this.preview
        ? html`${previewPool()}${face}`
        : html`<pool-basin .settings=${this.live ?? this.settings} .watchPool=${this.watchPool}>${face}</pool-basin>`}
    </section>`
  }
}
customElements.define('ripplez-studio', RipplezStudio)
