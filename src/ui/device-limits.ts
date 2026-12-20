import { html, LitElement, nothing } from 'lit'
import {
  type DeviceLimits,
  deviceProfiles,
  frameCaps,
  maxEdges,
  optionalPasses,
  renderScales,
  sameLimits,
  unrestricted,
} from '../sim/device-budget'
import { frameTargets } from '../sim/performance'
import { detail } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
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
  Battery: 'Up to 540p, Low detail, 24 FPS. Turns off shadows, HDR, ray tracing and ambient occlusion.',
  Laptop: 'Up to 720p, Low detail, 30 FPS. Keeps shadows and skips three expensive effects.',
  Balanced: 'Up to 1080p, High detail, 60 FPS and SDR.',
  Unrestricted: 'Use the scene settings and remove all device caps.',
}
const formatRate = (n: number) => (n ? n + ' FPS' : 'Off')

/** Device preferences deliberately have no access to the serialized scene. */
export class DeviceLimitsPanel extends LitElement {
  static override properties = {
    limits: { attribute: false },
    automatic: { type: Boolean },
    assessment: {},
    measured: { type: Number },
    software: { type: Boolean },
    actual: {},
    saved: { type: Boolean },
    temporary: { type: Boolean },
    locked: { type: Boolean },
  }
  static override styles = [...foundation, style]
  declare limits: DeviceLimits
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
    this.saved = true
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
      <select aria-label=${label} aria-description=${hint} @change=${(e: Event) => {
        const next = values[(e.currentTarget as HTMLSelectElement).selectedIndex]
        if (next !== undefined) this.apply({ [key]: next })
      }}>
        ${values.map((n) => html`<option .value=${String(n)} .selected=${n === this.limits[key]}>${format(n)}</option>`)}
      </select>
    </label>`
  }
  protected override render() {
    const limits = this.limits
    return html`<fieldset ?disabled=${this.locked}>
      <legend>Device limits</legend>
      <span class="actual">${this.actual}</span>
      <div class="automatic">
        <button type="button" aria-pressed=${this.automatic}
          title="Use measured frame times to fit the picture to this device. Respects the scene’s lower settings. Choose a profile or edit any limit for manual control."
          @click=${() => {
            if (!this.locked) emit(this, 'limits-change', null)
          }}>
          ${this.automatic ? 'Recheck' : 'Auto fit'}
        </button>
        <span>
          ${
            this.automatic
              ? html`<b>Auto fit</b> · ${this.assessment}${this.measured ? ' · ' + this.measured + ' FPS' : ''}
            <small>${this.software ? 'Software rendering detected. Try enabling hardware acceleration.' : 'Adapts to frame time during playback. Change any limit to switch to manual.'}</small>`
              : html`<small>Choose Auto fit to adjust picture quality and resolution during playback.</small>`
          }
        </span>
      </div>
      <div class="profiles">
        ${(Object.keys(deviceProfiles) as (keyof typeof deviceProfiles)[]).map(
          (name) => html`<button
          type="button" title=${hints[name]} aria-description=${hints[name]}
          aria-pressed=${!this.automatic && sameLimits(limits, deviceProfiles[name])}
          @click=${() => this.apply(deviceProfiles[name])}
        >${name}</button>`,
        )}
      </div>
      <div class="choices">
        ${this.choice('edge', 'Resolution cap', 'Limit the longest edge in pixels. The image always fits the shape of your window.', maxEdges, (n) => (n ? edgeLabels[n] + ' · ' + n : edgeLabels[n]))}
        ${this.choice('quality', 'Quality cap', 'Keep lower scene settings. Higher settings are limited to this detail level.', detail, (s) => (s === 'Ultra' ? 'No cap' : s))}
        ${this.choice('fps', 'Frame cap', 'Limit new frames to save power. Actual speed depends on the display and the scene.', frameCaps, formatRate)}
        ${this.choice(
          'target',
          'Quality lock',
          'Aim for this frame rate by adapting Auto resolution and the second view in a morph. The frame cap always wins.',
          frameTargets.filter((hz) => !limits.fps || hz <= limits.fps),
          formatRate,
        )}
        ${this.choice(
          'renderScale',
          'Render scale',
          'Draw the world at a lower resolution and rebuild edges at the output size. Native skips this pass. Screenshots keep their full detail.',
          renderScales,
          (value) => (value === 100 ? 'Native' : `${value}% · ${Math.round(value ** 2 / 100)}% pixels`),
        )}
        <label title="Add local contrast after reconstruction. Reduce it if the spray looks grainy.">
          <span>Sharpness ${limits.renderScale === 100 ? '' : limits.sharpness + '%'}</span>
          <input aria-label="Reconstruction sharpness" type="range" min="0" max="100" step="1"
            .value=${String(limits.sharpness)} ?disabled=${limits.renderScale === 100}
            @input=${(e: Event) => this.apply({ sharpness: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        </label>
      </div>
      <details>
        <summary>Allowed effects</summary>
        <div class="choices">
          ${optionalPasses.map((key) => html`<label><input type="checkbox" .checked=${limits[key]} @change=${(e: Event) => this.apply({ [key]: (e.currentTarget as HTMLInputElement).checked })}/>${effects[key]}</label>`)}
        </div>
      </details>
      <small>${this.locked ? 'Finish recording to change limits.' : this.temporary ? 'Temporary light start. Choose a profile to save it.' : !this.saved ? 'Storage unavailable. Changes apply to this tab.' : this.automatic ? 'Only the starting quality is remembered here. Photo can use a separate size.' : 'Saved in this browser across all scenes and tours. Photo can use a separate size.'}</small>
      ${(this.temporary || this.automatic) && !this.locked ? html`<button class="save" @click=${() => this.apply(limits)}>Keep these limits</button>` : nothing}
    </fieldset>`
  }
}
customElements.define('device-limits', DeviceLimitsPanel)
