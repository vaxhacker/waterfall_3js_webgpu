import { percentMarks } from '@waterfallsim/studio/ui/reference/track-bar'
import { html } from 'lit'
import { megawatts, plants, turbineFor } from '@waterfallsim/studio/encyclopedia/models/power'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { paintPower, size, spots } from '@waterfallsim/studio/ui/encascada/pictures/power'

const turbines = {
  Kaplan: { title: 'Kaplan turbine.', text: 'A propeller with blades that tilt. It suits low heads and heavy flow, where water pushes hard on a few broad blades.' },
  Francis: { title: 'Francis turbine.', text: 'Water swirls in from the rim and leaves down the middle. It covers most plants between low and very high heads.' },
  Pelton: { title: 'Pelton wheel.', text: 'Jets of water strike cups on a wheel that spins in air. It suits high heads and small flows.' },
} as const
const notes: Record<string, Note> = {
  gate: { title: 'Intake gate.', text: 'It sets how much water leaves the river. Bars in front keep out logs and ice.' },
  pipe: { title: 'Penstock.', text: 'A steep pipe. The water in it does not speed up much. It gains pressure instead, and the turbine turns that pressure into motion.' },
  generator: { title: 'Generator.', text: 'Magnets on the shaft sweep past coils of copper. Most of the loss in a plant is earlier, in the pipe and the wheel.' },
  tail: { title: 'Tailrace.', text: 'The water goes back to the river below the falls, slower and no dirtier than it came.' },
  fall: { title: 'What is left.', text: 'Every cubic meter sent through the pipe is one that does not go over the edge.' },
}
const big = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 2 : value < 100 ? 1 : 0 })
const sayPower = (mw: number) => mw < 1 ? `${big(mw * 1000)} kW` : `${big(mw)} MW`

/** A river shared between a waterfall and a power plant. */
export class PowerModel extends BenchModel {
  static override properties = { flow: { state: true }, head: { state: true }, taken: { state: true }, efficiency: { state: true } }
  declare private flow: number
  declare private head: number
  /** Part of the river sent through the plant, 0–1. */
  declare private taken: number
  declare private efficiency: number

  constructor() {
    super()
    this.flow = 300
    this.head = 80
    this.taken = 0.5
    this.efficiency = 0.9
  }
  protected override render() {
    const { flow, head, taken: part, efficiency } = this
    const turbine = turbineFor(head)
    const taken = flow * part
    const power = megawatts(taken, head, efficiency)
    const view = { share: part, flow, head, turbine, spin: part ? 0.25 + 0.35 * part : 0 }
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const foot = plateHeight(size) - 16
    const callouts: Callout[] = [
      { id: 'gate', name: 'Gate', at: down(spots.gate), tag: [364, 16] },
      { id: 'generator', name: 'Generator', at: down(spots.generator), tag: [486, 16] },
      { id: 'fall', name: 'Left for the fall', at: down(spots.fall), tag: [132, 16] },
      { id: 'pipe', name: 'Penstock', at: down(spots.pipe), tag: [330, foot] },
      { id: 'turbine', name: `${turbine} turbine`, at: down(spots.turbine), tag: [466, foot] },
      { id: 'tail', name: 'Tailrace', at: down(spots.tail), tag: [610, foot] },
    ]
    return this.bench({
      size,
      callouts,
      notes: { ...notes, turbine: turbines[turbine] },
      now: {
        title: `${sayPower(power)} from ${big(taken)} cubic meters a second.`,
        text: part === 0 ? 'The gate is shut and the whole river goes over the falls.' : part === 1 ? 'The whole river goes through the pipe and the falls are dry.' : `The falls keep ${big(flow - taken)} m³/s, or ${((1 - part) * 100).toFixed(0)}% of the river.`,
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .running=${this.running} .paint=${(ink: Ink, seconds: number) => paintPower(ink, view, seconds)}
        label=${`Cutaway of a power plant beside a waterfall. ${(part * 100).toFixed(0)} percent of the river runs through the pipe to a ${turbine} turbine.`}
      ></figure-canvas>`,
      overlay: html`<drag-handle
        slot="over" label="Water taken" .width=${size.width} .height=${plateHeight(size)} .at=${down([402, 92 - 26 * part])} .along=${[0, -26] as const}
        .min=${0} .max=${1} .step=${0.01} .value=${part} text=${`${(part * 100).toFixed(0)} percent of the river`} hint="Drag the gate up to send more of the river through the pipe"
        @adjust=${(e: CustomEvent<number>) => (this.taken = e.detail)}
      ></drag-handle>`,
      controls: html`<group-box label="The river">
          <track-bar label="Flow" .min=${0} .max=${Math.log(6000)} .step=${0.01} .value=${Math.log(flow)} .ticks=${[1, 10, 100, 1000, 6000].map((at) => ({ at: Math.log(at), label: big(at) }))}
            text=${`${big(flow)} m³/s`} hint="All the water that reaches the falls" @adjust=${(e: CustomEvent<number>) => (this.flow = Math.exp(e.detail))}></track-bar>
          <track-bar label="Head" .min=${Math.log(3)} .max=${Math.log(1000)} .step=${0.01} .value=${Math.log(head)} .ticks=${[3, 10, 40, 100, 400, 1000].map((at) => ({ at: Math.log(at), label: big(at) }))}
            text=${`${big(head)} m`} hint="Drop from the water at the gate to the water at the outlet" @adjust=${(e: CustomEvent<number>) => (this.head = Math.exp(e.detail))}></track-bar>
          <track-bar label="Water taken" .min=${0} .max=${1} .step=${0.01} .value=${part} text=${`${(part * 100).toFixed(0)}%`} .ticks=${percentMarks(0, 25, 50, 75, 100)} hint="Part of the river sent through the plant" @adjust=${(e: CustomEvent<number>) => (this.taken = e.detail)}></track-bar>
          <track-bar label="Efficiency" .min=${0.6} .max=${0.95} .step=${0.01} .value=${efficiency} text=${`${(efficiency * 100).toFixed(0)}%`} .ticks=${percentMarks(60, 70, 80, 90)} hint="Modern plants turn about 90% of the falling water's energy into electricity" @adjust=${(e: CustomEvent<number>) => (this.efficiency = e.detail)}></track-bar>
          <div class="keys">${plants.map((plant) => html`<tool-key toggle label=${plant.name} hint=${`Sets the river and head of ${plant.name}`} .pressed=${Math.abs(head - plant.head) < 0.2 && Math.abs(flow - plant.flow) < 1}
            @click=${() => Object.assign(this, { flow: plant.flow, head: plant.head, taken: plant.id === 'churchill' ? 1 : 0.5 })}></tool-key>`)}</div>
        </group-box>
        <group-box label="Results">
          <value-list .readings=${[
            { label: 'Power', value: sayPower(power) },
            { label: 'In a year at this rate', value: power < 100 ? `${big(power * 8.766)} GWh` : `${(power * 8.766 / 1000).toFixed(1)} TWh` },
            { label: 'Left for the falls', value: `${big(flow - taken)} m³/s` },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><mi>P</mi><mo>=</mo><mi>η</mi><mi>ρ</mi><mi>g</mi><mi>Q</mi><mi>H</mi></math>
          ${efficiency.toFixed(2)} × 1000 × 9.81 × ${big(taken)} × ${big(head)} = <b>${sayPower(power)}</b>
        </p>`,
    })
  }
}
customElements.define('power-model', PowerModel)
