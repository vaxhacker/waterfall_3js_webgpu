import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, type PropertyValues } from 'lit'
import { skyboxEntry, sunoKeys } from '@waterfallsim/studio/scene/skybox-programs'
import { skies, type Parameter } from '@waterfallsim/studio/scene/settings'
import { LivePanel } from '@waterfallsim/studio/ui/live-panel'
import { orreryKeys } from '@waterfallsim/studio/ui/sky-bodies'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/suno-sky'
import '@waterfallsim/studio/ui/suno-mark'
import styles from './styles/suno.css'

// Orrery owns manual placement, companion suns and the eclipse geometry.
const skyFields = [...sunoKeys, ...orreryKeys]

class SunoStudio extends LivePanel {
  static override styles = [...super.styles, styles]

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const previous = changes.get('live'), live = this.live
    if (!previous || !live || changes.size !== 1) return true
    // A manual step can advance the sky while its playback timer is stopped.
    if (!this.running && live.orreryEnabled && live.orreryRate) return true
    return skyFields.some(key => previous[key] !== live[key])
  }

  protected override idleReason(key: Parameter) { return skyboxEntry(key, this.shown)?.hint }

  protected override render() {
    const s = this.shown
    return html`<article>
      <header>
        <h2 aria-label=${appTitles.suno}><suno-mark faceplate></suno-mark></h2>
        <preset-picker instant compact subject="Sunlight" .settings=${this.settings} .bank=${appBanks.suno}
          hint="Set the sky lighting, intensity and corona. Position and size stay with Orrery."></preset-picker>
        <preset-picker instant compact subject="Ice" .settings=${this.settings} .bank=${extraBanks.suno[0]}
          hint="Shape the halo rings, sundogs and pillars formed by ice crystals in the air."></preset-picker>
      </header>
      <div class="desk">
        <section class="light" aria-label="Sunlight">
          <h3>Sunlight</h3>
          <div class="pair">
            ${this.field('sunlight', 'Sunlight', true)}
            ${this.field('sunHalo', 'Sun halo', true)}
          </div>
          ${this.field('shafts', 'Sunbeams')}
          ${this.field('sunColumns')}
          ${this.field('ambient')}
          ${this.field('starlight')}
          ${this.control('shadows')}
          ${this.field('penumbra', 'Softness')}
          ${this.field('shadowFloor', 'Shadow lift')}
        </section>
        <main>
          <suno-sky .settings=${s} .running=${this.running} .readTime=${this.readTime}></suno-sky>
          ${this.select('Lighting', 'sky', skies, true)}
          <div class="shade">
            ${this.field('sunRelief')}
            ${this.field('bankLightmap')}
            ${this.field('contactShade')}
          </div>
        </main>
        <section class="ice" aria-label="Ice crystals">
          <h3>Ice crystals</h3>
          <div class="pair">
            ${this.field('halo', 'Ice halo', true)}
            ${this.field('sundogs', 'Sundogs', true)}
          </div>
          ${this.field('haloRadius')}
          ${this.field('haloWidth')}
          ${this.field('dispersion')}
          ${this.field('parhelion')}
          ${this.field('outerArc')}
          ${this.field('pillar')}
        </section>
      </div>
    </article>`
  }
}
customElements.define('suno-studio', SunoStudio)
