import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import {
  control,
  makerPlate,
  parameters,
  programs,
  trim,
} from '@waterfallsim/studio/ui/constellation/controls'
import { faces } from '@waterfallsim/studio/ui/constellation/bank'
import {
  defaultsFor,
  devices,
  destinations,
  fresh,
  ids,
  sources,
  type Id,
  type Slot,
} from '@waterfallsim/studio/scene/constellation/bank'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'

const level = { key: 'level', min: 0, max: 100, step: 1, value: 55, unit: '%' }

export function mount(id: Id) {
  const spec = devices[id]!
  const initial = fresh(id)
  const draw = faces[id]!
  const mod = spec.kind === 'modulator'
  const effect = spec.kind === 'effect'
  const tag = id + '-studio'
  if (customElements.get(tag)) return
  class Studio extends LitElement {
    static override styles = trim
    static override properties = {
      settings: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
    }
    declare settings: Settings
    declare running?: boolean
    declare readTick?: () => number | undefined
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot() {
      return this.settings?.constellation?.[id] ?? initial
    }
    private edit(values: Partial<Slot>) {
      const slot = { ...this.deviceSlot, ...values }
      emit(this, 'tune', {
        constellation: { ...this.settings?.constellation, [id]: slot },
      })
    }
    private assign(index: number, value: string) {
      const next = this.deviceSlot.destinations.map(v => (v === value ? '' : v))
      next[index] = value
      this.edit({ destinations: next })
    }
    protected override render() {
      const slot = this.deviceSlot
      const { patch, on } = slot
      const tick = on && this.running ? (this.readTick?.() ?? 0) : 0
      const change = (values: Patch) => this.edit({ patch: { ...this.deviceSlot.patch, ...values } })
      const targets = slot.destinations.map(name => {
        const to = destinations.get(name)
        if (!to) return { name: 'Unassigned', value: 0 }
        const { dial } = to
        const value = (this.settings?.constellation?.[to.id]?.patch[dial.key] ?? dial.value) - dial.min
        return { name: to.name, value: value / (dial.max - dial.min) }
      })
      const label = mod ? 'Depth' : effect ? 'Return' : 'Level'
      return html`<article style=${'--accent:' + spec.accent}>
        ${makerPlate}
        <div class="topline">
          <span class="model">${spec.kind}</span><strong>${spec.title}</strong>
          <button aria-pressed=${on} @click=${() => this.edit({ on: !on })}>${on ? 'Disable' : 'Enable'}</button>
        </div>
        <p class="guide">${spec.help}</p>
        ${
          effect || spec.sense
            ? html`<div class="switches">Source
          <select aria-label="Input strip" @change=${(e: Event) => this.edit({ source: (e.currentTarget as HTMLSelectElement).value as Slot['source'] })}>
            ${sources.map(s => html`<option ?selected=${s === slot.source}>${s}</option>`)}
          </select> → ${effect ? 'Grains return' : 'Control signal'}</div>`
            : null
        }
        <div class="status">${!on ? 'Off' : !this.running ? 'Waiting for playback' : 'Running'}
          · ${this.settings?.audioTempo ?? 120} BPM
          <span>${mod ? 'Modulation' : effect ? 'Parallel send' : 'Synth strip'}</span>
        </div>
        <div class="scope">${draw({ patch, tick, targets, change })}</div>
        <div class="parameters">
          ${control({ ...level, label }, slot.level, v => this.edit({ level: v }))}
          ${parameters(spec.dials, patch, change)}
        </div>
        ${
          mod
            ? html`<div class="sockets">${slot.destinations.map((name, i) => {
                const to = destinations.get(name)
                const enabled = to && this.settings?.constellation?.[to.id]?.on
                return html`<label>Output ${i + 1} · ${to ? (enabled ? 'Mapped' : 'Destination off') : 'Free'}
            <select @change=${(e: Event) => this.assign(i, (e.currentTarget as HTMLSelectElement).value)}>
              <option value="" ?selected=${!name}>Unassigned</option>
              ${Array.from(destinations, ([key, dest]) => html`<option value=${key} ?selected=${key === name}>${dest.name}</option>`)}
            </select></label>`
              })}</div><small>Assign an output to an enabled instrument or effect. Unassign to restore its dial.</small>`
            : null
        }
        ${programs(spec.presets, patch, values => this.edit({ patch: { ...defaultsFor(spec), ...values } }))}
      </article>`
    }
  }
  customElements.define(tag, Studio)
}
for (const id of ids) mount(id)
