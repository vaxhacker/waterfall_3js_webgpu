// The window of Envelope Factory. One row per envelope, always in view: what it goes by,
// its level now, and every dial it moves with the ends of its travel. Each one keeps
// its color everywhere. A connection belongs to its dial, so this only reads and edits those.
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import {
  envelopeName,
  followerLanes,
  shapeLanes,
  type EnvelopeLane,
} from '@waterfallsim/studio/scene/envelope-lanes'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { editRoute, setConnection, sidechainConnection } from '@waterfallsim/studio/scene/routing'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import {
  display,
  listedParameters,
  newConnection,
  predict,
  routeKeys,
  signalName,
  targetLabel,
  type ParameterGroup,
} from '@waterfallsim/studio/ui/input-routing'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import '@waterfallsim/studio/ui/panel-dial'
import '@waterfallsim/studio/ui/parameter-picker'
import '@waterfallsim/studio/ui/sidechain-fields'
import type { SidechainValue } from '@waterfallsim/studio/ui/sidechain-fields'
import '@waterfallsim/studio/ui/signal-plot'
import '@waterfallsim/studio/ui/signal-scope'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallmusic/sdk/dropdown'
import {
  editRow,
  followerDials,
  gateLevel,
  rowOf,
  shapeDials,
  sourceKind,
  type Follower,
  type FollowerSource,
  type Shape,
  type ShapeSource,
} from '@waterfallmusic/sdk/envelope-rack'
import {
  envelopeColor,
  followerSourceName,
  followerSources,
  shapeSourceName,
  shapeSources,
} from '@waterfallmusic/sdk/envelope-sources'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import styles from './envelope-window.css'

/** The level of one source: the last four seconds and the number now. It paints itself, so
 * that the menus and dials around it stay still. */
class EnvelopeLevel extends LitElement {
  static override styles = styles
  static override properties = {
    read: { attribute: false },
    label: {},
    color: {},
    running: { type: Boolean },
  }
  declare read: () => number
  declare label: string
  declare color: string
  /** The song plays. A stopped one leaves the last trace on screen. */
  declare running: boolean
  private sample = { time: 0, values: [0] }

  constructor() {
    super()
    // 40 ms is 25 pictures a second, as on the other scopes.
    VisibleMeter.shared(this, 40, () => this.running)
  }
  protected override render() {
    if (this.running) this.sample = { time: performance.now() / 1000, values: [this.read()] }
    const level = this.running ? this.sample.values[0]! : 0
    return html`<signal-scope small .identity=${this.label} .colors=${[this.color]}
        .paused=${!this.running} .sample=${this.sample}></signal-scope>
      <output aria-label=${this.label + ' level'} aria-live="off">${Math.round(level * 100)}%</output>`
  }
}
customElements.define('music-envelope-level', EnvelopeLevel)

type DialSpec =
  | (typeof shapeDials)[keyof typeof shapeDials]
  | (typeof followerDials)[keyof typeof followerDials]
/** Every dial turns over a thousand steps. */
const turn = 1000
/** Times and frequencies need fine steps at the bottom. A time goes with the cube of the
 * turn, which puts 625 ms of 5 s at the middle. A frequency takes each octave at one size. */
function taper({ min, max, unit }: DialSpec) {
  if (unit === 'Hz')
    return {
      place: (v: number) => (turn * Math.log(v / min)) / Math.log(max / min),
      value: (p: number) => min * (max / min) ** (p / turn),
    }
  if (unit === 'ms')
    return {
      place: (v: number) => turn * Math.cbrt(v / max),
      value: (p: number) => max * (p / turn) ** 3,
    }
  return {
    place: (v: number) => (turn * (v - min)) / (max - min),
    value: (p: number) => min + ((max - min) * p) / turn,
  }
}
/** Three digits are finer than anybody hears, and shorter to read. */
const rounded = (v: number, { min, max }: DialSpec) =>
  Math.min(max, Math.max(min, Number(Math.abs(v) < 100 ? v.toFixed(1) : v.toPrecision(3))))

/** The shape from one start to the end of its release, over its own length. */
function outline(shape: Shape) {
  const { attack, hold, decay, sustain, release } = shape
  const rise = attack + hold + decay
  // It stays at Sustain for as long as the key does. A quarter of the rest is enough to see it.
  const held = (rise + (sustain ? (rise + release) / 4 : 0)) / 1000
  const gate = { start: 0, end: held, from: 0, peak: 1 }
  const length = held + (sustain ? release / 1000 : 0)
  return (x: number) => gateLevel(shape, gate, x * length)
}

const target = html`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
  stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="6.5"></circle><path
  d="M12 1v6m0 10v6M1 12h6m10 0h6"></path></svg>`

export class EnvelopeWindow extends LitElement {
  static override styles = styles
  static override properties = {
    project: { attribute: false },
    transport: { attribute: false },
    open: { state: true },
    editing: { state: true },
    picking: { state: true },
    refusal: { state: true },
  }
  declare project: MusicProject
  declare transport: MusicTransport
  /** The row that shows its dials. */
  declare private open: EnvelopeLane | undefined
  /** The mapped dial whose amount and range are on screen. */
  declare private editing: Parameter | undefined
  /** The row whose menu of devices is open. */
  declare private picking: EnvelopeLane | undefined
  private devices: readonly ParameterGroup[] = []
  /** Why the browser did not open a microphone, and for which row. */
  declare private refusal: { lane: EnvelopeLane; text: string } | undefined
  private unwatch: (() => void) | undefined

  constructor() {
    super()
    bindTransportDisplay(this)
  }
  override connectedCallback() {
    super.connectedCallback()
    // A follower that no dial takes yet should still show what it hears.
    this.unwatch = this.project.envelopes.watch()
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    super.disconnectedCallback()
  }

  /** The element of one setting of a row, or the edit button of a dial that it moves, with
   * everything around it open. */
  async reveal(lane: EnvelopeLane, key = 'from') {
    const moved = routeKeys(this.project.settings).find(id => id === key)
    if (moved) this.editing = moved
    else if (key !== 'from') this.open = lane
    await this.updateComplete
    const row = this.renderRoot.querySelector<HTMLElement>(`[data-lane="${lane}"]`)
    const control = row?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)
    return control ?? undefined
  }

  private edit(lane: EnvelopeLane, patch: Partial<Shape> | Partial<Follower>) {
    const { sequence } = this.project
    sequence.setEnvelopes(editRow(sequence.envelopes, lane, patch))
  }
  private listen(lane: EnvelopeLane, from: FollowerSource) {
    this.refusal = undefined
    this.edit(lane, { from })
    if (from !== 'Mic') return
    // Inside the click, because a browser only asks for permission there.
    this.project.hearing.connect().catch((error: unknown) => {
      this.refusal = { lane, text: error instanceof Error ? error.message : 'Microphone unavailable.' }
    })
  }

  // ── Dials that an envelope moves ──────────────────────────────────────

  private map(lane: EnvelopeLane) {
    emit(this, 'map-sidechain', {
      lane,
      name: envelopeName(lane),
      connect: (key: Parameter) => this.write(key, newConnection(this.project.settings, key, lane)),
    })
  }
  /** Opens the menu of a row, or closes it without one. The keyboard goes along. */
  private async pick(lane?: EnvelopeLane) {
    const row = lane ?? this.picking
    if (lane) this.devices = listedParameters(this)
    this.picking = lane
    await this.updateComplete
    const control = this.renderRoot.querySelector<HTMLElement>(
      `[data-lane="${row}"] ` + (lane ? 'parameter-picker' : '.assign'),
    )
    control?.focus()
    // The menu is longer than the search field that has the focus.
    if (lane) control?.scrollIntoView({ block: 'nearest' })
  }
  /** What the envelope can move: the devices of the song, as in Octopus. */
  private menu(lane: EnvelopeLane) {
    // What moves a dial now, if anything does.
    const source = (key: Parameter) => {
      const { routes, chainLanes } = this.project.settings
      return (routes[key] ?? 0) & 16 ? (chainLanes[key] ?? 0) : undefined
    }
    const allow = (key: string): key is Parameter =>
      Object.hasOwn(controls, key) && assignable(key as Parameter) && source(key as Parameter) !== lane
    // A dial takes one source, so the menu names the one that this envelope would replace.
    const from = (key: Parameter) => {
      const other = source(key)
      return other === undefined ? undefined : signalName(other, undefined, false)
    }
    // The transport redraws this window. The list only changes with what is mapped.
    const mapped = routeKeys(this.project.settings).map(key => key + source(key))
    return guard(
      [lane, this.devices, ...mapped],
      () => html`<parameter-picker .groups=${this.devices} .allow=${allow} .from=${from} label="Find a control…"
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return
          e.preventDefault()
          e.stopPropagation()
          void this.pick()
        })}
        @choose-parameter=${(e: CustomEvent<Parameter>) => {
          if (!allow(e.detail)) return
          this.write(e.detail, newConnection(this.project.settings, e.detail, lane))
          void this.pick()
        }}></parameter-picker>`,
    )
  }
  private write(key: Parameter, { lane, amount, range }: SidechainValue) {
    this.project.tune(
      editRoute(this.project.settings, { key, bit: 16, lane, amount, range: range ?? null }),
    )
  }
  private unmap(key: Parameter) {
    if (this.editing === key) this.editing = undefined
    this.project.tune(setConnection(this.project.settings, key, 16, false))
  }
  private dials(lane: EnvelopeLane) {
    const base = this.project.settings
    const keys = routeKeys(base).filter(key => base.chainLanes[key] === lane)
    if (!keys.length) return nothing
    const edited = keys.find(key => key === this.editing)
    return html`<div class="targets" role="group" aria-label=${'Dials on ' + envelopeName(lane)}>
      ${repeat(
        keys,
        key => key,
        key => {
          const { amount, range } = sidechainConnection(base, key)
          const { quiet, peak } = predict(base, key, lane, amount, range)
          const label = targetLabel(base, key)
          return html`<span class="target">
            <button data-key=${key} aria-expanded=${key === edited} aria-label=${'Edit ' + label}
              @click=${() => {
                this.editing = key === edited ? undefined : key
              }}><b>${label}</b> ${display(key, quiet)} → ${display(key, peak)}</button>
            <button class="remove" aria-label=${'Remove ' + label} @click=${() => this.unmap(key)}>×</button>
          </span>`
        },
      )}
    </div>
    ${
      edited
        ? html`<sidechain-fields active .param=${edited} .base=${base} .label=${targetLabel(base, edited)}
          .value=${sidechainConnection(base, edited)}
          @sc-edit=${(e: CustomEvent<SidechainValue>) => this.write(edited, e.detail)}></sidechain-fields>`
        : nothing
    }`
  }

  // ── Rows ──────────────────────────────────────────────────────────────

  private dial(lane: EnvelopeLane, key: string, spec: DialSpec, value: number) {
    const { label, min, max, unit } = spec
    const { place, value: read } = taper(spec)
    const change = (next: number) => this.edit(lane, { [key]: next })
    return html`<div class="dial">
      <panel-dial data-key=${key} .label=${envelopeName(lane) + ' ' + label}
        .value=${place(value)} .min=${0} .max=${turn} .step=${1}
        @dial-input=${(e: CustomEvent<number>) => change(rounded(read(e.detail), spec))}></panel-dial>
      ${numberField(`${label} (${unit})`, value, min, max, label, change)}
    </div>`
  }
  private settings(lane: EnvelopeLane, shape: Shape | undefined) {
    const { envelopes } = this.project.sequence
    const row = rowOf(envelopes, lane)
    const dials = Object.entries<DialSpec>(shape ? shapeDials : followerDials)
      // Only a note has a velocity.
      .filter(([key]) => key !== 'velocity' || (shape && sourceKind(shape.from) === 'notes'))
    return html`<div class="settings">
      ${
        shape
          ? html`<signal-plot .response=${outline(shape)} .label=${envelopeName(lane) + ' shape'}></signal-plot>`
          : nothing
      }
      <div class="dials">${dials.map(([key, spec]) =>
        this.dial(lane, key, spec, row[key as keyof typeof row] as unknown as number),
      )}</div>
    </div>`
  }
  private row(lane: EnvelopeLane, index: number) {
    const { project } = this
    const name = envelopeName(lane)
    const open = this.open === lane
    const shape = project.sequence.envelopes.shapes[shapeLanes.findIndex(id => id === lane)]
    const follower = project.sequence.envelopes.followers[followerLanes.findIndex(id => id === lane)]
    const source = shape
      ? html`<music-dropdown data-key="from" .label=${name + ' starts on'}
          .text=${shapeSourceName(project, shape.from)}
          .value=${shape.from} .rows=${() => shapeSources(project, shape.from)}
          @drop-choose=${(e: CustomEvent<ShapeSource>) => this.edit(lane, { from: e.detail })}></music-dropdown>`
      : html`<music-dropdown data-key="from" .label=${name + ' listens to'}
          .text=${followerSourceName(project, follower!.from)}
          .value=${follower!.from} .rows=${() => followerSources(project, follower!.from)}
          @drop-choose=${(e: CustomEvent<FollowerSource>) => this.listen(lane, e.detail)}></music-dropdown>`
    return html`<div class="row" data-lane=${lane} style=${'--tint:' + envelopeColor(lane)}>
      <div class="line">
        <b aria-hidden="true">${index + 1}</b>
        ${source}
        <music-envelope-level .label=${name} .color=${envelopeColor(lane)} .running=${this.transport.playing}
          .read=${() => project.envelopes.level(lane)}></music-envelope-level>
        <button aria-label=${'Map ' + name} @click=${() => this.map(lane)}>${target} Map</button>
        <button class="assign" aria-label=${'Assign ' + name} aria-expanded=${this.picking === lane}
          @click=${() => this.pick(this.picking === lane ? undefined : lane)}>+ Assign</button>
        <button aria-label=${'Shape ' + name} aria-expanded=${open} @click=${() => {
          this.open = open ? undefined : lane
        }}>Shape</button>
      </div>
      ${this.refusal?.lane === lane ? html`<small role="status">${this.refusal.text}</small>` : nothing}
      ${this.dials(lane)}
      ${this.picking === lane ? this.menu(lane) : nothing}
      ${open ? this.settings(lane, shape) : nothing}
    </div>`
  }
  protected override render() {
    const sheet = (title: string, lanes: readonly EnvelopeLane[]) => html`<section aria-label=${title}>
      <h2>${title}</h2>
      ${repeat(
        lanes,
        lane => lane,
        (lane, i) => this.row(lane, i),
      )}
    </section>`
    return html`${sheet('Envelopes', shapeLanes)}${sheet('Followers', followerLanes)}`
  }
}
customElements.define('music-envelopes', EnvelopeWindow)
