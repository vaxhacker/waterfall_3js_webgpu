import { LitElement, html, nothing } from 'lit'
import { appleMobile } from '@waterfallsim/studio/graphics/mobile-start'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/progress'
import '@waterfallsim/studio/ui/analytics-choice'
import '@waterfallsim/studio/ui/waterfall-spinner'
import launch from './styles/launch.css'

/**
 * Upgrade the status area in the page's opening artwork. The poster,
 * illustration and type are already visible, even on a slow connection.
 */
export class LaunchStatus extends LitElement {
  static override styles = [...foundation, launch]
  static override properties = {
    failure: { attribute: false },
    phase: { state: true },
    label: { type: String },
    step: { type: Number },
  }
  declare failure?: string
  unavailable = false
  declare label: string
  declare step: number
  declare private phase: 'loading' | 'ready' | 'hidden'
  retry = () => location.reload()
  constructor() {
    super()
    this.phase = 'loading'
    this.step = 1
    this.label = 'Connecting to WebGPU'
  }

  /** Called only after the GPU has finished the first frame. */
  async reveal(animate = true, quick = false) {
    // Close admission before the asynchronous bootstrap can add another layer.
    this.setAttribute('revealing', '')
    this.phase = 'ready'
    this.label = 'Ready'
    let fade: Animation | undefined
    if (animate && !document.hidden && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      fade = this.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: quick ? 280 : 380,
        easing: 'cubic-bezier(.35, 0, .2, 1)',
        fill: 'forwards',
      })
      await fade.finished.catch(() => {})
    }
    this.phase = 'hidden'
    await this.updateComplete
    fade?.cancel()
    this.removeAttribute('revealing')
  }

  protected override updated() {
    this.toggleAttribute('failure', !!this.failure)
    this.toggleAttribute('webgpu-unavailable', !!this.failure && this.unavailable)
    this.hidden = this.phase === 'hidden' && !this.failure
  }

  private unavailableScreen() {
    let advice = 'WebGPU couldn’t find a graphics device. Close other tabs that use 3D graphics and try again.'
    if (!window.isSecureContext)
      advice = 'WebGPU requires a secure connection. Open WaterfallSim over HTTPS or on localhost.'
    else if (!navigator.gpu)
      advice = appleMobile()
        ? 'WebGPU is unavailable here. Try opening WaterfallSim in Safari on iOS or iPadOS 26 or later.'
        : 'WebGPU is unavailable in this browser. Try updating your browser or turning on hardware acceleration.'
    return html`<slot></slot>
      <section class="unavailable">
        <div role="alert">
          <h2>Sorry, the falls can’t start.</h2>
          <p>${advice}</p>
        </div>
        <button @click=${() => this.retry()}>${icon('undo', 17)} Try again</button>
        ${window.waterfallAnalytics ? html`<analytics-choice></analytics-choice>` : nothing}
      </section>`
  }

  protected override render() {
    if (this.phase === 'hidden' && !this.failure) return nothing
    if (this.failure && this.unavailable) return this.unavailableScreen()
    const completed = this.phase === 'ready' ? 6 : this.step - 1
    return html`
      ${this.failure ? nothing : html`<waterfall-spinner aria-hidden="true"></waterfall-spinner>`}
      <slot></slot>
      ${this.failure
        ? html`<div role="alert">
            <strong>${icon('droplet', 18)}${this.phase === 'loading' ? `${this.step}/6 · ${this.label}` : 'Graphics stopped'}</strong>
            <p>${this.failure.replace(/^Error: /, '')}</p>
            <button @click=${() => this.retry()}>Try again</button>
            ${window.waterfallAnalytics ? html`<analytics-choice style="grid-column: 1 / -1"></analytics-choice>` : nothing}
          </div>`
        : html`<div class="progress">
            <div role="status" aria-atomic="true">
              <strong>${this.label}</strong><span>${this.step} / 6</span>
            </div>
            <flow-progress
              style="--completed: ${completed}"
              .value=${completed}
              max="6"
              label="Loading simulation"
              .description=${`Step ${this.step} of 6, ${this.label}`}
            ></flow-progress>
          </div>`}
    `
  }
}
customElements.define('launch-status', LaunchStatus)
