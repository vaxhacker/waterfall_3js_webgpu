import { html, nothing } from 'lit'
import type { PoolFeed } from '../gpu/pool-monitor'
import { ripplezKeys } from '../sim/ripples'
import { controls, defaults, type Settings } from '../sim/settings'
import { sliderLabel } from './catalog'
import { SettingsPanel } from './fields'
import { ripplezMark } from './ripplez-mark'
import './maker-mark'
import './pool-basin'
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

/** Three models add up to the pool's surface: rings from impacts, long
 * swells, and the solver that turns waves back at the banks. */
export class RipplezStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    owner: { attribute: false },
    watchPool: { attribute: false },
    chosen: { state: true },
  }
  declare live?: Settings
  /** Stands for the scene on screen until another one loads. */
  declare owner?: object
  declare watchPool?: PoolFeed
  /** The setting on the patch strip: the last one touched or focused. */
  declare private chosen: Wave
  /** What each scene's switches go back to. */
  private readonly levels = new WeakMap<object, Partial<Pick<Settings, 'ripple' | 'swell'>>>()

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
      @focusin=${choose} @pointerup=${choose} @tune=${choose}>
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
        const owner = this.owner ?? this, levels = this.levels.get(owner)
        if (on) this.levels.set(owner, { ...levels, [key]: this.settings[key] })
        this.tune({ [key]: on ? 0 : levels?.[key] ?? defaults[key] })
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
