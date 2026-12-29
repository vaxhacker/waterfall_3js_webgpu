import { html } from 'lit'
import { brinkDepth, criticalDepth, discharge, froude } from '@waterfallsim/studio/encyclopedia/models/channel'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { paintChannel, place, size } from '@waterfallsim/studio/ui/encascada/pictures/channel'

const notes: Record<string, Note> = {
  slab: { title: 'One second of river.', text: 'The marked water will all have passed the edge a second from now. Its length is simply the speed.' },
  cube: { title: 'The same water as a cube.', text: 'Nothing is added or lost. It stands beside a person 1.7 m tall, drawn to the same scale.' },
  lip: { title: 'The edge.', text: 'The river speeds up and thins as it nears the drop. At the edge it is about 0.7 of its critical depth.' },
  bed: { title: 'The bed.', text: 'Real water runs slowest here and fastest near the surface, so gauging crews work with the mean speed.' },
}
const rivers = [
  { name: 'Mountain creek', width: 6, depth: 0.6, speed: 1.4 },
  { name: 'Broad river', width: 60, depth: 3, speed: 1.5 },
  { name: 'Flood', width: 30, depth: 3.5, speed: 6 },
] as const

/** A river measured by the second. */
export class ChannelModel extends BenchModel {
  static override properties = { width: { state: true }, depth: { state: true }, speed: { state: true } }
  declare private width: number
  declare private depth: number
  declare private speed: number

  constructor() {
    super()
    this.width = 14
    this.depth = 1.6
    this.speed = 2.2
  }
  protected override render() {
    const { width, depth, speed } = this
    const view = { width, depth, speed }
    const { at, edge, scale } = place(view)
    const flow = discharge(width, depth, speed)
    const wave = froude(speed, depth)
    const start = 24 / scale
    const strong = wave > 1
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const foot = plateHeight(size) - 16
    const callouts: Callout[] = [
      { id: 'lip', name: 'The edge', at: down(at(0, 0, width * 0.7)), tag: [120, 16] },
      { id: 'slab', name: 'One second of river', at: down(at(start + speed / 2, 0, width * 0.55)), tag: [430, 16] },
      { id: 'bed', name: 'The bed', at: down(at(start + speed + 40 / scale, -depth - 12 / scale)), tag: [330, foot] },
      { id: 'cube', name: 'The same water as a cube', at: down([size.width - 46 - edge * scale * 0.4, size.height - 26 - edge * scale * 0.5]), tag: [560, foot] },
    ]
    return this.bench({
      size,
      callouts,
      notes,
      now: {
        title: `${flow.toFixed(flow < 10 ? 1 : 0)} cubic meters every second.`,
        text: strong ? 'The river runs faster than its own waves, so nothing done at the edge can be felt upstream.' : 'The river runs slower than its own waves, so it feels the edge coming and starts to thin well before it.',
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .paint=${(ink: Ink, seconds: number) => paintChannel(ink, view, seconds)} .running=${this.running}
        label=${`A river ${width.toFixed(0)} meters wide and ${depth.toFixed(1)} meters deep, with one second of its flow marked out.`}
      ></figure-canvas>`,
      overlay: html`<drag-handle
        slot="over" label="Speed of the river" .width=${size.width} .height=${plateHeight(size)} .at=${down(at(start + speed, -depth / 2))} .along=${[scale, 0] as const}
        .min=${0.2} .max=${6} .step=${0.1} .value=${speed} text=${`${speed.toFixed(1)} meters a second`} hint="Drag the end of the marked water. Its length is the distance covered in a second"
        @adjust=${(e: CustomEvent<number>) => (this.speed = e.detail)}
      ></drag-handle>`,
      controls: html`<group-box label="The river">
          <track-bar label="Width" .min=${2} .max=${60} .step=${0.5} .value=${width} text=${`${width.toFixed(1)} m`} hint="Bank to bank" @adjust=${(e: CustomEvent<number>) => (this.width = e.detail)}></track-bar>
          <track-bar label="Mean depth" .min=${0.2} .max=${5} .step=${0.1} .value=${depth} text=${`${depth.toFixed(1)} m`} hint="Averaged across the river" @adjust=${(e: CustomEvent<number>) => (this.depth = e.detail)}></track-bar>
          <track-bar label="Mean speed" .min=${0.2} .max=${6} .step=${0.1} .value=${speed} text=${`${speed.toFixed(1)} m/s`} hint="Averaged over the whole cut" @adjust=${(e: CustomEvent<number>) => (this.speed = e.detail)}></track-bar>
          <div class="keys">${rivers.map((river) => html`<tool-key toggle label=${river.name} hint=${`${river.width} m wide, ${river.depth} m deep, ${river.speed} m/s`}
            .pressed=${river.width === width && river.depth === depth && river.speed === speed} @click=${() => Object.assign(this, { width: river.width, depth: river.depth, speed: river.speed })}></tool-key>`)}</div>
        </group-box>
        <group-box label="Results">
          <value-list .readings=${[
            { label: 'Flow', value: `${flow.toFixed(flow < 100 ? 1 : 0)} m³/s` },
            { label: 'Edge of the cube', value: `${edge.toFixed(1)} m` },
            { label: 'Critical depth', value: `${criticalDepth(depth * speed).toFixed(2)} m` },
            { label: 'Depth at the edge', value: `${Math.min(depth, brinkDepth(depth * speed)).toFixed(2)} m` },
            { label: 'Speed against its waves (Froude number)', value: wave.toFixed(2) },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><mi>Q</mi><mo>=</mo><mi>w</mi><mi>d</mi><mi>v</mi></math>
          ${width.toFixed(1)} × ${depth.toFixed(1)} × ${speed.toFixed(1)} = <b>${flow.toFixed(1)} m³/s</b><br />
          That is ${(flow * 1000).toLocaleString('en-US', { maximumFractionDigits: 0 })} kg of water each second.
        </p>`,
    })
  }
}
customElements.define('channel-model', ChannelModel)
