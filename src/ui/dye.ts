import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html } from 'lit'
import { dyePatch, dyeRamp, loadPigments, pigments, type Pigment } from '@waterfallsim/studio/scene/dye'
import { match, route } from '@waterfallsim/studio/scene/waterway'
import { riverVelocity } from '@waterfallsim/studio/scene/discharge'
import { airTime } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { DyeFlow } from '@waterfallsim/studio/scene/dye-flow'
import { chromaKeys } from '@waterfallsim/studio/ui/motion-layout'
import { icon } from '@waterfallsim/studio/ui/icons'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/studio-tabs'
import '@waterfallsim/studio/ui/dye-print'
import dyeStyles from './styles/dye.css'

const panelTitle = accentTitle(appTitles.chroma, /(\S+)$/, part => html`<span>${part}</span>`)

export type DyeAction = 'fill' | 'pick' | 'dose' | 'clear' | 'undo' | { pigment: Pigment }
const tabs = [
  { id: 'Flow', help: 'Set dye concentration, dispersion and print finish.' },
  { id: 'Eddies', help: 'Shape the small curls and folds where the falls land and across the pool.' },
  { id: 'Source', help: 'Place the outlets and adjust sweep, pulse timing and lead-in.' },
  { id: 'Pigments', help: 'Adjust hue, saturation and lightness across all three pigments.' },
] as const
type View = typeof tabs[number]['id']
const sources = ['dyeStation', 'dyeAcross', 'dyeSweep', 'dyePeriod', 'dyeSplit', 'dyeLead', 'dyeInterval', 'dyeDuration'] as const
const eddies = [
  ['Overall', ['dyeCurls', 'dyeCurlTurns', 'dyeCurlStart', 'dyeCrisp']],
  ['At the splash', ['dyeSplash', 'dyeSplashSize', 'dyeThrow', 'dyeSplashReach', 'dyePairs']],
  ['Across the pool', ['dyeCurlCount', 'dyeCurlSize', 'dyeCurlReach', 'dyeFolds', 'dyeFoot']],
] as const
const depends = [...chromaKeys, 'riverEnabled', 'riverLength', 'riverWidth', 'riverDepth', 'riverLinked', 'riverVelocity',
  'waterwaySource', 'region', 'hallBays', 'hallBypass', 'hallCut', 'resortEnabled', 'resortRail', 'resortShades', 'resortReplace',
  'riverSpeed', 'fallDirection', 'flow', 'freeze', 'gravity'] as const
const changed = (a?: Settings, b?: Settings) => depends.some(key => a?.[key] !== b?.[key])

function reading(s: Settings, running: boolean, empty: boolean) {
  if (!s.riverEnabled) return 'No upstream river'
  if (!s.dyeDose) return 'Dose at zero'
  if (s.dyeHold) return 'Print held'
  if (s.freeze >= 100) return 'Frozen solid'
  if (!s.dyeOpacity) return 'Opacity at zero'
  if (!s.dyeEnabled) return 'Dye off'
  if (!running) return 'Paused · Space resumes'
  if (empty && s.dyeFeed === 'Manual') return 'Manual · Dose now'
  if (s.fallDirection < 0) return s.riverLinked ? 'Upstream flow' : 'Reverse fall'
  const v = riverVelocity(s)
  if (!s.flow || !s.fallDirection || !v) return 'Still water'
  const trip = s.dyeStation * s.riverLength / (100 * v) + airTime(s) / s.fallDirection
  return `Arrival ≈ ${trip.toFixed(1)} s`
}

export class ChromaFlow extends SettingsPanel {
  static override styles = [...super.styles, dyeStyles]
  static override properties = {
    live: { attribute: false, hasChanged: changed },
    dye: { attribute: false },
    traceRevision: { attribute: false },
    running: { type: Boolean },
    page: { state: true },
  }
  declare live?: Settings
  declare dye?: DyeFlow
  declare traceRevision?: number
  declare running?: boolean
  declare private page: View

  constructor() {
    super()
    this.page = 'Flow'
  }
  async reveal(key: Field) {
    if (!chromaKeys.some(k => k === key)) return false
    if (!['dyeEnabled', 'dyeHold', 'dyeFeed'].includes(key)) {
      this.page = sources.some(k => k === key) ? 'Source' : eddies.some(([, keys]) => keys.some(k => k === key)) ? 'Eddies' :
        /(?:Hue|Saturation|Lightness)$/.test(key) ? 'Pigments' : 'Flow'
    }
    await this.updateComplete
    return revealSetting(this, key)
  }
  private command(action: DyeAction) {
    emit(this, 'dye-action', action)
  }
  private panel(s: Settings) {
    if (this.page === 'Source') {
      const auto = s.dyeFeed !== 'Manual'
      const canFill = s.dyeLead && s.riverEnabled && s.dyeEnabled && auto && s.dyeDose && s.freeze < 100
      return html`<section class="source">
        <div>${this.sliders('dyeStation', 'dyeAcross', 'dyeSplit')}</div>
        <div>${this.sliders('dyeSweep', 'dyePeriod', 'dyeLead')}</div>
        <div>
          <div ?data-idle=${s.dyeFeed !== 'Pulse'}>${this.slider('dyeInterval')}</div>
          ${this.slider('dyeDuration')}
          <button type="button" ?disabled=${!canFill} @click=${() => this.command('fill')}
            aria-description="Use the dye lead-in to replace the trace with a continuous or pulsed feed. Undo clear restores the previous print.">Fill now</button>
        </div></section>`
    }
    if (this.page === 'Eddies') return html`<section class="eddies">
      ${eddies.map(([title, keys]) => html`<div role="group" aria-label=${title}
        ?data-idle=${!s.dyeCurls && title !== 'Overall'}><h2>${title}</h2>${this.sliders(...keys)}</div>`)}
    </section>`
    if (this.page === 'Pigments') return html`<section class="hsl">
      ${pigments.map(id => {
        const hue = `dye${id}Hue` as const
        const saturation = `dye${id}Saturation` as const
        const lightness = `dye${id}Lightness` as const
        const style = `--pigment-h:${s[hue]};--pigment-s:${s[saturation]}%;--pigment-l:${s[lightness]}%`
        return html`<div style=${style}>${this.sliders(hue, saturation, lightness)}</div>`
      })}
      <button type="button" @click=${() => this.tune(loadPigments(s))}
        aria-description="Copy the first, middle and last active K0LORS palette stops to A, B and C.">Use K0LORS palette</button>
    </section>`
    return html`<section class="mix">
      <div class="rotors">${this.dial('dyeDose', 'Dose')}${this.dial('dyeWidth', 'Width')}
        ${this.dial('dyeMix', 'Mixing')}${this.dial('dyeStir', 'Eddies')}${this.dial('dyeDecay', 'Half-life')}</div>
      <div>${this.sliders('dyeVeins', 'dyeOpacity', 'dyePaper')}</div>
    </section>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const ramp = dyeRamp(this.settings)
    const dose = s.riverEnabled && !s.dyeHold && s.freeze < 100 && !!s.dyeDose
    const start = s.riverEnabled && !s.dyeEnabled
    const channel = match(route(s)).source
    const open = !s.riverEnabled && !s.dyeEnabled
    return html`<article class="ink" style=${`--ink-a:${ramp[0]};--ink-b:${ramp[2]};--ink-c:${ramp[4]}`}>
      <header>
        <h1>
          <svg viewBox="0 0 48 44" fill="none" stroke-width="6.5" aria-hidden="true">
            <path d="M2 14C17 14 13 4 24 4S31 14 46 14" stroke="var(--ink-a)"/>
            <path d="M2 26C17 26 13 16 24 16S31 26 46 26" stroke="var(--ink-b)"/>
            <path d="M2 38C17 38 13 28 24 28S31 38 46 38" stroke="var(--ink-c)"/>
          </svg>
          ${panelTitle}
        </h1>
        <preset-picker instant compact .bank=${appBanks.chroma}
          .settings=${this.settings} subject="Dye + river"></preset-picker>
        <div class="toggle-row">
          <button class="toggle with-switch" type="button" data-setting="dyeEnabled"
            aria-label="Dye tracers" aria-pressed=${s.dyeEnabled}
            aria-description=${open ? 'Turn on dye tracers and the upstream river.' : 'Bypass dye without losing your current print.'}
            @click=${() => this.tune(open ? { dyeEnabled: true, riverEnabled: true } : { dyeEnabled: !s.dyeEnabled })}>
            ${open ? 'Dye + river' : 'Dye tracers'}<span class="switch"></span>
          </button>${this.pin('dyeEnabled', 'Dye tracers')}
        </div>
        ${this.control('dyeHold')}
      </header>
      <div class="body">
        <div class="work">
          <dye-print .scene=${this.editVisit} .settings=${this.settings} .live=${s} .dye=${this.dye}
            .running=${this.running} .traceRevision=${this.traceRevision}></dye-print>
          <div class="deck">
            ${this.control('dyeFeed')}
            <button type="button" class="release" ?disabled=${!dose} @click=${() => {
                if (start) this.tune({ dyeEnabled: true })
                this.command('dose')
              }}
              aria-description=${start ? 'Turn on dye and release a pulse in the existing river. Keep the channel and pigments.' :
                'Release a pulse. A live feed adds its dose up to 3×. When paused, the first drop stays in place.'}>
              ${start ? 'Dye this river' : 'Dose now'}</button>
            ${s.dyeEnabled && !s.riverEnabled
              ? html`<button type="button" @click=${() => this.tune({riverEnabled: true})}
                aria-description="Restore the upstream river so the enabled dye can flow again.">Enable river</button>`
              : html`<button type="button" ?disabled=${!dose} @click=${() => this.command('pick')}
                aria-description="Pick the dye source on the upstream river with Probe and release a pulse.">Pick source</button>`}
            <button type="button" @click=${() => this.command('clear')}
              aria-description="Wash out the dye and reset the feed clock. Automatic feed restarts next step.">Clear dye</button>
            <button type="button" ?disabled=${!this.dye?.canUndoWash} @click=${() => this.command('undo')}
              aria-description="Restore pigment positions and feed clock from before the last clear or fill.">Undo clear</button>
            <output data-tip="Estimated first arrival at the pool. Bends and bank drag add time.">
              ${channel === 'Hidden' ? '' : html`<b>${channel}</b>`}
              ${reading(s, !!this.running, !this.dye?.rows.length)}
            </output>
          </div>
        </div>
        <section class="colors" aria-label="Three dye pigments">
          ${pigments.map((id, i) => html`<div class="well">
            <label style=${`--swatch:${ramp[2 * i]}`}>
              <input type="color" aria-label=${`Pigment ${id}`} .value=${ramp[2 * i]}
                aria-description="Set this pigment at the source and throughout the current print."
                @input=${(e: Event) => this.tune(dyePatch(id, (e.currentTarget as HTMLInputElement).value))}>
              <b>${id}</b><code>${ramp[2 * i]}</code>
            </label>
            ${this.page === 'Pigments' ? html`<button class="probe" type="button" aria-label="Probe ${id}"
              aria-description="Sample pigment ${id} from the scene. Drag a line for all three colors."
              @click=${() => this.command({ pigment: id })}>${icon('probe', 18)}</button>` : ''}
          </div>`)}
        </section>
        <studio-tabs .tabs=${tabs} .selected=${this.page} label="Dye controls"
          @change-view=${(e: CustomEvent<View>) => { this.page = e.detail }}>
          <i slot="artwork" aria-hidden="true" style=${`background:linear-gradient(90deg in srgb-linear,${ramp.join(',')})`}></i>
          ${this.panel(s)}
        </studio-tabs>
      </div>
    </article>`
  }
}
customElements.define('chroma-flow', ChromaFlow)
