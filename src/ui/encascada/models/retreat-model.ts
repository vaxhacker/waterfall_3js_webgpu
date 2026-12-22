import { html } from 'lit'
import {
  bendingStress, breakingOverhang, cliffAt, gorge, gorgeLength, massStrength, niagara, retreatRate, type Account,
} from '../../../encyclopedia/models/retreat'
import { BenchModel, type Note } from '../../reference/bench-model'
import type { Ink } from '../../reference/brush'
import type { Callout } from '../../reference/callout-layer'
import { plateHeight } from '../../reference/plate-frame'
import { paintRetreat, place, size } from '../pictures/retreat'

const start = gorge[0]!.age
const stages: Record<Account, readonly { from: number; to: number; name: string; note: Note }[]> = {
  beam: [
    { from: 0.35, to: 0.7, name: 'Notch grows', note: { title: 'The notch grows.', text: 'Spray, frost and moving water pick apart the thin shale beds. The dolostone above them hardly changes.' } },
    { from: 0.7, to: 1, name: 'Cap overhangs', note: { title: 'The cap overhangs.', text: 'With nothing under it, the cap hangs from the rock behind. The pull along its top grows with the square of the overhang.' } },
    { from: 0, to: 0.07, name: 'Cap breaks', note: { title: 'The cap breaks.', text: 'The pull passes what the rock can bear. The slab parts along its joints and drops.' } },
    { from: 0.07, to: 0.35, name: 'Blocks clear', note: { title: 'The river clears the blocks.', text: 'Fallen dolostone breaks up in the pool and washes out. Until it goes, it shelters the shale behind it.' } },
  ],
  blocks: [
    { from: 0, to: 0.31, name: 'Lowest blocks go', note: { title: 'The lowest blocks go first.', text: 'The notch at Horseshoe Falls has been seen only a few meters deep. Blocks at the foot of the cap lose their footing early.' } },
    { from: 0.31, to: 0.88, name: 'Loss works upward', note: { title: 'The loss works upward.', text: 'Each course hangs over the gap below it, held by joints that water and ice keep opening.' } },
    { from: 0.88, to: 1, name: 'Crest block goes', note: { title: 'The crest goes last.', text: 'The river itself pries at the top blocks. When one leaves, the lip has moved a few meters upstream.' } },
  ],
}
const notes: Record<string, Note> = {
  cap: { title: 'Cap rock.', text: 'Lockport dolostone, about 30 m thick at Horseshoe Falls. It is hard, thick bedded and split by upright joints.' },
  shale: { title: 'Soft rock.', text: 'About 21 m of thin beds, mostly Rochester Shale, stand between the cap and the water. They crumble when they are wetted, dried and frozen.' },
  notch: { title: 'Notch.', text: 'The hollow behind the falling water. At Horseshoe Falls it is several meters deep and no more than 10 m.' },
  pool: { title: 'Plunge pool.', text: 'Nobody has a good survey of the bottom. It is drawn here at 32 m, which is an assumption.' },
  gorge: { title: 'Gorge wall.', text: 'The fall stood here once. Everything downstream of it is the trench it left behind.' },
}

/** Niagara cut away along the river. Time runs along the whole gorge or a
 * year at a step, and the rock breaks when the sum says it should. */
export class RetreatModel extends BenchModel {
  static override properties = {
    elapsed: { state: true }, cap: { state: true }, strength: { state: true }, account: { state: true }, playing: { state: true },
  }
  declare private elapsed: number
  declare private cap: number
  declare private strength: number
  declare private account: Account
  declare private playing: boolean
  private clock = 0
  private readonly paint = (ink: Ink, seconds: number) => {
    if (this.playing) this.run(seconds)
    this.clock = seconds
    paintRetreat(ink, this.view, seconds)
  }

  constructor() {
    super()
    this.elapsed = start - 214.6
    this.cap = niagara.cap
    this.strength = massStrength[0]
    this.account = 'beam'
    this.playing = false
  }
  private get age() { return start - this.elapsed }
  private get view() {
    return { cut: gorgeLength(this.age), cap: this.cap, strength: this.strength, account: this.account }
  }
  /** Run so that one loss takes about eight seconds at any date. */
  private run(seconds: number) {
    const { bite } = cliffAt(0, this.cap, this.strength, this.account)
    const years = ((seconds - this.clock) * bite) / 8 / retreatRate(this.age)
    this.elapsed = Math.min(start, this.elapsed + Math.max(0, years))
    if (this.elapsed === start) this.playing = false
  }
  private seek(elapsed: number) {
    this.playing = false
    this.elapsed = Math.min(start, Math.max(0, elapsed))
  }
  /** Go to a point in the present cycle, or in the next if it has passed. */
  private go(phase: number) {
    const { bite, phase: now } = cliffAt(this.view.cut, this.cap, this.strength, this.account)
    this.seek(this.elapsed + ((phase - now + (phase < now ? 1 : 0)) * bite) / retreatRate(this.age))
  }
  protected override render() {
    const { view, cap, strength, account } = this
    const { cliff, at, top, lip } = place(view)
    const stress = bendingStress(cliff.overhang, cap)
    const limit = breakingOverhang(cap, strength)
    const list = stages[account]
    const stage = Math.max(0, list.findIndex(({ from, to }) => cliff.phase >= from && cliff.phase < to))
    const era = Math.round(this.age)
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const callouts: Callout[] = [
      { id: 'gorge', name: 'Gorge wall', at: [96, 164], tag: [96, 16] },
      { id: 'cap', name: 'Hard cap rock', at: down(at(lip + 34, top - cap * 0.42)), tag: [560, 16] },
      { id: 'pool', name: 'Plunge pool', at: down(at(cliff.notch - 62, -15)), tag: [150, plateHeight(size) - 16] },
      { id: 'notch', name: 'Notch', at: down(at((cliff.notch + cliff.courses[0]!) / 2 - 1, niagara.shale * 0.62)), tag: [396, plateHeight(size) - 16] },
      { id: 'shale', name: 'Soft shale', at: down(at(cliff.notch + 34, 9)), tag: [580, plateHeight(size) - 16] },
    ]
    return this.bench({
      size,
      callouts,
      notes,
      now: list[stage]!.note,
      picture: html`<figure-canvas
        .width=${size.width}
        .height=${size.height}
        .paint=${this.paint}
        .running=${this.running}
        label=${`Cutaway of Niagara ${era ? `${era} years before 1950` : 'in 1950'}. The cap overhangs the notch by ${cliff.overhang.toFixed(0)} meters.`}
      ></figure-canvas>`,
      overlay: account === 'beam' ? html`<drag-handle
        slot="over"
        label="Depth of the notch"
        .width=${size.width}
        .height=${plateHeight(size)}
        .at=${down(at(cliff.notch, niagara.shale * 0.36))}
        .along=${[3.1, 0] as const}
        .min=${0}
        .max=${Math.floor(limit * 10) / 10}
        .step=${0.1}
        .value=${cliff.overhang}
        text=${`${cliff.overhang.toFixed(1)} meters`}
        hint="Drag the back of the notch. The cap breaks at the end of its reach"
        @adjust=${(e: CustomEvent<number>) => this.seek(this.elapsed + (e.detail - cliff.overhang) / retreatRate(this.age))}
      ></drag-handle>` : html``,
      strip: html`<play-strip
          label="Years"
          .text=${`${era.toLocaleString('en-US')} BP`}
          hint="Runs through 12,500 years. The marks are dated places along the gorge"
          run-hint="Runs time forward, about eight seconds for each loss of rock"
          .playing=${this.playing}
          .min=${0}
          .max=${start}
          .step=${1}
          .jump=${1}
          .value=${this.elapsed}
          .ticks=${[
            { at: 0, label: 'Escarpment' }, { at: start - 9000, label: 'Niagara Glen' }, { at: start - 4500, label: 'Whirlpool' }, { at: start, label: '1950' },
          ]}
          @adjust=${(e: CustomEvent<number>) => this.seek(e.detail)}
          @play=${(e: CustomEvent<boolean>) => (this.playing = e.detail)}
        ></play-strip>
        <step-wizard
          label="Stages of one loss"
          loop
          .steps=${list.map(({ name }) => name)}
          .current=${stage}
          @step=${(e: CustomEvent<number>) => {
            const { from, to } = list[e.detail]!
            this.go(from + (to - from) * 0.55)
          }}
        ></step-wizard>`,
      controls: html`<option-set
          label="Account"
          .value=${account}
          .options=${[
            { id: 'beam', label: 'Textbook: the cap snaps', hint: 'The cap holds as one solid beam until its own weight breaks it' },
            { id: 'blocks', label: 'As surveyed: small blocks', hint: 'Small blocks leave a shallow notch, as Hayakawa and Matsukura argue' },
          ]}
          @choose=${(e: CustomEvent<Account>) => (this.account = e.detail)}
        ></option-set>
        <group-box label="Rock">
          <track-bar
            label="Cap thickness"
            .min=${10}
            .max=${45}
            .step=${1}
            .value=${cap}
            text=${`${cap} m`}
            hint="The cap at Horseshoe Falls is about 30 m thick"
            @adjust=${(e: CustomEvent<number>) => (this.cap = e.detail)}
          ></track-bar>
          <track-bar
            label="Strength in tension"
            .min=${massStrength[0]}
            .max=${5}
            .step=${0.1}
            .value=${strength}
            text=${`${strength.toFixed(1)} MPa`}
            hint="How hard the jointed rock can be pulled before it parts. The range is the published estimate"
            @adjust=${(e: CustomEvent<number>) => (this.strength = e.detail)}
          ></track-bar>
        </group-box>
        <group-box label="Now">
          <meter-bar label="Pull along the top of the cap" .max=${5} .limit=${strength} .value=${stress} text=${`${stress.toFixed(2)} MPa`} limit-name="The rock parts here"></meter-bar>
          <value-list .readings=${[
            { label: 'Overhang', value: `${cliff.overhang.toFixed(1)} m` },
            { label: 'Gorge cut so far', value: `${(view.cut / 1000).toFixed(2)} km` },
            { label: 'Mean retreat', value: `${retreatRate(this.age).toFixed(2)} m a year` },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><msub><mi>L</mi><mtext>break</mtext></msub><mo>=</mo><msqrt><mfrac><mrow><mi>h</mi><mi>S</mi></mrow><mrow><mn>3</mn><mi>γ</mi></mrow></mfrac></msqrt></math>
          √(${cap} × ${strength.toFixed(1)} ÷ (3 × 0.025)) = <b>${limit.toFixed(1)} m</b><br />
          One solid beam would need that much overhang. The deepest notch reported is 10 m.
        </p>`,
    })
  }
}
customElements.define('retreat-model', RetreatModel)
