import { html } from 'lit'
import { miniature } from '@waterfallsim/studio/encyclopedia/models/miniature'
import { example, labels, paintMiniature, size } from '@waterfallsim/studio/ui/encascada/pictures/miniature'
import { BenchModel } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'

const cm = (meters: number) => `${+(meters * 100).toFixed(1)} cm`

export class MiniatureModel extends BenchModel {
  static override properties = { ratio: { state: true }, speed: { state: true } }
  declare private ratio: number
  declare private speed: number

  constructor() {
    super()
    this.ratio = example.n
    this.speed = example.river.speed
  }
  protected override render() {
    const view = miniature(this.ratio, this.speed)
    const { river, model, n } = view
    const clears = river.landing > river.shelf
    const result = clears ? 'Both jets clear the shelf.' : 'Both jets hit the shelf.'
    const gap = Math.abs(river.landing - river.shelf)
    const detail = gap < 0.01
      ? `The lower edge lands within 1 cm of the full-size shelf tip, just ${clears ? 'beyond' : 'inside'} it.`
      : `The water travels ${river.landing.toFixed(2)} m out at full size and ${cm(model.landing)} on the bench. The shelves reach 6 m and ${cm(model.shelf)}.`
    const flow = `${+(model.flow * 1000).toFixed(2)} L/s`
    const label = `A 10 m fall beside a ${cm(model.height)} model drawn larger to compare the paths. ${result}`
    return this.bench({
      size,
      picture: html`<figure-canvas .width=${size.width} .height=${size.height} .running=${this.running}
        .paint=${(ink: Ink, seconds: number) => paintMiniature(ink, view, seconds)} label=${label}></figure-canvas>`,
      callouts: labels(view),
      notes: {
        river: { title: 'The river.', text: 'The channel is 5 m wide and 1 m deep at the lip. Each tick down the cliff marks one meter.' },
        model: { title: 'On the bench.', text: `The channel is ${cm(model.width)} wide and ${cm(model.depth)} deep. Each grid square is 5 cm across.` },
        shelf: { title: 'The gold edge.', text: `The shelf extends 6 m from the cliff and ${cm(model.shelf)} from the model wall. The dot marks where the lower edge of the jet lands.` },
        landing: { title: 'First contact.', text: `The lower edge lands ${cm(model.landing)} out after ${model.time.toFixed(3)} s. Water from the surface falls a little farther.` },
      },
      now: { title: result, text: detail },
      controls: html`<group-box label="Scale and current">
        <track-bar label="Model scale" .min=${10} .max=${50} .value=${n} .step=${1} text=${`1:${n}`}
          hint="One centimeter on the bench stands for this many in the river" @adjust=${(e: CustomEvent<number>) => (this.ratio = e.detail)}></track-bar>
        <track-bar label="River speed" .min=${2} .max=${7.5} .value=${this.speed} .step=${0.1} text=${`${this.speed.toFixed(1)} m/s`}
          hint="Horizontal speed at the full-size lip" @adjust=${(e: CustomEvent<number>) => (this.speed = e.detail)}></track-bar>
      </group-box>
      <group-box label="On the bench">
        <value-list .readings=${[
          { label: 'Drop', value: cm(model.height) },
          { label: 'Speed at the lip', value: `${model.speed.toFixed(2)} m/s` },
          { label: 'Pump flow', value: flow },
          { label: 'Time in flight', value: `${model.time.toFixed(3)} s` },
          { label: 'Froude number', value: model.waveRatio.toFixed(2) },
        ]}></value-list>
      </group-box>
      <p class="formula">At full size, ${river.flow.toFixed(1)} m³/s goes over the lip. The flight takes ${river.time.toFixed(2)} s.
        Divide speed and time by √${n} to keep the same arc on the bench.</p>`,
    })
  }
}
customElements.define('miniature-model', MiniatureModel)
