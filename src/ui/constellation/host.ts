import { instrumentSurface } from '@waterfallsim/studio/ui/constellation/surface'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import { medallion } from '@waterfallsim/studio/ui/constellation/medallion'
import { busAudible, mixKey } from '@waterfallsim/studio/scene/mixer'
import { html, svg, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { deviceSockets, programs, trim } from '@waterfallsim/studio/ui/constellation/controls'
import { faces } from '@waterfallsim/studio/ui/constellation/bank'
import {
  panelDials,
  levelDial,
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
  return html`<section style="background:linear-gradient(135deg,var(--hull),#11191a);border:1px solid var(--seam);border-radius:var(--corner);padding:11px;box-shadow:inset 0 2px 6px #0008">
    <header style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:0 0 9px">
      ${medallion(id, playing ? tick : 0, color)}
      <label style="display:grid;min-width:0;gap:4px;flex:1"><b style="font:600 11px monospace;letter-spacing:.12em;color:var(--light)">PULSE LEVELS</b>
      <select aria-label="Rhythm" @change=${(e: Event) => choose(Number((e.currentTarget as HTMLSelectElement).value))}>
        ${rhythms.map((v, n) => html`<option value=${n} .selected=${n === index}>${v.name}</option>`)}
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
  const musicInitial: Slot = { ...initial, source: 'Wf33' }
  const draw = faces[id]!
  const mod = spec.kind === 'modulator'
  const effect = spec.kind === 'effect'
  const tag = id + '-studio'
  if (customElements.get(tag)) return
  class Studio extends LitElement {
    static override styles = trim
    static override properties = {
      editor: { attribute: false },
      settings: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
    }
    declare editor?: boolean
    declare settings: Settings
    declare running?: boolean
    declare readTick?: () => number | undefined
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot() {
      return this.settings?.constellation?.[id] ?? (this.editor ? musicInitial : initial)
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
      const patterns = !this.editor && (spec.patterns ?? spec.kind === 'instrument')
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
      const occupied = new Set(
        Object.entries(this.settings?.constellation ?? {}).flatMap(([owner, s]) =>
          owner === id ? [] : (s?.destinations ?? []),
        ),
      )
      const dials = panelDials(spec, !!this.editor)
      const noteMenu =
        this.editor && spec.midi && (!mod || patch.noteSource)
          ? html`<label style="display:flex;gap:6px;align-items:center">Notes
        <select aria-label="Sequence input" @change=${(e: Event) => this.edit({ channel: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${mod ? null : html`<option value="0" .selected=${!slot.channel}>Internal</option>`}
          ${Array.from({ length: 16 }, (_, i) => html`<option value=${i + 1} .selected=${(slot.channel || (mod ? 1 : 0)) === i + 1}>CH ${i + 1}</option>`)}
        </select></label>`
          : null
      const wiring = { id, settings: this.settings }
      const sockets = (key: string) => {
        const dial = spec.dials.find(d => d.key === key)
        return dial ? deviceSockets(wiring, dial, patch[key]!) : null
      }
      const inlet =
        effect || spec.sense
          ? html`<label>Input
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
              ${Array.from(destinations, ([key, dest]) => html`<option value=${key} ?disabled=${occupied.has(key)} .selected=${key === name}>${dest.name}</option>`)}
            </select></label>`
          })}</div>`
        : null
      return instrumentSurface({
        spec,
        dials,
        patch,
        wiring,
        on,
        change,
        inlet,
        outlets,
        alert: on && status !== 'Running' && status !== 'Ready' ? status : '',
        toggle: () => this.edit({ on: !on }),
        level: { dial: levelDial(spec), value: slot.level, change: v => this.edit({ level: v }) },
        art: patterns
          ? roll(id, slot, tick, on && !!this.running, spec.accent, value => this.edit({ rhythm: value }))
          : draw({ patch, tick, targets, change, sockets, editor: !!this.editor, tempo: this.settings.audioTempo }),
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
}
for (const id of ids) mount(id)

/** Render any installed device inside a Lit host. Apply its bubbling tune
 * events to the host's settings. The default view omits the note editors. */
export function devicePanel(
  id: Id,
  options: {
    settings: Settings
    editor?: boolean
    running?: boolean
    readTick?: () => number | undefined
  },
) {
  if (!ids.includes(id) || !/^[a-z][a-z0-9-]*$/.test(id)) throw RangeError('Unknown device')
  const tag = unsafeStatic(id + '-studio')
  return fixedTag`<${tag} .settings=${options.settings} .editor=${!!options.editor}
    .running=${!!options.running} .readTick=${options.readTick}></${tag}>`
}
