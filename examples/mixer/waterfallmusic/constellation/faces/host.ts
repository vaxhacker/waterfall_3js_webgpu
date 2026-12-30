import { instrumentSurface } from '@waterfallmusic/sdk/constellation/faces/surface'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import { guard } from 'lit/directives/guard.js'
import { busAudible, mixKey } from '@waterfallsim/studio/scene/mixer'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { programs, trim } from '@waterfallmusic/sdk/constellation/faces/controls'
import { faces } from '@waterfallmusic/sdk/constellation/faces/bank'
import {
  levelDial,
  devices,
  destinations,
  fresh,
  sources,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'

type MusicSettings = Settings & { constellation?: Rack }

export function mount(id: Id) {
  if (!Object.hasOwn(devices, id) || !/^[a-z][a-z0-9-]*$/.test(id)) throw RangeError('Unknown device')
  const tag = 'music-' + id + '-studio'
  if (customElements.get(tag)) return tag
  const spec = devices[id]!
  const initial = fresh(id)
  const draw = faces[id]!
  const mod = spec.kind === 'modulator'
  const effect = spec.kind === 'effect'
  class Studio extends LitElement {
    static override styles = trim
    static override properties = {
      editor: { attribute: false },
      settings: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
    }
    declare editor?: boolean
    declare settings: MusicSettings
    declare running?: boolean
    declare readTick?: () => number | undefined
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot(): Slot {
      const slot = this.settings?.constellation?.[id] ?? initial
      // Mirror routed() for a stored MIDI trigger with an explicit internal input.
      if (mod && slot.channel === 0 && slot.patch.noteSource)
        return { ...slot, patch: { ...slot.patch, noteSource: 0 } }
      return slot
    }
    private edit(values: Partial<Slot>) {
      const slot = { ...this.deviceSlot, ...values }
      emit(this, 'tune', {
        constellation: { ...this.settings?.constellation, [id]: slot },
      })
    }
    private previous: Slot | undefined
    private load(values: Patch) {
      const before = this.deviceSlot
      this.previous = before
      this.edit({ patch: values })
    }
    private assign(index: number, value: string) {
      const next = this.deviceSlot.destinations.map(v => (v === value ? '' : v))
      next[index] = value
      this.edit({ destinations: next })
    }
    private selectChannel(channel: number) {
      if (!spec.midi || !Number.isInteger(channel) || channel < 0 || channel > 16) return
      // A MIDI-triggered modulator also has a Clock/MIDI control on its face.
      // Change the trigger and channel together so neither display can lag.
      const { patch } = this.deviceSlot
      if (mod && 'noteSource' in patch) {
        this.edit({ channel, patch: { ...patch, noteSource: channel ? 1 : 0, manual: 0 } })
      } else this.edit({ channel })
    }
    protected override render() {
      const slot = this.deviceSlot
      const { patch, on } = slot
      const tick = on && this.running ? (this.readTick?.() ?? 0) : 0
      const change = (values: Patch) => {
        if (spec.midi && mod && 'noteSource' in values) {
          this.selectChannel(values.noteSource ? this.deviceSlot.channel || 1 : 0)
        } else this.edit({ patch: { ...this.deviceSlot.patch, ...values } })
      }
      const targets = slot.destinations.map(name => {
        const to = destinations.get(name)
        if (!to) return { name: 'Unassigned', value: 0 }
        const { dial } = to
        const value = (this.settings?.constellation?.[to.id]?.patch[dial.key] ?? dial.value) - dial.min
        return { name: to.name, value: value / (dial.max - dial.min) }
      })
      const blocked = (channel: Slot['source'] | 'Grains') =>
        !busAudible(this.settings, channel)
          ? channel + ' muted or soloed out'
          : !patch.beforeDry && this.settings[mixKey(channel, 'Dry')] <= -60
            ? channel + ' dry off'
            : ''
      const status = !on
        ? 'Off'
        : !slot.level
          ? 'Level zero'
          : (!mod ? blocked(effect ? 'Grains' : 'Synth') : '') ||
            (effect || spec.sense ? blocked(slot.source) : '') ||
            (!this.running ? 'Ready' : 'Running')
      const occupied = new Set<string>()
      const wiring = new Map<string, string>()
      const rack: Rack = this.settings.constellation ?? {}
      for (const [owner, sender] of Object.entries(rack)) {
        if (owner === id || !sender) continue
        sender.destinations.forEach((name, i) => {
          if (!name) return
          occupied.add(name)
          const target = destinations.get(name)
          if (target?.id === id) {
            const label = devices[owner]!.title + ' · ' + (i + 1)
            wiring.set(target.dial.key, sender.on ? label : label + ' · Off')
          }
        })
      }
      const channel =
        mod && 'noteSource' in patch ? (patch.noteSource ? (slot.channel ?? 1) : 0) : (slot.channel ?? 0)
      const noteMenu = spec.midi
        ? html`<label class="notes">Notes
          <select aria-label="Sequence input" @change=${(e: Event) => this.selectChannel(Number((e.currentTarget as HTMLSelectElement).value))}>
            <option value="0" .selected=${channel === 0}>Internal</option>
            ${Array.from({ length: 16 }, (_, i) => html`<option value=${i + 1} .selected=${channel === i + 1}>CH ${i + 1}</option>`)}
          </select></label>`
        : null
      const inlet =
        effect || spec.sense
          ? html`${noteMenu}<label>Input
        <select aria-label="Input strip" @change=${(e: Event) => this.edit({ source: (e.currentTarget as HTMLSelectElement).value as Slot['source'] })}>
         ${sources.map(s => html`<option .selected=${s === slot.source}>${s}</option>`)}
        </select></label>`
          : noteMenu
      const outlets = spec.modulate
        ? html`<div class="sockets">${slot.destinations.map((name, i) => {
            const to = destinations.get(name)
            const enabled = to && this.settings?.constellation?.[to.id]?.on
            return html`<label>Output ${i + 1} · ${to ? (enabled ? 'Mapped' : 'Destination off') : 'Free'}
            <select @change=${(e: Event) => this.assign(i, (e.currentTarget as HTMLSelectElement).value)}>
              <option value="" .selected=${!name}>Unassigned</option>
              ${guard([name, ...occupied], () =>
                Array.from(
                  destinations,
                  ([key, dest]) =>
                    html`<option value=${key} ?disabled=${occupied.has(key)} .selected=${key === name}>${dest.name}</option>`,
                ),
              )}
            </select></label>`
          })}</div>`
        : null
      return instrumentSurface({
        spec,
        dials: spec.dials,
        patch,
        wiring,
        on,
        change,
        inlet,
        outlets,
        alert: on && status !== 'Running' && status !== 'Ready' ? status : '',
        toggle: () => this.edit({ on: !on }),
        level: { dial: levelDial(spec), value: slot.level, change: v => this.edit({ level: v }) },
        art: draw({
          patch,
          tick,
          targets,
          change,
          editor: this.editor ?? true,
          tempo: this.settings.audioTempo,
        }),
        programs: programs(
          spec,
          patch,
          values => this.load(values),
          this.previous &&
            (() => {
              const before = this.previous
              this.previous = undefined
              if (before) this.edit({ patch: before.patch })
            }),
        ),
      })
    }
  }
  customElements.define(tag, Studio)
  return tag
}

/** Render the Music editor. Apply bubbling tune events to the song's rack. */
export function devicePanel(
  id: Id,
  options: {
    settings: MusicSettings
    editor?: boolean
    running?: boolean
    readTick?: () => number | undefined
  },
) {
  const tag = unsafeStatic(mount(id))
  return fixedTag`<${tag} .settings=${options.settings} .editor=${options.editor ?? true}
    .running=${!!options.running} .readTick=${options.readTick}></${tag}>`
}
