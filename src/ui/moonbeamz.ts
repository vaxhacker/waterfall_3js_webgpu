import { html, type PropertyValues } from 'lit'
import type { CameraRig } from '../sim/camera'
import { moonbeamKeys, moonbeamPrograms, moonEntry, type MoonbeamKey } from '../sim/moonlight'
import type { Parameter, Settings } from '../sim/settings'
import { LivePanel } from './live-panel'
import { revealSetting } from './reveal'
import type { Field } from './fields'
import './linked-readout'
import './moon-observatory'
import './preset-picker'
import styles from './styles/moonbeamz.css'

const watched = [
  ...moonbeamKeys, 'moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'moonType', 'worldSunHeight', 'ringTilt', 'orreryEnabled',
  'orreryPhaseLock', 'orreryMoonRadius', 'sky', 'haloRadius', 'haloWidth', 'dispersion', 'mist', 'spray', 'flow', 'ripple',
  'bowGain', 'bowWidth', 'lunarRadius', 'lunarPower', 'liquid',
] as const satisfies readonly (keyof Settings)[]

class MoonbeamzStudio extends LivePanel {
  static override properties = { ...super.properties, rig: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare rig?: CameraRig

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const previous = changes.get('live'), live = this.live
    if (!previous || !live || changes.size !== 1) return true
    if (!this.running && live.orreryEnabled) return true
    return watched.some(key => previous[key] !== live[key])
  }
  protected override idleReason(key: Parameter) { return moonEntry(key, this.shown)?.hint }
  private rails(rows: readonly (readonly [MoonbeamKey, string?])[]) { return rows.map(([key, label]) => this.field(key, label)) }

  /** Everything the picture depends on that another app owns. */
  private links(): readonly [Field, string, string][] {
    const s = this.shown, orbit = s.orreryEnabled
    return [
      orbit ? ['orreryMoonRadius', 'Moon size', s.orreryMoonRadius.toFixed(1) + '°'] : ['moon', 'Moon size', s.moon.toFixed(1) + '°'],
      orbit ? ['orreryMoonMean', 'Moon angle', s.orreryMoonMean.toFixed(1) + '°'] : ['moonPhase', 'Lunar phase', s.moonPhase.toFixed(0) + '°'],
      ['lunarRadius', 'Great Moon', s.lunarRadius ? 'On, with its own light' : 'Off'],
      ['sky', 'Sky lighting', s.sky],
      ['haloRadius', 'Ring angle', s.haloRadius.toFixed(1) + '°'],
      ['bowGain', 'Spray rainbow', s.bowGain.toFixed(2) + '×'],
      ['mist', 'Air mist', s.mist.toFixed(0) + '%'],
      ['spray', 'Waterfall spray', s.spray.toFixed(0) + '%'],
    ]
  }
  protected override render() {
    return html`<article>
      <header>
        <h2>Moonbeamz</h2>
        <p>Lunar optics</p>
        <preset-picker instant compact subject="Moonlight" .settings=${this.settings} .recipes=${moonbeamPrograms}
          hint="Shape the light of the moon. Its position, size and phase stay with Orrery."></preset-picker>
      </header>
      <moon-observatory .settings=${this.settings} .live=${this.live} .running=${this.running} .readTime=${this.readTime} .rig=${this.rig}
        @pick=${(e: CustomEvent<Field>) => { e.stopPropagation(); void revealSetting(this, e.detail) }}></moon-observatory>
      <div class="desk">
        <section aria-label="Light">
          <h3>Light</h3>
          <div class="pair">${this.field('moonLight', 'Moonlight', true)}${this.field('moonGlint', 'Silver glint', true)}</div>
          <div class="rails">${this.rails([['moonWarmth'], ['moonCorona'], ['moonRing'], ['bowMoon']])}</div>
        </section>
        <section aria-label="Beams">
          <h3>Beams</h3>
          <div class="pair">${this.field('moonShafts', 'Moon beams', true)}${this.field('moonBeamMist', 'Moonlit mist', true)}</div>
          <div class="rails">${this.rails([['moonBeamWidth'], ['moonBeamSoftness'], ['moonBeamReach', 'Reach'], ['moonBeamShade', 'Shadow depth']])}</div>
        </section>
        <section class="links" aria-label="Set in other apps">
          <h3>Set in other apps</h3>
          ${this.links().map(([field, label, value]) => html`<linked-readout .field=${field} .label=${label} .value=${value}></linked-readout>`)}
        </section>
      </div>
    </article>`
  }
}
customElements.define('moonbeamz-studio', MoonbeamzStudio)
