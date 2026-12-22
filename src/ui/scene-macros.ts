import { ownerIcon } from './app-activity'
import './macro-target'
import './macro-look-picker'
import './macro-preset-picker'
import './panel-surface'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { macroKeys, sceneMasters, type MacroTarget, type SceneMacro } from '../sim/macro-dials'
import type { MacroLook } from '../sim/macro-look'
import { lookFor } from '../sim/macro-schemes'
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
import { controlShape } from './control-face'
import { SettingsPanel, type SliderDress } from './fields'
import { icon } from './icons'
import { pathFor } from './paths'
import styles from './styles/scene-macros.css'

// The browser sends storage events only to other documents. The floating
// and inline panels in this document also need to notice each other's saves.
const banks = new EventTarget()

export class SceneMacros extends SettingsPanel {
  static override properties = {
    base: { attribute: false },
    scene: {},
    performing: { type: Boolean },
    editing: { state: true },
    query: { state: true },
    notice: { state: true },
    saved: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare base: Settings
  declare scene?: string
  declare performing?: boolean
  declare private editing: number | undefined
  declare private query?: string
  declare private notice?: string
  declare private saved: string | undefined

  private get storage() {
    return 'cascade.macros.v1.' + (this.scene ?? 'current')
  }
  /** One entry per macro. A moving fader redraws this panel on every frame,
   * so keep the same objects until the look, the scene or a group changes. */
  private dresses: SliderDress[] = []
  private dressed = ''
  private dress(look: MacroLook, slots: readonly SceneMacro[]) {
    const roll = this.scene ?? ''
    const groups = [...new Set(slots.map(slot => slot.section ?? 'Scene'))]
    const tones = slots.map(slot => groups.indexOf(slot.section ?? 'Scene'))
    const key = [roll, look.control, look.label, ...tones].join('/')
    if (key !== this.dressed) {
      this.dressed = key
      this.dresses = tones.map((tone, i) =>
        ({ control: look.control, label: look.label, roll, seed: `${roll}/${macroKeys[i]}`, tone }))
    }
    return this.dresses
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
      this.notice = 'Setup recalled.'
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
    if (!targets.length) this.focusSearch()
  }
  private focusSearch() {
    this.renderRoot.querySelector<HTMLInputElement>('section input[type=search]')?.focus({ preventScroll: true })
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
      <label>Section
        <input type="text" aria-label="Section name" placeholder="Scene"
          aria-description="Group consecutive faders under one heading. Leave blank for Scene."
          maxlength=${macroLabelLimit} .value=${slot.section ?? ''}
          @keydown=${(event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') return
            event.stopPropagation()
            event.preventDefault()
            const input = event.currentTarget as HTMLInputElement
            if (event.key === 'Escape') input.value = slot.section ?? ''
            input.blur()
          }}
          @change=${(event: Event) => {
            const input = event.currentTarget as HTMLInputElement
            input.value = input.value.trim()
            if (scene !== this.scene || input.value === (slot.section ?? '')) return
            const { label, targets } = slot
            this.replace(i, input.value ? { label, targets, section: input.value } : { label, targets })
          }}/>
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
          this.renderRoot.querySelector<HTMLButtonElement>('button:is(.pin, .assign)[aria-expanded="true"]')?.focus()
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
    const hasSections = slots.some(slot => slot.section)
    const heading = (i: number) => slots[i]?.section ?? 'Scene'
    const look = lookFor(this.base, scene)
    const plain = look.wallpaper === 'Plain' && look.control === 'Slider' && look.label === 'Plain'
    const dresses = plain ? [] : this.dress(look, slots)
    const key = (i: number) => scene + ':' + macroKeys[i]
    const row = (i: number) => {
      const slot = slots[i]!
      const open = this.editing === i
      const assigned = slot.targets.length > 0
      const action = assigned ? 'Edit' : 'Assign slider to'
      const edit = html`<button type="button"
        class=${assigned ? 'pin' : 'assign'}
        data-setting=${assigned ? nothing : macroKeys[i]}
        aria-label=${`${action} macro ${i + 1} · ${slot.label}`}
        aria-expanded=${open}
        aria-description=${assigned ? `Edit ${slot.targets.map((t) => sliderLabel(t.key)).join(', ')}` : 'Assign sliders to this macro.'}
        @click=${async () => {
          this.editing = open ? undefined : i
          this.query = this.notice = ''
          if (!assigned && !open) {
            await this.updateComplete
            this.focusSearch()
          }
        }}>
        ${assigned ? icon('sliders', 16) : html`<span>${slot.label}</span><strong>Assign slider…</strong>`}
      </button>`
      return html`<div @tune=${guard}>
        ${assigned ? this.slider(macroKeys[i]!, slot.label, edit, false, undefined, dresses[i]) : edit}
        ${open ? this.editor(i, slot) : nothing}
      </div>`
    }
    const all = slots.map((_, i) => i)
    // Consecutive macros with one section name stand together on the panel.
    const starts = all.filter(i => i === 0 || heading(i) !== heading(i - 1))
    const title = (i: number) => hasSections ? html`<h3>${heading(i)}</h3>` : nothing
    return html`${keyed(scene, html`<macro-preset-picker .base=${this.base}
        .scene=${scene} @tune=${guard}></macro-preset-picker>`)}
      <div class="tools">
        <button
          @click=${() => this.tune(sceneMasters.defaults)}
          aria-description="Set every macro to 50%."
        >
          Center all
        </button>
        <button
          @click=${this.remember}
          aria-description="Store the assignments, positions and named presets for this scene in this browser."
        >
          Store setup
        </button>
        <button
          ?disabled=${!this.saved}
          @click=${this.recall}
          aria-description="Recall the assignments, positions and named presets stored for this scene on this device."
        >
          Recall setup
        </button>
        <macro-look-picker .look=${this.base.macroLook} .scene=${scene} @tune=${guard}
          .names=${[slots[0], slots.find(slot => heading(slots.indexOf(slot)) !== heading(0)) ?? slots[1]].map(slot => slot?.label ?? '')}></macro-look-picker>
        <slot name="transport"></slot>
      </div>
      ${
        this.notice
          ? html`<small role="status">${this.notice}</small>`
          : this.performing
            ? html`<small>Move a fader to take control for this shot.</small>`
            : nothing
      }
      ${plain
        ? repeat(all, key, i => html`${starts.includes(i) ? title(i) : nothing}${row(i)}`)
        : html`<panel-surface .kind=${look.wallpaper} data-shape=${controlShape(look.control)}>
            ${repeat(starts, key, (from, n) => html`<div class="group">
              ${title(from)}${repeat(all.slice(from, starts[n + 1]), key, row)}
            </div>`)}
          </panel-surface>`}`
  }
}
customElements.define('scene-macros', SceneMacros)
