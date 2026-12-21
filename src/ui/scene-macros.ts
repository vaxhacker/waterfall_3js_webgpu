import { ownerIcon } from './app-activity'
import './macro-target'
import './variation-editor'
import { variationPatch } from '../sim/macro-library'
import './performance-pad'
import { macroVariations } from '../sim/macro-variations'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { macroKeys, sceneMasters, type MacroTarget, type SceneMacro } from '../sim/macro-dials'
import {
  availableTarget,
  macroLabelLimit,
  macros,
  makeTarget,
  maxMacroTargets,
  packMacros,
  targetValue,
  unpackMacros,
} from '../sim/macros'
import type { Parameter, Settings } from '../sim/settings'
import { searchSettings, sliderLabel } from './catalog'
import { SettingsPanel } from './fields'
import { icon } from './icons'
import { pathFor } from './paths'
import styles from './styles/scene-macros.css'

// The browser sends storage events only to other documents. The floating
// and inline panels in this document also need to notice each other's saves.
const banks = new EventTarget()

export class SceneMacros extends SettingsPanel {
  static override properties = {
    base: { attribute: false },
    audition: { attribute: false },
    scene: {},
    performing: { type: Boolean },
    editing: { state: true },
    query: { state: true },
    notice: { state: true },
    saved: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare base: Settings
  declare audition?: (patch: Partial<Settings>) => () => void
  declare scene?: string
  declare performing?: boolean
  declare private editing: number | undefined
  declare private query?: string
  declare private notice?: string
  declare private saved: string | undefined

  private get storage() {
    return 'cascade.macros.v1.' + (this.scene ?? 'current')
  }
  private refreshBank = (event?: StorageEvent | Event) => {
    if (event instanceof StorageEvent && event.key && event.key !== this.storage) return
    try {
      this.saved = localStorage.getItem(this.storage) ?? undefined
    } catch {
      // A full scene link still works when browser storage is disabled.
      this.saved = undefined
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    banks.addEventListener('change', this.refreshBank)
    window.addEventListener('storage', this.refreshBank)
    if (this.hasUpdated) this.refreshBank()
  }
  override disconnectedCallback() {
    banks.removeEventListener('change', this.refreshBank)
    window.removeEventListener('storage', this.refreshBank)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues) {
    if (!this.hasUpdated || changed.has('scene')) {
      this.query = this.notice = ''
      this.editing = undefined
      this.refreshBank()
    }
  }

  private remember() {
    try {
      localStorage.setItem(this.storage, packMacros(this.base))
      banks.dispatchEvent(new Event('change'))
      this.notice = 'Saved for this scene on this device.'
    } catch {
      this.notice = 'Storage unavailable. Copy URL keeps all macro settings.'
    }
  }
  private recall() {
    if (!this.saved) return
    try {
      this.tune(unpackMacros(this.saved))
      this.notice = 'Assignments and positions recalled.'
      this.editing = undefined
    } catch {
      this.notice = 'This saved mapping could not be loaded.'
    }
  }

  private replace(i: number, slot: SceneMacro, patch: Partial<Settings> = {}) {
    this.tune({ ...patch, macroMap: macros(this.base).map((m, j) => (i === j ? slot : m)) })
  }
  private assignment(i: number, slot: SceneMacro, key: Parameter, next: MacroTarget | null) {
    const targets = slot.targets.flatMap((t) => (t.key !== key ? [t] : next ? [next] : []))
    const value = next && targetValue(next, this.base[macroKeys[i]!])
    this.replace(i, { ...slot, targets }, value == null ? {} : { [key]: value })
  }
  private add(i: number, key: Parameter) {
    const target = makeTarget(this.base, macroKeys[i]!, key)
    // One owner per child. Moving an existing mapping is explicit in the
    // search results. Removing or moving it leaves the live dial in place.
    const macroMap = macros(this.base).map((slot, j) => {
      const targets = slot.targets.filter((t) => t.key !== key)
      if (i === j) targets.push(target)
      return { ...slot, targets }
    })
    this.tune({ macroMap })
    this.query = ''
  }
  private pads() {
    const scene = this.scene
    return html`<div class="performance">
      <div class="pads" role="group" aria-label="Scene variations">
        ${repeat(
          macroVariations(this.base),
          (_, i) => scene + ':' + i,
          ({ name, description, positions }) => {
            const patch = variationPatch(this.base,positions)
            return html`<performance-pad
              .label=${name}
              .levels=${positions}
              .hint=${description}
              .active=${macroKeys.every((key, i) => Math.abs(this.settings[key] - positions[i]!) < 0.051)}
              .preview=${this.audition && (() => this.audition!(patch))}
              @activate=${() => {
                if (this.scene === scene) {
                  this.tune(patch)
                  this.notice = ''
                }
              }}
            ></performance-pad>`
          },
        )}
      </div>
      ${this.audition ? html`<small>Hold to audition · Tap to apply</small>` : nothing}
    </div>`
  }
  private editor(i: number, slot: SceneMacro) {
    const scene = this.scene
    const map = macros(this.base)
    const matches = this.query?.trim()
      ? searchSettings(this.query)
          .filter((key): key is Parameter => availableTarget(key) && !slot.targets.some((t) => t.key === key))
          .slice(0, 8)
      : []
    return html`<section aria-label=${'Assignments for ' + slot.label}>
      <label
        >Name
        <input
          type="text"
          aria-description="Rename this fader for the current scene. Enter applies the name and Escape cancels."
          maxlength=${macroLabelLimit}
          .value=${slot.label}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return
            e.stopPropagation()
            e.preventDefault()
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') input.value = slot.label
            input.blur()
          }}
          @change=${(e: Event) => {
            const input = e.currentTarget as HTMLInputElement
            const label = input.value.trim() || slot.label
            input.value = label
            if (scene === this.scene && label !== slot.label) this.replace(i, { ...slot, label })
          }}
      /></label>
      <label>Stop
        <select aria-label="Set ${slot.label} only"
          aria-description="Move just this fader to its position in a variation. The other faders stay put."
        @change=${(event: Event) => {
          const select = event.target as HTMLSelectElement
          if (scene === this.scene && select.value) this.tune({ [macroKeys[i]!]: Number(select.value) })
          select.selectedIndex = 0
        }}>
          <option value="">Pick one position…</option>
          ${macroVariations(this.base).map(
            ({ name, positions }) => html`<option value=${positions[i]}>${name} · ${positions[i]}%</option>`,
          )}
        </select>
      </label>
      ${repeat(
        slot.targets,
        (t) => t.key,
        (t) =>
          html`<macro-assignment
            .target=${t}
            .value=${this.settings[t.key]}
            @edit-assignment=${(event: CustomEvent<MacroTarget | null>) => {
              if (scene === this.scene) this.assignment(i, slot, t.key, event.detail)
            }}
          ></macro-assignment>`,
      )}
      ${
        slot.targets.length >= maxMacroTargets
          ? html`<small>Remove a slider to assign another.</small>`
          : html`<input
                type="search"
                aria-label="Add slider"
                aria-description="Search by slider name or section. Choosing an assigned slider moves it here from its previous macro."
                placeholder="Add a slider…"
                .value=${this.query ?? ''}
                @input=${(event: Event) => {
                  this.query = (event.target as HTMLInputElement).value
                }}
              />
              ${matches.map((key) => {
                const owner = map.find((other) => other.targets.some((t) => t.key === key))
                return html`<button type="button" class="result"
                  aria-description=${owner
                    ? `Move this slider from ${owner.label} to ${slot.label}.`
                    : `Assign this slider to ${slot.label}.`}
                  @click=${() => this.add(i, key)}>
                  ${sliderLabel(key)}<small
                    >${ownerIcon(key, pathFor(key))}${owner ? 'Move from ' + owner.label + ' · ' : ''}${pathFor(key)}</small
                  >
                </button>`
              })}
              ${this.query?.trim() && !matches.length ? html`<small>No other matching sliders.</small>` : nothing}`
      }
      <button
        class="done"
        aria-description="Close assignments and keep your changes."
        @click=${() => {
          this.renderRoot.querySelector<HTMLButtonElement>('button.pin[aria-expanded="true"]')?.focus()
          this.editing = undefined
        }}
      >
        Done
      </button>
    </section>`
  }
  protected override render() {
    const slots = macros(this.base)
    // Removing a focused exact-value editor can commit it on blur. Ignore
    // that final event if its slider belonged to the previous scene.
    const scene = this.scene
    const guard = (event: Event) => {
      if (scene !== this.scene) event.stopPropagation()
    }
    return html`<div class="tools">
        <button
          @click=${() => {
            const held = this.base.macroLibrary.locks
            const patch = {...sceneMasters.defaults} as Partial<Settings>
            for (const [i,key] of macroKeys.entries()) if(held & (1<<i))delete patch[key]
            this.tune(patch)
          }}
          aria-description="Set unlocked macros to 50%."
        >
          Center all
        </button>
        <button
          @click=${this.remember}
          aria-description="Save the assignments and positions for this preset in this browser."
        >
          Store
        </button>
        <button
          ?disabled=${!this.saved}
          @click=${this.recall}
          aria-description="Load the stored macros for this preset on this device."
        >
          Recall
        </button>
        <slot name="transport"></slot>
      </div>
      ${
        this.notice
          ? html`<small role="status">${this.notice}</small>`
          : this.performing
            ? html`<small>Move a fader to take control for this shot.</small>`
            : nothing
      }
      ${this.pads()}
      <variation-editor .scene=${this.scene} .base=${this.base} .settings=${this.settings}
        .audition=${this.audition}></variation-editor>
      ${repeat(
        macroKeys,
        (key) => scene + ':' + key,
        (key, i) => {
          const slot = slots[i]!
          const open = this.editing === i
          return html`<div @tune=${guard}>
          ${this.slider(
            key,
            slot.label,
            html`<button
              class="pin"
              aria-label=${'Edit macro ' + (i + 1) + ' · ' + slot.label}
              aria-expanded=${open}
              aria-description=${slot.targets.length ? 'Edit ' + slot.targets.map((t) => sliderLabel(t.key)).join(', ') : 'Assign sliders to this macro.'}
              @click=${() => {
                this.editing = open ? undefined : i
                this.query = this.notice = ''
              }}
            >
              ${icon('sliders', 16)}
            </button>`,
          )}
          ${open ? this.editor(i, slot) : nothing}
        </div>`
        },
      )}`
  }
}
customElements.define('scene-macros', SceneMacros)
