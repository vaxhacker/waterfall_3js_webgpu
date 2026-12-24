import { ownerIcon } from './app-activity'
import type { MacroAssignment } from './macro-target'
import './macro-target'
import type { MacroLookPicker } from './macro-look-picker'
import './macro-look-picker'
import './macro-preset-picker'
import './panel-surface'
import './tape-label'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { macroKeys, type MacroTarget, type SceneMacro } from '../sim/macro-dials'
import type { MacroLook } from '../sim/macro-look'
import { lookFor, matchingScheme } from '../sim/macro-schemes'
import { macroTour } from '../sim/macro-sessions'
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
import type { Wearing } from '../sim/slides'
import { ActionMenu, type Action } from './action-menu'
import { searchSettings, sliderLabel } from './catalog'
import { isKnob } from './control-face'
import { emit } from './events'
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
    wearing: { attribute: false },
    tour: {},
    tourName: {},
    editing: { state: true },
    query: { state: true },
    notice: { state: true },
    saved: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare base: Settings
  declare scene?: string
  /** From halfway through a fade, the scene to look like. Edits still go to `scene`. */
  declare wearing?: Wearing | undefined
  /** Set when the app can play the macro tour, and while it plays. */
  declare tour?: 'ready' | 'playing' | undefined
  /** What the playing tour is called. Any tour can open this panel. */
  declare tourName?: string | undefined
  declare private editing: number | undefined
  declare private query?: string
  declare private notice?: string
  declare private saved: string | undefined

  private get storage() {
    return 'cascade.macros.v1.' + (this.scene ?? 'current')
  }
  /** One entry per macro. A moving fader redraws this panel on every frame,
   * so keep the same objects until the look or the scene changes. */
  private dresses: SliderDress[] = []
  private dressed = ''
  private dress({ wallpaper, control, label }: MacroLook, scene: string | undefined, count: number) {
    const key = [scene, wallpaper, control, label, count].join('/')
    if (key !== this.dressed) {
      this.dressed = key
      const inlaid = wallpaper !== 'Plain'
      this.dresses = macroKeys.slice(0, count).map(name => ({ control, label, wall: wallpaper, inlaid, seed: `${scene}/${name}` }))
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
    this.say()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues) {
    if (!this.hasUpdated || changed.has('scene')) {
      this.query = ''
      this.say()
      this.editing = undefined
      this.refreshBank()
    }
  }

  private quiet: ReturnType<typeof setTimeout> | undefined
  /** Good news leaves the display by itself. A problem stays until the next act. */
  private say(notice = '', passing = false) {
    clearTimeout(this.quiet)
    this.notice = notice
    if (passing) this.quiet = setTimeout(() => { this.notice = '' }, 2600)
  }
  private remember() {
    try {
      localStorage.setItem(this.storage, packMacros(this.base))
      banks.dispatchEvent(new Event('change'))
      this.say('Setup stored on this device', true)
    } catch {
      this.say('Storage unavailable. Copy URL keeps all macro settings.')
    }
  }
  private recall() {
    if (!this.saved) return
    try {
      this.tune(unpackMacros(this.saved))
      this.say('Setup recalled', true)
      this.editing = undefined
    } catch {
      this.say('This stored setup could not be loaded.')
    }
  }

  private act(event: CustomEvent<string>) {
    this.say()
    const { detail } = event
    if (detail === 'store') this.remember()
    else if (detail === 'recall') this.recall()
    else if (detail === 'tour') emit(this, 'toggle-tour', null)
    else if (detail === 'look') {
      const [menu] = event.composedPath()
      if (menu instanceof ActionMenu)
        this.renderRoot.querySelector<MacroLookPicker>('macro-look-picker')!.show(menu.key)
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
  /** The editor opens under its row, which can be the last one in view. */
  private async showEditor(search: boolean) {
    await this.updateComplete
    const editor = this.renderRoot.querySelector('section')
    if (!editor) return
    if (search) this.focusSearch()
    await Promise.all([...editor.querySelectorAll<MacroAssignment>('macro-assignment')].map(row => row.updateComplete))
    editor.scrollIntoView({ block: 'nearest' })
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
    const worn = this.wearing?.scene ?? scene
    const look = lookFor(this.wearing?.settings ?? this.base, worn)
    const plain = look.wallpaper === 'Plain' && look.control === 'Slider' && look.label === 'Plain'
    const dresses = plain ? [] : this.dress(look, worn, slots.length)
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
        @click=${() => {
          this.editing = open ? undefined : i
          this.query = ''
          this.say()
          if (!open) void this.showEditor(!assigned)
        }}>
        ${assigned ? icon('sliders', 16) : html`${look.label === 'Masking tape'
          ? html`<tape-label .text=${slot.label} .seed=${`${scene}/${macroKeys[i]}`}></tape-label>` : nothing
        }<span>${slot.label}</span>${icon('plus', 16)}<strong>Assign slider…</strong>`}
      </button>`
      return html`<div @tune=${guard}>
        ${assigned ? this.slider(macroKeys[i]!, slot.label, edit, false, undefined, dresses[i]) : edit}
        ${open ? this.editor(i, slot) : nothing}
      </div>`
    }
    const all = slots.map((_, i) => i)
    // Consecutive macros with one section name stand together on the panel.
    const starts = all.filter(i => i === 0 || heading(i) !== heading(i - 1))
    const playing = this.tour === 'playing'
    const tourName = playing && this.tourName || macroTour.name
    const rows: Action[] = [
      { id: 'store', label: 'Store setup', apart: true,
        hint: 'Store the assignments, positions, named presets and look for this scene in this browser.' },
      ...(this.saved ? [{ id: 'recall', label: 'Recall setup',
        hint: 'Bring back the assignments, positions, named presets and look stored for this scene.' }] : []),
      { id: 'look', label: 'Look…', apart: true, detail: (this.base.macroLook ? matchingScheme(look)?.name : 'Automatic') ?? 'Custom',
        hint: 'Choose the wallpaper, controls and labels of this panel. The choice is saved with the scene.' },
      ...(this.tour ? [{ id: 'tour', label: playing ? 'Stop tour' : 'Play tour', detail: tourName,
        hint: playing ? 'The controls stay where they are.' : 'The controls move by themselves. Take over any of them as you go.' }] : []),
    ]
    const title = (i: number) => hasSections ? html`<h3>${heading(i)}</h3>` : nothing
    return html`<panel-surface .kind=${look.wallpaper} data-shape=${plain ? 'plain' : isKnob(look.control) ? 'knob' : 'slider'}>
      <div class="deck" slot="bar">${keyed(scene, html`<macro-preset-picker .base=${this.base} .scene=${scene}
        .playing=${playing ? tourName : undefined} .notice=${this.notice}
        .actions=${rows} @tune=${guard} @choose=${() => this.say()}
        @act=${this.act}></macro-preset-picker>`)}</div>
      ${repeat(starts, key, (from, n) => html`<div class="group">
        ${title(from)}${repeat(all.slice(from, starts[n + 1]), key, row)}
      </div>`)}
    </panel-surface>
    <macro-look-picker .look=${this.base.macroLook} .scene=${scene} @tune=${guard}
      .names=${slots.slice(0, 2).map(slot => slot.label)}></macro-look-picker>`
  }
}
customElements.define('scene-macros', SceneMacros)
