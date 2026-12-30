import { LitElement, css, html, nothing, type TemplateResult } from 'lit'
import '@waterfallsim/studio/ui/tree-view'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { mixerBuses, mixerKeys, mixerControls, mixerOwners } from '@waterfallsim/studio/scene/mixer'
import { insertOwners, insertKeys, insertControls } from '@waterfallsim/studio/scene/insert-design'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import { channelNumbers, midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import { midiDevices, midiControls, isBasic } from '@waterfallmusic/sdk/midi-effects'
import { audioLabel, listeners } from '@waterfallmusic/sdk/midi-routing'
import { bank, type Model } from '@waterfallmusic/sdk/browser'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
import { devices } from '@waterfallmusic/sdk/constellation/bank'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import type { MusicSession } from '@waterfallmusic/sdk/session'

type Row = { label: string; view: () => TemplateResult }
interface Folder extends TreeNode {
  children?: Folder[]
  rows: Row[]
}
function field(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  change: (n: number) => void,
  unit = '',
  choices?: string[],
): Row {
  return {
    label,
    view: () => html`<label>${label}
    ${
      choices
        ? indexedSelect({ label }, choices, Math.round((value - min) / step), i => change(min + i * step))
        : html`${rangeInput({ label, value, min, max, step, change, unit, tip: label })}<output>${Number(value.toFixed(4))} ${unit}</output>`
    }
    </label>`,
  }
}
const note = (label: string, text: string): Row => ({
  label: label + ' ' + text,
  view: () => html`<p>${label}<b>${text}</b></p>`,
})
function modelFolder(
  owner: string,
  kind: Model,
  id: string,
  patch: Patch,
  change: (p: Patch) => void,
): Folder {
  const gear = bank(kind, id)
  const rows: Row[] = [
    {
      label: 'Presets',
      view: () =>
        html`<music-programs .model=${kind} .device=${id} .patch=${patch} .apply=${change}></music-programs>`,
    },
  ]
  for (const d of gear.model.dials) {
    if (
      ('hidden' in d && d.hidden) ||
      ('actionOnly' in d && d.actionOnly) ||
      d.key === 'noteSource' ||
      d.max === d.min
    )
      continue
    rows.push(
      field(
        d.label,
        patch[d.key]!,
        d.min,
        d.max,
        d.step,
        n => change({ ...patch, [d.key]: n }),
        d.unit,
        d.choices,
      ),
    )
  }
  return { id: owner + ':' + id, label: gear.model.title, rows, count: rows.length }
}

class MusicExplorer extends LitElement {
  static override properties = {
    session: { attribute: false },
    query: { state: true },
    expanded: { state: true },
    selected: { state: true },
  }
  declare session: MusicSession
  declare private query: string
  declare private expanded: Set<string>
  declare private selected: string
  static override styles = [
    ...foundation,
    css`
  :host{display:block;container-type:inline-size;--aqua:#81efd3;--ui-label:13px;--ui-muted:#aed0db;color:#e3f4fa;background:#16252e;font:13px system-ui;padding:10px}
  input,select{width:100%;min-width:0;accent-color:#7be5ca}
  select,input[type=search]{box-sizing:border-box;padding:9px;background:#0f1b24;border:1px solid #45616e;border-radius:6px;color:inherit}
  section{display:grid;grid-template-columns:34% minmax(0,1fr);height:min(60vh,600px);gap:9px;margin-top:8px}
  aside,main{overflow:auto;min-width:0;background:#0d1b24;border-radius:6px;padding:8px}
  tree-view{--row:34px}
  label,p{display:grid;align-items:center;grid-template-columns:minmax(70px,1fr) minmax(60px,1fr) auto;gap:8px;min-height:43px;border-bottom:1px solid #ffffff15;margin:0;overflow-wrap:anywhere}
  select,b{grid-column:2/-1}
  h2{font-size:15px;color:var(--aqua)}
  output{font:12px monospace;color:var(--aqua)}
  button{padding:8px 14px;background:#253843;border-radius:5px;color:inherit;margin:3px}
  button[aria-pressed=true]{background:var(--aqua);color:#0a2121}
  @container(max-width:530px){section{grid-template-columns:1fr;grid-template-rows:36% minmax(0,1fr);height:70vh}}
  `,
  ]
  constructor() {
    super()
    this.query = ''
    this.expanded = new Set(['midi'])
    this.selected = 'm1'
  }
  private refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.session.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.session.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private folders(): Folder[] {
    const { project: p } = this.session.documents
    const s = p.sequence
    const midi = channelNumbers.map(n => {
      const ch = s.channel(n, false),
        chain = s.chain(n),
        route = s.routing(n),
        attached = listeners(p, n, chain)
      const rows: Row[] = [
        note(
          'MIDI From',
          route.feed
            ? route.feed.stage.startsWith('channel')
              ? s.channelLabel(route.feed.source)
              : 'PX ' + route.feed.source
            : 'No Input',
        ),
        note('Instruments', attached.join(' + ') || 'None'),
        attached.length
          ? note('Audio To', audioLabel(p, n))
          : note('MIDI To', route.to ? s.channelLabel(route.to) : 'No Output'),
        ...midiFields.map(k => field(midiDials[k][0], ch[k], 0, 127, 1, v => s.setChannel(n, { [k]: v }))),
        ...(['mute', 'solo'] as const).map(k => ({
          label: k,
          view: () =>
            toggleButton({ label: s.channelLabel(n) + ' ' + k, text: k, pressed: ch[k] }, () =>
              s.setChannel(n, { [k]: !ch[k] }),
            ),
        })),
      ]
      const children = chain.order.map((id): Folder => {
        if (isBasic(id))
          return {
            id: n + ':' + id,
            label: midiDevices[id].name,
            rows: midiDevices[id].fields.map(k => {
              const f = midiControls[k]
              return field(
                f.label,
                chain.values[k],
                k === 'highNote' ? chain.values.lowNote : f.min,
                k === 'lowNote' ? chain.values.highNote : f.max,
                1,
                v => s.editChain(n, { set: { [k]: v } }),
                f.unit,
              )
            }),
          }
        return modelFolder(
          'm' + n,
          'rack',
          id,
          chain.patches?.[id] ?? defaultsFor(deviceBank.get(id)!),
          patch => s.editChain(n, { configure: id, patch }),
        )
      })
      for (const i of channelNumbers) {
        const state = s.generator(i)
        const id = state.active
        if (id && s.track(i).channel === n)
          children.unshift(
            modelFolder(
              'px' + i,
              'track',
              id,
              state.patches[id] ?? generatorDefaults(generators[id]!),
              patch => {
                const current = s.generator(i)
                current.patches[id] = patch
                s.setGenerator(i, current)
              },
            ),
          )
      }
      return { id: 'm' + n, label: s.channelLabel(n), children, rows }
    })
    const inputs = p.audioInputs()
    const audio = mixerBuses.map(({ id }) => {
      const rows = [
        note('Audio From', inputs.get(id)?.join(' + ') || 'No Input'),
        note('Audio To', p.submix[id] || 'Main'),
        note(
          'Devices',
          rackOrder(p.settings, id)
            .map(key => effectNames[key])
            .join(' · ') || 'None',
        ),
      ]
      for (const key of mixerKeys.filter(k => mixerOwners.get(k) === id)) {
        const [label, min, max, step, unit] = mixerControls[key]
        rows.push(
          field(label.split(' · ').at(-1)!, p.settings[key], min, max, step, n => p.tune({ [key]: n }), unit),
        )
      }
      const children = rackOrder(p.settings, id).map(device => {
        const controls: Row[] = []
        for (const key of insertKeys) {
          const owner = insertOwners.get(key)
          if (owner?.id !== id || owner.device !== device) continue
          const [label, min, max, step, unit] = insertControls[key]
          controls.push(
            field(
              label.split(' · ').at(-1)!,
              p.settings[key],
              min,
              max,
              step,
              n => p.tune({ [key]: n }),
              unit,
            ),
          )
        }
        return { id: 'audio:' + id + ':' + device, label: effectNames[device], rows: controls }
      })
      return { id: 'audio:' + id, label: p.audioLabel(id), rows, children }
    })
    const voices = Object.entries(p.constellation).flatMap(([id, slot]) =>
      slot
        ? [
            modelFolder('voice', 'voice', id, slot.patch, patch => {
              const current = p.constellation[id]
              if (!current) return
              if (devices[id]!.kind === 'modulator' && 'noteSource' in current.patch)
                patch = { ...patch, noteSource: current.patch.noteSource! }
              p.setConstellation({ ...p.constellation, [id]: { ...current, patch } })
            }),
          ]
        : [],
    )
    return [
      { id: 'midi', label: 'MIDI', children: midi, rows: [] },
      { id: 'audio', label: 'Audio', children: audio, rows: [] },
      { id: 'voices', label: 'Constellation', children: voices, rows: [] },
    ]
  }
  protected override render() {
    const q = this.query.trim().toLowerCase()
    const index = new Map<string, Folder>()
    const filter = (folder: Folder, all: boolean): Folder[] => {
      const match = all || folder.label.toLowerCase().includes(q)
      const children = folder.children?.flatMap(c => filter(c, match)) ?? []
      const rows = folder.rows.filter(r => match || r.label.toLowerCase().includes(q))
      if (!rows.length && !children.length && !match) return []
      const result = { ...folder, rows, children }
      index.set(folder.id, result)
      return [result]
    }
    const nodes = this.folders().flatMap(f => filter(f, false))
    const selected = index.get(this.selected)
    const chosen =
      q && !selected?.rows.length
        ? ([...index.values()].find(f => f.rows.length) ?? selected)
        : (selected ?? index.values().next().value)
    return html`<input type="search" aria-label="Search Music settings" placeholder="Find a channel, device or control" .value=${this.query}
      @input=${(e: Event) => {
        this.query = (e.currentTarget as HTMLInputElement).value
      }}>
      <section><aside><tree-view picks label="Music settings" .nodes=${nodes} .selected=${chosen?.id ?? ''}
        .expanded=${q ? new Set(index.keys()) : this.expanded}
        @choose-node=${({ detail }: CustomEvent<string>) => {
          this.selected = detail
          this.expanded = new Set([...this.expanded, detail])
        }}
        @toggle-node=${({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
          const next = new Set(this.expanded)
          if (open) next.add(id)
          else next.delete(id)
          this.expanded = next
        }}></tree-view></aside>
        <main>${
          chosen
            ? html`<h2>${chosen.label}</h2>
          ${
            chosen.children?.map(
              c =>
                html`<button @click=${() => {
                  this.selected = c.id
                }}>${c.label}</button>`,
            ) ?? nothing
          }
          ${chosen.rows.map(r => r.view())}`
            : html`<p>No matches</p>`
        }</main>
      </section>`
  }
}
customElements.define('music-explorer', MusicExplorer)
