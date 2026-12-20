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
  'Ultra light': 'For older computers. Rebuild a 360p picture at up to 24 FPS with sky and water effects on a small budget.',
  'Detail 30': 'Keep High water detail and shadows. Rebuild up to 1080p from a 67% render at up to 30 FPS.',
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

  protected override render() {
    const limits = this.limits
    const current = this.automatic ? 'Auto fit' : profileName(limits)
    const hint = current === 'Auto fit'
      ? 'Start sharp and adapt to measured frame times. Edit any limit to switch to manual control.'
      : current === 'Custom' ? 'Your limits apply across scenes, tours and A/B mixes.' : hints[current]
    return html`<fieldset ?disabled=${this.locked}>
      <legend>Device limits</legend>
      <span class="actual">${this.actual}</span>
      <div class="profile">
        <label title=${hint}>Performance profile
          <select aria-label="Performance profile" aria-description=${hint} @change=${this.chooseProfile}>
            <option .selected=${current === 'Auto fit'}>Auto fit</option>
            ${profileNames.map((name) => html`<option title=${hints[name]} .selected=${name === current}>${name}</option>`)}
            <option disabled .selected=${current === 'Custom'}>Custom</option>
          </select>
        </label>
        ${this.automatic ? html`<button type="button" @click=${this.autoFit}
          title="Measure again from the opening quality.">Recheck</button>` : nothing}
      </div>
      <div class="policy">
        <small>${this.policy}</small>
        ${this.temporary || this.automatic ? html`<button type="button" @click=${() => this.apply(limits)}
          title="Use these limits for every scene and tour on this device.">Keep these limits</button>` : nothing}
      </div>
      ${this.software ? html`<small class="software">Software rendering detected. Check browser hardware acceleration.</small>` : nothing}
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
    </fieldset>`
  }
}
customElements.define('device-limits', DeviceLimitsPanel)
