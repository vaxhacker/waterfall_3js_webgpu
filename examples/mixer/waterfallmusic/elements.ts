export {
  illustratedChoice,
  illustratedMenu,
  illustratedDial,
  type IllustratedDial,
} from '@waterfallmusic/sdk/illustrated'
export { rackPanel } from '@waterfallmusic/sdk/devices/panel'
export { rackStyles } from '@waterfallmusic/sdk/devices/styles'
export { registerOneWave, OneWavePanel } from '@waterfallmusic/sdk/devices/one-panel'
export { registerMusicOpening, MusicOpening, MusicWaveform } from '@waterfallmusic/sdk/opening'
/** Controlled Lit templates. The embedding application owns playback and state. */
import { html, type TemplateResult } from 'lit'
import { AsyncDirective, directive } from 'lit/async-directive.js'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import {
  destinations,
  feedbackTargets,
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
  context?: BaseAudioContext | null | undefined
  /** A host with deferred renders can expose edits made since the last draw. */
  readRack?: () => Rack
  running?: boolean
  /** Position in sixteenth notes, including the fractional part. */
  tick?: number
  /** Beats per minute. */
  tempo?: number
  swing?: number
  /** Song bar in sixteenths, tuned root and audio context rate in Hz. */
  barSteps?: number
  /** Complete song loop in sixteenths and the latest matching MIDI attack. */
  loopSteps?: number
  noteEvent?: import('@waterfallmusic/sdk/constellation/types').Attack | undefined
  root?: number
  sampleRate?: number
  /** The host may report a muted or unavailable signal path. */
  alert?: string
  /** The name of a mixer strip in the Input menu. Defaults to its ID. */
  stripName?: (id: NonNullable<Slot['source']>) => string
  editor?: boolean
  /** Where the host lets the device pick what it listens to, in place of the Input menu. */
  inlet?: TemplateResult | undefined
  /** A titlebar around the panel shows the power and the presets. */
  titled?: boolean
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
    private edit!: (update: (current: Slot, rack: Rack) => Partial<Slot> | undefined) => void
    private patch!: (values: Patch) => void

    private links:
      | {
          rack: Rack
          id: Id
          occupied: Set<string>
          wiring: Map<string, string>
          inactive: Set<string>
        }
      | undefined

    private connections(rack: Rack, id: Id) {
      if (this.links?.rack === rack && this.links.id === id) return this.links
      const occupied = new Set<string>()
      const wiring = new Map<string, string>()
      for (const [owner, sender] of Object.entries(rack)) {
        if (owner === id || !sender) continue
        sender.destinations?.forEach((key, i) => {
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
      if (devices[id]!.modulate) {
        const blocked = feedbackTargets(rack, id)
        const patches = new Map<Id, Patch>()
        for (const [name, { id, dial }] of destinations) {
          if (blocked.has(id)) inactive.add(name)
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
      const links = { rack, id, occupied, wiring, inactive }
      // Music freezes each rack revision. SDK callers may edit a slot,
      // patch or route in place, in which case identity alone is insufficient.
      const stable =
        Object.isFrozen(rack) &&
        Object.values(rack).every(
          slot =>
            !slot ||
            (Object.isFrozen(slot) && Object.isFrozen(slot.patch) && Object.isFrozen(slot.destinations)),
        )
      this.links = stable ? links : undefined
      return links
    }

    render(rack: Rack, id: Id, change: (next: Rack) => void, transport: PanelTransport) {
      const spec = devices[id]!
      const slot = rack[id] ?? fresh(id)
      const mod = spec.kind === 'modulator'
      const patch =
        mod && slot.channel === 0 && slot.patch.noteSource ? { ...slot.patch, noteSource: 0 } : slot.patch
      const active = (key: string) => spec.active?.(key, patch) ?? true
      this.edit = update => {
        if (!this.isConnected) return
        // Two fingers, or two views of the same rack, can write before
        // Lit draws again. Never replace other edits or resurrect a removal.
        const current = transport.readRack?.() ?? rack
        if (rack[id] && !current[id]) return
        const now = current[id] ?? slot
        const changes = update(now, current)
        if (!changes) return
        const next = { ...now, ...changes }
        // Only the host can change which notes a modulator receives.
        if (mod && 'noteSource' in now.patch)
          next.patch = { ...next.patch, noteSource: now.channel === 0 ? 0 : now.patch.noteSource! }
        change({ ...current, [id]: next })
      }
      this.patch = values => this.edit(now => ({ patch: { ...now.patch, ...values } }))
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
        transport.inlet ??
        (spec.sense && slot.source
          ? html`<label>Input
          ${rowMenu(html, { label: 'Input strip' }, inputs(), slot.source, id =>
            this.edit(() => ({ source: sources.find(source => source === id)! })),
          )}</label>`
          : null)

      const { occupied, wiring, inactive } = this.connections(rack, id)
      const outputs = slot.destinations ?? []
      const targets = outputs.map(key => {
        const target = destinations.get(key)
        if (!target) return { name: 'Unassigned', value: 0 }
        const { id, dial } = target
        const value = rack[id]?.patch[dial.key] ?? dial.value
        return { name: target.name, value: (value - dial.min) / (dial.max - dial.min) }
      })
      const outlets = spec.modulate
        ? html`<div class="sockets">
      ${outputs.map((name, i) => {
        const assign = (key: string) => {
          if (key && (!destinations.has(key) || occupied.has(key) || inactive.has(key))) return
          this.edit((now, current) => {
            // A second panel can take a destination or close a feedback
            // path before this menu redraws. Validate against the same
            // rack that receives the edit.
            if (key) {
              const target = destinations.get(key)!
              for (const [owner, slot] of Object.entries(current))
                if (owner !== id && slot?.destinations?.includes(key)) return
              if (feedbackTargets(current, id).has(target.id)) return
              const receiver = devices[target.id]
              if (receiver?.active) {
                const saved = current[target.id]?.patch
                const values = saved ? readDevicePatch(receiver, saved) : deviceDefaults(receiver)
                if (!receiver.active(target.dial.key, values)) return
              }
            }
            const next = (now.destinations ?? []).map(v => (v === key ? '' : v))
            next[i] = key
            return { destinations: next }
          })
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
          ${guard([...outputs, ...occupied, '', ...inactive], () =>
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
        toggle: () => this.edit(now => ({ on: !now.on })),
        titled: transport.titled,
        level: { dial: levelDial(spec), value: slot.level, change: level => this.edit(() => ({ level })) },
        art: faces[id]!({
          patch,
          readPatch: () => transport.readRack?.()[id]?.patch ?? patch,
          context: transport.context,
          targets,
          running: !!running && slot.on,
          barSteps: transport.barSteps,
          ...(id === 'notemotelbox' && transport.loopSteps && { length: transport.loopSteps }),
          noteEvent: running && slot.on ? transport.noteEvent : undefined,
          swing: transport.swing,
          sampleRate: transport.sampleRate ?? 44100,
          editor: transport.editor ?? true,
          change: tune,
          tick: running && slot.on && Number.isFinite(tick) ? tick : 0,
          tempo: Number.isFinite(tempo) && tempo > 0 ? tempo : 120,
        }),
        programs: transport.titled ? html`` : programs(spec, patch, next => this.patch(next)),
      })
    }
  },
)
