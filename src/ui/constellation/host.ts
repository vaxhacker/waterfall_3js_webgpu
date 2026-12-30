import { medallion } from '@waterfallsim/studio/ui/constellation/medallion'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { busAudible, mixKey, mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { html, svg, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { containingWindow } from '@waterfallsim/studio/ui/window-stack'
import { control, parameters, programs, trim } from '@waterfallsim/studio/ui/constellation/controls'
import { faces } from '@waterfallsim/studio/ui/constellation/bank'
import {
  defaultsFor,
  devices,
  destinations,
  fresh,
  ids,
  sources,
  rhythms,
  type Id,
  type Slot,
} from '@waterfallsim/studio/scene/constellation/bank'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'

const level = { key: 'level', min: 0, max: 100, step: 1, value: 55, unit: '%' }

// A fixed rhythm card. Only the program selector can change the pulse train.
function roll(
  id: string,
  slot: Slot,
  tick: number,
  playing: boolean,
  color: string,
  choose: (n: number) => void,
) {
  const index = slot.rhythm ?? 0
  const beat = ((Math.floor(tick) % 16) + 16) % 16
  const pattern = rhythms[index]!
  return html`<section style="padding:6px var(--pad) 0">
    <header style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:0 0 9px">
      ${medallion(id, playing ? tick : 0, color)}
      <label style="display:grid;min-width:0;gap:4px;flex:1"><b style="font:600 11px monospace;letter-spacing:.12em;color:var(--accent)">PULSE LEVELS</b>
      <select aria-label="Rhythm" @change=${(e: Event) => choose(Number((e.currentTarget as HTMLSelectElement).value))}>
        ${rhythms.map((v, n) => html`<option value=${n} ?selected=${n === index}>${v.name}</option>`)}
      </select></label>
    </header>
    <svg viewBox="0 0 480 104" width="100%" style="display:block" role="img" aria-label=${pattern.name + ' pulse levels'}>
      <rect width="480" height="104" rx="6" fill="#081411" stroke="#779184"/>
      ${Array.from({ length: 16 }, (_, i) => {
        const value = Number(pattern.line[i])
        const x = 6 + i * 29.5
        const active = playing && beat === i
        return svg`<path d=${'M' + x + ' 10v84'} stroke="#cee5d1" opacity=${i % 4 ? 0.07 : 0.3} />
          <rect x=${x + 3} y=${83 - 7 * value} width="20" height=${7 * value + 2} rx="2" fill=${active ? '#fff4ba' : color} opacity=${active ? 1 : 0.7}/>
          <rect x=${x + 3} y="91" width="20" height="5" rx="2" fill=${active ? '#fff6ac' : '#33433c'}/>`
      })}
    </svg></section>`
}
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
      editor: { attribute: false },
      inputStrip: { attribute: false },
      gateChannel: { attribute: false },
      outputStrip: { attribute: false },
      settings: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
    }
    declare editor?: boolean
    declare inputStrip?: string
    declare gateChannel?: number
    declare outputStrip?: Bus
    declare settings: Settings
    declare running?: boolean
    declare readTick?: () => number | undefined
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot() {
      const slot = this.settings?.constellation?.[id]
      if (slot || !this.editor) return slot ?? initial
      const source = sources.find(s => s === this.inputStrip) ?? 'Wf33'
      return { ...initial, source }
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
      this.edit({ patch: { ...defaultsFor(spec), ...values } })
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
      const patterns = !this.editor && (spec.kind === 'instrument' || spec.patterns)
      const output = this.outputStrip ?? 'Synth'
      const blocked = (channel: Bus) =>
        !busAudible(this.settings, channel)
          ? channel + ' muted or soloed out'
          : this.settings[mixKey(channel, 'Dry')] <= -60
            ? channel + ' dry off'
            : ''
      const status = !on
        ? 'Off'
        : !slot.level
          ? 'Level zero'
          : (!mod ? blocked(effect ? 'Grains' : output) : '') ||
            (effect || spec.sense ? blocked(slot.source) : '') ||
            (!this.running ? 'Ready' : 'Running')
      const occupied = new Set(
        Object.entries(this.settings?.constellation ?? {}).flatMap(([owner, s]) =>
          owner === id ? [] : (s?.destinations ?? []),
        ),
      )
      const label = mod ? 'Depth' : effect ? 'Return' : 'Level'
      const frame = containingWindow(this)
      const titled = frame && 'heading' in frame && frame.heading === spec.title
      return html`<article aria-label=${spec.title} style="--accent:${spec.accent}">
        <header class="device-bar">
          <div class="topline">
            ${titled ? null : html`<strong>${spec.title}</strong>`}
            <button aria-pressed=${on} @click=${() => this.edit({ on: !on })}>Power</button>
          </div>
          ${
            effect || spec.sense
              ? html`<label class="switches">Source
                <select aria-label="Input strip" @change=${(e: Event) => this.edit({ source: (e.currentTarget as HTMLSelectElement).value as Slot['source'] })}>
                  ${sources.map(s => html`<option ?selected=${s === slot.source}>${s}</option>`)}
                </select> → ${effect ? 'Grains return' : 'Control signal'}</label>`
              : null
          }
          ${this.editor && spec.kind === 'instrument' ? html`<label class="switches">MIDI gate
            ${indexedSelect({label:spec.title+' MIDI gate'}, ['Off',...Array.from({length:16},(_,i)=>'CH '+String(i+1).padStart(2,'0'))], this.gateChannel ?? 0,
            channel=>emit(this,'receive-midi',channel))}
            Audio To · ${mixerBuses.find(b=>b.id===output)?.name}
          </label>` : null}
          <div class="status">${status} · ${this.settings?.audioTempo ?? 120} BPM
            <span>${mod ? 'Modulation' : effect ? 'Parallel send' : this.editor ? '' : 'Synth strip'}</span>
          </div>
        </header>
        <div class="scope">${patterns ? roll(id, slot, tick, on && !!this.running, spec.accent, value => this.edit({ rhythm: value })) : draw({ patch, tick, targets, change })}</div>
        <div class="parameters">
          ${control({ ...level, label }, slot.level, v => this.edit({ level: v }))}
          ${parameters(patterns ? spec.dials.filter(d => spec.tone?.includes(d.key)).map(d => ({ ...d, hidden: false })) : spec.dials, patch, change)}
        </div>
        ${
          spec.modulate
            ? html`<div class="sockets">${slot.destinations.map((name, i) => {
                const to = destinations.get(name)
                const enabled = to && this.settings?.constellation?.[to.id]?.on
                return html`<label>Output ${i + 1} · ${to ? (enabled ? 'Mapped' : 'Destination off') : 'Free'}
            <select @change=${(e: Event) => this.assign(i, (e.currentTarget as HTMLSelectElement).value)}>
              <option value="" ?selected=${!name}>Unassigned</option>
              ${Array.from(destinations, ([key, dest]) => html`<option value=${key} ?disabled=${occupied.has(key)} ?selected=${key === name}>${dest.name}</option>`)}
            </select></label>`
              })}</div>`
            : null
        }
        ${programs(spec.presets, patch, values => this.load(values))}
        ${
          this.previous
            ? html`<button @click=${() => {
                const before = this.previous
                this.previous = undefined
                if (before) this.edit({ patch: before.patch })
              }}>Undo program</button>`
            : null
        }
      </article>`
    }
  }
  customElements.define(tag, Studio)
}
for (const id of ids) mount(id)
