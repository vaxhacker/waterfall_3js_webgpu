import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { tabIndexFor } from '@waterfallsim/studio/ui/tab-keys'
import { html, noChange, nothing, svg, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { directionRecipes, envelope } from '@waterfallsim/studio/scene/cascade'
import { designerUniforms, ribbonRecipes, waterfallShapes } from '@waterfallsim/studio/scene/designer'
import { nozzle, sputterValve } from '@waterfallsim/studio/scene/nozzle'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { riverBlocksSlide, slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { diagram, type Diagram, type DesignPreview } from '@waterfallsim/studio/ui/designer-diagram'
import { dialText } from '@waterfallsim/studio/ui/designer-dial'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import {
  designerBanks,
  designerIdle,
  designerKeys,
  mainDials,
  nozzlePrograms,
  rockBlock,
  rockIdle,
  waterfallPrograms,
  type DesignerBank,
  type DesignerDial as Dial,
} from '@waterfallsim/studio/ui/designer-programs'
import '@waterfallsim/studio/ui/company-seal'
import '@waterfallsim/studio/ui/designer-screen'
import { layoutButtons } from '@waterfallsim/studio/ui/lip-designer'
import { SettingsPanel, emit, type Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import styles from './styles/designer.css'
import menuStyles from './styles/designer-menu.css'

export { designerKeys }
const banks = Object.keys(designerBanks) as DesignerBank[]
const symbols: Record<DesignerBank, string> = {
  Shape: 'M2 3H22M4 3Q10 12 3 21H21Q14 12 20 3M9 3Q12 12 9 21M15 3Q12 12 15 21',
  Rapids: 'M2 14Q5 11 8 14T14 14T22 14M2 19Q5 16 8 19T14 19T22 19M4 12L7 5L12 4L16 12M13 7L18 6L21 12',
  Ribbons: 'M1.5 3H22.5M1.5 21Q6 12 4 3H8Q10 12 6 21ZM10 21V3H14V21ZM22.5 21Q18 12 20 3H16Q14 12 18 21Z',
  Path: 'M2 3H14C30 3 23 10 13 12S-3 21 10 21H22M8 3Q23 4 12 8Q-2 13 7 20M2 3Q18 4 9 7Q-3 11 4 20',
  Pulse: 'M1 12H5L8 3L12 21L16 7L18 12H23',
  Nozzle: 'M3 3H21L16 9V12H8V9ZM8 15L5 21M12 15V21M16 15L19 21',
  Spray: 'M10 21Q9 5 1 16M11 21Q10 0 5 6M12 21V3M13 21Q14 0 19 6M14 21Q15 5 23 16',
  Course: 'M5 3V7Q5 11 10 11H15Q19 11 19 15V21M9 3V6Q9 7 11 7H15Q23 7 23 15V21',
  Rock: 'M2 4H7Q9 4 9 7V10H13Q15 10 15 13V16H19Q21 16 21 19V21',
}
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
const richMenus =
  globalThis.CSS?.supports('appearance', 'base-select') && CSS.supports('selector(select::picker(select))')
const profiles = waterfallShapes.map((waterfallShape) => [waterfallShape, { waterfallShape }] as const)
const shapeHint =
  'Choose the starting profile of the sheet. Keeps the current width, twist and other adjustments.'
const descriptions: Record<DesignerBank, string> = {
  Shape: 'Set the width at the lip, waist and landing.',
  Rapids: 'Choose a rock layout at the brink, move individual stones and adjust the whitewater.',
  Ribbons: 'Split the sheet and sculpt the spaces between the streams.',
  Path: 'Bend, bow or twist the sheet in flight.',
  Pulse: 'Shape each surge with attack, sustain and decay.',
  Nozzle: 'Smooth the jet or break the feed into timed bursts.',
  Spray: 'Place and steer the spray cone.',
  Course: 'Set Rock slope above zero in Rock, then adjust the drop, turns and stone at the lip.',
  Rock: 'Let the water run down rock in steps instead of falling free.',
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
  const envelopeShape = ghost ? undefined : Object.assign(draftFrame(s), { pulse: 100, sputter: 0 })
  const shape = (time: number) =>
    envelopeShape ? envelope(time, envelopeShape) : sputterValve(time, ghost ?? s)
  const current = (time: number) => (valve ? sputterValve(time, s) : envelope(time, s))
  const trace = (signal: (t: number) => number) =>
    Array.from({ length: 161 }, (_, i) => `${i},${(22 - 19 * signal((i * seconds) / 160)).toFixed(1)}`).join(
      ' ',
    )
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
  declare scene?: object | undefined
  static override properties = {
    scene: { attribute: false },
    live: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
    bank: { state: true },
    selected: { state: true },
    preview: { state: true },
  }
  static override styles = [...super.styles, styles, menuStyles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare private bank: DesignerBank
  declare private selected: Dial
  declare private preview: DesignPreview | undefined

  constructor() {
    super()
    this.bank = 'Shape'
    this.selected = 'flow'
  }

  /** Search and keyboard navigation share a single ownership map. */
  async reveal(key: string) {
    if (!designerKeys.some((id) => id === key)) return false
    const bank = banks.find((name) => designerBanks[name].some((field) => field === key))
    if (key === 'lipPlan') this.choose('Rapids')
    else if (bank) this.choose(bank)
    else if (this.bank === 'Rapids') this.choose('Shape')
    await this.updateComplete
    return revealSetting(this, key as Field)
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) this.clearPreview()
  }

  override disconnectedCallback() {
    this.clearPreview()
    super.disconnectedCallback()
  }

  private clearPreview() {
    this.preview = undefined
  }

  private preset(group: Diagram) {
    const profile = group === 'Profile'
    const tip =
      (profile ? shapeHint : groups[group].tip) +
      (richMenus ? ' Hover or use arrows to preview here. Choose to apply or press Escape to cancel.' : '')
    const items: ReadonlyArray<readonly [string, Partial<Settings>]> = profile
      ? profiles
      : Object.entries(groups[group].recipes)
    // A program can replace a profile that rules out rock steps. Check the
    // recalled profile against the land and water supply it would keep.
    const block = (patch: Partial<Settings>) => patch.slideRun
      ? rockBlock(Object.assign(Object.create(this.settings) as Settings, patch)) : ''
    const current = items.find(([, patch]) => matchesRecipe(this.settings, patch))
    const peek = (name: string, patch: Partial<Settings>) => {
      if (this.preview?.patch === patch) return
      this.preview = name === current?.[0] ? undefined : { name, patch }
    }
    return html`<label class="selector">
      <span>${group}</span>
      <select aria-label=${profile ? 'Waterfall shape' : `${group} preset`}
        data-setting=${profile ? 'waterfallShape' : nothing} aria-description=${tip} data-tip=${tip}
        @change=${(e: Event) => {
          this.clearPreview()
          const name = (e.currentTarget as HTMLSelectElement).value
          const patch = items.find(([id]) => id === name)?.[1]
          if (!patch || block(patch) || matchesRecipe(this.settings, patch)) return
          this.tune({ ...patch })
          if (!profile) emit(this, 'recipe-applied', name)
        }}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key === 'Escape' || e.key === 'Tab') this.clearPreview()
        })}>
        ${profile ? nothing : html`<option value="" ?hidden=${!!current} disabled .selected=${!current}>Custom</option>`}
        ${items.map(
          ([name, patch]) => {
            const why = block(patch)
            const preview = () => why ? this.clearPreview() : peek(name, patch)
            const suffix = why === riverBlocksSlide ? ' · River on' : why ? ' · Rock off' : ''
            return html`<option value=${name} .selected=${name === current?.[0]} ?disabled=${!!why}
              title=${why || nothing} @pointermove=${preview} @pointerleave=${this.clearPreview}
              @focus=${preview} @blur=${this.clearPreview}
              >${richMenus ? diagram(group, name, patch) : nothing}${name}${suffix}</option>`
          },
        )}
      </select>${diagram(group, current?.[0] ?? '', current?.[1] ?? this.settings)}${icon('down', 15)}
    </label>`
  }

  private async closeLip() {
    this.choose('Shape')
    await this.updateComplete
    this.renderRoot.querySelector<HTMLButtonElement>('#bank-Shape')?.focus({ preventScroll: true })
  }

  private choose(bank: DesignerBank) {
    if (this.bank === bank) return
    this.bank = bank
    this.selected = designerBanks[bank][0]
  }
  private async turn(event: KeyboardEvent) {
    const next = tabIndexFor(event, banks.indexOf(this.bank), banks.length)
    if (next === undefined) return
    event.stopPropagation()
    event.preventDefault()
    this.choose(banks[next]!)
    await this.updateComplete
    this.renderRoot.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
  }
  protected override render() {
    const s = this.settings,
      live = this.live ?? s
    const [, , , , count, gap] = designerUniforms(live)
    const selected = this.selected
    const text = controls[selected][0]
    const blocked = rockBlock(s)
    const river = blocked === riverBlocksSlide
    const note = rockIdle('slideLedge', s, blocked)
    // Nothing but a hand moves these. While it does, the rock follows a little later.
    const built = (key: Dial) => key.startsWith('slide') || slideHolds(key, s)
    const idle = (key: Dial) => key.startsWith('slide') ? rockIdle(key, s, blocked) : designerIdle(key, live, count, gap)
    const dial = (key: Dial, large = false) => {
      const reason = idle(key)
      const disabled = key.startsWith('slide') && !!reason
      return html`<designer-dial .scene=${this.scene} ?large=${large}
        .param=${key} .value=${s[key]} .live=${built(key) ? s[key] : live[key]} .count=${count}
        .mapped=${!!s.routes[key]} .selected=${selected === key}
        .inactive=${reason || null} ?inert=${disabled} data-idle-hint=${disabled ? reason : nothing}
        @focusin=${() => {
          this.selected = key
        }}></designer-dial>`
    }
    const value = built(selected) ? s[selected] : live[selected]
    const status = selected.startsWith('slide') ? (idle(selected) && 'Unavailable') : idle(selected)
    const keys = designerBanks[this.bank]
    const rapids = this.bank === 'Rapids'
    // A settings jump can land directly on Rapids before the first render.
    const holdScreen = rapids && this.hasUpdated
    return html`<article aria-label="Waterfall designer" class=${rapids ? 'rapids' : nothing}>
      <header>
        <company-seal></company-seal>
        ${guard([s], () => [this.preset('Waterfall'), this.preset('Profile'), this.preset('Ribbons'), this.preset('Nozzle')])}
      </header>
      <section class="main" aria-label="Waterfall">
        ${dial(mainDials[0], true)}${dial(mainDials[1], true)}
        <designer-screen .scene=${this.scene} .bank=${this.bank} .settings=${holdScreen ? noChange : s}
          .live=${holdScreen ? noChange : live} .running=${this.running && !rapids}
          ?inert=${rapids}
          .preview=${this.preview} .readTime=${this.readTime} .readTransit=${this.readTransit}
          @design-focus=${(event: CustomEvent<Dial>) => {
            this.selected = event.detail
          }}></designer-screen>
        ${dial(mainDials[2], true)}${dial(mainDials[3], true)}
        ${rapids ? html`<lip-designer .scene=${this.scene} .settings=${s} .running=${this.running}
          @lip-done=${this.closeLip}></lip-designer>` : nothing}
      </section>
      <nav role="tablist" aria-label="Waterfall controls" @keydown=${inputDispatcher.focused(this.turn)}>
        ${banks.map(
          (name) => html`<button type="button" role="tab" aria-selected=${name === this.bank}
          id=${`bank-${name}`} aria-controls="bank"
          ?data-blocked=${name === 'Rock' && !!blocked}
          data-tip=${name === 'Rock' && blocked ? blocked : nothing}
          aria-description=${name === 'Rock' && blocked ? blocked : descriptions[name]}
          tabindex=${name === this.bank ? 0 : -1}
          @click=${() => this.choose(name)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.55" fill="none"
            stroke-linecap="round" stroke-linejoin="round"><path d=${name === 'Rock' && blocked
              ? 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3' : symbols[name]} /></svg>${name}</button>`,
        )}
      </nav>
      <section id="bank" role="tabpanel" aria-labelledby=${`bank-${this.bank}`} style=${`--count:${keys.length}`}>
        ${rapids ? guard([s], () => layoutButtons(s, (patch) => this.tune(patch))) : nothing}
        ${repeat(
          keys,
          (key) => key,
          (key) => dial(key),
        )}
        ${this.bank === 'Rock' && note ? html`<div class="rock-note" role="status">
          <span>${note}${river && s.dyeEnabled ? ' Direct feed stops the dye.' : ''}</span>
        </div>` : nothing}
      </section>
      <footer>
        <div class="routing">
          <strong>${text}</strong>
          <output aria-live="off">${status || (s[selected] === value ? '' : '→ ') + dialText(selected, value)}</output>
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
