export {
  illustratedChoice,
  illustratedMenu,
  illustratedDial,
  type IllustratedDial,
} from '@waterfallmusic/sdk/illustrated'
export { rackPanel } from '@waterfallmusic/sdk/devices/panel'
export { rackStyles } from '@waterfallmusic/sdk/devices/styles'
export { registerOneWave, OneWavePanel } from '@waterfallmusic/sdk/devices/one-panel'
/** Controlled Lit templates. The embedding application owns playback and state. */
import { html, type TemplateResult } from 'lit'
import { AsyncDirective, directive } from 'lit/async-directive.js'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'
import { rowMenu } from '@waterfallmusic/sdk/choice'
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
import { readDevicePatch, deviceDefaults } from '@waterfallmusic/sdk/constellation/parameters'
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
  /** Song bar in sixteenths, tuned root and audio context rate in Hz. */
  barSteps?: number
  root?: number
  sampleRate?: number
  /** The host may report a muted or unavailable signal path. */
  alert?: string
  /** The name of a mixer strip in the Input menu. Defaults to its ID. */
  stripName?: (id: Slot['source']) => string
  editor?: boolean
  /** A titlebar around the panel shows the power and the presets. */
  titled?: boolean
  /** Supply another object for another song. The panel then forgets its undo. */
  scene?: object | undefined
}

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
    /** The settings before the last program. */
    private previous: Patch | undefined
    private scene: object | undefined
    /** Both sides of the last edit here. Anything else came from outside. */
    private known: readonly Patch[] = []

    render(rack: Rack, id: Id, change: (next: Rack) => void, transport: PanelTransport) {
      const spec = devices[id]!
      const slot = rack[id] ?? fresh(id)
      const mod = spec.kind === 'modulator'
      const patch =
        mod && slot.channel === 0 && slot.patch.noteSource ? { ...slot.patch, noteSource: 0 } : slot.patch
      const active = (key: string) => spec.active?.(key, patch) ?? true
      // Another song can put its own device into this face.
      const same = (known: Patch) =>
        spec.dials.every(({ key }) => key === 'noteSource' || known[key] === patch[key])
      if (transport.scene !== this.scene || !this.known.some(same)) this.previous = undefined
      this.scene = transport.scene
      this.edit = values => {
        if (values.patch) this.known = [patch, values.patch]
        if (this.isConnected) change({ ...rack, [id]: { ...slot, patch, ...values } })
      }
      // Input assignment belongs to the host. Neither a program nor a
      // drawing gesture can swap the listener or its clock source.
      const withInput = (values: Patch) =>
        mod && 'noteSource' in patch ? { ...values, noteSource: patch.noteSource! } : values
      this.patch = values => this.edit({ patch: withInput({ ...patch, ...values }) })
      const tune = (values: Patch) => this.patch(values)
      const { stripName = String } = transport
      // Typed names can coincide. Keep the number in both the list and its closed field.
      const inputs = () => {
        const rows = sources.map(id => ({ id, label: stripName(id) }))
        return rows.map(row => {
          if (!rows.some(other => other.id !== row.id && other.label === row.label)) return row
          const number = mixerBuses.findIndex(bus => bus.id === row.id) + 1
          return { ...row, detail: 'Audio ' + String(number).padStart(2, '0') }
        })
      }
      const inlet =
        (spec.kind === 'effect' || spec.sense) && active('$input')
          ? html`<label>Input
          ${rowMenu(html, { label: 'Input strip' }, inputs(), slot.source, id =>
            this.edit({ source: sources.find(source => source === id)! }),
          )}</label>`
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
      // A dormant assignment stays selected and can be cleared. Rebuild
      // the options only when a mode changes which targets are available.
      const inactive = new Set<string>()
      if (spec.modulate) {
        const patches = new Map<Id, Patch>()
        for (const [name, { id, dial }] of destinations) {
          const receiver = devices[id]
          if (!receiver?.active) continue
          let values = patches.get(id)
          if (!values) {
            const stored = rack[id]?.patch
            values = stored ? readDevicePatch(receiver, stored) : deviceDefaults(receiver)
            patches.set(id, values)
          }
          if (!receiver.active(dial.key, values)) inactive.add(name)
        }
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
          if (key && (!destinations.has(key) || occupied.has(key) || inactive.has(key))) return
          const next = slot.destinations.map(v => (v === key ? '' : v))
          next[i] = key
          this.edit({ destinations: next })
        }
        const label = 'Output ' + (i + 1)
        const target = destinations.get(name)
        const state = inactive.has(name)
          ? ''
          : target
            ? rack[target.id]?.on
              ? 'Mapped'
              : 'Destination off'
            : 'Free'
        return html`<label>${label}${state ? ` · ${state}` : ''}
          ${guard([...slot.destinations, ...occupied, '', ...inactive], () =>
            rowMenu(
              html,
              { label },
              [
                { id: '', label: 'Unassigned' },
                ...Array.from(destinations, ([id, { name }]) => ({
                  id,
                  label: name,
                  blocked: occupied.has(id) || inactive.has(id),
                })),
              ],
              name,
              assign,
            ),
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
        dials: spec.dials
          .filter(d => (!mod || d.key !== 'noteSource') && active(d.key))
          .map(
            d =>
              spec.panelDial?.(
                d,
                patch,
                transport.root ?? 330,
                transport.sampleRate ?? 44100,
                transport.barSteps,
              ) ?? d,
          ),
        on: slot.on,
        change: tune,
        alert: transport.alert ?? '',
        toggle: () => this.edit({ on: !slot.on }),
        titled: transport.titled,
        level: { dial: levelDial(spec), value: slot.level, change: level => this.edit({ level }) },
        art: faces[id]!({
          patch,
          targets,
          running: !!running && slot.on,
          barSteps: transport.barSteps,
          editor: transport.editor ?? true,
          change: tune,
          tick: running && slot.on && Number.isFinite(tick) ? tick : 0,
          tempo: Number.isFinite(tempo) && tempo > 0 ? tempo : 120,
        }),
        programs: programs(
          spec,
          patch,
          next => {
            this.previous = patch
            this.edit({ patch: withInput(next) })
          },
          this.previous &&
            (() => {
              const previous = this.previous
              this.previous = undefined
              if (previous) this.edit({ patch: withInput(previous) })
            }),
        ),
      })
    }
  },
)
