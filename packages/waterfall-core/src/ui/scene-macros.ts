import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { guard as stable } from 'lit/directives/guard.js'
import '@waterfallsim/studio/ui/parameter-picker'
import type { MacroAssignment } from '@waterfallsim/studio/ui/macro-target'
import '@waterfallsim/studio/ui/macro-target'
import type { MacroLookPicker } from '@waterfallsim/studio/ui/macro-look-picker'
import '@waterfallsim/studio/ui/macro-look-picker'
import '@waterfallsim/studio/ui/macro-preset-picker'
import '@waterfallsim/studio/ui/panel-surface'
import '@waterfallsim/studio/ui/tape-label'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { macroKeys, type MacroTarget, type SceneMacro } from '@waterfallsim/studio/scene/macro-dials'
import type { MacroLook } from '@waterfallsim/studio/scene/macro-look'
import { lookFor, matchingScheme } from '@waterfallsim/studio/scene/macro-schemes'
import {
  availableTarget,
  macroLabelLimit,
  macros,
  makeTarget,
  maxMacroTargets,
  packMacros,
  targetValue,
  unpackMacros,
} from '@waterfallsim/studio/scene/macros'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Wearing } from '@waterfallsim/studio/scene/slides'
import { ActionMenu, type Action } from '@waterfallsim/studio/ui/action-menu'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { isKnob } from '@waterfallsim/studio/ui/control-face'
import { SettingsPanel, type SliderDress } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/scene-macros.css'

// The browser sends storage events only to other documents. The floating
// and inline panels in this document also need to notice each other's saves.
const banks = new EventTarget()

export class SceneMacros extends SettingsPanel {
  static override properties = {
    base: { attribute: false },
    scene: {},
    wearing: { attribute: false },
    tourName: {},
    editing: { state: true },
    notice: { state: true },
    saved: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare base: Settings
  declare scene?: string
  /** From halfway through a fade, the scene to look like. Edits still go to `scene`. */
  declare wearing?: Wearing | undefined
  /** The tour that opened this panel, while it plays. */
  declare tourName?: string | undefined
  declare private editing: number | undefined
  declare private notice?: string
  declare private saved: string | undefined

  protected override get writtenDials() { return this.base }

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
    if (!this.hasUpdated || changed.has('scene') || changed.has('editVisit')) {
      this.say()
      this.editing = undefined
      this.refreshBank()
    } else if (this.editing !== undefined && changed.has('base')) {
      const focused = this.shadowRoot?.activeElement
      if (focused?.matches('macro-assignment, parameter-picker')) void this.followAssignment(focused)
    }
  }

  /** The parent may return an edit later. Follow the control that actually
   * loses focus on this redraw, and leave any newer focus alone. */
  private async followAssignment(focused: Element) {
    const editor = focused.closest('section')
    if (!editor) return
    const { scene, editVisit } = this
    const rows = () => [...editor.querySelectorAll<MacroAssignment>('macro-assignment')]
    const index = focused.localName === 'parameter-picker' ? -1 : rows().findIndex(row => row === focused)
    await this.updateComplete
    if (focused.isConnected || !editor.isConnected) return
    const remaining = rows()
    // A full slot replaces the picker with the final assignment. A
    // removal leaves its neighbour, or the picker when the slot is empty.
    const row = index < 0 ? remaining.at(-1) : remaining[Math.min(index, remaining.length - 1)]
    if (row) await row.updateComplete
    if (scene !== this.scene || editVisit !== this.editVisit || !controlAvailable(editor) ||
        this.ownerDocument.activeElement !== this.ownerDocument.body) return
    if (row) row.shadowRoot?.querySelector('summary')?.focus()
    else editor.querySelector<HTMLElement>('parameter-picker')?.focus()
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
  }
  /** The editor opens under its row, which can be the last one in view. */
  private async showEditor(search: boolean) {
    const { editing, scene, editVisit } = this
    const current = keepsFocus(this)
    await this.updateComplete
    const editor = this.renderRoot.querySelector('section')
    if (!editor || editing !== this.editing || scene !== this.scene || editVisit !== this.editVisit ||
        !current() || !controlAvailable(editor)) return
    if (search) editor.querySelector<HTMLElement>('parameter-picker')?.focus({ preventScroll: true })
    await Promise.all([...editor.querySelectorAll<MacroAssignment>('macro-assignment')].map(row => row.updateComplete))
    if (controlAvailable(editor) && (current() || this.shadowRoot?.activeElement?.closest('section') === editor))
      editor.scrollIntoView({ block: 'nearest' })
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
  }
  private editor(i: number, slot: SceneMacro) {
    const scene = this.scene, visit = this.editVisit
    const current = (event: Event) => scene === this.scene && visit === this.editVisit &&
      this.editing === i && macros(this.base)[i] === slot &&
      event.currentTarget instanceof Element && controlAvailable(event.currentTarget)
    const map = macros(this.base)
    const allow = (key: string): key is Parameter => availableTarget(key) && !slot.targets.some(t => t.key === key)
    return html`<section aria-label=${'Assignments for ' + slot.label}>
      <label
        >Name
        <input
          type="text"
          aria-description="Rename this fader for the current scene. Enter applies the name and Escape cancels."
          maxlength=${macroLabelLimit}
          .value=${slot.label}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            if (e.isComposing || e.keyCode === 229 || (e.key !== 'Enter' && e.key !== 'Escape')) return
            e.stopPropagation()
            e.preventDefault()
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') input.value = slot.label
            input.blur()
          })}
          @change=${(e: Event) => {
            const input = e.currentTarget as HTMLInputElement
            const label = current(e) ? input.value.trim() || slot.label : slot.label
            input.value = label
            if (label !== slot.label) this.replace(i, { ...slot, label })
          }}
      /></label>
      <label>Section
        <input type="text" aria-label="Section name" placeholder="Scene"
          aria-description="Group consecutive faders under one heading. Leave blank for Scene."
          maxlength=${macroLabelLimit} .value=${slot.section ?? ''}
          @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
            if (event.isComposing || event.keyCode === 229 || (event.key !== 'Enter' && event.key !== 'Escape')) return
            event.stopPropagation()
            event.preventDefault()
            const input = event.currentTarget as HTMLInputElement
            if (event.key === 'Escape') input.value = slot.section ?? ''
            input.blur()
          })}
          @change=${(event: Event) => {
            const input = event.currentTarget as HTMLInputElement
            input.value = current(event) ? input.value.trim() : slot.section ?? ''
            if (input.value === (slot.section ?? '')) return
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
            .written=${this.base[t.key]}
            .value=${this.settings[t.key]}
            @edit-assignment=${(event: CustomEvent<MacroTarget | null>) => {
              if (current(event)) this.assignment(i, slot, t.key, event.detail)
            }}
          ></macro-assignment>`,
      )}
      ${
        slot.targets.length >= maxMacroTargets
          ? html`<small>Remove a slider to assign another.</small>`
          : stable([scene, visit, map, i], () => html`<parameter-picker label="Add slider"
              hint="Search by slider name or section. Choosing an assigned slider moves it here from its previous macro."
              .allow=${allow}
              .from=${(key: Parameter) => map.find(other => other.targets.some(t => t.key === key))?.label}
              @choose-parameter=${(e: CustomEvent<Parameter>) => {
                if (current(e) && slot.targets.length < maxMacroTargets && allow(e.detail)) this.add(i, e.detail)
              }}></parameter-picker>`)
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
    const scene = this.scene, visit = this.editVisit
    const guard = (event: Event) => {
      if (scene !== this.scene || visit !== this.editVisit || !this.isConnected) event.stopPropagation()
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
    const rows: Action[] = [
      { id: 'store', label: 'Store setup', apart: true,
        hint: 'Store the assignments, positions, named presets and look for this scene in this browser.' },
      ...(this.saved ? [{ id: 'recall', label: 'Recall setup',
        hint: 'Bring back the assignments, positions, named presets and look stored for this scene.' }] : []),
      { id: 'look', label: 'Look…', apart: true, detail: (this.base.macroLook ? matchingScheme(look)?.name : 'Automatic') ?? 'Custom',
        hint: 'Choose the wallpaper, controls and labels of this panel. The choice is saved with the scene.' },
    ]
    const title = (i: number) => hasSections ? html`<h3>${heading(i)}</h3>` : nothing
    return html`<panel-surface .kind=${look.wallpaper} data-shape=${plain ? 'plain' : isKnob(look.control) ? 'knob' : 'slider'}>
      <div class="deck" slot="bar">${keyed(visit ?? scene, html`<macro-preset-picker .base=${this.base} .scene=${scene}
        .playing=${this.tourName} .notice=${this.notice}
        .actions=${rows} @tune=${guard} @choose=${() => this.say()}
        @act=${this.act}></macro-preset-picker>`)}</div>
      ${repeat(starts, key, (from, n) => html`<div class="group">
        ${title(from)}${repeat(all.slice(from, starts[n + 1]), key, row)}
        ${!plain && hasSections && (starts[n + 1] ?? slots.length) === from + 1 && slots[from]!.targets.length
          ? html`<p class="targets">Controls ${slots[from]!.targets.map(t => sliderLabel(t.key)).join(', ')}</p>` : nothing}
      </div>`)}
    </panel-surface>
    ${keyed(visit ?? scene, html`<macro-look-picker .look=${this.base.macroLook} .scene=${scene} @tune=${guard}
      .names=${slots.slice(0, 2).map(slot => slot.label)}></macro-look-picker>`)}`
  }
}
customElements.define('scene-macros', SceneMacros)
