import { loadingChoice, loadingChoices, saveLoadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { checkField, percentInput } from '@waterfallsim/studio/ui/preference-fields'
import { selectField } from '@waterfallsim/sdk/controls/select'
import { html, nothing } from 'lit'
import { optionalPasses } from '@waterfallsim/studio/scene/device-budget'
import { PerformanceSettings } from '@waterfallsim/studio/ui/performance-settings'
import { cinematicShots } from '@waterfallsim/studio/scene/cinematic-shots'
import { sheetFrame } from '@waterfallsim/studio/ui/mode-samples'
import showcase from './samples/cinematic.webp'
import { cinematicDefaults, geology, standardGeometry, toggleCinematic, type Cinematic, type GeometryOptions } from '@waterfallsim/studio/scene/geometry-detail'
import { rayModes, type RayMode } from '@waterfallsim/studio/scene/water-rays'
import { emit } from '@waterfallsim/studio/ui/events'

const effects = { hdr: 'HDR', trace: 'Ray tracing', shadows: 'Shadows', ao: 'Ambient occlusion' }

/** The shell handles scene edits separately from device preferences. */
export class DeviceLimitsPanel extends PerformanceSettings {
  static override properties = {
    ...PerformanceSettings.properties,
    geometry: { attribute: false },
    geometrySaved: { attribute: false },
    surfaceStatus: {},
    sheetSize: { type: Number },
    liveQuality: {},
    lightAvailable: { type: Boolean },
    reduced: { type: Boolean },
    dense: { type: Boolean },
    rayMode: { attribute: false },
    rayLevel: { attribute: false },
    rayScale: { attribute: false },
    rayTarget: { attribute: false },
    raysSaved: { attribute: false },
    halfReflections: { attribute: false },
    reflectionsSaved: { attribute: false },
  }
  declare geometry: GeometryOptions
  declare geometrySaved: boolean
  declare surfaceStatus?: string
  declare sheetSize?: number
  declare liveQuality?: string
  declare lightAvailable: boolean
  declare reduced: boolean
  declare dense: boolean
  declare rayMode: RayMode
  declare rayLevel: number
  declare rayScale: number
  declare rayTarget: number
  declare raysSaved: boolean
  declare halfReflections: boolean
  declare reflectionsSaved: boolean
  constructor() {
    super()
    this.reflectionsSaved = true
    this.geometry = standardGeometry
    this.geometrySaved = true
    this.halfReflections = false
  }

  focusCinematic() {
    const toggle = this.renderRoot.querySelector<HTMLInputElement>('#cinematic')
    toggle?.focus({ preventScroll: true })
    toggle?.scrollIntoView({ block: 'center' })
  }

  private get waterfallStatus() {
    if (!this.geometry.cinematic?.denseWater) return ''
    if (this.liveQuality !== 'Ultra') return 'Dense waterfall needs Ultra.'
    return this.dense ? 'Dense waterfall active.' : 'Dense waterfall paused.'
  }

  // A picture choice, not a limit. Profiles and Auto fit leave it alone.
  private geometryControls() {
    const value = this.geometry
    const change = (patch: Partial<GeometryOptions>) => {
      if (!this.locked) emit(this, 'geometry-change', { ...value, ...patch })
    }
    const cinema = value.cinematic
    const tune = (patch: Partial<Cinematic>) => change({ cinematic: { ...cinematicDefaults, ...cinema, ...patch } })
    const slider = (key: 'detail' | 'micro' | 'displacement' | 'vegetation' | 'light', label: string, hint: string) => {
      const amount = key === 'detail' || key === 'micro' ? value[key] : cinema![key]
      return html`
      <label class="sharpness" title=${key === 'light' ? nothing : hint}>
        <span>${label}<b>${amount}%</b></span>
        ${percentInput(label, amount, next => {
          if (key === 'detail' || key === 'micro') change({ [key]: next })
          else tune({ [key]: next })
        }, !value.enabled, hint)}
      </label>`
    }
    return html`<section aria-label="Geometry">
      <div class="effects">
        ${checkField('Virtualized Geometry', value.enabled, enabled => change({
          enabled, ...value.autoEnabled && { autoEnabled: undefined },
        }))}
        ${checkField('Adaptive Performance', value.adaptive, adaptive => change({ adaptive }), !value.enabled,
          'Ease detail when frames fall behind the target, then recover gradually.')}
      </div>
      <div class="geometry">
        ${slider('detail', 'Geometry Detail', 'How far from the camera to keep finer plant and rock meshes.')}
        ${slider('micro', 'Micro Detail', 'Fine leaf surfaces, spray highlights, mushroom gills and moss strands.')}
      </div>
      <div class="effects">
        <label title="Add close-up meshes, rock scans and a denser Ultra waterfall. Enables Virtualized Geometry."><input id="cinematic" type="checkbox" .checked=${!!cinema && value.enabled}
          @change=${(e: Event) => emit(this, 'geometry-change', toggleCinematic(value, (e.currentTarget as HTMLInputElement).checked))}>Cinematic</label>
        ${cinema && value.enabled ? html`<label><input type="checkbox" aria-label="Dense waterfall" aria-description="Requires Ultra quality" .checked=${cinema.denseWater}
          @change=${(e: Event) => tune({ denseWater: (e.currentTarget as HTMLInputElement).checked })}>
          Dense waterfall · Ultra</label>` : nothing}
      </div>
      ${cinema && value.enabled ? html`
        <div class="geometry">
          <label>Rock surface
            <select @change=${(e: Event) => tune({ surface: geology[(e.currentTarget as HTMLSelectElement).selectedIndex]! })}>
              ${geology.map(name => html`<option .selected=${name === cinema.surface}>${name}</option>`)}
            </select>
          </label>
          <label>Rock texture
            <select ?disabled=${cinema.surface === 'Original'}
              @change=${(e: Event) => tune({ resolution: (e.currentTarget as HTMLSelectElement).selectedIndex ? 4096 : 2048 })}>
              <option .selected=${cinema.resolution === 2048}>2K · 21 MiB</option>
              <option .selected=${cinema.resolution === 4096}>4K · 85 MiB</option>
            </select>
          </label>
          ${slider('displacement', 'Displacement', 'Change the relief of bank and boulder silhouettes.')}
          ${slider('vegetation', 'Plant mesh detail', 'Increase the triangle budget for nearby plants.')}
          ${slider('light', 'Light detail', 'Shape contact shadows, wet stone, leaves, water, mist and highlights in both photorealistic looks.')}
        </div>
        <div class="cinema">
          <small role="status">
            ${this.surfaceStatus || (cinema.surface === 'Original' ? 'Original rock.' : '')}
            ${this.sheetSize ? `Sheet ${this.sheetSize} × ${this.sheetSize} · ${this.liveQuality}.` : ''}
            ${this.reduced ? 'Adaptive detail reduced.' : ''}
            ${this.waterfallStatus}
            ${this.lightAvailable || !cinema.light ? '' : 'Light detail needs a photorealistic look and the Physical view.'}
          </small>
          <div class="actions">
            <button class="command" @click=${() => emit(this, 'compare-detail', undefined)}>Compare</button>
            ${this.lightAvailable && cinema.light > 0 ? html`
              <button class="command" @click=${() => emit(this, 'compare-light', undefined)}>Compare light</button>
            ` : nothing}
            ${cinema.denseWater && this.liveQuality !== 'Ultra' ? html`
              <button class="command" @click=${() => emit(this, 'use-ultra', undefined)}>Use Ultra</button>
              ${this.limits.quality !== 'Ultra' ? html`<small>Raises the device quality cap${this.automatic ? ' and ends Auto fit' : ''}.</small>` : nothing}
            ` : nothing}
          </div>
        </div>
      ` : nothing}
      <small>${cinema && value.enabled ? '' : 'Refine nearby plants and rocks as you move closer. '}${this.geometrySaved ? 'Applies to all scenes on this device.' : 'This tab only.'}</small>
    </section>`
  }

  private rays() {
    const status = !this.limits.trace ? 'Disabled under Allowed effects.'
      : this.rayLevel < 0 ? 'Ray-traced refraction is off in this scene.'
      : this.rayMode === 'Auto' ? `Aiming for ${this.rayTarget} FPS · ${['Off', 'Economy', 'High', 'Ultra'][this.rayLevel]}${this.rayScale < 1 ? ` · Mirror ${Math.round(this.rayScale * 100)}%` : ''}`
      : this.rayMode === 'Off' ? 'Use standard water shading.'
      : this.rayMode === 'Ultra' ? 'Off-camera reflections and indirect light.' : 'Stabilize reflections and trace refraction.'
    return html`<section class="reflections" aria-label="Live water optics">
      <label>Water ray tracing
        <select aria-label="Water ray tracing" aria-describedby="ray-status" @change=${(e: Event) => {
          if (!this.locked) emit(this, 'water-rays', (e.currentTarget as HTMLSelectElement).value)
        }}>
          ${rayModes.map((mode) => html`<option .selected=${this.rayMode === mode}>${mode}</option>`)}
        </select>
      </label>
      <small id="ray-status">${status}${this.raysSaved ? '' : ' This tab only.'}</small>
    </section>`
  }
  private loading() {
    const selected = loadingChoice()
    return html`<section class="reflections" aria-label="Scene loading">
      <label>While loading
        ${selectField({ label: 'While loading', hint: 'Choose what to show while a new scene is being prepared.' },
          loadingChoices.map(name => html`<option .selected=${selected === name}>${name}</option>`),
          (_, i) => {
            const choice = loadingChoices[i]
            if (!this.locked && choice) {
              saveLoadingChoice(choice)
              this.requestUpdate()
            }
          })}
      </label>
      <small>Auto shows a moving preview during longer waits. Light uses fewer pixels. Full only waits for the finished scene.</small>
    </section>`
  }
  private reflections() {
    const hint = 'Choose how sharply Ultra draws the pool reflection. Photos, screenshots and scored tests always use full size.'
    return html`<section class="reflections" aria-label="Pool reflections">
      <label title=${hint}>Ultra pool reflections
        <select aria-label="Ultra pool reflections" aria-describedby="reflections-note" @change=${(e: Event) => {
          if (!this.locked) emit(this, 'half-reflections', (e.currentTarget as HTMLSelectElement).selectedIndex === 1)
        }}>
          <option .selected=${!this.halfReflections}>Full size</option>
          <option .selected=${this.halfReflections}>Half size (faster)</option>
        </select>
      </label>
      <small id="reflections-note">Half is faster, but softens fine detail such as reflected grass.${
        this.reflectionsSaved ? '' : ' This tab only.'
      }</small>
    </section>`
  }

  protected override render() {
    const limits = this.limits
    return html`<fieldset ?disabled=${this.locked} aria-label="Device limits">
      ${this.profile()}
      ${this.loading()}
      ${this.qualityLimits()}
      ${this.scaling(true)}
      <div class="detail">
        ${this.geometryControls()}
        ${this.rays()}
        ${this.reflections()}
      </div>
      ${this.geometry.enabled && this.geometry.cinematic ? html`
        <section class="showcase" aria-labelledby="showcase">
          <h3 id="showcase">Cinematic views</h3>
          <small>Choose a picture to load its scene and camera.</small>
          <div class="shots">
            ${cinematicShots.map((shot, i) => html`
              <button class="command" aria-description=${`Load ${shot.scene}`}
                @click=${() => emit(this, 'cinematic-shot', shot)}>
                <span aria-hidden="true" style=${sheetFrame(showcase, i, cinematicShots.length)}></span>
                ${shot.name}
              </button>
            `)}
          </div>
        </section>
      ` : nothing}
      <section aria-labelledby="effects">
        <h3 id="effects">Allowed effects</h3>
        <div class="effects">
          ${optionalPasses.map(key => checkField(effects[key], limits[key], checked => this.apply({ [key]: checked })))}
        </div>
      </section>
      ${this.software ? html`<small>Software rendering detected. Check browser hardware acceleration.</small>` : nothing}
    </fieldset>`
  }
}
customElements.define('device-limits', DeviceLimitsPanel)
