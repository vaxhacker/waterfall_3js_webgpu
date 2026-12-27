import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { arrive, silent, type Source } from '../sim/arrival'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import { presetHint } from './parameter-help'
import samples from './styles/selection-swatches.css'
import styles from './styles/preset-picker.css'

export type Recipe<T extends object = Settings> = {
  name: string
  patch: Partial<T>
  /** Optional for presets which also install non-conflicting routes.
   * Evaluate only on explicit Apply, with the current authored state. */
  resolve?: (state:T) => Partial<T>
  matches?: (state:T) => boolean
  /** Subsets of a broader bank can match unrelated edits. Only identify
   * these as current when the user explicitly applied that subset. */
  partial?: boolean
  description?: string
  group?: string
}
export type Recipes<T extends object> = Readonly<Record<string, Partial<T>>> | readonly Recipe<T>[]

export function matchesRecipe<T extends object>(settings: T, patch: Partial<T>) {
  for (const raw in patch) if (Object.hasOwn(patch, raw) && settings[raw] !== patch[raw]) return false
  return true
}

function asList<T extends object>(recipes: Recipes<T>): readonly Recipe<T>[] {
  if (Array.isArray(recipes)) return recipes
  return Object.entries(recipes as Readonly<Record<string, Partial<T>>>).map(([name, patch]) => ({
    name,
    patch,
  }))
}

/** Preview and Apply by default. Color editors opt into immediate recall.
 * Both paths resolve against the current authored settings exactly once. */
export class PresetPicker<T extends object = Settings> extends LitElement {
  static override properties = {
    recipes: { attribute: false },
    swatches: { attribute: false },
    base: { attribute: false },
    preserve: { attribute: false },
    settings: { attribute: false },
    subject: {},
    hint: {},
    level: {},
    scene: { attribute: false },
    pending: { state: true },
    compact: { type: Boolean, reflect: true },
    instant: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles, samples]
  declare swatches?: Readonly<Record<string, string>>
  declare recipes: Recipes<T>
  declare base?: Partial<T>
  declare preserve?: readonly (keyof T)[]
  declare settings?: T
  declare subject: string
  declare hint?: string
  /** The instrument whose sounds these are. A silent one comes in at a level that fits. */
  declare level?: Source
  declare scene?: object
  declare compact?: boolean
  declare instant?: boolean
  declare private pending: string | undefined
  private applied: string | undefined
  private items: Recipe<T>[] = []
  private groups = new Map<string, Recipe<T>[]>()
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('subject') || changes.has('instant') || changes.has('scene')) this.pending = this.applied = undefined
    if (!changes.has('recipes') && !changes.has('base') && !changes.has('preserve') && !changes.has('hint'))
      return
    this.groups.clear()
    this.items = asList(this.recipes).map((entry) => {
      const patch = { ...this.base, ...entry.patch }
      for (const key of this.preserve ?? []) delete patch[key]
      const description = entry.description ?? this.hint ?? presetHint(patch)
      const item = description ? { ...entry, patch, description } : { ...entry, patch }
      const group = entry.group ?? ''
      const list = this.groups.get(group) ?? []
      list.push(item)
      this.groups.set(group, list)
      return item
    })
    if (!this.items.some((item) => item.name === this.pending)) this.pending = undefined
  }
  private preview(name?: string) {
    this.pending = name
    const proposal = name ? this.items.find((recipe)=>recipe.name===name) : undefined
    this.dispatchEvent(new CustomEvent('preset-preview', {
      detail: proposal ? {name:proposal.name,description:proposal.description} : undefined,
    }))
  }
  private apply(item: Recipe<T>) {
    this.applied = item.name
    if (!this.instant) this.preview()
    const changes = this.settings && item.resolve ? item.resolve(this.settings) : { ...item.patch }
    for (const key of this.preserve ?? []) delete changes[key]
    emit(this, 'tune', this.level ? arrive(this.sound, this.level, item.name, changes as Partial<Settings>, undefined, this.scene) : changes)
    emit(this, 'recipe-applied', item.name)
  }
  private get sound() { return this.settings as unknown as Settings }
  protected override render() {
    const s = this.settings
    // No sound is chosen while the instrument is silent, so each can start it.
    const off = !!s && !!this.level && silent(this.sound, this.level)
    const matches=(item:Recipe<T>)=>!!s && !off && (item.matches?.(s) ?? matchesRecipe(s,item.patch))
    // Sound programs and balances affect different fields, so both can
    // match at once. Keep the choice just applied visible until it diverges.
    const recent = this.applied && this.items.find((item) => item.name === this.applied)
    const current = recent && matches(recent) ? recent : this.items.find((item) => !item.partial && matches(item))
    const proposal = this.pending ? this.items.find((item) => item.name === this.pending) : undefined
    const chosen = proposal ?? current
    const ready = proposal && !matches(proposal) ? proposal : undefined
    const subject = this.subject.replace(/\s+(?:presets?|recipes?)$/iu, '')
    const label = subject + ' preset'
    const explain = this.instant
      ? 'Choosing a ' + label + ' changes the settings immediately.'
      : 'Browse ' + subject + ' presets. Only Apply changes the settings.'
    const help = this.instant
      ? [explain, current?.description].filter(Boolean).join(' ')
      : ready?.description ?? 'Choose a preset to review its changes before applying it.'
    const options = (items: Recipe<T>[]) =>
      items.map(
        (item) => html`<option .value=${item.name} .selected=${chosen === item}
      style=${this.swatches?.[item.name] ?? nothing} title=${item.description ?? nothing}>${item.name}</option>`,
      )
    return html`<div class="picker">
      <label part="label" for="choice">${label}</label>
      <select part="select" id="choice" ?data-swatches=${!!this.swatches} style=${chosen && this.swatches?.[chosen.name] || nothing}
        aria-label=${label} aria-description=${explain}
        data-tip=${help}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Escape' && this.pending) {
            e.stopPropagation()
            this.preview()
          }
        }}
        @change=${(e: Event) => {
          const name = (e.currentTarget as HTMLSelectElement).value
          if (!this.instant) return this.preview(name || undefined)
          const recipe = this.items.find((item) => item.name === name)
          if (recipe && !matches(recipe)) this.apply(recipe)
        }}>
        <option value="" ?disabled=${this.instant} ?hidden=${this.instant && !!chosen}
          .selected=${!chosen}>${current ? 'Current · ' + current.name : s && !off ? 'Custom' : 'Choose…'}</option>
        ${Array.from(this.groups, ([name, items]) => (name ? html`<optgroup label=${name}>${options(items)}</optgroup>` : options(items)))}
      </select>
      ${this.instant ? nothing : html`<button type="button" ?disabled=${!ready} aria-label=${'Apply ' + label}
        aria-description=${ready ? 'Apply ' + ready.name + ' to ' + subject + '. ' + help : 'Choose a different preset first.'}
        data-tip=${help} @click=${() => {
          if (ready) this.apply(ready)
        }}>Apply</button>`}
    </div>
    ${this.instant ? nothing : html`<output aria-live="polite" data-tip=${help}>${ready ? this.compact ? help : (current?.name ?? 'Custom') + ' → ' + ready.name + ' · ' + help : nothing}</output>`}
    <slot></slot>`
  }
}
customElements.define('preset-picker', PresetPicker)
