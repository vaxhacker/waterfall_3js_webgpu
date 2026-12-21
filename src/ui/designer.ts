import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { directionRecipes, envelope } from '../sim/cascade'
import { designerUniforms, ribbonRecipes, waterfallShapes } from '../sim/designer'
import { nozzle, sputterValve } from '../sim/nozzle'
import { controls, type Settings } from '../sim/settings'
import { dialText, type DesignerDial } from './designer-dial'
import type { DesignTransit } from './designer-flow'
import {
  designerBanks,
  designerKeys,
  mainDials,
  nozzlePrograms,
  waterfallPrograms,
  type DesignerBank,
  type DesignerDial as Dial,
} from './designer-programs'
import './company-seal'
import './designer-screen'
import { SettingsPanel, emit } from './fields'
import { icon } from './icons'
import { matchesRecipe } from './preset-picker'
import styles from './styles/designer.css'

export { designerKeys }
const banks = Object.keys(designerBanks) as DesignerBank[]
const groups = {
  Waterfall: {
    recipes: waterfallPrograms,
    tip: 'Recall the complete design, including the nozzle and flow. Camera, liquid, lighting and modulation stay as they are.',
  },
  Ribbons: {
    recipes: ribbonRecipes,
    tip: 'Set ribbon spacing and texture. Even clears irregular edges while preserving the current split.',
  },
  Nozzle: {
    recipes: nozzlePrograms,
    tip: 'Set clear flow, sputter and spray together. Keeps the shape and ribbon spacing.',
  },
  Direction: {
    recipes: directionRecipes,
    tip: 'Reverse, hold or resume the fall. The linked river follows.',
  },
}
type Group = keyof typeof groups
const shapeHint = 'Choose the starting profile of the sheet. Keeps the current width, twist and other adjustments.'
const descriptions: Record<DesignerBank, string> = {
  Shape: 'Change the lip, waist and landing widths.',
  Ribbons: 'Split the sheet and sculpt the spaces between the streams.',
  Path: 'Bend, bow or twist the sheet in flight.',
  Pulse: 'Shape each surge with attack, sustain and decay.',
  Nozzle: 'Smooth the jet or break the feed into timed bursts.',
  Spray: 'Place and steer the spray cone.',
}

function dependency(key: Dial, s: Settings, bands: number, gap: number) {
  if (key === 'laminarReach' || key === 'laminarRipple') return !s.laminar ? 'Laminar 0%' : ''
  if (key === 'sputterHz' || key === 'sputterDuty' || key === 'sputterDrift') return !s.sputter ? 'Sputter 0%' : ''
  if (key.startsWith('jet') && key !== 'jetSpray') return !s.jetSpray ? 'Spray 0%' : ''
  if (key === 'attack' || key === 'hold' || key === 'decay') return !s.pulse ? 'Depth 0%' : ''
  if (key === 'fallGap' && bands === 1) return '1 ribbon'
  if (!gap && ['fallIrregularity', 'fallNotch', 'fallFray', 'fallTrickle'].includes(key)) return 'Gap closed'
  if (key === 'fallNotch' && !s.fallIrregularity && !s.fallTrickle) return 'Even'
  return ''
}

// The gold trace is the timing at full depth. Cyan is the actual valve
// or combined signal. Keep the timing legible when a depth crosses zero.
function cycleTrace(s: Settings, valve: boolean) {
  const seconds = valve ? Math.max(2, 1 / s.sputterHz) : s.attack + s.hold + s.decay
  const ghost = valve
    ? {
        ...nozzle.defaults,
        sputter: 100,
        sputterHz: s.sputterHz,
        sputterDuty: s.sputterDuty,
        sputterDrift: s.sputterDrift,
      }
    : undefined
  const envelopeShape = ghost ? undefined : { ...s, pulse: 100, sputter: 0 }
  const shape = (time: number) => (envelopeShape ? envelope(time, envelopeShape) : sputterValve(time, ghost ?? s))
  const current = (time: number) => (valve ? sputterValve(time, s) : envelope(time, s))
  const trace = (signal: (t: number) => number) =>
    Array.from({ length: 161 }, (_, i) => `${i},${(22 - 19 * signal((i * seconds) / 160)).toFixed(1)}`).join(' ')
  const label = valve ? 'Sputter valve' : 'Pulse envelope'
  const help = `Gold shows timing at full depth. Cyan shows the ${valve ? 'valve opening.' : 'combined pulse and valve opening.'}`
  return html`<div class="cycle" data-tip=${help}>
    ${svg`<svg role="img" aria-label=${label} viewBox="0 0 160 26" preserveAspectRatio="none">
      <path d="M0 3H160M0 12.5H160M0 22H160M0 0V26M40 0V26M80 0V26M120 0V26M160 0V26"/>
      <polyline points=${trace(shape)}/><polyline points=${trace(current)}/>
    </svg>`}<span>${seconds.toFixed(2)} s</span>
  </div>`
}

export class WaterfallDesigner extends SettingsPanel {
  static override properties = {
    live: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
    bank: { state: true },
    selected: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare private bank: DesignerBank
  declare private selected: Dial

  constructor() {
    super()
    this.bank = 'Shape'
    this.selected = 'flow'
  }

  /** Search and keyboard navigation share a single ownership map. */
  async reveal(key: string) {
    if (!designerKeys.some((id) => id === key)) return false
    const bank = banks.find((name) => designerBanks[name].some((field) => field === key))
    if (bank) this.bank = bank
    await this.updateComplete
    const dial = Array.from(this.renderRoot.querySelectorAll<DesignerDial>('designer-dial')).find(
      (el) => el.param === key,
    )
    if (dial) await dial.updateComplete
    const target =
      dial?.shadowRoot?.querySelector('input') ??
      this.renderRoot.querySelector<HTMLSelectElement>('select[data-setting="waterfallShape"]')
    if (!target || (!dial && key !== 'waterfallShape')) return false
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    target.focus({ preventScroll: true })
    await this.updateComplete
    return true
  }

  private preset(group: Group) {
    const { recipes, tip } = groups[group]
    const items = Object.entries<Partial<Settings>>(recipes)
    const current = items.find(([, patch]) => matchesRecipe(this.settings, patch))?.[0]
    return html`<label class="selector">
      <span>${group}</span>
      <select aria-label=${`${group} preset`} aria-description=${tip} data-tip=${tip}
        @change=${(e: Event) => {
          const name = (e.currentTarget as HTMLSelectElement).value
          const patch = items.find(([id]) => id === name)?.[1]
          if (!patch || matchesRecipe(this.settings, patch)) return
          this.tune({ ...patch })
          emit(this, 'recipe-applied', name)
        }}>
        <option value="" ?hidden=${!!current} disabled .selected=${!current}>Custom</option>
        ${items.map(([name]) => html`<option .selected=${name === current}>${name}</option>`)}
      </select>${icon('down', 15)}
    </label>`
  }

  private shape() {
    return html`<label class="selector">
      <span>Profile</span>
      <select aria-label="Waterfall shape" data-setting="waterfallShape" aria-description=${shapeHint} data-tip=${shapeHint}
        @change=${(e: Event) => {
          const waterfallShape = waterfallShapes[(e.currentTarget as HTMLSelectElement).selectedIndex]
          if (waterfallShape && waterfallShape !== this.settings.waterfallShape) this.tune({ waterfallShape })
        }}>
        ${waterfallShapes.map((name) => html`<option .selected=${this.settings.waterfallShape === name}>${name}</option>`)}
      </select>${icon('down', 15)}
    </label>`
  }

  private choose(bank: DesignerBank) {
    if (this.bank === bank) return
    this.bank = bank
    this.selected = designerBanks[bank][0]
  }
  private async turn(event: KeyboardEvent) {
    const index = banks.indexOf(this.bank)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? banks.length - 1
          : event.key === 'ArrowRight'
            ? index + 1
            : event.key === 'ArrowLeft'
              ? index - 1
              : undefined
    if (next === undefined) return
    event.stopPropagation()
    event.preventDefault()
    this.choose(banks[(next + banks.length) % banks.length] ?? this.bank)
    await this.updateComplete
    this.renderRoot.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
  }
  protected override render() {
    const s = this.settings,
      live = this.live ?? s
    const [, , , , count, gap] = designerUniforms(live)
    const selected = this.selected
    const text = controls[selected][0]
    const dial = (key: Dial, large = false) => html`<designer-dial ?large=${large}
      .param=${key} .value=${s[key]} .live=${live[key]} .count=${count}
      .mapped=${!!s.routes[key]} .selected=${selected === key}
      .inactive=${dependency(key, live, count, gap) || null}
      @focusin=${() => {
        this.selected = key
      }}></designer-dial>`
    const keys = designerBanks[this.bank]
    return html`<article aria-label="Waterfall designer">
      <header>
        <company-seal></company-seal>
        ${guard([s], () => [this.preset('Waterfall'), this.shape(), this.preset('Ribbons'), this.preset('Nozzle')])}
      </header>
      <section class="main" aria-label="Waterfall">
        ${dial(mainDials[0], true)}${dial(mainDials[1], true)}
        <designer-screen .bank=${this.bank} .settings=${s} .live=${live} .running=${this.running}
          .readTime=${this.readTime} .readTransit=${this.readTransit}
          @design-focus=${(event: CustomEvent<Dial>) => {
            this.selected = event.detail
          }}></designer-screen>
        ${dial(mainDials[2], true)}${dial(mainDials[3], true)}
      </section>
      <nav role="tablist" aria-label="Waterfall controls" @keydown=${this.turn}>
        ${banks.map(
          (name) => html`<button type="button" role="tab" aria-selected=${name === this.bank}
          id=${`bank-${name}`} aria-description=${descriptions[name]} aria-controls="bank"
          tabindex=${name === this.bank ? 0 : -1}
          @click=${() => this.choose(name)}>${name}</button>`,
        )}
      </nav>
      <section id="bank" role="tabpanel" aria-labelledby=${`bank-${this.bank}`} style=${`--count:${keys.length}`}>
        ${repeat(
          keys,
          (key) => key,
          (key) => dial(key),
        )}
      </section>
      <footer>
        <div class="routing">
          <strong>${text}</strong>
          <output aria-live="off">${dependency(selected, live, count, gap) || (s[selected] === live[selected] ? '' : '→ ') + dialText(selected, live[selected])}</output>
          ${this.routing(selected, text)}
        </div>
        ${guard(
          [
            this.bank === 'Nozzle',
            live.attack,
            live.hold,
            live.decay,
            live.pulse,
            live.sputter,
            live.sputterHz,
            live.sputterDuty,
            live.sputterDrift,
          ],
          () => cycleTrace(live, this.bank === 'Nozzle'),
        )}
        ${guard([s.fallDirection], () => this.preset('Direction'))}
      </footer>
    </article>`
  }
}
customElements.define('waterfall-designer', WaterfallDesigner)
