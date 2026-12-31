import { html, LitElement, type PropertyValues } from 'lit'
import '@waterfallsim/studio/ui/choice-keys'
import '@waterfallsim/studio/ui/heat-map'
import type { HeatCell } from '@waterfallsim/studio/ui/heat-map'
import '@waterfallsim/studio/ui/reference/column-chart'
import type { Column } from '@waterfallsim/studio/ui/reference/column-chart'
import { marksBetween, type Trace } from '@waterfallsim/studio/ui/reference/graph-plot'
import '@waterfallsim/studio/ui/response-plot'
import '@waterfallsim/studio/ui/row-table'
import type { TableColumn, TableRow } from '@waterfallsim/studio/ui/row-table'
import styles from './page.css'

type Curve = readonly (readonly [number, number])[]
interface Step {
  input: number
  gain: number
  harmonics: readonly (number | null)[]
}
interface Fold {
  hz: number
  worst: number
  at: number
}
export interface Device {
  id: string
  name: string
  family: string
  rate: number
  exact: {
    ladder100: readonly Step[]
    ladder1000: readonly Step[]
    ladder6000: readonly Step[]
    fold5000: Fold
    fold9000: Fold
    fold13000: Fold
    jump: { curve: Curve }
    bursts: readonly { ms: number; left: number }[]
    comb: Curve
  }
  speeds: readonly { ms: number; loud: number; quiet: number }[]
  /** The usual change in gain for each bend. */
  shift: Readonly<Record<string, number | null>>
  /** Tenths of a dB, bend by bend within each sound. */
  gains: readonly (number | null)[]
  findings: readonly string[]
}
export interface Results {
  bends: readonly string[]
  sounds: readonly { sound: string; family: string }[]
  devices: readonly Device[]
}
interface Finding extends TableRow {
  device: Device
  text: string
}

// Names a reader knows, in the order the sound travels through the mixer.
const families: Readonly<Record<string, string>> = {
  converter: 'CONVERTER',
  warm: 'AUDIOWARMER',
  glue: 'GLUE',
  echo: 'Echo',
  tape: 'Tape',
  vent: 'FUMAR0LE',
  room: 'Rooms',
  limiter: 'Limiter',
  riptide: 'RIPTIDE',
  undertow: 'UNDERTOW',
}
const flag = '#fbb315'
// Rounded first, so that nothing reads -0.0.
const db = (value: number) => {
  const tenths = Math.round(value * 10) / 10 + 0
  return `${tenths > 0 ? '+' : ''}${tenths.toFixed(1)} dB`
}
// Eleven names under one small chart.
const brief: Readonly<Record<string, string>> = { wobble: 'wob', backwards: 'back', tremolo: 'trem', selfFm: 'fm' }
const columns: readonly TableColumn<Finding>[] = [
  { id: 'device', name: 'Device', value: ({ device }) => device.name },
  { id: 'family', name: 'Family', value: ({ device }) => families[device.family] ?? device.family },
  { id: 'finding', name: 'Finding', value: ({ text }) => text, wide: true },
]
const nearest = (xs: readonly number[], x: number) =>
  xs.reduce((best, value, i) => (Math.abs(value - x) < Math.abs(xs[best]! - x) ? i : best), 0)
const phoneColumns = columns.filter(({ id }) => id !== 'family')
/** The ends of a scale in dB that holds every value and 0. Never so close that a
 * tenth of a dB looks like a cliff, and never past what is still worth telling
 * apart. */
function scale(values: readonly (number | null)[], least = 6) {
  const list = values.filter(v => v !== null)
  let low = Math.max(-60, Math.min(0, ...list)),
    high = Math.min(30, Math.max(0, ...list))
  const more = Math.max(0, least - (high - low)) / 2
  low = Math.floor(low - more - 0.5)
  high = Math.ceil(high + more + 0.5)
  return { bottom: low, top: high }
}

/** The results of a full deep run: findings, every device at a glance, then charts
 * for the one that is open. The page's address holds that device. */
export class SquirtsResults extends LitElement {
  static override styles = styles
  static override properties = {
    data: { attribute: false },
    open: { state: true },
    finding: { state: true },
    sound: { state: true },
    touch: { state: true },
    columns: { state: true },
    narrow: { state: true },
  }
  declare data: Results
  /** The id of the device on show. */
  declare private open: string
  /** The finding that was chosen in the list. */
  declare private finding: string
  /** The sound that was chosen on the big map, or -1. */
  declare private sound: number
  /** The chosen column of each column chart, by its label. */
  declare private columns: Readonly<Record<string, number>>
  /** A phone: the findings need the room that the family column takes. */
  declare private narrow: boolean
  /** A finger on any size of screen needs larger cells. */
  declare private touch: boolean
  private rows: readonly string[] = []
  private names: readonly string[] = []
  private groups: readonly string[] = []
  private findings: readonly Finding[] = []
  private readonly phone = matchMedia('(max-width: 600px)')
  private readonly finger = matchMedia('(any-pointer: coarse), (max-width: 600px)')

  constructor() {
    super()
    this.open = this.finding = ''
    this.sound = -1
    this.columns = {}
    this.narrow = this.phone.matches
    this.touch = this.finger.matches
  }
  override connectedCallback() {
    super.connectedCallback()
    addEventListener('hashchange', this.follow)
    for (const query of [this.phone, this.finger]) query.addEventListener('change', this.resize)
    this.resize()
    this.follow()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    removeEventListener('hashchange', this.follow)
    for (const query of [this.phone, this.finger]) query.removeEventListener('change', this.resize)
  }
  private readonly resize = () => {
    this.narrow = this.phone.matches
    this.touch = this.finger.matches
  }
  private readonly follow = () => {
    const id = decodeURIComponent(location.hash.slice(1))
    if (id !== this.open) this.turn(id)
  }
  // The address is the record of the device, so Back works. What led to it, a finding
  // or a sound, belongs to this one visit only.
  private go(id: string, more?: { finding?: string; sound?: number }) {
    location.hash = id
    this.turn(id, more)
  }
  // Without a word to the address, which Back and Forward have changed already.
  private turn(id: string, { finding = '', sound = -1 } = {}) {
    this.open = id
    this.finding = finding
    this.sound = sound
  }
  private async show({ row, column }: HeatCell) {
    this.go(this.data.devices[row]!.id, { sound: column })
    await this.updateComplete
    this.renderRoot.querySelector('#device')?.scrollIntoView()
  }
  /** Gain in dB. Null where nothing was playing. */
  private gain(device: Device, sound: number, bend: number) {
    const tenths = device.gains[sound * this.data.bends.length + bend]
    return tenths === null || tenths === undefined ? null : tenths / 10
  }
  // One function for good. A new one would draw all the cells again.
  private readonly raw = (row: number, column: number) => this.gain(this.data.devices[row]!, column, 0)
  private lines(
    label: string,
    xs: readonly number[],
    traces: readonly Trace[],
    more: {
      name: string
      marks: readonly number[]
      say?: (x: number) => string
      bottom?: number
      top?: number
      log?: boolean
      at?: number
    },
  ) {
    const { bottom, top } =
      more.top === undefined
        ? scale(traces.flatMap(({ values }) => values))
        : { bottom: more.bottom ?? 0, top: more.top }
    // A tone near half the rate can be missing, and its mark would hang in the air.
    // Flipping runs from slow to fast, so the first position can be the largest.
    const low = Math.min(...xs),
      high = Math.max(...xs),
      marks = more.marks.filter(at => at >= low && at <= high)
    const say = more.say ?? ((x: number) => `${x} ${more.name}`)
    return html`<graph-plot label=${label} x-name=${more.name} .xs=${xs} .traces=${traces} .bottom=${bottom} .top=${top} .log=${more.log ?? false}
      .at=${more.at ?? 0} .xMarks=${marks.map(at => ({ at, label: at >= 1000 && more.log ? `${at / 1000}k` : String(at) }))}
      .yMarks=${marksBetween(bottom, top)} .sayX=${say} .sayY=${db}></graph-plot>`
  }
  private bars(
    label: string,
    columns: readonly Column[],
    more: { name: string; bottom: number; top: number; base?: number; rule?: number | undefined },
  ) {
    return html`<column-chart label=${label} y-name=${more.name} .columns=${columns} .chosen=${this.columns[label] ?? 0}
      .bottom=${more.bottom} .top=${more.top} .base=${more.base ?? 0} .rule=${more.rule} rule-name=${more.rule === undefined ? '' : `Finding above ${more.rule} dB`}
      @choose=${({ detail }: CustomEvent<number>) => (this.columns = { ...this.columns, [label]: detail })}></column-chart>`
  }
  private charts({ family, exact, speeds, shift }: Device) {
    const inputs = exact.ladder1000.map(({ input }) => input),
      levels = [-60, -45, -30, -15, 0],
      name = 'dBFS in'
    const { curve } = exact.jump,
      during = curve.filter(([ms]) => ms <= 500),
      after = curve.filter(([ms]) => ms >= 1000 && ms <= 2000)
    const hit = scale(curve.map(([, gain]) => gain)),
      one = (points: Curve): readonly Trace[] => [{ name: 'Gain', values: points.map(([, gain]) => gain) }]
    const bursts = scale(exact.bursts.map(({ left }) => left)),
      bent = scale(Object.values(shift), 4)
    return html`<div class="charts">
      ${this.lines(
        'Gain by level',
        inputs,
        [
          { name: '100 Hz', values: exact.ladder100.map(({ gain }) => gain) },
          { name: '1 kHz', values: exact.ladder1000.map(({ gain }) => gain) },
          { name: '6 kHz', values: exact.ladder6000.map(({ gain }) => gain) },
        ],
        { name, marks: levels, at: inputs.length - 1 },
      )}
      ${this.lines(
        'Harmonics of a 1 kHz tone',
        inputs,
        ['2nd', '3rd', '4th', '5th'].map((name, i) => ({
          name,
          values: exact.ladder1000.map(({ harmonics }) => harmonics[i] ?? null),
        })),
        { name, marks: levels, bottom: -120, top: 0, at: inputs.length - 1 },
      )}
      ${this.lines(
        'Response',
        exact.comb.map(([hz]) => hz),
        one(exact.comb),
        {
          name: 'Hz',
          say: hz => `${Math.round(hz)} Hz`,
          log: true,
          marks: [50, 200, 1000, 5000, 15000],
          at: nearest(
            exact.comb.map(([hz]) => hz),
            1000,
          ),
        },
      )}
      ${this.lines(
        'A loud hit after quiet',
        during.map(([ms]) => ms),
        one(during),
        {
          name: 'ms',
          marks: [0, 100, 200, 300, 400, 500],
          ...hit,
          at: nearest(
            during.map(([ms]) => ms),
            4,
          ),
        },
      )}
      ${this.lines(
        'After the hit',
        after.map(([ms]) => ms),
        one(after),
        { name: 'ms', marks: [1000, 1200, 1400, 1600, 1800], ...hit },
      )}
      ${this.bars(
        'False tones under a loud note',
        [exact.fold5000, exact.fold9000, exact.fold13000].map(({ hz, worst, at }) => ({
          name: `${hz / 1000} kHz`,
          short: `${hz / 1000} kHz`,
          value: worst,
          text: `${db(worst)} at ${Math.round(at)} Hz`,
        })),
        // A converter is meant to fold, so it gets no finding for it and no line here.
        { name: 'Note', bottom: -120, top: 0, base: -120, rule: family === 'converter' ? undefined : -40 },
      )}
      ${this.bars(
        '10 ms after a loud burst',
        exact.bursts.map(({ ms, left }) => ({ name: `${ms} ms`, short: `${ms} ms`, value: left, text: db(left) })),
        { name: 'Length of the burst', ...bursts },
      )}
      ${this.lines(
        'Rapid flipping',
        speeds.map(({ ms }) => ms),
        [
          { name: 'Loud', values: speeds.map(({ loud }) => loud) },
          { name: 'Quiet', values: speeds.map(({ quiet }) => quiet) },
        ],
        { name: 'ms each', log: true, marks: speeds.map(({ ms }) => ms) },
      )}
      ${this.bars(
        'Bends against the raw sound',
        Object.entries(shift).map(([name, value]) => ({
          name,
          short: brief[name] ?? name,
          value: value ?? 0,
          text: value === null ? '–' : db(value),
        })),
        { name: 'Bend', ...bent },
      )}
    </div>`
  }
  /** The same loud hit for the whole family, on one scale. */
  private kin(device: Device) {
    const kin = this.data.devices.filter(({ family }) => family === device.family)
    const hits = kin.map(({ exact }) => exact.jump.curve.filter(([ms]) => ms <= 500)),
      { bottom, top } = scale(hits.flatMap(hit => hit.map(([, gain]) => gain)))
    // response-plot's compact picture is 72 by 38.
    const x = (ms: number) => (2 + ((ms + 40) / 540) * 68).toFixed(1),
      y = (gain: number) => (2 + ((top - Math.max(bottom, Math.min(top, gain))) / (top - bottom)) * 34).toFixed(1)
    return html`<div class="card"><h3>${families[device.family]}: a loud hit after quiet, ${bottom} to ${top} dB</h3><div class="kin">${kin.map(
      ({ id, name }, i) =>
        html`<button type="button" aria-pressed=${id === device.id} @click=${() => this.go(id)}>${name}
        <response-plot compact .curve=${`M${hits[i]!.map(([ms, gain]) => `${x(ms)} ${y(gain)}`).join('L')}`} .grid=${`M2 ${y(0)}H70`}></response-plot></button>`,
    )}</div></div>`
  }
  // Lists that only change with the data. A new list would draw its map or table again.
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('data')) return
    const { sounds, devices } = this.data
    this.rows = devices.map(({ name }) => name)
    this.names = sounds.map(({ sound }) => sound)
    this.groups = sounds.map(({ family }) => family)
    this.findings = devices.flatMap(device =>
      device.findings.map((text, i): Finding => ({ id: `${device.id}#${i}`, device, text })),
    )
  }
  protected override render() {
    const { bends, sounds, devices } = this.data,
      { findings, names, groups } = this
    const device = devices.find(({ id }) => id === this.open) ?? devices[0]!
    // Six pixels are enough to look at and to point at, but not for a finger.
    const [wide, tall] = this.touch ? [16, 20] : [6, 12]
    const heard = names[this.sound],
      gain = this.gain(device, this.sound, 0)
    return html`<header><h1>TheSquirts · Results</h1>
        <p>${devices.length} devices · ${sounds.length} sounds, raw and bent · ${findings.length} findings on ${devices.filter(({ findings }) => findings.length).length} devices</p></header>
      <div class="card families">${Object.entries(families).map(([family, label]) => {
        const kin = devices.filter(device => device.family === family)
        return kin.length
          ? html`<div><h3>${label}</h3><choice-keys wrap name=${label} .chosen=${device.family === family ? device.name : ''}
          .keys=${kin.map(({ name, findings }) => (findings.length ? { id: name, tint: flag } : { id: name }))}
          @choice=${({ detail }: CustomEvent<string>) => this.go(kin.find(({ name }) => name === detail)!.id)}></choice-keys></div>`
          : ''
      })}</div>
      <section><header><h2>Findings</h2></header><div class="card">
        <row-table label="Findings" .rows=${findings} .columns=${this.narrow ? phoneColumns : columns} .selected=${this.finding}
          @select-row=${({ detail }: CustomEvent<string>) => this.go(detail.split('#')[0]!, { finding: detail })}></row-table></div></section>
      <section><header><h2>Every device, every sound</h2></header><div class="card">
        <heat-map label="Gain of each sound, from 12 dB quieter in red to 12 dB louder in blue" .rows=${this.rows} .columns=${names} .groups=${groups}
          .tall=${tall} .wide=${wide} .value=${this.raw} .say=${db}
          @choose=${({ detail }: CustomEvent<HeatCell>) => void this.show(detail)}></heat-map></div></section>
      <section id="device"><header><h2>${device.name}</h2><p>${families[device.family]} · ${device.rate / 1000} kHz${device.findings.map(text => html` · ${text}`)}</p>
        ${heard === undefined ? '' : html`<p class="heard">${heard} <b>${gain === null ? '–' : db(gain)}</b></p>`}</header>
        ${this.charts(device)}${this.kin(device)}
        <div class="card"><h3>The tour</h3>
          <heat-map label="Gain of every sound, raw and bent eleven ways" .rows=${bends} .columns=${names} .groups=${groups}
            .tall=${this.touch ? 24 : 16} .chosen=${heard === undefined ? undefined : { row: 0, column: this.sound }} .wide=${wide} .value=${(row: number, column: number) => this.gain(device, column, row)} .say=${db}></heat-map></div>
      </section>`
  }
}
customElements.define('squirts-results', SquirtsResults)
