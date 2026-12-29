import { html } from 'lit'
import { jetSpeed, pool, restingDepth, stoneMoved } from '@waterfallsim/studio/encyclopedia/models/pool'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { roundMarks } from '@waterfallsim/studio/ui/reference/graph-plot'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { paintPool, place, size } from '@waterfallsim/studio/ui/encascada/pictures/pool'

const notes: Record<string, Note> = {
  core: { title: 'The core.', text: 'Water in the pale wedge has not been slowed yet. It lasts about five times as deep as the sheet is thick.' },
  roller: { title: 'The roller.', text: 'Water drawn along by the jet has to be replaced, so the surface runs back toward the fall. A log or a swimmer goes with it.' },
  boil: { title: 'The boil.', text: 'Water and air rise here in a low dome. On the near side the current runs back to the fall, on the far side it runs away down the river.' },
  stones: { title: 'Stones on the bed.', text: 'The gold ones are small enough for the current to shift. The gray ones stay, and shield the rock under them.' },
  bar: { title: 'The bar.', text: 'Where the current slackens it drops what it carried. The bar at the outlet is made of what the pool threw out.' },
}
const sayStone = (meters: number) => meters < 1 ? `${(meters * 100).toFixed(0)} cm` : `${meters.toFixed(1)} m`

/** The hole under a fall, and how deep the falling water can reach. */
export class PoolModel extends BenchModel {
  static override properties = { height: { state: true }, perMeter: { state: true }, depth: { state: true } }
  declare private height: number
  declare private perMeter: number
  declare private depth: number

  constructor() {
    super()
    this.height = 51
    this.perMeter = 3.8
    this.depth = 14
  }
  protected override render() {
    const { height, perMeter, depth } = this
    const { entry, thickness, core, bed, stone } = pool(height, perMeter, depth)
    const view = { height, perMeter, depth, stone }
    const spot = place(view)
    const tall = plateHeight(size)
    const top = size.margin + spot.surface
    const span = spot.bed - spot.surface
    const callouts: Callout[] = [
      { id: 'core', name: 'Core of the jet', at: [spot.strike, top + Math.min(spot.core * 0.5, span * 0.8)], tag: [196, 16] },
      { id: 'roller', name: 'Roller', at: [spot.strike + 128, top + 17], tag: [330, 16] },
      { id: 'boil', name: 'Boil', at: [spot.strike + 222, top + 9], tag: [450, 16] },
      { id: 'stones', name: 'Stones', at: [292, top + span * 0.96], tag: [292, tall - 16] },
      { id: 'bar', name: 'Bar', at: [566, top + span * 0.18], tag: [566, tall - 16] },
    ]
    const depths = Array.from({ length: 41 }, (_, i) => (60 * i) / 40)
    const ceiling = [10, 20, 40, 80, 160].find((speed) => entry <= speed) ?? 160
    return this.bench({
      size,
      callouts,
      notes,
      now: {
        title: `${bed.toFixed(1)} meters a second at the bed.`,
        text: `That could shift a loose stone up to ${sayStone(stone)} across. Real falls arrive torn and full of air, so take these speeds as upper limits.`,
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .paint=${(ink: Ink, seconds: number) => paintPool(ink, view, seconds)} .running=${this.running}
        label=${`Cutaway of a plunge pool ${depth.toFixed(0)} meters deep under a fall ${height.toFixed(0)} meters high.`}
      ></figure-canvas>`,
      controls: html`<group-box label="The fall">
          <track-bar label="Height" .min=${Math.log(3)} .max=${Math.log(500)} .step=${0.01} .value=${Math.log(height)} .ticks=${[3, 10, 30, 100, 300].map((at) => ({ at: Math.log(at), label: String(at) }))}
            text=${`${height.toFixed(height < 10 ? 1 : 0)} m`} hint="From the lip to the pool" @adjust=${(e: CustomEvent<number>) => (this.height = Math.exp(e.detail))}></track-bar>
          <track-bar label="Flow per meter of width" .min=${0.1} .max=${12} .step=${0.1} .value=${perMeter}
            text=${`${perMeter.toFixed(1)} m³/s`} hint="Horseshoe Falls carries about 3.8 in the daytime in summer" @adjust=${(e: CustomEvent<number>) => (this.perMeter = e.detail)}></track-bar>
        </group-box>
        <group-box label="The pool">
          <track-bar label="Depth" .min=${1} .max=${60} .step=${0.5} .value=${depth} text=${`${depth.toFixed(1)} m`} hint="From the surface to the bed under the fall" @adjust=${(e: CustomEvent<number>) => (this.depth = e.detail)}></track-bar>
          <value-list .readings=${[
            { label: 'Speed where it strikes', value: `${entry.toFixed(1)} m/s` },
            { label: 'Sheet thickness there', value: `${(thickness * 100).toFixed(thickness < 0.1 ? 1 : 0)} cm` },
            { label: 'Core reaches down', value: `${core.toFixed(2)} m` },
            { label: 'Speed at the bed', value: `${bed.toFixed(1)} m/s` },
            { label: 'Largest stone moved', value: sayStone(stone) },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><mi>v</mi><mo>=</mo><msub><mi>v</mi><mn>0</mn></msub><msqrt><mfrac><mrow><mn>5.2</mn><mi>b</mi></mrow><mi>x</mi></mfrac></msqrt></math>
          ${entry.toFixed(1)} × √(5.2 × ${thickness.toFixed(3)} ÷ ${depth.toFixed(1)}) = <b>${bed.toFixed(1)} m/s</b><br />
          A bed of half-meter stones would hold at about ${restingDepth(height, perMeter, 0.5).toFixed(0)} m.
        </p>`,
      plot: html`<graph-plot
        label="Speed of the jet as it goes down" x-name="Meters below the surface" .xs=${depths} .top=${ceiling} .at=${Math.round((40 * depth) / 60)}
        .traces=${[{ name: 'Fastest water', values: depths.map((x) => jetSpeed(x, thickness, entry)) }]}
        .xMarks=${roundMarks(60)} .yMarks=${roundMarks(ceiling)}
        .sayX=${(x: number) => `${x.toFixed(1)} m down`} .sayY=${(v: number) => `${v.toFixed(1)} m/s, enough for a ${sayStone(stoneMoved(v))} stone`}
        @probe=${(e: CustomEvent<number>) => (this.depth = Math.max(1, depths[e.detail]!))}
      ></graph-plot>`,
    })
  }
}
customElements.define('pool-model', PoolModel)
