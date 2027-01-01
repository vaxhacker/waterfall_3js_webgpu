import { html } from 'lit'
import {
  fallenAfter, fallSpeed, fallTime, freeSpeed, freeTime, gravity, largestDrop, terminalSpeed, warming,
} from '@waterfallsim/studio/encyclopedia/models/falling'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { roundMarks } from '@waterfallsim/studio/ui/reference/graph-plot'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { flash, paintFalling, size, tags } from '@waterfallsim/studio/ui/encascada/pictures/falling'

const falls = [
  { height: 6.48, name: 'Scene' }, { height: 51, name: 'Horseshoe' }, { height: 226, name: 'Kaieteur' }, { height: 807, name: 'Angel' },
] as const
const saySize = (mm: number) => mm < 10 ? `${mm.toFixed(1)} mm` : mm < 1000 ? `${(mm / 10).toFixed(0)} cm` : `${(mm / 1000).toFixed(1)} m`
const say = (v: number) => `${v.toFixed(v < 10 ? 1 : 0)} m/s`
const notes: Record<string, Note> = {
  free: { title: 'With no air.', text: 'The gaps between flashes keep growing. Speed rises with the square root of the height, so four times the drop gives twice the speed.' },
  air: { title: 'With air.', text: 'Drag grows with the square of the speed. When it equals the weight, the gaps stop growing and the water falls at a steady speed.' },
  sheet: { title: 'The fall itself.', text: 'Solid water near the lip keeps up with the no-air case. Air tears it into clumps, then drops, and each size settles at its own speed.' },
}

/** Two pieces of water let go together, one in a vacuum and one in air. */
export class FallingModel extends BenchModel {
  static override properties = { height: { state: true }, drop: { state: true }, time: { state: true }, playing: { state: true } }
  declare private height: number
  declare private drop: number
  declare private time: number
  declare private playing: boolean
  private readonly run = (seconds: number) => {
    this.time = Math.min(this.whole, this.time + seconds)
    if (this.time >= this.whole) this.playing = false
  }

  constructor() {
    super()
    this.height = 51
    this.drop = 3
    this.time = 2.4
    this.playing = false
  }
  private get whole() { return fallTime(this.height, this.drop) }
  private set(patch: { height?: number; drop?: number }) {
    const part = this.time / this.whole
    Object.assign(this, patch)
    this.time = part * this.whole
  }
  protected override render() {
    const { height, drop, time, whole } = this
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const [free, air] = tags(height, time, drop).map(down) as [readonly [number, number], readonly [number, number]]
    const speed = { free: Math.min(freeSpeed(height), gravity * time), air: fallSpeed(Math.min(height, fallenAfter(time, drop)), drop) }
    const ceiling = [20, 40, 80, 160].find((top) => freeSpeed(height) <= top) ?? 160
    const xs = Array.from({ length: 41 }, (_, i) => (height * i) / 40)
    const callouts: Callout[] = [
      { id: 'sheet', name: 'The fall', at: [270, 190], tag: [270, 16] },
      { id: 'free', name: 'No air', at: free, tag: [484, 16] },
      { id: 'air', name: `${saySize(drop)} piece in air`, at: air, tag: [608, 16] },
    ]
    return this.bench({
      size,
      callouts,
      notes,
      now: {
        title: `${time.toFixed(1)} seconds.`,
        text: `Without air the water is doing ${say(speed.free)}. In air a piece ${saySize(drop)} across is doing ${say(speed.air)}. The flashes are ${flash(height)} s apart.`,
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .running=${this.running} .advance=${this.playing ? this.run : undefined}
        .paint=${(ink: Ink, seconds: number) => paintFalling(ink, { height, drop, time }, seconds)}
        label=${`A cliff ${height.toFixed(0)} meters high with two timed falls, one without air and one with it.`}
      ></figure-canvas>`,
      overlay: html`<span slot="over" class="print" style=${`top:${(100 * (plateHeight(size) - 24)) / plateHeight(size)}%`}>Meters fallen. Each ball is one flash.</span>`,
      strip: html`<play-strip
        label="Time" .text=${`${time.toFixed(2)} s`} hint="Runs both falls forward or back" run-hint="Lets both go and runs in real time"
        .playing=${this.playing} .min=${0} .max=${whole} .step=${0.01} .jump=${flash(height)} .value=${time}
        .ticks=${Array.from({ length: Math.floor(whole / flash(height)) + 1 }, (_, i) => ({ at: i * flash(height) }))}
        @adjust=${(e: CustomEvent<number>) => { this.playing = false; this.time = e.detail }}
        @play=${(e: CustomEvent<boolean>) => { if (e.detail && time >= whole - 0.01) this.time = 0; this.playing = e.detail }}
      ></play-strip>`,
      controls: html`<group-box label="The fall">
          <track-bar
            label="Height" .min=${Math.log(3)} .max=${Math.log(1000)} .step=${0.01} .value=${Math.log(height)}
            .ticks=${[3, 10, 30, 100, 300, 1000].map((at) => ({ at: Math.log(at), label: String(at) }))}
            text=${`${height.toFixed(height < 10 ? 1 : 0)} m`} hint="From a few meters to Angel Falls and beyond"
            @adjust=${(e: CustomEvent<number>) => this.set({ height: Math.exp(e.detail) })}
          ></track-bar>
          <div class="keys">${falls.map(({ height: h, name }) => html`<tool-key toggle label=${name} hint=${`Sets the height to ${h} m`} .pressed=${Math.abs(height - h) < 0.5} @click=${() => this.set({ height: h })}></tool-key>`)}</div>
          <track-bar
            label="Size of the piece" .min=${Math.log(0.3)} .max=${Math.log(2000)} .step=${0.02} .value=${Math.log(drop)}
            .ticks=${[{ at: Math.log(0.5), label: 'Mist' }, { at: Math.log(largestDrop), label: 'Largest drop' }, { at: Math.log(500), label: 'Torn sheet' }]}
            text=${saySize(drop)} hint="The model takes 6 mm as the largest drop that lasts. Anything larger is a clump that is still breaking up"
            @adjust=${(e: CustomEvent<number>) => this.set({ drop: Math.exp(e.detail) })}
          ></track-bar>
        </group-box>
        <group-box label="At the foot">
          <value-list .readings=${[
            { label: 'Speed with no air', value: `${freeSpeed(height).toFixed(1)} m/s` },
            { label: 'Speed in air', value: `${fallSpeed(height, drop).toFixed(1)} m/s` },
            { label: 'Time with no air', value: `${freeTime(height).toFixed(2)} s` },
            { label: 'Time in air', value: `${whole.toFixed(2)} s` },
            { label: 'Steady speed in air', value: `${terminalSpeed(drop).toFixed(1)} m/s` },
            { label: 'Warming at most', value: `${warming(height).toFixed(2)} °C` },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><mi>v</mi><mo>=</mo><msqrt><mrow><mn>2</mn><mi>g</mi><mi>H</mi></mrow></msqrt></math>
          √(2 × 9.81 × ${height.toFixed(1)}) = <b>${freeSpeed(height).toFixed(1)} m/s</b> with no air.${drop > largestDrop ? ' Torn water is given one drag coefficient at every size.' : ''}
        </p>`,
      plot: html`<graph-plot
        label="Speed on the way down" x-name="Meters fallen" .xs=${xs} .top=${ceiling}
        .at=${Math.round((40 * Math.min(height, fallenAfter(time, drop))) / height)}
        .traces=${[{ name: 'No air', values: xs.map(freeSpeed) }, { name: `${saySize(drop)} in air`, values: xs.map((h) => fallSpeed(h, drop)) }]}
        .xMarks=${roundMarks(height)}
        .yMarks=${roundMarks(ceiling)}
        .sayX=${(x: number) => `${x.toFixed(height < 20 ? 1 : 0)} m`} .sayY=${say}
        @probe=${(e: CustomEvent<number>) => { this.playing = false; this.time = fallTime(xs[e.detail]!, drop) }}
      ></graph-plot>`,
    })
  }
}
customElements.define('falling-model', FallingModel)
