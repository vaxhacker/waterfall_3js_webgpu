export { registerOneWave, OneWavePanel } from '@waterfallmusic/sdk/devices/one-panel'
/** Controlled Lit templates. The embedding application owns playback and state. */
import { html, type TemplateResult } from 'lit'
import { AsyncDirective, directive } from 'lit/async-directive.js'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { indexedSelect, selectField } from '@waterfallsim/sdk/controls'
import {
  destinations,
  devices,
  fresh,
  levelDial,
  sources,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import { faces } from '@waterfallmusic/sdk/constellation/faces/bank'
import { programs } from '@waterfallmusic/sdk/constellation/faces/controls'
import { instrumentSurface } from '@waterfallmusic/sdk/constellation/faces/surface'

export { fresh, ids, readRack, type Id, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
export type { Dial, Patch } from '@waterfallmusic/sdk/constellation/types'
export {
  control,
  parameters,
  programs,
  trim as deviceStyles,
} from '@waterfallmusic/sdk/constellation/faces/controls'
export { guitarFace } from '@waterfallmusic/sdk/guitar/face'
export type { RigEffect } from '@waterfallmusic/sdk/guitar/design'

export interface PanelTransport {
  running?: boolean
  /** Position in sixteenth notes, including the fractional part. */
  tick?: number
  /** Beats per minute. */
  tempo?: number
}

const channels = ['Internal', ...Array.from({ length: 16 }, (_, i) => 'CH ' + (i + 1))]

/** Render in a dedicated shadow root with deviceStyles. Supply the returned
 * rack again on each edit. An absent slot starts at factory settings. */
export function devicePanel(
  rack: Rack,
  id: Id,
  change: (next: Rack) => void,
  transport: PanelTransport = {},
): TemplateResult {
  if (!Object.hasOwn(devices, id)) throw RangeError('Unknown Constellation device')
  // Key the whole template so replacing a device disconnects its drawing
  // directives and event callbacks, while transport updates retain focus.
  return html`${repeat(
    [id],
    key => key,
    key => html`${panel(rack, key, change, transport)}`,
  )}`
}

// Pointer captures in the drawing editors may span several host renders.
// Bind them to the latest input of this Lit part, never a module-level rack.
const panel = directive(
  class extends AsyncDirective {
    private edit!: (values: Partial<Slot>) => void
    private patch!: (values: Patch) => void

    render(rack: Rack, id: Id, change: (next: Rack) => void, transport: PanelTransport) {
      const spec = devices[id]!
      const slot = rack[id] ?? fresh(id)
      const mod = spec.kind === 'modulator'
      const patch =
        mod && slot.channel === 0 && slot.patch.noteSource ? { ...slot.patch, noteSource: 0 } : slot.patch
      this.edit = values => {
        if (this.isConnected) change({ ...rack, [id]: { ...slot, patch, ...values } })
      }
      const channel =
        mod && 'noteSource' in patch ? (patch.noteSource ? (slot.channel ?? 1) : 0) : (slot.channel ?? 0)
      const select = (channel: number) => {
        if (!Number.isInteger(channel) || channel < 0 || channel > 16) return
        this.edit(
          mod && 'noteSource' in patch
            ? { channel, patch: { ...patch, noteSource: channel ? 1 : 0, manual: 0 } }
            : { channel },
        )
      }
      this.patch = values => {
        if (mod && spec.midi && 'noteSource' in values) select(values.noteSource ? slot.channel || 1 : 0)
        else this.edit({ patch: { ...patch, ...values } })
      }
      const tune = (values: Patch) => this.patch(values)
      const input = spec.kind === 'effect' || spec.sense
      const inlet =
        spec.midi || input
          ? html`
      ${
        spec.midi
          ? html`<label class="notes">Notes
        ${indexedSelect({ label: 'Sequence input' }, channels, channel, select)}</label>`
          : null
      }
      ${
        input
          ? html`<label>Input
        ${selectField(
          { label: 'Input strip' },
          sources.map(s => html`<option .selected=${s === slot.source}>${s}</option>`),
          (_, index) => this.edit({ source: sources[index]! }),
        )}</label>`
          : null
      }`
          : null

      const occupied = new Set<string>()
      const wiring = new Map<string, string>()
      for (const [owner, sender] of Object.entries(rack)) {
        if (owner === id || !sender) continue
        sender.destinations.forEach((key, i) => {
          if (!key) return
          occupied.add(key)
          const target = destinations.get(key)
          if (target?.id === id)
            wiring.set(target.dial.key, devices[owner]!.title + ' · ' + (i + 1) + (sender.on ? '' : ' · Off'))
        })
      }
      const targets = slot.destinations.map(key => {
        const target = destinations.get(key)
        if (!target) return { name: 'Unassigned', value: 0 }
        const { id, dial } = target
        const value = rack[id]?.patch[dial.key] ?? dial.value
        return { name: target.name, value: (value - dial.min) / (dial.max - dial.min) }
      })
      const outlets = spec.modulate
        ? html`<div class="sockets">
      ${slot.destinations.map((name, i) => {
        const assign = (key: string) => {
          if (key && (!destinations.has(key) || occupied.has(key))) return
          const next = slot.destinations.map(v => (v === key ? '' : v))
          next[i] = key
          this.edit({ destinations: next })
        }
        const label = 'Output ' + (i + 1)
        return html`<label>${label}
          ${selectField(
            { label },
            html`
            <option value="" .selected=${!name}>Unassigned</option>
            ${guard([name, ...occupied], () =>
              Array.from(
                destinations,
                ([key, dest]) =>
                  html`<option value=${key} ?disabled=${occupied.has(key)} .selected=${name === key}>${dest.name}</option>`,
              ),
            )}`,
            assign,
          )}</label>`
      })}
    </div>`
        : null

      const { running, tick = 0, tempo = 120 } = transport
      return instrumentSurface({
        spec,
        patch,
        wiring,
        inlet,
        outlets,
        dials: spec.dials,
        on: slot.on,
        change: tune,
        alert: slot.on && !slot.level ? 'Level zero' : '',
        toggle: () => this.edit({ on: !slot.on }),
        level: { dial: levelDial(spec), value: slot.level, change: level => this.edit({ level }) },
        art: faces[id]!({
          patch,
          targets,
          editor: true,
          change: tune,
          tick: running && slot.on && Number.isFinite(tick) ? tick : 0,
          tempo: Number.isFinite(tempo) && tempo > 0 ? tempo : 120,
        }),
        programs: programs(spec, patch, next => this.edit({ patch: next })),
      })
    }
  },
)
