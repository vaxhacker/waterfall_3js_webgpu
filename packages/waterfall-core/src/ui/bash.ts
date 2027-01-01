import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { digitalBadge } from '@waterfallsim/studio/ui/video-badges'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { bashPrograms } from '@waterfallsim/studio/scene/bash-programs'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { sendKey } from '@waterfallsim/studio/scene/zone-effects'
import { zones } from '@waterfallsim/studio/scene/zones'
import { wordmark } from '@waterfallsim/studio/ui/bash-art'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { materialSends } from '@waterfallsim/studio/ui/zone-sends'
import '@waterfallsim/studio/ui/bash-controls'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/settings-details'
import styles from './styles/bash.css'

type Banks = readonly (readonly [string, Parameter, Parameter])[]
const banks: Banks = [
  ['Timing', 'scramble', 'bashJitter'],
  ['Scan lines', 'bashHeight', 'bashTrail'],
  ['Blocks', 'blockLoss', 'bashWidth'],
  ['Converter', 'bashBits', 'bashFlip'],
] as const
const memoryBanks: Banks = [
  ['Memory', 'bashBus', 'bashSort'],
  ['Logic', 'bashPlane', 'bashDither'],
  ['Motion', 'bashHold', 'bashMosh'],
  ['Clock', 'scramble', 'bashWidth'],
] as const
const powerHint = 'Switch distortion on or off. PHiLTER stays independent. Bash seed still sets VHS jitter.'
const hitHint = 'Choose another Bash seed and raise data corruption to at least 0.70. Power stays as set. Bash seed also sets VHS jitter.'
const presetHint = 'Set the joystick, T-bar and fifteen distortion dials immediately. Keep power, filter, material levels and mappings. Bash seed also sets VHS jitter.'

export class BashStudio extends InstrumentPanel {
  static override properties = { watchVideo: { attribute: false }, live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare watchVideo?: VideoFeed
  declare live?: Settings
  private memory = false

  // A phone keeps the picture in view. Shift+Tab can move a button inside
  // a dial's shadow root behind it, where host scroll margins have no effect.
  constructor() {
    super()
    videoPreview(this)
  }
  private revealFocus(event: FocusEvent) {
    const path = event.composedPath()
    const control = path[0]
    if (!(control instanceof HTMLElement) || !control.matches(':focus-visible')) return
    if (path.some(node => node instanceof HTMLElement && node.hasAttribute('popover'))) return
    const monitor = this.renderRoot.querySelector('.monitor')
    if (!monitor || getComputedStyle(monitor).position !== 'sticky') return
    const screen = monitor.getBoundingClientRect()
    const target = control.getBoundingClientRect()
    if (target.top < screen.bottom && target.bottom > screen.top)
      control.scrollIntoView({ block: 'center', inline: 'center' })
  }

  openSetting(key: string) {
    const memory = memoryBanks.some(([, a, b]) => key === a || key === b)
    if (!memory && !banks.some(([, a, b]) => key === a || key === b)) return
    this.memory = memory
    this.requestUpdate()
  }

  private bash() {
    const { glitch, glitchSeed } = this.settings
    const seed = (glitchSeed + 1 + Math.floor(Math.random() * 999)) % 1000
    this.tune({ glitch: Math.max(0.7, glitch), glitchSeed: seed })
  }

  private animated(key: Parameter) {
    const live = this.live?.[key]
    const mapped = live !== undefined && (this.settings.routes[key] || live !== this.settings[key])
    const digits = String(controls[key][3]).split('.')[1]?.length ?? 0
    return html`<output aria-live="off">${mapped ? `→ ${displayValue(key, Number(live.toFixed(digits)))}` : nothing}</output>`
  }

  private knob(key: Parameter) {
    return html`<div class="dial">${this.dial(key, controls[key][0])}${this.animated(key)}</div>`
  }

  private axis(key: 'glitch' | 'tear' | 'split', legend: string) {
    const value = this.settings[key]
    return html`<div class="axis" role="group" aria-label=${controls[key][0]} data-setting=${key}>
      <b>${legend}</b>
      <precise-value .scene=${this.sliderVisit} .param=${key} .label=${controls[key][0]} .value=${value}
        .text=${key === 'split' ? displayValue(key, value) : value.toFixed(2)}></precise-value>
      ${this.routing(key)}
      ${this.animated(key)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const dry = !zones.some(z => live[sendKey('glitch', z)] > 0)
    const sends = materialSends('glitch', this)
    const active = !live.bashBypass && live.glitch > 0 && !dry
    const status = live.bashBypass ? 'Bypassed · VHS seed ' + live.glitchSeed
      : !live.glitch ? 'Raise data corruption'
      : dry ? 'Raise a material level'
      : `Corruption ${Math.round(live.glitch * 100)}%`
    return html`<div class="deck" ?data-active=${active} @focusin=${this.revealFocus}>
      <header>
        <div class="brand">${wordmark}<span>Digital video mixer</span></div>
        <preset-picker instant compact subject=${appTitles.bash} .bank=${appBanks.bash} .settings=${s}
          .hint=${presetHint}
          @recipe-applied=${(event:CustomEvent<keyof typeof bashPrograms>)=>{
            const patch = bashPrograms[event.detail]
            if (!patch) return
            this.memory = !!(patch.bashSort || patch.bashBus || patch.bashPlane || patch.bashDither || patch.bashHold || patch.bashMosh)
            this.requestUpdate()
          }}></preset-picker>
        <div class="power">
          <device-power field="bashBypass" label="Distortion" accessible="${appTitles.bash} power · Distortion"
            .enabled=${!s.bashBypass} .hint=${powerHint}
            @power-change=${(e: CustomEvent<boolean>) => this.tune({ bashBypass: !e.detail })}></device-power>
          ${this.pin('bashBypass', 'Bypass Glitch & Bash')}
        </div>
      </header>

      <div class="performance">
        <section class="stick" aria-label="Joystick">
          <h3>Joystick</h3>
          <video-joystick .scene=${this.sliderVisit} .settings=${s}></video-joystick>
          <div class="axes">${this.axis('tear', 'Tear →')}${this.axis('split', 'Split ↑')}</div>
        </section>
        <div class="monitor">
          <div class="picture">
            <canvas ?hidden=${!this.watchVideo} role="img" aria-label="Stage video output"></canvas>
            ${!this.watchVideo ? html`<span>Video feed unavailable</span>` : nothing}
          </div>
          <div class="readout">
            <b>Video out</b>
            <span class="meter" aria-hidden="true" style=${`--level:${active ? live.glitch * 100 : 0}%`}></span>
            <output aria-live="off">${status}</output>
          </div>
        </div>
        <section class="mix" aria-label="T-bar">
          <h3>T-bar mix</h3>
          <video-tbar .scene=${this.sliderVisit} .mix=${s.glitch}></video-tbar>
          ${this.axis('glitch', 'Corruption')}
        </section>
        <section class="pattern" aria-label="Pattern">
          <h3>Pattern</h3>
          ${this.knob('glitchSeed')}
          <button type="button" class="bash" @click=${this.bash} data-tip=${hitHint}
            aria-description=${hitHint}>Bash image</button>
        </section>
      </div>
      <nav aria-label="Digital processor">
        ${digitalBadge}
        ${['Signal', 'Data bus'].map((label,i) => html`<button type="button" aria-pressed=${this.memory === !!i}
          @click=${() => { this.memory = !!i; this.requestUpdate() }}>${label}</button>`)}
        <span>${this.memory ? 'DB-08' : 'MX-12'}</span>
      </nav>
      <div class="banks">
        ${repeat(this.memory ? memoryBanks : banks, ([name]) => name, ([name, a, b]) => html`
          <section aria-label=${name}>
            <h3>${name}</h3>
            ${repeat([a, b], key => key, key => this.knob(key))}
          </section>`)}
      </div>
      <footer>
        ${sends === nothing ? html`<small>${s.bashBypass ? 'Distortion is off. Bash seed still sets VHS jitter.'
          : live.glitch ? 'Automation controls the mix. Raise the T-bar to edit material levels.'
          : 'Raise the T-bar or press Bash image to add distortion. Bash seed also sets VHS jitter.'}</small>` : sends}
      </footer>
    </div>`
  }
}
customElements.define('bash-studio', BashStudio)
