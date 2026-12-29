import { html, type PropertyValues } from 'lit'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { type DebrisMark, forwardFeed } from '@waterfallsim/studio/scene/debris'
import { debrisMaterials, debrisSettings } from '@waterfallsim/studio/scene/debris-design'
import { debrisPresets } from '@waterfallsim/studio/scene/debris-presets'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import '@waterfallsim/studio/ui/debris-map'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/maker-mark'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/debris.css'

const watched = [
  ...Object.keys(debrisSettings.defaults), 'debrisRate', 'seasonLength', 'riverEnabled', 'riverLinked', 'riverSpeed', 'riverWidth', 'riverDepth', 'boilAway', 'current', 'eddies', 'turbulence',
  'whirlSpeed', 'whirlRadius', 'whirlX', 'whirlZ', 'whirlDraw', 'whirlDepth', 'whirlFoam', 'whirlArms',
  'flow', 'space', 'hardFloor', 'freeze', 'viscosity', 'fluidity', 'gravity', 'depth', 'lip', 'fallSpread', 'fallDirection',
  'fallFlutter', 'breakup', 'foamCurl', 'impactWidth', 'reach', 'travel', 'wind',
] as (keyof Settings)[]

export class DebrisStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, scene: { attribute: false }, readTime: { attribute: false },
    readDebris: { attribute: false }, readTerrain: { attribute: false }, readTransit: { attribute: false },
  }
  declare live?: Settings
  declare scene?: object
  declare readTerrain?: () => Terrain | undefined
  declare readDebris?: () => DebrisMark[]
  declare readTime?: () => number
  declare readTransit?: () => CascadeTransit

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return watched.some(key => previous[key] !== live[key])
  }
  private stopped?: { scene?: object | undefined, rate: number }
  private toggleFeed() {
    const { debrisRate } = this.settings
    if (debrisRate) this.stopped = { scene: this.scene, rate: debrisRate }
    const previous = this.stopped && this.stopped.scene === this.scene ? this.stopped.rate : 30
    this.tune({ debrisRate: debrisRate ? 0 : previous })
  }
  private level(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, inPlace: true })
  }
  protected override render() {
    const s = this.settings, live = this.live ?? s
    const density = live.debrisKind === 'Mixed' ? 'Mixed densities' :
      Math.round(debrisMaterials[live.debrisKind].density * live.debrisDensity) + ' kg/m³'
    return html`<article aria-label="Floating debris">
      <div class="source">
        <header><h2>Debris</h2><maker-mark></maker-mark></header>
        <debris-map .settings=${s} .live=${live} .running=${this.running} .readTransit=${this.readTransit}
          .readTerrain=${this.readTerrain} .readTime=${this.readTime} .readDebris=${this.readDebris} .scene=${this.scene}></debris-map>
        <p>Drag A or B to place an outlet. Tan marks raised ground. Clearing keeps the feed running and leaves hand drops alone.</p>
        ${this.control('debrisOutlet')}
        ${this.level('debrisAX', 'A across')}${this.level('debrisAZ', 'A along')}
        ${this.level('debrisBX', 'B across')}${this.level('debrisBZ', 'B along')}
      </div>
      <div class="feed">
        <section>
          <h3>Release
            <button type="button" class="stop" @click=${this.toggleFeed}>
              ${s.debrisRate ? 'Stop feed' : 'Start feed'}</button>
          </h3>
          <div class="recipes" role="group" aria-label="Debris presets">
            ${debrisPresets.map(({ name, patch }) => html`<button type="button" aria-pressed=${matchesRecipe(s, patch)}
              @click=${() => this.tune({ ...patch })}>${name}</button>`)}
          </div>
          ${this.control('debrisKind')}${this.control('debrisCycle')}
          ${this.level('debrisRate', 'Base rate')}${this.level('debrisSize', 'Base size')}
          ${this.level('debrisSpread', 'Size variation')}${this.level('debrisLife', 'Lifetime')}
          <p>${live.freeze >= 99 ? 'Frozen water holds all releases.' :
            !forwardFeed(live) ? 'The feed needs forward flow.' :
            live.debrisCycle === 'Seasonal' ? `One year every ${live.seasonLength} s. Peaks in spring and autumn.` :
            live.debrisCycle === 'Storm surge' ? 'A surge passes every 20 seconds.' :
            'A steady stream in simulation time.'}</p>
        </section>
        <section>
          <h3>Material <output aria-live="off">${density}</output></h3>
          ${this.level('debrisDensity', 'Density')}${this.level('debrisLift', 'Buoyancy')}${this.level('debrisDrag', 'Drag')}
          ${this.level('debrisBounce', 'Rebound')}${this.level('debrisCatch', 'Bank retention')}
        </section>
      </div>
    </article>`
  }
}
customElements.define('debris-studio', DebrisStudio)
