import { html } from 'lit'
import { columnWidth, peclet, yearsThrough } from '@waterfallsim/studio/encyclopedia/models/columns'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { paintColumns, place, size } from '@waterfallsim/studio/ui/encascada/pictures/columns'

const notes: Record<string, Note> = {
  top: { title: 'Top of the flow.', text: 'It cools first and shrinks. Cracks start at random, meet, and settle into cells with mostly five to seven sides.' },
  front: { title: 'Crack front.', text: 'Rock ahead of it is still too hot to break. Each jump of the crack leaves a faint band across the column.' },
  lava: { title: 'Hot interior.', text: 'It loses heat only through the rock above and below. Water boiling in the cracks carries much of it away.' },
  base: { title: 'Lower columns.', text: 'The ground cools the flow from below as well, more slowly, so the columns there are often wider and straighter.' },
}
const width = (meters: number) => meters < 1 ? `${(meters * 100).toFixed(0)} cm` : `${meters.toFixed(1)} m`

/** A lava flow cracking into columns as it cools. */
export class ColumnsModel extends BenchModel {
  static override properties = { speed: { state: true }, thick: { state: true }, years: { state: true }, playing: { state: true } }
  /** Speed of the upper crack front, meters a year. */
  declare private speed: number
  declare private thick: number
  declare private years: number
  declare private playing: boolean
  private readonly run = (seconds: number) => {
    this.years = Math.min(this.whole, this.years + (seconds * this.whole) / 14)
    if (this.years >= this.whole) this.playing = false
  }

  constructor() {
    super()
    this.speed = 6
    this.thick = 14
    this.years = 0.95
    this.playing = false
  }
  /** The lower front is given half the speed of the upper one. */
  private get whole() { return yearsThrough(this.thick, this.speed * 1.5) }
  private set(patch: { speed?: number; thick?: number }) {
    const part = this.years / this.whole
    Object.assign(this, patch)
    this.years = part * this.whole
  }
  protected override render() {
    const { speed, thick, years, whole } = this
    const down = Math.min(thick, speed * years)
    const up = Math.min(thick - down, (speed / 2) * years)
    const across = columnWidth(speed)
    const view = { across, down, up, thick }
    const spot = place(view)
    const shift = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const foot = plateHeight(size) - 16
    const callouts: Callout[] = [
      { id: 'top', name: 'Top of the flow', at: shift(spot.at(150, 0, 120)), tag: [190, 16] },
      { id: 'front', name: 'Crack front', at: shift(spot.at(spot.wide * 0.86, down)), tag: [470, 16] },
      ...(down + up < thick * 0.97 ? [{ id: 'lava', name: 'Hot interior', at: shift(spot.at(spot.wide * 0.5, (down + thick - up) / 2)), tag: [330, foot] as const }] : []),
      { id: 'base', name: 'Lower columns', at: shift(spot.at(spot.wide * 0.16, thick - Math.max(0.03 * thick, up / 2))), tag: [120, foot] },
    ]
    return this.bench({
      size,
      callouts,
      notes,
      now: {
        title: `${years.toFixed(1)} years: columns about ${width(across)} wide.`,
        text: down + up >= thick * 0.99 ? 'The two sets have met and the whole flow is stone. Their meeting line often shows as a ragged seam halfway up a cliff.' : 'Slow cooling gives the cracks time to spread their work, so it leaves wide columns. Fast cooling leaves thin ones.',
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .running=${this.running} .advance=${this.playing ? this.run : undefined}
        .paint=${(ink: Ink, seconds: number) => paintColumns(ink, view, seconds)}
        label=${`A block of lava ${thick} meters thick after ${years.toFixed(1)} years. Columns about ${width(across)} wide reach ${down.toFixed(0)} meters down and ${up.toFixed(0)} meters up.`}
      ></figure-canvas>`,
      overlay: html`<drag-handle
        slot="over" label="Crack front" .width=${size.width} .height=${plateHeight(size)} .at=${shift(spot.at(spot.wide * 0.72, down))} .along=${[0, spot.scale] as const}
        .min=${0} .max=${(thick * 2) / 3} .step=${0.1} .value=${down} text=${`${down.toFixed(1)} meters down after ${years.toFixed(1)} years`} hint="Drag the crack front down through the flow"
        @adjust=${(e: CustomEvent<number>) => { this.playing = false; this.years = Math.min(whole, e.detail / speed) }}
      ></drag-handle>`,
      strip: html`<play-strip
        label="Years since the lava stopped" .text=${`${years.toFixed(2)} years`} hint="Runs the cooling forward or back" run-hint="Cools the whole flow in about fourteen seconds"
        .playing=${this.playing} .min=${0} .max=${whole} .step=${whole / 400} .jump=${whole / 20} .value=${years}
        @adjust=${(e: CustomEvent<number>) => { this.playing = false; this.years = e.detail }}
        @play=${(e: CustomEvent<boolean>) => { if (e.detail && years >= whole - 0.001) this.years = 0; this.playing = e.detail }}
      ></play-strip>`,
      controls: html`<group-box label="The flow">
          <track-bar label="Speed of the cracks" .min=${Math.log(1)} .max=${Math.log(30)} .step=${0.01} .value=${Math.log(speed)} .ticks=${[1, 3, 10, 30].map((at) => ({ at: Math.log(at), label: String(at) }))}
            text=${`${speed.toFixed(1)} m/yr`} hint="Rain and floods on the lava speed the cracks up" @adjust=${(e: CustomEvent<number>) => this.set({ speed: Math.exp(e.detail) })}></track-bar>
          <track-bar label="Thickness" .min=${6} .max=${60} .step=${1} .value=${thick} text=${`${thick} m`} hint="From the ground to the top of the lava" @adjust=${(e: CustomEvent<number>) => this.set({ thick: e.detail })}></track-bar>
        </group-box>
        <group-box label="Results">
          <value-list .readings=${[
            { label: 'Column width', value: width(across) },
            { label: 'Range of the rule', value: `${width(columnWidth(speed, peclet.low))} to ${width(columnWidth(speed, peclet.high))}` },
            { label: 'Cracks down', value: `${down.toFixed(1)} m` },
            { label: 'Cracks up', value: `${up.toFixed(1)} m` },
            { label: 'Whole flow split in', value: `${whole.toFixed(1)} years` },
          ]}></value-list>
        </group-box>
        <p class="formula">
          <math display="block"><mi>L</mi><mo>=</mo><mfrac><mrow><mtext>Pe</mtext><mi>κ</mi></mrow><mi>v</mi></mfrac></math>
          0.3 × 20.5 m²/yr ÷ ${speed.toFixed(1)} m/yr = <b>${width(across)}</b><br />
          The lower cracks are given half the speed of the upper ones, which is an assumption.
        </p>`,
    })
  }
}
customElements.define('columns-model', ColumnsModel)
