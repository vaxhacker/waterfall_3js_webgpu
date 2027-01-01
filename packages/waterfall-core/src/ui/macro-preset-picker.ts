import { html, LitElement, svg, type PropertyValues } from 'lit'
import { macroKeys, primaryMacroCount, sceneMasters } from '@waterfallsim/studio/scene/macro-dials'
import { macroPresets } from '@waterfallsim/studio/scene/macro-presets'
import {
  macroPresetPatch, presetLimit, presetNameLimit, saveMacroPreset, type MacroPreset,
} from '@waterfallsim/studio/scene/macro-library'
import { macros } from '@waterfallsim/studio/scene/macros'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import { emit } from '@waterfallsim/studio/ui/events'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/program-bar'
import style from './styles/macro-preset-picker.css'

function bars({ positions }: MacroPreset) {
  const columns = positions.length
  const width = columns * 6 + (columns > primaryMacroCount ? 3 : 0)
  return svg`<svg aria-hidden="true" width="${width}" height="26" viewBox="0 0 ${width} 26" fill="currentColor">
    <path d="M0 13H${width}" stroke="currentColor" stroke-dasharray="1 2" opacity=".36"/>
    ${positions.map((value, i) => {
      const x = 6 * i + (i < primaryMacroCount ? 0 : 3)
      const h = 1 + value * .23
      return svg`<g transform="translate(${x} 1)">
        <rect width="4" height="24" opacity=".12" rx="1"/>
        <rect y=${24 - h} width="4" height=${h} rx="1" opacity=${i < primaryMacroCount ? 1 : .76}/>
      </g>`
    })}
  </svg>`
}

type Entry = { id: string; preset: MacroPreset; group?: string }
const centered = 'centered'
const mine = (name: string) => `mine/${name}`

/** What the program bar holds for macros: every slot centered, the patterns
 * made for the scene, then the person's own. Browsing never retunes the scene.
 * A choice commits one patch. */
export class MacroPresetPicker extends LitElement {
  static override properties = {
    base: { attribute: false },
    scene: {},
    playing: {},
    notice: {},
    actions: { attribute: false },
  }
  static override styles = [...foundation, style]
  declare base: Settings
  declare scene?: string
  /** The tour that is moving these macros, in place of a preset's name. */
  declare playing?: string | undefined
  declare notice?: string | undefined
  /** Menu rows of the panel around it. Their `act` events pass through. */
  declare actions?: readonly Action[]
  private entries: Entry[] = []
  /** The last preset on the controls. Moving one by hand edits it. */
  private loaded: string | undefined
  private edited = false
  /** A tour gives its own name until a preset is chosen. */
  private chosen = false

  private get count() {
    return macros(this.base).length
  }
  private get bar() {
    return this.renderRoot.querySelector<ProgramBar>('program-bar')!
  }
  private get personal() {
    return this.base.macroLibrary.takes.find(({ name }) => mine(name) === this.loaded)
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('playing')) this.chosen = false
    const { base, count } = this
    const { takes } = base.macroLibrary
    const group = takes.length ? { group: 'Scene' } : {}
    this.entries = [
      { id: centered, preset: { name: 'Centered', positions: Array<number>(count).fill(50) } },
      ...macroPresets(base).map(preset => ({ id: `scene/${preset.name}`, preset, ...group })),
      ...takes.map(preset => ({ id: mine(preset.name), preset, group: 'My presets' })),
    ]
    const fits = ({ preset: { positions } }: Entry) => positions.length === count &&
      positions.every((position, i) => Math.abs(position - base[macroKeys[i]!]) < .00001)
    const last = this.entries.find(({ id }) => id === this.loaded)
    const now = last && fits(last) ? last
      : this.entries.find(entry => entry.group === 'My presets' && fits(entry)) ?? this.entries.find(fits)
    this.edited = !now
    // Away from the center there is no name to go by, until one is given.
    this.loaded = (now ?? (last?.id === centered ? undefined : last))?.id
  }

  private choose(id: string) {
    this.loaded = id
    this.chosen = true
  }
  private load(id: string) {
    const entry = this.entries.find(item => item.id === id)
    if (!entry) return
    this.choose(id)
    emit(this, 'tune', id === centered ? sceneMasters.defaults : macroPresetPatch(entry.preset.positions, this.count))
  }
  /** Asks for a name in the display. A name in use is offered as a replacement. */
  private async save() {
    const { scene } = this
    const taken = (name: string) => this.base.macroLibrary.takes.some(p => p.name.toLowerCase() === name.toLowerCase())
    const full = () => this.base.macroLibrary.takes.length >= presetLimit
    const name = await this.bar.ask({
      label: 'Macro preset name',
      placeholder: full() ? 'Type a saved name to replace it' : 'Name these positions',
      limit: presetNameLimit,
      check: draft => taken(draft) ? { action: 'Replace' }
        : { action: 'Save', problem: full() ? `All ${presetLimit} slots are filled. Enter a saved name to replace it.` : undefined },
    })
    if (name && scene === this.scene) this.keep(name)
  }
  private keep(name: string) {
    this.choose(mine(name))
    emit(this, 'tune', { macroLibrary: saveMacroPreset(this.base, this.count, name) })
  }
  private async rename(preset: MacroPreset) {
    const { scene } = this
    const { takes } = this.base.macroLibrary
    const name = await this.bar.ask({
      label: 'Macro preset name',
      placeholder: preset.name,
      value: preset.name,
      limit: presetNameLimit,
      check: draft => ({
        action: 'Rename',
        problem: takes.some(p => p !== preset && p.name.toLowerCase() === draft.toLowerCase())
          ? 'Another preset has this name.' : undefined,
      }),
    })
    if (!name || scene !== this.scene) return
    this.choose(mine(name))
    emit(this, 'tune', {
      macroLibrary: { takes: this.base.macroLibrary.takes.map(p => p.name === preset.name ? { ...p, name } : p) },
    })
  }
  private act(event: CustomEvent<string>) {
    const { personal } = this
    if (event.detail === 'save') void this.save()
    else if (event.detail === 'replace' && personal) this.keep(personal.name)
    else if (event.detail === 'rename' && personal) void this.rename(personal)
    else if (event.detail === 'delete' && personal)
      emit(this, 'tune', { macroLibrary: { takes: this.base.macroLibrary.takes.filter(p => p !== personal) } })
    else return
    event.stopPropagation()
  }

  protected override render() {
    const { personal, edited } = this
    const tour = this.chosen ? undefined : this.playing
    const named = (verb: string) => `${verb} “${personal?.name}”`
    const actions: Action[] = [
      { id: 'save', label: 'Save preset as…', hint: 'Name the positions you see. Presets are part of the scene. Store the setup to find them here next time.' },
      ...(personal ? [
        ...(edited ? [{ id: 'replace', label: named('Replace'), hint: 'Save the positions you see under this name.' }] : []),
        { id: 'rename', label: `${named('Rename')}…` },
        { id: 'delete', label: named('Delete') },
      ] : []),
      ...this.actions ?? [],
    ]
    return html`<program-bar label="Macro preset"
      hint="Load the positions shown in the bars. Your assignments stay in place."
      .placeholder=${tour ?? 'Custom'} .value=${tour ? undefined : this.loaded}
      .note=${tour ? 'Move a control to take it over' : edited && this.loaded ? 'edited' : undefined}
      .notice=${this.notice} .actions=${actions}
      .options=${this.entries.map(({ id, preset, group }): FaceChoice => ({
        id, label: preset.name, diagram: bars(preset), ...(group ? { group } : {}),
      }))}
      @choose=${(event: CustomEvent<string>) => this.load(event.detail)} @act=${this.act}></program-bar>`
  }
}
customElements.define('macro-preset-picker', MacroPresetPicker)
