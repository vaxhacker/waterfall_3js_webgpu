import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import { presetHint } from './parameter-help'
import recipeStyles from './styles/recipe-grid.css'

export type Recipe<T extends object = Settings> = {
  name: string
  patch: Partial<T>
  description?: string
}
type Recipes<T extends object> = Readonly<Record<string, Partial<T>>> | readonly Recipe<T>[]

export function matchesRecipe<T extends object>(settings: T, patch: Partial<T>) {
  return (Object.keys(patch) as (keyof T)[]).every((key) => settings[key] === patch[key])
}

/** Accept a simple preset map or named, individually described patches. */
export class RecipeButtons<T extends object = Settings> extends LitElement {
  static override properties = {
    recipes: { attribute: false },
    base: { attribute: false },
    preserve: { attribute: false },
    settings: { attribute: false },
    subject: {},
    hint: {},
    grid: { type: Boolean, reflect: true },
  }
  declare recipes: Recipes<T>
  declare base?: Partial<T>
  declare preserve?: readonly (keyof T)[]
  declare settings?: T
  declare subject: string
  declare hint?: string
  declare grid: boolean
  static override styles = [...foundation, recipeStyles]
  private items: Recipe<T>[] = []

  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('recipes') && !changes.has('base') && !changes.has('preserve') && !changes.has('hint'))
      return
    const entries: readonly Recipe<T>[] = Array.isArray(this.recipes)
      ? this.recipes
      : Object.entries(this.recipes).map(([name, patch]) => ({ name, patch }))
    // Normalize once per bank. A live volume or nozzle move must neither affect
    // the active match nor be reset to an old value when a recipe is applied.
    this.items = entries.map((entry) => {
      const patch = { ...this.base, ...entry.patch }
      for (const key of this.preserve ?? []) delete patch[key]
      const description = entry.description ?? this.hint ?? presetHint(patch)
      return description ? { ...entry, patch, description } : { ...entry, patch }
    })
  }

  private apply(recipe: Recipe<T>) {
    const patch = { ...recipe.patch }
    if (this.settings) {
      for (const key of this.preserve ?? []) Object.assign(patch, { [key]: this.settings[key] })
    }
    emit(this, 'tune', patch)
    emit(this, 'recipe-applied', recipe.name)
  }

  protected override render() {
    return html`<div role="group" aria-label=${this.subject}>
      ${repeat(
        this.items,
        (item) => item.name,
        (item) => {
          const hint = item.description ?? `Set ${this.subject} to ${item.name}.`
          return html`<button
            type="button"
            aria-pressed=${this.settings ? matchesRecipe(this.settings, item.patch) : nothing}
            aria-description=${hint}
            data-tip=${hint}
            @click=${() => this.apply(item)}
          >
            ${item.name}
          </button>`
        },
      )}
      <slot></slot>
    </div>`
  }
}
customElements.define('recipe-buttons', RecipeButtons)
