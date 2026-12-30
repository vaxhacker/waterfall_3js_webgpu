import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { storedPresets, watchPresets } from '@waterfallsim/sdk/presets'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/app-preview'
import '@waterfallsim/studio/ui/program-bar'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import { deviceBank, patchFor } from '@waterfallmusic/sdk/devices/bank'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { devices } from '@waterfallmusic/sdk/constellation/bank'
import { readDevicePatch, deviceProgram } from '@waterfallmusic/sdk/constellation/parameters'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { midiDevices, midiControls, type BasicDevice } from '@waterfallmusic/sdk/midi-effects'
import styles from './browser.css'

export type Model = 'rack' | 'track' | 'voice'
interface Recipe {
  name: string
  read: () => Patch
}
export function programSource(
  id: string,
  title: string,
  factory: Recipe[],
  decode: (data: unknown) => Patch,
) {
  const key = 'waterfallmusic.presets.v1.' + id
  const library = storedPresets<Patch>({ key, factory: () => factory, decode })
  const saved = () => {
    try {
      return library.list()
    } catch {
      return []
    }
  }
  return {
    title,
    key,
    library,
    programs: () => [
      ...saved().map(({ name, data }) => ({ name, group: 'Saved', read: () => data })),
      ...factory.map(recipe => ({ ...recipe, group: 'Factory' })),
    ],
  }
}

const tools: Record<BasicDevice, Record<string, Patch>> = {
  pitch: { 'Octave down': { semitones: -12 }, 'Fifth up': { semitones: 7 }, 'Octave up': { semitones: 12 } },
  range: { 'Low split': { lowNote: 0, highNote: 59 }, 'High split': { lowNote: 60, highNote: 127 } },
  velocity: { Softer: { curve: -35 }, Firmer: { curve: 35 } },
  length: { Staccato: { gateScale: 45 }, Legato: { gateScale: 115 } },
  timing: { Ahead: { offsetMs: -12 }, Behind: { offsetMs: 12 } },
}
export function toolBank(id: BasicDevice) {
  const { name, fields } = midiDevices[id]
  const recipes = Object.entries(tools[id]).map(([name, patch]) => ({ name, read: () => patch }))
  return programSource('tool.' + id, name, recipes, data => {
    const patch: Patch = {}
    for (const key of fields) {
      const value = (data as Patch)?.[key]
      const { min, max } = midiControls[key]
      if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
        throw Error('Invalid ' + name + ' preset')
      patch[key] = value
    }
    if (id === 'range' && patch.lowNote! > patch.highNote!) throw Error('Invalid note range')
    return patch
  })
}
export function bank(kind: Model, id: string) {
  const model = kind === 'rack' ? deviceBank.get(id)! : kind === 'track' ? generators[id]! : devices[id]!
  const factory = model.presets.map(({ name }, i) => {
    let patch: Patch | undefined
    return {
      name,
      group: 'Factory',
      read: () =>
        (patch ??=
          kind === 'rack' ? patchFor(deviceBank.get(id)!, model.presets[i]!.patch) : deviceProgram(model, i)),
    }
  })
  const source = programSource(kind + '.' + id, model.title, factory, data =>
    kind === 'rack' ? patchFor(deviceBank.get(id)!, data as Patch) : readDevicePatch(model, data),
  )
  return { model, ...source }
}

type Source = ReturnType<typeof programSource>
class MusicPrograms extends LitElement {
  static override properties = {
    model: {},
    device: {},
    source: { attribute: false },
    patch: { attribute: false },
    apply: { attribute: false },
    issue: { state: true },
  }
  static override styles = [...foundation, styles]
  declare source?: Source
  declare model: Model
  declare device: string
  declare patch: Patch
  declare apply: (patch: Patch) => void
  declare private issue: string
  private stop?: () => void
  private current?: Source
  private rows: ReturnType<Source['programs']> = []
  private refresh = () => {
    this.rows = this.current!.programs()
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  protected override willUpdate() {
    const key = this.source?.key ?? 'waterfallmusic.presets.v1.' + this.model + '.' + this.device
    if (this.current?.key === key) return
    this.stop?.()
    this.current = this.source ?? bank(this.model, this.device)
    this.stop = watchPresets(this.current.key, this.refresh)
    this.rows = this.current.programs()
    this.issue = ''
  }
  override disconnectedCallback() {
    this.stop?.()
    delete this.current
    super.disconnectedCallback()
  }
  private async save() {
    const current = this.current!
    const patch = this.patch
    const name = await this.renderRoot.querySelector<ProgramBar>('program-bar')!.ask({
      label: 'Preset name',
      placeholder: 'Name this preset',
      limit: 60,
      check: name => ({
        action: 'Save',
        problem: this.rows.some(p => p.name.toLowerCase() === name.toLowerCase()) ? 'Name in use' : undefined,
      }),
    })
    if (!name || current !== this.current) return
    try {
      current.library.save(name, patch)
      this.issue = ''
    } catch (error) {
      this.issue = error instanceof Error ? error.message : 'Could not save this preset.'
    }
  }
  protected override render() {
    const options = this.rows.map(({ name, group }, i) => ({ id: String(i), label: name, group }))
    const index = this.rows.findIndex(row => {
      const p = row.read()
      return Object.keys(p).every(key => p[key] === this.patch[key])
    })
    return html`<div class="programs"><program-bar .options=${options} .value=${String(index)}
      .label=${this.current!.title + ' preset'} placeholder="Custom"
      @choose=${(e: CustomEvent<string>) => this.apply(this.rows[Number(e.detail)]!.read())}></program-bar>
      <button type="button" @click=${this.save}>Save preset</button></div>
      ${this.issue ? html`<span role="alert">${this.issue}</span>` : nothing}`
  }
}
customElements.define('music-programs', MusicPrograms)

export interface Entry {
  id: string
  title: string
  family: string
  help: string
  accent?: string
  programs?: readonly { name: string; group?: string }[]
  add: (program?: number) => void
  preview?: (program?: number) => TemplateResult
}
const tags: Record<string, RegExp> = {
  Rhythm: /drum|beat|rhythm|pulse|groove|kick|snare/i,
  Melody: /melod|pitch|scale|chord|arpeggio/i,
  Bass: /bass|sub[- ]/i,
  Texture: /grain|noise|texture|ambient|pad\b/i,
  Space: /reverb|delay|echo|space|room|stereo/i,
  Tone: /filter|equalizer|spectrum|resonan|\beq\b/i,
  Drive: /drive|distort|fuzz|guitar|amp\b|cabinet|saturat|tube/i,
  Dynamics: /compress|gate|limiter|envelope|velocity/i,
  Sampling: /sample|record|loop|slice|tape/i,
}
function keywords(row: Entry) {
  const text = [row.title, row.help, ...(row.programs ?? []).map(p => p.name)].join(' ')
  return Object.keys(tags).filter(tag => tags[tag]!.test(text))
}

export class DeviceBrowser extends LitElement {
  static override properties = {
    caption: {},
    destination: {},
    catalog: { attribute: false },
    rows: { state: true },
    query: { state: true },
    filter: { state: true },
    selected: { state: true },
    program: { state: true },
    expanded: { state: true },
    error: { state: true },
  }
  static override styles = [...foundation, styles]
  declare caption: string
  declare destination: string
  declare catalog: () => Entry[]
  declare private rows: Entry[]
  declare private query: string
  declare private filter: string
  declare private selected: string
  declare private program: number | undefined
  declare private expanded: Set<string>
  declare private error: string
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private open() {
    this.rows = this.catalog()
    this.filter = this.query = this.error = ''
    this.expanded = new Set([this.rows[0]?.family ?? ''])
    this.select(this.rows[0]?.id ?? '')
    this.dialog.showModal()
    void this.updateComplete.then(() => this.renderRoot.querySelector('input')?.focus())
  }
  private select(id: string, index?: number) {
    this.selected = id
    this.program = index
    this.error = ''
  }
  private commit(item: Entry, program?: number) {
    try {
      item.add(program)
      this.dialog.close()
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Cannot add this device.'
    }
  }
  private content() {
    const query = this.query.toLowerCase().trim()
    const matches = this.rows.filter(row => {
      const labels = keywords(row)
      const haystack = [row.title, row.family, row.help, ...labels, ...(row.programs ?? []).map(p => p.name)]
        .join(' ')
        .toLowerCase()
      return (
        (!this.filter || labels.includes(this.filter)) &&
        query.split(/\s+/).every(word => haystack.includes(word))
      )
    })
    // Prefer a named device over incidental matches in help or program text.
    const rank = (row: Entry) =>
      row.title.toLowerCase() === query
        ? 0
        : row.programs?.some(p => p.name.toLowerCase() === query)
          ? 1
          : row.title.toLowerCase().startsWith(query)
            ? 2
            : 3
    if (query) matches.sort((a, b) => rank(a) - rank(b))
    const groups = [...new Set(matches.map(d => d.family))]
    const nodes = groups.map(family => {
      const children = matches
        .filter(d => d.family === family)
        .map(d => ({ id: d.id, label: d.title, count: d.programs?.length }))
      return { id: family, label: family, children, count: children.length }
    })
    const item = matches.find(d => d.id === this.selected) ?? matches[0]
    const index = item?.id === this.selected ? this.program : undefined
    const filters = Object.keys(tags).filter(tag => this.rows.some(row => keywords(row).includes(tag)))
    const reset = () => {
      this.query = this.filter = ''
      this.select(this.rows[0]?.id ?? '')
    }
    return html`<header><strong>${this.caption}</strong><span>${this.destination}</span>
      <button type="button" aria-label="Close browser" @click=${() => this.dialog.close()}>×</button></header>
      <div class="search"><input type="search" placeholder="Device, preset or tag" aria-label="Search devices and presets"
        .value=${this.query} @input=${(e: Event) => {
          this.query = (e.currentTarget as HTMLInputElement).value
          this.expanded = new Set(this.rows.map(d => d.family))
          this.select('')
        }}><button type="button" @click=${reset}>Clear</button></div>
      <div class="tags" role="group" aria-label="Tags">${filters.map(
        tag => html`<button type="button"
        aria-pressed=${tag === this.filter} @click=${() => {
          this.filter = this.filter === tag ? '' : tag
          this.expanded = new Set(this.rows.map(d => d.family))
          this.select('')
        }}>${tag}</button>`,
      )}</div>
      ${
        !item
          ? html`<p role="status">${this.rows.length ? 'No matches' : 'All devices are in use'}</p>`
          : html`
        <div class="columns"><div class="library">
        <tree-view picks label="Device families" .nodes=${nodes} .expanded=${this.expanded} .selected=${item.id}
          @toggle-node=${({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
            const expanded = new Set(this.expanded)
            if (open) expanded.add(id)
            else expanded.delete(id)
            this.expanded = expanded
          }}
          @choose-node=${({ detail: id }: CustomEvent<string>) => {
            const family = nodes.find(node => node.id === id)
            if (family) this.expanded = new Set([...this.expanded, id])
            this.select(family?.children[0]?.id ?? id)
          }}></tree-view></div>
        <div class="details" style=${'--light:' + (item.accent ?? '#91efd6')}>
          <small>${item.family}</small><h2>${item.title}</h2><p>${item.help}</p>
          ${
            item.preview
              ? keyed(
                  item.id + ':' + index,
                  html`<app-preview passive aria-hidden="true"
            .app=${item.id} .preview=${() => item.preview!(index)}></app-preview>`,
                )
              : nothing
          }
          ${
            item.programs?.length
              ? html`<h3>Presets · ${item.programs.length}</h3>
          <div class="patches">${item.programs.map(
            (program, i) => html`<button type="button" aria-pressed=${index === i}
            ?data-match=${!!query && program.name.toLowerCase().includes(query)}
            @click=${() => this.select(item.id, index === i ? undefined : i)}>${program.group === 'Saved' ? '★ ' : ''}${program.name}</button>`,
          )}</div>`
              : nothing
          }
        </div></div>
        <footer><span>${this.error || (matches.length === 1 ? '1 device' : matches.length + ' devices')}</span>
          <button type="button" class="apply" @click=${() => this.commit(item, index)}>+ ${index === undefined ? item.title : item.programs![index]!.name}</button>
        </footer>`
      }
    `
  }
  protected override render() {
    return html`<button type="button" class="launch" aria-haspopup="dialog" @click=${this.open}>＋ ${this.caption}</button>
      <dialog aria-label=${this.caption} @close=${() => {
        this.rows = []
        this.selected = ''
      }}
        @keydown=${(e: KeyboardEvent) => {
          e.stopPropagation()
          if (e.key === 'Escape') {
            e.preventDefault()
            this.dialog.close()
          }
        }}>
        ${this.rows && this.dialog?.open ? this.content() : nothing}
      </dialog>`
  }
}
customElements.define('music-device-browser', DeviceBrowser)
