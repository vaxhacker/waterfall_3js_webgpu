import { percentInput } from '@waterfallsim/studio/ui/preference-fields'
import { selectField } from '@waterfallsim/sdk/controls/select'
import { html, LitElement, nothing } from 'lit'
import {
  type DeviceLimits,
  deviceProfiles,
  frameCaps,
  maxEdges,
  renderScales,
  profileName,
  profileNames,
  unrestricted,
} from '@waterfallsim/studio/scene/display'
import { frameTargets } from '@waterfallsim/studio/scene/performance'
import { detail } from '@waterfallsim/studio/scene/setting-options'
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
const hints = {
  'Ultra light': '360p at up to 24 FPS. Draw fewer pixels on older computers.',
  'Detail 30': 'High detail at 30 FPS with 67% render scale.',
  Battery: 'Save power with Low detail, up to 540p and 24 FPS.',
  Laptop: 'Up to 720p and 30 FPS with Low detail.',
  Balanced: 'Up to 1080p, High detail and 60 FPS.',
  Unrestricted: 'Remove all device caps.',
}
const formatRate = (n: number) => (n ? n + ' FPS' : 'Off')

export class PerformanceSettings extends LitElement {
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
  static override styles = [...foundation, controls, style]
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

  protected apply(patch: Partial<DeviceLimits>) {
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
    if (this.automatic) return this.assessment + (this.measured ? ' · ' + this.measured + ' FPS' : '')
    if (!this.saved) return 'This tab only'
    return 'Saved on this device'
  }

  protected profile() {
    const current = this.automatic ? 'Auto fit' : profileName(this.limits)
    const hint =
      current === 'Auto fit'
        ? 'Adjusts to measured frame times. Editing a limit turns off Auto fit.'
        : current === 'Custom'
          ? 'These limits apply across the app on this device.'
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

  protected scaling(reconstruction = false) {
    const { renderScale, sharpness } = this.limits
    const native = renderScale === 100
    return html`<section class="scaling" aria-label="Image scaling">
      <div class="picture" aria-hidden="true" style=${'--size:' + renderScale + '%'}></div>
      ${this.choice(
        'renderScale',
        'Render scale',
        'Lower percentages draw fewer pixels and scale the picture to fit the display.',
        renderScales,
        (value) => (value === 100 ? 'Native (100%)' : value + '%'),
      )}
      ${reconstruction ? html`<label class="sharpness" title=${
        native
          ? 'Available below 100% render scale.'
          : 'Sharpen reconstructed edges. Reduce this if the spray looks grainy.'
      }>
        <span>Sharpness <b>${native ? 'Off' : sharpness + '%'}</b></span>
        ${percentInput('Reconstruction sharpness', sharpness, value => this.apply({ sharpness: value }), native)}
      </label>` : nothing}
      <div class="output">
        <span>${Math.round(renderScale ** 2 / 100)}% of output pixels</span>
        <span>${this.actual}</span>
      </div>
    </section>`
  }

  protected qualityLimits() {
    const limits = this.limits
    return html`<section class="limits" aria-label="Quality and frame rate">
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
          'Adapt Auto resolution to aim for this rate. The frame cap sets the maximum.',
          frameTargets.filter((hz) => !limits.fps || hz <= limits.fps),
          formatRate,
        )}
      </section>`
  }

  protected override render() {
    return html`<fieldset ?disabled=${this.locked} aria-label="Device limits">
      ${this.profile()}
      ${this.qualityLimits()}
      ${this.scaling()}
      <div class="detail"><slot></slot></div>
    </fieldset>`
  }
}
customElements.define('performance-settings', PerformanceSettings)
