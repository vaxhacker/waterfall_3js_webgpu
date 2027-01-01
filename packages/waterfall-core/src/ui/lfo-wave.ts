import { html, LitElement, type PropertyDeclarations } from 'lit'
import type { Channel, Settings } from '@waterfallsim/studio/scene/settings'
import { lfoColors } from '@waterfallsim/studio/ui/fields'
import { scope } from '@waterfallsim/studio/ui/lfo-scope'
import styles from './styles/lfo-wave.css'
import screens from './styles/lfo-scope.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

/** The wave of one LFO, in step with the scene. It reads the clock by itself
 * while someone can see it, so nothing around it is drawn again. */
export class LfoWave extends LitElement {
  static override properties: PropertyDeclarations = {
    channel: {},
    settings: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
  }
  static override styles = [screens, styles]
  declare channel: Channel
  /** With everything that moves the LFO itself. */
  declare settings: Settings
  declare readTime: (() => number) | undefined
  declare running: boolean
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly change = () => this.requestUpdate()

  constructor() {
    super()
    this.running = false
    VisibleMeter.shared(this, 40, () => this.running && !!this.readTime && !this.still.matches)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.still.addEventListener('change', this.change)
  }
  override disconnectedCallback() {
    this.still.removeEventListener('change', this.change)
    super.disconnectedCallback()
  }
  protected override render() {
    const { channel, settings } = this
    return html`<div style=${`--signal:${lfoColors[channel]}`}>${
      scope(settings, channel, this.readTime?.() ?? settings.lfoClock.time, this.still.matches)}</div>`
  }
}
customElements.define('lfo-wave', LfoWave)
