import { html, nothing } from 'lit'
import type { PoolFeed } from '../gpu/pool-monitor'
import { ripplezKeys } from '../sim/ripples'
import { controls, defaults, type Settings } from '../sim/settings'
import { sliderLabel } from './catalog'
import { SettingsPanel } from './fields'
import type { Recipe } from './preset-picker'
import { ripplezMark } from './ripplez-mark'
import './maker-mark'
import './pool-basin'
import './preset-picker'
import styles from './styles/ripplez.css'

type Wave = (typeof ripplezKeys)[number]
type Dial = readonly [key: Wave, name: string]
const main: readonly Dial[] = [['rippleSize', 'Height'], ['rippleBands', 'Spacing'], ['rippleRate', 'Speed'], ['rippleDecay', 'Lifetime']]
const detail: readonly Dial[] = [
  ['rippleSharp', 'Sharpness'], ['rippleSkew', 'Stretch'], ['rippleTwist', 'Twist'], ['rippleEcho', 'Second set'],
  ['rippleDrift', 'Drift'], ['rippleFoam', 'Foam'], ['rippleGlint', 'Glint'], ['rippleScatter', 'Breakup'],
]
const swell: readonly Dial[] = [['waveK', 'Wave number'], ['harmonic', 'Harmonics'], ['phase', 'Phase']]
const pool: readonly Dial[] = [['travel', 'Travel'], ['damping', 'Damping'], ['chop', 'Chop']]

/** Every preset sets all of RiPPLEZ, so none depends on the one before. */
const stock = Object.fromEntries(ripplezKeys.map((key) => [key, defaults[key]])) as Pick<Settings, Wave>
const recipe = (name: string, description: string, patch: Partial<Pick<Settings, Wave>>): Recipe =>
  ({ name, description, patch: { ...stock, ...patch } })
export const ripplezPresets: readonly Recipe[] = [
  recipe('Stock', 'Every wave setting back to its default.', {}),
  recipe('Slow vinyl', 'Tight, long-lived grooves over still water.',
    { rippleBands: 0.6, rippleRate: 0.45, rippleDecay: 2.6, rippleSharp: 0.5, swell: 0.1, harmonic: 0.2, travel: 0.6 }),
  recipe('Fat drops', 'A few tall, wide rings.', { ripple: 120, rippleSize: 2.2, rippleBands: 2, rippleSharp: 0.6, rippleDecay: 1.6, swell: 0.3 }),
  recipe('Scratch', 'Fast twisted rings with a second set.',
    { rippleRate: 2, rippleTwist: 0.8, rippleEcho: 0.7, rippleDecay: 1.5, rippleGlint: 1, swell: 0.6 }),
  recipe('Night bus', 'Long rolling swell with rings pulled downstream.',
    { ripple: 110, swell: 2.2, waveK: 1.4, harmonic: 0.3, rippleDrift: 0.7, rippleSkew: 1.6, chop: 0.4 }),
  recipe('Flat calm', 'No swell, and rings that die at once.', { swell: 0, rippleDecay: 0.4, rippleSize: 0.6, damping: 3, chop: 0 }),
]

/** Three models add up to the pool's surface: rings from impacts, long
 * swells, and the solver that turns waves back at the banks. */
export class RipplezStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    watchPool: { attribute: false },
    chosen: { state: true },
  }
  declare live?: Settings
  declare watchPool?: PoolFeed
  /** The setting on the patch strip: the last one touched or focused. */
  declare private chosen: Wave
  private readonly levels: { ripple: number; swell: number } = { ripple: defaults.ripple, swell: defaults.swell }

  constructor() {
    super()
    this.chosen = 'rippleSize'
  }
  /** The strip under the puddle holds the routes and the pin of one control
   * at a time, so a dial needs only its name, its knob and its value. */
  private one([key, name]: Dial, kind: 'big' | 'small' | 'fader') {
    const { routes, rippleFoam, rippleGlint, swell } = this.settings, routed = !!routes[key]
    // These act on another setting, so say so while that one is at zero.
    const idle = key === 'rippleScatter' ? !rippleFoam && !rippleGlint && 'Turn up Foam or Glint first.'
      : (key === 'waveK' || key === 'harmonic' || key === 'phase') && !swell && 'Turn the swell on first.'
    const choose = () => { this.chosen = key }
    return html`<div class=${kind} ?data-chosen=${key === this.chosen} ?data-idle=${!!idle} title=${idle || nothing}
      @focusin=${choose} @pointerdown=${choose}>
      <flow-slider .param=${key} .label=${name} .rotary=${kind !== 'fader'} .compact=${true} .direct=${true} .mask=${0}
        .value=${this.settings[key]}></flow-slider>
      ${routed ? html`<i class="lamp" title="Mapped"></i>` : nothing}
    </div>`
  }
  /** Cuts a kind of wave to zero and brings back the level it had. */
  private cut(key: 'ripple' | 'swell') {
    const on = this.settings[key] > 0, name = sliderLabel(key)
    return html`<button type="button" class="cut" role="switch" aria-checked=${on} aria-label=${name}
      data-tip=${on ? `Set ${name} to 0.` : `Bring ${name} back.`}
      @click=${() => {
        this.chosen = key
        if (on) this.levels[key] = this.settings[key]
        this.tune({ [key]: on ? 0 : this.levels[key] })
      }}><span></span>${on ? 'On' : 'Off'}</button>`
  }
  private strip(key: Wave) {
    const name = sliderLabel(key)
    return html`<div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`}>
      <strong>${name}</strong>${this.routing(key, name)}</div>`
  }
  protected override render() {
    const dials = (list: readonly Dial[], kind: 'big' | 'small') => list.map((dial) => this.one(dial, kind))
    return html`<section class="slab" aria-label="RiPPLEZ">
      <pool-basin .settings=${this.live ?? this.settings} .watchPool=${this.watchPool}>
        <h1 slot="mark">${ripplezMark}</h1>
        <preset-picker class="recess" compact instant .subject=${'Wave'} .recipes=${ripplezPresets} .settings=${this.settings}></preset-picker>
        <div class="panel">
          <maker-mark></maker-mark>
          ${this.strip(this.chosen)}
          <div class="modules">
            <section class="rings" aria-label="Rings">
              <h2>Rings</h2>
              <div class="mains">${dials(main, 'big')}</div>
              <div class="details">${dials(detail, 'small')}</div>
            </section>
            <section aria-label="Swell">
              <h2>Swell</h2>${this.cut('swell')}
              ${this.one(['swell', 'Height'], 'fader')}
              <div class="trio">${dials(swell, 'small')}</div>
            </section>
            <section aria-label="Pool waves">
              <h2>Pool waves</h2>${this.cut('ripple')}
              ${this.one(['ripple', controls.ripple[0]], 'fader')}
              <div class="trio">${dials(pool, 'small')}</div>
            </section>
          </div>
        </div>
      </pool-basin>
    </section>`
  }
}
customElements.define('ripplez-studio', RipplezStudio)
