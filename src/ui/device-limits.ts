import { html, LitElement, nothing } from 'lit'
import {
  type DeviceLimits,
  deviceProfiles,
  frameCaps,
  maxEdges,
  optionalPasses,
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
    actual: {},
    saved: { type: Boolean },
    temporary: { type: Boolean },
    locked: { type: Boolean },
  }
  static override styles = [...foundation, style]
  declare limits: DeviceLimits
  declare actual?: string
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
  private choice<K extends 'edge' | 'quality' | 'fps' | 'target'>(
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
      <div class="profiles">
        ${(Object.keys(deviceProfiles) as (keyof typeof deviceProfiles)[]).map(
          (name) => html`<button
          type="button" title=${hints[name]} aria-description=${hints[name]}
          aria-pressed=${sameLimits(limits, deviceProfiles[name])}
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
      </div>
      <details>
        <summary>Allowed effects</summary>
        <div class="choices">
          ${optionalPasses.map((key) => html`<label><input type="checkbox" .checked=${limits[key]} @change=${(e: Event) => this.apply({ [key]: (e.currentTarget as HTMLInputElement).checked })}/>${effects[key]}</label>`)}
        </div>
      </details>
      <small>${this.locked ? 'Finish recording to change limits.' : this.temporary ? 'Temporary light start. Choose a profile to save it.' : !this.saved ? 'Storage unavailable. Changes apply to this tab.' : 'Saved in this browser across all scenes and tours. Exports use these limits.'}</small>
      ${this.temporary && !this.locked ? html`<button class="save" @click=${() => this.apply(limits)}>Keep these limits</button>` : nothing}
    </fieldset>`
  }
}
customElements.define('device-limits', DeviceLimitsPanel)
