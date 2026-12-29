import { loadingChoice, loadingChoices, saveLoadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { checkField, percentInput } from '@waterfallsim/studio/ui/preference-fields'
import { selectField } from '@waterfallsim/sdk/controls/select'
import { html, LitElement, nothing } from 'lit'
import {
  type DeviceLimits,
  deviceProfiles,
  frameCaps,
  maxEdges,
  optionalPasses,
  renderScales,
  profileName,
  profileNames,
  unrestricted,
} from '@waterfallsim/studio/scene/device-budget'
import { cinematicShots } from '@waterfallsim/studio/scene/cinematic-shots'
import { sheetFrame } from '@waterfallsim/studio/ui/mode-samples'
import showcase from './samples/cinematic.webp'
import { cinematicDefaults, geology, standardGeometry, toggleCinematic, type Cinematic, type GeometryOptions } from '@waterfallsim/studio/scene/geometry-detail'
import { rayModes, type RayMode } from '@waterfallsim/studio/scene/water-rays'
import { frameTargets } from '@waterfallsim/studio/scene/performance'
import { detail } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import controls from './styles/performance-controls.css'
import style from './styles/device-limits.css'

const edgeLabels = {
  0: 'No cap',
  640: '360p',
  960: '540p',
  1280: '720p',
  1600: '900p',
  1920: '1080p',
  2560: '1440p',
  3840: '4K',
  7680: '8K',
}
const effects = { hdr: 'HDR', trace: 'Ray tracing', shadows: 'Shadows', ao: 'Ambient occlusion' }
const hints = {
  'Ultra light': '360p at up to 24 FPS. Draw fewer pixels on older computers.',
  'Detail 30': 'High detail and shadows at 30 FPS with 67% render scale.',
  Battery: 'Save power with Low detail, up to 540p and 24 FPS.',
  Laptop: 'Up to 720p and 30 FPS with shadows and Low detail.',
  Balanced: 'Up to 1080p, High detail, 60 FPS and SDR.',
  Unrestricted: 'Use the scene settings and remove all device caps.',
}
const formatRate = (n: number) => (n ? n + ' FPS' : 'Off')

/** The shell handles scene edits separately from device preferences. */
export class DeviceLimitsPanel extends LitElement {
  static override properties = {
    limits: { attribute: false },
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
    automatic: { type: Boolean },
    assessment: {},
    measured: { type: Number },
    software: { type: Boolean },
    actual: {},
    saved: { type: Boolean },
    temporary: { type: Boolean },
    locked: { type: Boolean },
  }
  static override styles = [...foundation, controls, style]
  declare limits: DeviceLimits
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
  declare actual?: string
  declare automatic: boolean
  declare assessment: string
  declare measured: number
  declare software: boolean
  declare saved: boolean
  declare temporary: boolean
  declare locked: boolean

  constructor() {
    super()
    this.limits = unrestricted
    this.saved = this.reflectionsSaved = true
    this.geometry = standardGeometry
    this.geometrySaved = true
    this.halfReflections = false
  }

  private apply(patch: Partial<DeviceLimits>) {
    if (!this.locked) emit(this, 'limits-change', { ...this.limits, ...patch })
  }
  private choice<K extends 'edge' | 'quality' | 'fps' | 'target' | 'renderScale'>(
    key: K,
    label: string,
    hint: string,
    values: readonly DeviceLimits[K][],
    format: (value: DeviceLimits[K]) => string,
  ) {
    return html`<label title=${hint}>${label}
      ${selectField({ label, hint },
        values.map(n => html`<option .value=${String(n)} .selected=${n === this.limits[key]}>${format(n)}</option>`),
        (_, index) => {
          const next = values[index]
          if (next !== undefined) this.apply({ [key]: next })
        })}
    </label>`
  }
  private autoFit() {
    if (!this.locked) emit(this, 'limits-change', null)
  }

  private chooseProfile(event: Event) {
    const input = event.currentTarget as HTMLSelectElement
    if (input.value === 'Auto fit') this.autoFit()
    else {
      const name = profileNames.find((id) => id === input.value)
      if (name) this.apply(deviceProfiles[name])
    }
  }

  private get policy() {
    if (this.locked) return 'Recording in progress'
    if (this.temporary) return 'Temporary · This tab'
    if (!this.saved) return 'This tab only'
    if (this.automatic) return this.assessment + (this.measured ? ' · ' + this.measured + ' FPS' : '')
    return 'Saved on this device'
  }

  private profile() {
    const current = this.automatic ? 'Auto fit' : profileName(this.limits)
    const hint =
      current === 'Auto fit'
        ? 'Adjusts to measured frame times. Editing a limit turns off Auto fit.'
        : current === 'Custom'
          ? 'Your limits apply to all scenes and tours on this device.'
          : hints[current]
    return html`<div class="profile">
      <div class="heading">
        <label for="profile">Performance profile</label>
        <small>${this.policy}</small>
      </div>
      <select id="profile" aria-label="Performance profile" aria-description=${hint}
        title=${hint} @change=${this.chooseProfile}>
        <option .selected=${current === 'Auto fit'}>Auto fit</option>
        ${profileNames.map((name) => html`<option title=${hints[name]} .selected=${name === current}>${name}</option>`)}
        <option disabled .selected=${current === 'Custom'}>Custom</option>
      </select>
      <div class="policy">
        ${
          this.automatic
            ? html`<button class="command" type="button" @click=${this.autoFit}
          title="Measure again from the opening quality.">Recheck</button>`
            : nothing
        }
        ${
          this.temporary || this.automatic
            ? html`<button class="command" type="button" @click=${() => this.apply(this.limits)}
          title="Stop adapting and save these limits for every scene on this device.">Keep these limits</button>`
            : html`<small>${hint}</small>`
        }
      </div>
    </div>`
  }

  private scaling() {
    const { renderScale, sharpness } = this.limits
    const native = renderScale === 100
    return html`<section class="scaling" aria-label="Image scaling">
      <div class="picture" aria-hidden="true" style=${'--size:' + renderScale + '%'}></div>
      ${this.choice(
        'renderScale',
        'Render scale',
        'Lower percentages draw fewer pixels, then rebuild the picture at the output size. Screenshots retain full detail.',
        renderScales,
        (value) => (value === 100 ? 'Native (100%)' : value + '%'),
      )}
      <label class="sharpness" title=${
        native
          ? 'Available below 100% render scale.'
          : 'Sharpen reconstructed edges. Reduce this if the spray looks grainy.'
      }>
        <span>Sharpness <b>${native ? 'Off' : sharpness + '%'}</b></span>
        ${percentInput('Reconstruction sharpness', sharpness, value => this.apply({ sharpness: value }), native)}
      </label>
      <div class="output">
        <span>${Math.round(renderScale ** 2 / 100)}% of output pixels</span>
        <span>${this.actual}</span>
      </div>
    </section>`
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
      <section class="limits" aria-label="Quality and frame rate">
        ${this.choice(
          'edge',
          'Resolution cap',
          'Limit the longest edge in pixels while keeping the window shape.',
          maxEdges,
          (n) => (n ? edgeLabels[n] + ' · ' + n : edgeLabels[n]),
        )}
        ${this.choice(
          'quality',
          'Quality cap',
          'Allow detail up to this level. Scenes can still use a lower setting.',
          detail,
          (s) => (s === 'Ultra' ? 'No cap' : s),
        )}
        ${this.choice(
          'fps',
          'Frame cap',
          'Limit new frames to save power. Actual speed depends on your display and the scene.',
          frameCaps,
          formatRate,
        )}
        ${this.choice(
          'target',
          'Target FPS',
          'Adapt Auto resolution and the second view in a blend to aim for this rate. The frame cap sets the maximum.',
          frameTargets.filter((hz) => !limits.fps || hz <= limits.fps),
          formatRate,
        )}
      </section>
      ${this.scaling()}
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
