import { html } from 'lit'
import { across, grainHeight, haze, mirrorPath } from '@waterfallsim/studio/encyclopedia/models/sunlight'
import { BenchModel } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { paintHaze, paintMirror, position, scale, size } from '@waterfallsim/studio/ui/encascada/pictures/sunlight'

const percent = (value: number) => (100 * value).toFixed(1) + '%'
const pin = (x: number, y: number) => {
  const [left, top] = position(x, y)
  return [left, top + size.margin] as const
}

class ReflectionModel extends BenchModel {
  static override properties = { height: { state: true } }
  declare private height: number

  constructor() {
    super()
    this.height = 1.55
  }

  protected override render() {
    const { height } = this
    const path = mirrorPath(height)
    const adjust = (event: CustomEvent<number>) => { this.height = event.detail }
    return this.bench({
      size,
      callouts: [
        { id: 'eye', name: 'Your eye', tag: [85, 16], at: pin(0, height) },
        { id: 'grain', name: 'Pollen', tag: [595, 16], at: pin(across, grainHeight) },
        { id: 'virtual', name: 'Virtual eye', tag: [85, 452], at: pin(0, -height) },
        { id: 'bounce', name: 'Reflection', tag: [430, 452], at: pin(path.hit, 0) },
      ],
      notes: {
        eye: { title: 'Two views of one grain.', text: 'The green path takes light straight to your eye. Gold takes a detour across the water.' },
        grain: { title: 'A grain in a shaft.', text: 'It hangs 1.65 m up and 8 m across the pool. Only your height changes.' },
        virtual: { title: 'An imaginary observer.', text: 'Extend the gold line through the pool. It meets a copy of your eye just as far below the surface.' },
        bounce: { title: 'Equal angles.', text: 'Measure both gold rays from the upright dashed line. The angles agree wherever the reflection lands.' },
      },
      now: {
        title: percent(path.fraction) + ' reflected.',
        text: 'Lower your eye. Watch the bright point move toward you as the gold ray skims the water.',
      },
      picture: html`<figure-canvas .width=${size.width} .height=${size.height} .running=${this.running}
        .paint=${(ink: Ink, time: number) => paintMirror(ink, height, time)}
        label="Direct and reflected light from one grain above a level pool"></figure-canvas>`,
      overlay: html`<drag-handle slot="over" label="Move the eye" .width=${size.width} .height=${plateHeight(size)}
        .at=${pin(0, height)} .along=${[0, -scale]} .min=${.3} .max=${2.5} .step=${.05} .value=${height}
        text=${height.toFixed(2) + ' m'} hint="Drag up or down to change your height above the pool" @adjust=${adjust}></drag-handle>`,
      controls: html`<group-box label="Above the water">
        <track-bar label="Eye height" .min=${.3} .max=${2.5} .step=${.05} .value=${height} text=${height.toFixed(2) + ' m'}
          hint="Height above the surface" @adjust=${adjust}></track-bar>
        <value-list .readings=${[
          { label: 'Across to the reflection', value: path.hit.toFixed(2) + ' m' },
          { label: 'Angle from vertical', value: path.degrees.toFixed(1) + '°' },
          { label: 'Reflected fraction', value: percent(path.fraction) },
          { label: 'Direct path', value: path.direct.toFixed(2) + ' m' },
          { label: 'Reflected path', value: path.reflected.toFixed(2) + ' m' },
        ]}></value-list></group-box>
        <p class="formula">Flat water, unpolarized light. Only the gold path bounces. The dashed extension shows how to find the point on the water.</p>`,
    })
  }
}

class HazeModel extends BenchModel {
  static override properties = { extinction: { state: true }, g: { state: true }, angle: { state: true } }
  declare private extinction: number
  declare private g: number
  declare private angle: number

  constructor() {
    super()
    this.extinction = .1
    this.g = .55
    this.angle = 25
  }

  protected override render() {
    const { extinction, g, angle } = this
    const { light, through, phase } = haze(10, extinction, g, angle)
    return this.bench({
      size,
      callouts: [
        { id: 'beam', name: 'Sunlit mist', tag: [166, 16], at: [220, 140] },
        { id: 'bank', name: 'Far bank', tag: [555, 16], at: [553, 153] },
        { id: 'through', name: 'Background', tag: [151, 452], at: [40, 274] },
        { id: 'turn', name: 'Scattered light', tag: [531, 452], at: [640, 400 - 126 * light / (1 + light)] },
      ],
      notes: {
        beam: { title: 'A turn toward you.', text: 'Droplets redirect sunlight. Turn the view toward the sun in the model to see forward scattering.' },
        bank: { title: 'Lost contrast.', text: 'Some light traveling from the bank is scattered away or absorbed before reaching you.' },
        through: { title: 'Solid green.', text: 'The fraction of the background still visible falls from one at zero distance.' },
        turn: { title: 'Dashed gold.', text: 'The chart compresses the scattered signal S to S ÷ (1 + S). The reading gives S itself.' },
      },
      now: { title: percent(through) + ' of the background survives.', text: 'Turn away from the sun. The gold curve changes while the green curve stays put. Try zero forward bias.' },
      picture: html`<figure-canvas .width=${size.width} .height=${size.height} .running=${this.running}
        .paint=${(ink: Ink, time: number) => paintHaze(ink, extinction, g, angle, time)}
        label="Illustration of a misty fall above a graph of transmission and scattered light from zero to ten meters"></figure-canvas>`,
      controls: html`<group-box label="The air and the view">
        <track-bar label="Extinction per meter" .min=${0} .max=${.5} .step=${.01} .value=${extinction}
          text=${extinction.toFixed(2) + ' m⁻¹'} hint="How fast a beam loses light" @adjust=${(e: CustomEvent<number>) => (this.extinction = e.detail)}></track-bar>
        <track-bar label="Forward bias" .min=${0} .max=${.85} .step=${.01} .value=${g}
          text=${g.toFixed(2)} hint="Zero scatters equally in all directions" @adjust=${(e: CustomEvent<number>) => (this.g = e.detail)}></track-bar>
        <track-bar label="Angle from the sun" .min=${0} .max=${180} .step=${1} .value=${angle}
          text=${angle + '°'} hint="At 180 degrees the sun is behind the observer" @adjust=${(e: CustomEvent<number>) => (this.angle = e.detail)}></track-bar>
        <value-list .readings=${[
          { label: 'Background at 10 m', value: percent(through) },
          { label: 'Relative to uniform scattering', value: phase.toFixed(2) + '×' },
          { label: 'Scattered signal at 10 m', value: light.toFixed(3) },
        ]}></value-list></group-box>
        <p class="formula">Uniform mist, steady illumination and one scattering event. Solid green tracks transmission. Dashed gold shows compressed brightness.</p>`,
    })
  }
}

customElements.define('reflection-model', ReflectionModel)
customElements.define('haze-model', HazeModel)
