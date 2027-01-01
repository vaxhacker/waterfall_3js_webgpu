import { html, nothing, type SVGTemplateResult } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { settingScale } from '@waterfallsim/studio/scene/value-scale'
import { advice } from '@waterfallsim/studio/ui/advice'
import { choices, isChoice, isSwitch } from '@waterfallsim/studio/ui/catalog'
import '@waterfallsim/studio/ui/choice-list'
import type { ConsoleControl } from '@waterfallsim/studio/ui/console-control'
import { glyph } from '@waterfallsim/studio/ui/console-glyphs'
import '@waterfallsim/studio/ui/drag-value'
import { emit } from '@waterfallsim/studio/ui/events'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { matchesRecipe, type Recipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/round-meter'
import '@waterfallsim/studio/ui/slide-switch'
import part from './styles/console-part.css'
import styles from './styles/setting-bank.css'

export interface Entry {
  key: Field
  /** A short name for the tab. The full one is in the reading's label. */
  label: string
  /** One line on what the number means. */
  note: string
  /** Draw the value on the dial in place of its hand. */
  face?: ((value: number, position: number) => SVGTemplateResult) | undefined
}
export interface Bank {
  title: string
  entries?: readonly Entry[]
  /** A bank of presets. Choosing one applies it at once. */
  recipes?: readonly Recipe[]
  base?: Partial<Settings>
  preserve?: readonly (keyof Settings)[]
  note?: string
}

/** A value as a console shows it: a true minus and no trailing zeros. */
export function reading(key: Parameter, value: number) {
  const [, , , , unit] = controls[key]
  const n = Number(value.toFixed(5))
  return (n < 0 ? '−' : '') + Math.abs(n) + (/^[°×%]$/.test(unit) || !unit ? unit : ' ' + unit)
}

/** The deeper settings of an instrument, at most three at a time: tabs, a
 * round dial for the chosen one and its number to drag or type. Styles and
 * switches answer in the same space. The foot leads to the banks before and
 * after. The owner holds `bank` and `chosen`, and hears about both through
 * `bank-change`. `use-setting` names the setting whose mapping to show, or
 * nothing. Edits arrive as `tune`. */
export class SettingBank extends SettingsPanel {
  static override properties = {
    ...super.properties, scene: { attribute: false }, live: { attribute: false }, banks: { attribute: false }, bank: { type: Number }, chosen: {}, used: {},
    size: { type: Number }, subject: {}, wide: { type: Boolean, reflect: true },
  }
  static override styles = [part, styles]
  /** Settings after mapping. */
  declare live?: Settings | undefined
  declare banks: readonly Bank[]
  declare bank: number
  declare chosen?: Field | undefined
  /** The setting whose mapping the owner shows. */
  declare used?: Field | undefined
  /** Choices on one page. */
  declare size: number
  /** What the settings belong to, for their full names. */
  declare subject: string
  declare wide?: boolean
  declare scene?: object | undefined

  constructor() {
    super()
    this.banks = []
    this.bank = 0
    this.size = 5
    this.subject = ''
  }
  private get current(): Bank { return this.banks[this.bank] ?? this.banks[0] ?? { title: '' } }
  private get entry() {
    const entries = this.current.entries
    return entries?.find(({ key }) => key === this.chosen) ?? entries?.[0]
  }
  private go(bank: number, key?: Field) {
    emit(this, 'bank-change', { bank, key: key ?? this.banks[bank]?.entries?.[0]?.key })
  }
  private use(key: Field | undefined) {
    if (key !== this.used) emit(this, 'use-setting', key)
  }
  private apply(recipe: Recipe) {
    const { base, preserve } = this.current
    const patch = recipe.resolve ? recipe.resolve(this.settings) : { ...base, ...recipe.patch }
    for (const key of preserve ?? []) delete patch[key]
    if (!matchesRecipe(this.settings, patch)) this.tune(patch)
    emit(this, 'recipe-applied', recipe.name)
  }
  /** The dial and its number report through this element alone. */
  private hear(key: Parameter) {
    const own = <T>(act: (part: ConsoleControl, detail: T) => void) => (e: CustomEvent<T>) => {
      e.stopPropagation()
      const part = e.currentTarget as ConsoleControl
      if (part.isConnected && part.scene === this.scene && part.binding === key && this.entry?.key === key) act(part, e.detail)
    }
    return {
      input: own<number>((part, value) => {
        const edit = { [key]: value }
        if (value !== this.settings[key] && part.record(this.settings, edit)) this.tune(edit)
      }),
      use: own(() => this.use(key)),
      done: own(() => this.use(undefined)),
      quiet: (e: Event) => e.stopPropagation(),
      cancel: own(part => {
        const patch = part.rollback(this.settings)
        if (Object.keys(patch).length) this.tune(patch)
      }),
    }
  }

  private number(key: Parameter, { label, face }: Entry) {
    const value = this.settings[key], scale = settingScale(key), on = this.hear(key), unit = controls[key][4]
    const name = `${this.subject} ${label.toLowerCase()}`.trim(), text = reading(key, value)
    const live = this.live?.[key] ?? value
    return html`<div class="gauge" data-setting=${key}>
        <drag-value .scene=${this.scene} .binding=${key} .label=${name} .value=${value} .text=${text} .unit=${/^[°×%]$/.test(unit) || !unit ? unit : ' ' + unit} .scale=${scale}
          .active=${this.used === key} .whole=${controls[key][3] === 1} .help=${advice[key]}
          @value-input=${on.input} @value-use=${on.use} @value-done=${on.done} @drag-start=${on.quiet} @drag-end=${on.quiet} @drag-cancel=${on.cancel}></drag-value>
        <round-meter .scene=${this.scene} .binding=${key} .label=${name} .value=${value} .text=${text} .scale=${scale} .face=${face?.(value, scale.to(value))}
          .active=${this.used === key} .help=${advice[key]}
          @value-input=${on.input} @value-use=${on.use} @value-done=${on.done} @drag-start=${on.quiet} @drag-end=${on.quiet} @drag-cancel=${on.cancel}></round-meter>
        ${Math.abs(live - value) > 1e-9 ? html`<output class="live" aria-live="off">→ ${reading(key, live)}</output>` : nothing}
      </div>`
  }
  private body() {
    const { recipes, base, preserve } = this.current, s = this.settings
    if (recipes) {
      const on = recipes.find(item => {
        const patch = { ...base, ...item.patch }
        for (const key of preserve ?? []) delete patch[key]
        return item.matches?.(s) ?? (!item.resolve && matchesRecipe(s, patch))
      })
      return html`<choice-list .label=${this.current.title} .size=${this.size} .selected=${on?.name} look="list"
        .choices=${recipes.map(({ name, description }) => ({ id: name, label: name, help: description }))}
        @choose=${(e: CustomEvent<string>) => {
          e.stopPropagation()
          const recipe = recipes.find(({ name }) => name === e.detail)
          if (recipe) this.apply(recipe)
        }}></choice-list>`
    }
    const { entry } = this
    if (!entry) return nothing
    const { key, label } = entry
    if (isChoice(key)) return html`<choice-list data-setting=${key} .label=${choices[key][0]} .size=${this.size} .selected=${s[key]} look="list"
      .choices=${choices[key][1].map(name => ({ id: name, label: name, help: advice[key] }))} @choose=${(e: CustomEvent<string>) => {
        e.stopPropagation()
        this.use(key)
        this.tune({ [key]: e.detail })
      }}></choice-list>`
    if (isSwitch(key)) return html`<div class="switch"><slide-switch data-setting=${key} .label=${label} .checked=${s[key]} .help=${advice[key]}
      @switch-change=${(e: CustomEvent<boolean>) => {
        e.stopPropagation()
        this.use(key)
        this.tune({ [key]: e.detail })
      }}></slide-switch><p>${advice[key]}</p></div>`
    return this.number(key as Parameter, entry)
  }
  protected override render() {
    const { entries } = this.current, count = this.banks.length
    const previous = (this.bank - 1 + count) % count, next = (this.bank + 1) % count
    return html`${entries && entries.length > 1 ? html`<choice-list class="tabs" look="tabs" .label=${this.current.title} .selected=${this.entry?.key}
        .choices=${entries.map(({ key, label }) => ({ id: key, label }))} @choose=${(e: CustomEvent<Field>) => {
          e.stopPropagation()
          if (e.detail === this.entry?.key) return this.use(this.used ? undefined : e.detail)
          this.go(this.bank, e.detail)
        }}></choice-list>` : html`<h4>${entries?.[0]?.label ?? this.current.title}</h4>`}
      <div class="body">${this.body()}</div>
      ${count > 1 ? html`<div class="foot">
        ${count > 2 ? html`<button type="button" class="lit" aria-label=${'Back to ' + this.banks[previous]?.title} @click=${() => this.go(previous)}>${glyph('previous')}</button>` : nothing}
        <button type="button" class="lit next" @click=${() => this.go(next)}><span>${this.banks[next]?.title}</span>${glyph('next')}</button></div>` : nothing}`
  }
}
customElements.define('setting-bank', SettingBank)
