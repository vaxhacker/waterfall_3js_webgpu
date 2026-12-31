import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/preset-strip.css'

export interface StripPreset {
  name: string
  /** The number printed on the card. */
  number?: number
  patch: Partial<Settings>
  /** For structured settings whose transport can advance independently. */
  matches?: (settings: Settings) => boolean
}
/** Draws one preset at the size of the canvas. */
export type PresetPainter = (canvas: HTMLCanvasElement, patch: Partial<Settings>) => void

/** Presets as a row of small prints. Pressing one applies it at once, like an
 * instant preset picker, and it can be undone like any other edit.
 * With `rail` the prints stay in one line that scrolls and has a key at each
 * end, for a set too long for the console.
 *
 * @fires tune
 * @fires recipe-applied with the name */
export class PresetStrip extends LitElement {
  static override styles = styles
  static override properties = {
    presets: { attribute: false }, settings: { attribute: false }, paint: { attribute: false }, revision: { type: Number }, label: {},
    rail: { type: Boolean, reflect: true }, more: { state: true },
  }
  declare presets: readonly StripPreset[]
  declare settings: Settings
  declare paint?: PresetPainter | undefined
  /** Raise it when the prints should be drawn again. */
  declare revision: number
  declare label: string
  declare rail: boolean
  /** Whether prints wait to the left and right of the rail. */
  declare private more: readonly [boolean, boolean]

  constructor() {
    super()
    observeSize(this, () => this.measure())
    this.presets = []
    this.revision = 0
    this.label = 'Presets'
    this.rail = false
    this.more = [false, false]
  }
  private get row() { return this.renderRoot.querySelector<HTMLElement>('div') }
  private readonly measure = () => {
    const { row } = this
    if (!row || !this.rail) return
    const more = [row.scrollLeft > 4, row.scrollLeft + row.clientWidth < row.scrollWidth - 4] as const
    if (more.some((side, i) => side !== this.more[i])) this.more = more
  }
  private turn(way: number) {
    const { row } = this
    row?.scrollBy({ left: way * row.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  protected override firstUpdated() {
    if (!this.rail) return
    // Only the rail moves. scrollIntoView() would take the page around it along.
    const { row } = this
    const on = row?.querySelector('[aria-pressed=true]')?.getBoundingClientRect()
    if (row && on) row.scrollLeft += on.left + on.width / 2 - (row.getBoundingClientRect().left + row.clientWidth / 2)
    this.measure()
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('presets') && !changed.has('paint') && !changed.has('revision')) return
    for (const [i, canvas] of this.renderRoot.querySelectorAll('canvas').entries()) {
      const preset = this.presets[i]
      if (preset) this.paint?.(canvas, preset.patch)
    }
  }
  private apply({ name, patch }: StripPreset) {
    emit(this, 'tune', { ...patch })
    emit(this, 'recipe-applied', name)
  }
  protected override render() {
    const { rail, more } = this
    const turn = (way: -1 | 1) => rail ? html`<button type="button" class="turn" aria-label=${way < 0 ? 'Earlier presets' : 'More presets'}
      ?disabled=${!more[way < 0 ? 0 : 1]} @click=${() => this.turn(way)}>${icon(way < 0 ? 'left' : 'right', 16)}</button>` : nothing
    return html`${turn(-1)}<div role="group" aria-label=${this.label} @scroll=${this.measure}>${this.presets.map(preset => html`<button type="button"
      aria-label=${`${preset.name} preset`} aria-pressed=${!!this.settings && (preset.matches?.(this.settings) ?? matchesRecipe(this.settings, preset.patch))}
      @click=${() => this.apply(preset)}>${this.paint ? html`<canvas width="156" height="106" aria-hidden="true"></canvas>` : nothing}
      <span>${preset.number === undefined ? nothing : html`<small>${String(preset.number).padStart(2, '0')}</small>`}${preset.name}</span></button>`)}</div>${turn(1)}`
  }
}
customElements.define('preset-strip', PresetStrip)
