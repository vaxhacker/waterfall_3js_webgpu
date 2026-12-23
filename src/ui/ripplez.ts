import { html, nothing, svg } from 'lit'
import type { PoolFeed, PoolLayer } from '../gpu/pool-monitor'
import { ripplezKeys } from '../sim/ripples'
import type { Parameter, Settings } from '../sim/settings'
import { SettingsPanel, type Field } from './fields'
import type { PoolBasin } from './pool-basin'
import { revealSetting } from './reveal'
import { ripplezMark } from './ripplez-mark'
import './maker-mark'
import './pool-basin'
import './ring-pads'
import styles from './styles/ripplez.css'

type Pair = readonly [Parameter, Parameter]
interface Page { name: string; hint: string; icon: string; banks?: readonly [Pair, Pair] }
const pages: readonly Page[] = [
  { name: 'Rings', hint: 'Size, spacing, speed and lifetime of the rings from taps, splashes and skips.',
    icon: 'M10 1.5a6.5 6.5 0 1 0 .01 0M10 5a3 3 0 1 0 .01 0', banks: [['rippleSize', 'rippleBands'], ['rippleRate', 'rippleDecay']] },
  { name: 'Shape', hint: 'Sharpness, second set, twist and stretch of each ring.',
    icon: 'M1 13C6 13 7 2 10 2s4 11 9 11', banks: [['rippleSharp', 'rippleEcho'], ['rippleTwist', 'rippleSkew']] },
  { name: 'Water', hint: 'Strength of all the waves, and how the pool carries and calms them.',
    icon: 'M1 5q3-4 6 0t6 0 6 0M1 11q3-4 6 0t6 0 6 0', banks: [['ripple', 'travel'], ['damping', 'rippleDrift']] },
  { name: 'Swell', hint: 'The long waves that always cross the pool.',
    icon: 'M1 9C5 1 8 1 11 8s5 7 8 1', banks: [['swell', 'waveK'], ['harmonic', 'phase']] },
  { name: 'Finish', hint: 'Foam, glints and chop. Look at the waterfall for these. The puddle does not show them.',
    icon: 'M10 1l2 5 6 2-6 2-2 5-2-5-6-2 6-2z', banks: [['rippleFoam', 'rippleGlint'], ['rippleScatter', 'chop']] },
  { name: 'Scope', hint: 'One ring drawn as a cut and as a path. Drag the orange squares.',
    icon: 'M2 1V14H19M5 10l4-5 3 3 5-6' },
]
const layers: readonly (readonly [PoolLayer, string])[] = [
  ['All', 'All waves'], ['Rings', 'Rings'], ['Swell', 'Swell'], ['Solver', 'Pool waves'],
]
const key = (d: string) => svg`<svg viewBox="0 0 20 16" width="20" height="16" fill="none" stroke="currentColor"
  stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d=${d}/></svg>`

/** Waves on the pool. Three models add up to the surface: rings from
 * impacts, long swells, and the pool solver that reflects off the banks.
 * In practice the same controls edit a private draft, never the scene. */
export class RipplezStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    watchPool: { attribute: false },
    practice: { state: true },
    draft: { state: true },
    page: { state: true },
    layer: { state: true },
    held: { state: true },
  }
  declare live?: Settings
  declare watchPool?: PoolFeed
  declare private practice: boolean
  declare private draft: Partial<Settings>
  declare private page: Page
  declare private layer: PoolLayer
  declare private held: boolean

  constructor() {
    super()
    this.compactSliders = true
    this.practice = this.held = false
    this.draft = {}
    this.page = pages[0]!
    this.layer = 'All'
  }
  /** Search and Explorer mean the scene's own control, not the draft. */
  async reveal(key: Field) {
    const page = pages.find(({ banks }) => banks?.some((pair) => pair.some((k) => k === key)))
    if (!page) return false
    this.practice = false
    this.page = page
    await this.updateComplete
    return revealSetting(this, key)
  }
  private keep(event: CustomEvent<Partial<Settings>>) {
    if (!this.practice) return
    event.stopPropagation()
    this.draft = { ...this.draft, ...event.detail }
  }
  private send() {
    const patch = this.draft
    this.draft = {}
    this.practice = false
    this.tune(patch)
  }
  private get basin() {
    return this.renderRoot.querySelector<PoolBasin>('pool-basin')
  }
  /** A practice value has no pin or modulation of its own. */
  private knobs(keys: Pair) {
    if (!this.practice) return this.sliders(...keys)
    const values = { ...this.settings, ...this.draft }
    return keys.map((key) => html`<flow-slider .param=${key} .direct=${true} .compact=${true} .mask=${0}
      .value=${values[key]}></flow-slider>`)
  }
  /** A steel plate over a native list. */
  private plate(label: string, hint: string, title: string, detail: string, options: readonly (readonly [string, string])[],
    value: string, pick: (value: string) => void) {
    return html`<label class="plate" data-tip=${hint}>
      <span class="title">${title}</span><span class="detail">${detail}</span>
      <svg viewBox="0 0 16 9" width="11" height="9" aria-hidden="true"><path fill="currentColor" d="M0 0H16L8 9Z"/></svg>
      <select aria-label=${label} aria-description=${hint} @change=${(e: Event) => pick((e.target as HTMLSelectElement).value)}>
        ${options.map(([id, name]) => html`<option value=${id} .selected=${id === value}>${name}</option>`)}
      </select></label>`
  }
  private transport() {
    const { practice } = this
    return html`<div class="recess transport">
      ${this.plate('Pool to touch', 'Waterfall changes the scene behind this window. Practice is a separate pool that leaves it alone.',
        practice ? 'Practice' : 'Waterfall', practice ? 'Private pool' : 'Live pool',
        [['', 'Waterfall'], ['practice', 'Practice']], practice ? 'practice' : '', (value) => { this.practice = !!value })}
      ${practice ? html`<div class="keys" role="group" aria-label="Practice playback">
        <button type="button" aria-pressed=${this.held} data-tip="Stop or resume the practice pool."
          @click=${() => { this.held = !this.held }}>
          <svg width="17" height="15" viewBox="0 0 17 15" fill="currentColor" aria-hidden="true"><path d="M2 0H7V15H2ZM10 0H15V15H10Z"/></svg><span>Pause</span></button>
        <button type="button" ?disabled=${!this.held} data-tip="Move a paused pool on a little." @click=${() => this.basin?.step()}>
          <svg width="17" height="15" viewBox="0 0 17 15" fill="currentColor" aria-hidden="true"><path d="M1 0L12 7.5 1 15ZM13 0H16V15H13Z"/></svg><span>Step</span></button>
        <button type="button" data-tip="Make the practice pool still." @click=${() => this.basin?.clear()}>
          <svg width="19" height="16" viewBox="0 0 19 16" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" aria-hidden="true"><path d="M1 10L10.5.8 16 6.2 7.4 15H5.9ZM5 6.3L10.9 11.9M7 15H18"/></svg><span>Clear</span></button>
      </div>` : nothing}
    </div>`
  }
  protected override render() {
    const { practice, page } = this
    const s = practice ? { ...this.settings, ...this.draft } : this.live ?? this.settings
    const authored = practice ? s : this.settings
    const changed = practice && ripplezKeys.some((key) => Object.hasOwn(this.draft, key))
    const layer = layers.find(([id]) => id === this.layer)![1]
    return html`<section class="slab" aria-label="RiPPLEZ" @tune=${this.keep}>
      <pool-basin .settings=${s} .practice=${practice} .watchPool=${this.watchPool} .layer=${this.layer} .held=${this.held}
        .reserve=${178}>
        <h1 slot="mark">${ripplezMark}</h1>
        <maker-mark></maker-mark>
        ${this.transport()}
        ${changed ? html`<div class="recess draft keys" role="group" aria-label="Practice settings">
          <button type="button" data-tip="Go back to the waterfall’s settings." @click=${() => { this.draft = {} }}>Discard</button>
          <button type="button" class="hot" data-tip="Copy the settings you changed here to the waterfall."
            @click=${this.send}>Use in waterfall</button>
        </div>` : nothing}
        <div class="deck">
          <div class="recess pager">
            <div class="keys" role="group" aria-label="Controls to show">
              ${pages.map((one) => html`<button type="button" aria-pressed=${one === page} data-tip=${one.hint}
                aria-description=${one.hint} @click=${() => { this.page = one }}>${key(one.icon)}<span>${one.name}</span></button>`)}
            </div>
            ${this.plate('Waves to show', 'Show one kind of wave in the puddle. Rings pass through banks. Pool waves bounce off them.',
              layer, 'In view', layers, this.layer, (value) => { this.layer = value as PoolLayer })}
          </div>
          <div class="banks" role="group" aria-label=${page.name}>
            ${page.banks ? page.banks.map((pair) => html`<div class="recess bank">${this.knobs(pair)}</div>`) : html`
              <div class="recess bank"><ring-shape .settings=${authored} .live=${s}></ring-shape></div>
              <div class="recess bank"><ring-reach .settings=${authored} .live=${s}></ring-reach></div>`}
          </div>
        </div>
      </pool-basin>
    </section>`
  }
}
customElements.define('ripplez-studio', RipplezStudio)
