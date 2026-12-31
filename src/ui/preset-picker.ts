import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import '@waterfallsim/studio/ui/face-picker'
import { silent } from '@waterfallsim/studio/scene/arrival'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { presetHint } from '@waterfallsim/studio/ui/parameter-help'
import { asList, matchesRecipe, prepareRecipe, preservedKeys, recipeLevel, recallRecipe, type RecipeBank, type Recipe, type Recipes } from '@waterfallsim/studio/ui/recipes'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import samples from './styles/selection-swatches.css'
import styles from './styles/preset-picker.css'

export { matchesRecipe, type Recipe, type Recipes } from '@waterfallsim/studio/ui/recipes'

/** Preview and Apply by default. Color editors opt into immediate recall.
 * Both paths resolve against the current authored settings exactly once.
 * It hides under a titlebar that has these presets. */
export class PresetPicker<T extends object = Settings> extends LitElement {
  static override properties = {
    recipes: { attribute: false },
    diagrams: { attribute: false },
    swatches: { attribute: false },
    base: { attribute: false },
    settings: { attribute: false },
    subject: {},
    hint: {},
    readTime: { attribute: false },
    scene: { attribute: false },
    pending: { state: true }, saved: { state: true },
    compact: { type: Boolean, reflect: true },
    instant: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles, samples]
  declare diagrams?: Readonly<Record<string, TemplateResult>>
  declare swatches?: Readonly<Record<string, string>>
  /** An app picker and the global library can consume the same bank,
   * including its base, preserved controls and audio arrival policy. */
  private currentBank: RecipeBank<T> | undefined
  private unwatch: (() => void) | undefined
  private readonly titled = new TitledFace(this)
  private hiddenByTitle = false
  declare private saved: Recipe<T>[] | undefined

  set bank(bank: RecipeBank<T>) {
    // Lit can set the same object on every live update. Keep the subscription
    // and any pending selection until the bank actually changes.
    if (this.currentBank === bank) return
    const { recipes, base } = bank
    Object.assign(this, { recipes, base })
    this.currentBank = bank
    if (this.isConnected) void this.connectLibrary(bank)
  }

  override connectedCallback() {
    super.connectedCallback()
    if (this.currentBank) void this.connectLibrary(this.currentBank)
  }

  override disconnectedCallback() {
    this.disconnectLibrary()
    super.disconnectedCallback()
  }

  private disconnectLibrary() {
    this.unwatch?.()
    this.unwatch = undefined
  }

  private async connectLibrary(bank: RecipeBank<T>) {
    this.disconnectLibrary()
    this.saved = undefined
    // Standalone pickers keep working even if the optional library chunk fails.
    const module = await import('@waterfallsim/studio/ui/app-presets').catch(() => undefined)
    if (!this.isConnected || this.currentBank !== bank) return
    const library = module?.libraryFor(bank)
    if (!library) return
    const reload = () => {
      this.saved = library.saved().map(({ name, patch, recall }) => ({
        name, patch: patch as Partial<T>,
        resolve: settings => recall(settings as unknown as Settings) as Partial<T>,
      }))
    }
    this.unwatch?.()
    this.unwatch = library.watch(reload)
    reload()
  }

  declare recipes: Recipes<T>
  declare base?: Partial<T>
  private preserve: readonly (keyof T)[] | undefined
  declare settings?: T
  declare subject: string
  declare hint?: string
  declare readTime?: () => number
  declare scene?: object
  declare compact?: boolean
  declare instant?: boolean
  declare private pending: string | undefined
  private applied: string | undefined
  private items: Recipe<T>[] = []
  private groups = new Map<string, Recipe<T>[]>()
  protected override willUpdate(changes: PropertyValues) {
    // Restore only a picker we hid ourselves.
    if (this.titled.on && !this.hidden) this.hidden = this.hiddenByTitle = true
    else if (!this.titled.on && this.hiddenByTitle) this.hidden = this.hiddenByTitle = false
    if (changes.has('subject') || changes.has('instant') || changes.has('scene')) this.pending = this.applied = undefined
    const preserve = preservedKeys(this.currentBank, this.settings)
    if (!changes.has('saved') && !changes.has('recipes') && !changes.has('base') && preserve === this.preserve && !changes.has('hint'))
      return
    this.preserve = preserve
    this.groups.clear()
    this.items = asList(this.recipes).map((entry) => {
      const prepared = prepareRecipe(entry, this.base, this.preserve)
      const description = entry.description ?? this.hint ?? presetHint(prepared.patch)
      const item = description ? { ...prepared, description } : prepared
      const group = entry.group ?? ''
      const list = this.groups.get(group) ?? []
      list.push(item)
      this.groups.set(group, list)
      return item
    })
    if (this.saved?.length) {
      this.groups.set('My presets', this.saved)
      this.items.push(...this.saved)
    }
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
    // A user snapshot already has its own mix, levels and exact settings.
    const bank = this.saved?.includes(item) ? undefined : this.currentBank
    emit(this, 'tune', recallRecipe(item, this.settings, bank, this.scene, this.readTime?.()))
    emit(this, 'recipe-applied', item.name)
  }
  private get sound() { return this.settings as unknown as Settings }
  protected override render() {
    if (this.titled.on) return nothing
    const s = this.settings
    // No sound is chosen while the instrument is silent, so each can start it.
    const level = recipeLevel(this.currentBank, s)
    const off = !!s && !!level && silent(this.sound, level)
    const matches=(item:Recipe<T>)=>!!s && (!off || this.saved?.includes(item)) && (item.matches?.(s) ?? matchesRecipe(s,item.patch))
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
    if (this.instant && this.diagrams) {
      const choose = (event: CustomEvent<string>) => {
        event.stopPropagation()
        const recipe = this.items.find(item => item.name === event.detail)
        if (recipe && !matches(recipe)) this.apply(recipe)
      }
      return html`<div class="picker">
        <span part="label">${label}</span>
        <face-picker .label=${label} .hint=${explain} data-tip=${help}
          .value=${current?.name} .placeholder=${s && !off ? 'Custom' : 'Choose…'}
          .options=${this.items.map(({ name, group }) => ({ id: name, label: name, group, diagram: this.diagrams?.[name] }))}
          @choose=${choose}></face-picker>
      </div>`
    }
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
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key === 'Escape' && this.pending) {
            e.stopPropagation()
            this.preview()
          }
        })}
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
