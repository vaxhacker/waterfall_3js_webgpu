import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/flow-chart'
import '@waterfallsim/studio/ui/funnel-section'
import { type HydroGroup, hydroGroups, hydroIdle, hydroKeys, riverShares, startSpeed, stillPool, whirlChoices, whirling } from '@waterfallsim/studio/ui/hydro-settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/maker-mark'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/hydro.css'

/** What else moves the lines on the chart. They have their sliders elsewhere. */
const around: readonly Parameter[] = [
  'flow', 'freeze', 'viscosity', 'fluidity', 'gravity', 'depth', 'lip', 'fallSpread', 'fallDirection', 'fallFlutter', 'breakup', 'foamCurl', 'impactWidth', 'reach', 'travel', 'wind',
]

/** The window of the pool's current: a chart of moving water with the
 * whirlpool to take hold of, a cut through its funnel, and every setting. */
export class HydroStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, readTransit: { attribute: false }, scene: { attribute: false } }
  declare live?: Settings
  declare readTransit?: (() => CascadeTransit) | undefined

  /** Stands for the scene that is open. */
  declare scene?: object

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('scene')) for (const part of this.renderRoot.querySelectorAll<HTMLElement & { drop(): void }>('flow-chart, funnel-section')) part.drop()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return [...hydroKeys, ...around].some((key) => previous[key] !== live[key])
  }
  private group(name: HydroGroup) {
    const s = this.settings
    return Object.entries(hydroGroups[name]).map(([key, label]) =>
      this.liveLevel(key as Parameter, { name: label, live: this.live, idle: hydroIdle(key as Parameter, s), inPlace: true }))
  }
  /** The button goes away, so the speed of the whirlpool takes over its focus. */
  private async start() {
    this.tune({ whirlSpeed: startSpeed })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=whirlSpeed] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, still = stillPool(s), turning = whirling(s) && !still
    const chosen = still ? undefined : whirlChoices.find(({ patch }) => matchesRecipe(s, patch))?.name
    // Start preserves the existing shape. A custom inlet need not match Eddy
    // just because its speed is the same, and a mapping can spin a saved Off.
    const speed = (this.live ?? s).whirlSpeed
    const mode = speed !== s.whirlSpeed ? 'Live' : chosen ?? 'Custom'
    return html`<article aria-label=${appTitles.hydro}>
      <h2>${appTitles.hydro}</h2>
      <flow-chart .settings=${s} .live=${this.live} .running=${this.running} .readTransit=${this.readTransit} ?whirling=${turning} ?streaming=${!still}>
        ${turning ? nothing : html`<span slot="start">${still || html`<button @click=${this.start}>Start a whirlpool</button>`}</span>`}
      </flow-chart>
      <div class="land">
        <section aria-label="Stream"><h3>Stream</h3>${this.group('Stream')}
          ${riverShares(s) ? html`<p>The river above the falls shares it.</p>` : nothing}</section>
        <section aria-label="Whirlpool"><h3>Whirlpool
          ${turning ? html`<output aria-live="off">${mode} · ${speed.toFixed(2)} m/s</output>` : nothing}
        </h3>
          <div class="kinds" role="group" aria-label="Kind of whirlpool">${whirlChoices.map(({ name, patch }) => html`<button type="button"
            aria-pressed=${name === chosen} ?disabled=${!!still} @click=${() => this.tune({ ...patch })}>${name}</button>`)}</div>
          <funnel-section .settings=${s} .live=${this.live} ?still=${!turning}></funnel-section>
          <div class="levels">${this.group('Whirlpool')}</div></section>
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('hydro-studio', HydroStudio)
