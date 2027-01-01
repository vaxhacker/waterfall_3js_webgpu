import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { html, LitElement, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { inkDefaults, inkLanes, stillInks, type ReadInk } from '@waterfallsim/studio/scene/paint-cycle'
import { paintStudies } from '@waterfallsim/studio/scene/paint-studies'
import { inkStrip } from '@waterfallsim/studio/scene/paint-strip'
import type { GradeSettings } from '@waterfallsim/studio/scene/zones'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { colorRoutes } from '@waterfallsim/studio/ui/color-routes'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/parameter-bank'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
import '@waterfallsim/studio/ui/settings-details'
import stripStyles from './styles/ink-strip.css'
import bankStyles from './styles/control-stack.css'

const inkKeys = Object.keys(inkDefaults) as (keyof typeof inkDefaults)[]
const bank: ParameterBankSpec = {
  title: 'cycling',
  instant: true,
  recipes: paintStudies,
  fields: ['paletteIndexed', 'paletteSteps', 'paletteSlew', 'paletteSync'],
  groups: [
    ...inkLanes.map((id) => ({
      title: 'Range ' + id,
      open: id === 'A',
      fields: [
        `paletteStart${id}`,
        `paletteEnd${id}`,
        `paletteSpeed${id}`,
        `palettePhase${id}`,
        `paletteFold${id}`,
      ] as const,
    })),
    { title: 'Dither screen', fields: ['paletteDither', 'paletteWeave', 'palettePitch'] },
  ],
}

/** The GPU owns phase. This small swatch strip borrows it at most twelve
 * times per second, without reading pixels or causing a panel update. */
class InkStrip extends LitElement {
  static override properties = { settings: { attribute: false }, reader: { attribute: false } }
  static override styles = [stripStyles]
  declare settings: GradeSettings
  declare reader?: ReadInk
  private timer = 0
  private visible = false
  private stamp = 0
  private stopWatching?: () => void

  override connectedCallback() {
    super.connectedCallback()
    this.stopWatching = watchMeter(this, visible => {
      this.visible = visible
      this.schedule()
    })
    document.addEventListener('visibilitychange', this.schedule)
  }
  override disconnectedCallback() {
    this.stopWatching?.()
    delete this.stopWatching
    document.removeEventListener('visibilitychange', this.schedule)
    clearTimeout(this.timer)
    this.timer = 0
    this.visible = false
    super.disconnectedCallback()
  }
  protected override updated(_changes: PropertyValues<this>) {
    this.schedule()
  }
  private readonly schedule = () => {
    if (!this.visible || document.hidden || !this.isConnected) {
      clearTimeout(this.timer)
      this.timer = 0
      return
    }
    if (!this.timer)
      this.timer = window.setTimeout(this.draw, Math.max(0, 84 + this.stamp - performance.now()))
  }
  private readonly draw = () => {
    this.timer = 0
    if (!this.visible || !this.isConnected || document.hidden) return
    this.stamp = performance.now()
    const canvas = this.renderRoot.querySelector('canvas')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const settings = this.settings
    const colors = inkStrip(settings, this.reader?.() ?? stillInks)
    if (canvas.width !== colors.length) canvas.width = colors.length
    const line = ctx.createImageData(colors.length, 1)
    colors.forEach((rgb, i) => {
      line.data[4 * i] = rgb >> 16
      line.data[4 * i + 1] = (rgb >> 8) & 255
      line.data[4 * i + 2] = rgb & 255
      line.data[4 * i + 3] = 255
    })
    ctx.putImageData(line, 0, 0)
    if (settings.paletteIndexed > 0 && this.reader && inkLanes.some((id) => settings[`paletteSpeed${id}`]))
      this.schedule()
  }
  protected override render() {
    return html`<canvas height="1" role="img" aria-label=${Math.round(this.settings.paletteSteps) + ' inks in source order, before lighting and zone sends'}></canvas>`
  }
}
customElements.define('ink-strip', InkStrip)

class PaletteCycling extends SettingsPanel {
  static override properties = { reader: { attribute: false } }
  static override styles = [...super.styles, bankStyles]
  declare reader?: ReadInk
  protected override render() {
    const s = this.settings
    // Moving a stop updates the swatches and may leave a recipe. Keep
    // the cycling controls in place while their own inputs are unchanged.
    const inputs = [
      this.editVisit,
      this.pins,
      ...colorRoutes.map((key) => s[key]),
      ...inkKeys.map((key) => s[key]),
      ...paintStudies.map(({ patch }) => matchesRecipe(s, patch)),
    ]
    return html`
    <ink-strip .settings=${s} .reader=${this.reader}></ink-strip>
    <small>${
      s.paletteAmount === 0
        ? 'Raise Palette mix above zero to see the inks.'
        : s.paletteIndexed === 0
          ? 'Choose a look or raise Indexed mix to cycle your current colors.'
          : 'Rates in turns per ' +
            (s.paletteSync ? 'beat.' : 'second.') +
            ' Equal ends stop a range. C takes priority over B, then A.'
    }</small>
    ${guard(inputs, () => html`<parameter-bank .settings=${s} .pins=${this.pins} .bank=${bank}
      .editVisit=${this.editVisit}></parameter-bank>`)}`
  }
}
customElements.define('palette-cycling', PaletteCycling)
