import { percentMarks } from '@waterfallsim/studio/ui/reference/track-bar'
import { html, mathml } from 'lit'
import { bowOffset, bowRadius, bowTop, returnAngle, spectrum } from '@waterfallsim/studio/encyclopedia/models/bow'
import { controls } from '@waterfallsim/studio/scene/settings'
import { visitScene } from '@waterfallsim/studio/ui/encascada/scene-visit'
import { BenchModel, type Note } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { plateHeight } from '@waterfallsim/studio/ui/reference/plate-frame'
import { eye, horizon, opposite, paintBowSide, paintBowView, paintDrop, perDegree, ray, size, sunAt } from '@waterfallsim/studio/ui/encascada/pictures/bow'

type View = 'side' | 'eye' | 'drop'
const red = spectrum[0].index
const violet = spectrum[5].index
const notes: Record<string, Note> = {
  sun: { title: 'Sun.', text: 'It is so far off that its rays reach the gorge side by side. Drag it to change the hour.' },
  axis: { title: 'Line from the sun.', text: 'It runs from the sun through your eye to the point opposite. Your own shadow lies along it, and the bow is centered on it.' },
  main: { title: 'Main bow.', text: `Drops anywhere on this cone send color back to you, violet at ${bowRadius(violet, 1).toFixed(1)}° and red at ${bowRadius(red, 1).toFixed(1)}°. Your neighbor has a different cone.` },
  outer: { title: 'Outer bow.', text: `Light that bounced twice inside the drops comes back at ${bowRadius(red, 2).toFixed(1)}° to ${bowRadius(violet, 2).toFixed(1)}°. It is fainter and its colors run the other way.` },
  dark: { title: 'Dark band.', text: 'Drops between the two bows send almost no light your way, so the spray looks darker here than on either side.' },
  center: { title: 'Center of the circle.', text: 'The shadow of your head. It is as far below the horizon as the sun is above it.' },
  in: { title: 'Bends on the way in.', text: 'Light slows in water, so it turns toward the middle of the drop. Violet turns most.' },
  back: { title: 'Bounces off the back.', text: 'Part of the light reflects here. The rest goes straight out and is lost to you.' },
  out: { title: 'Bends on the way out.', text: 'The colors leave at slightly different angles. That spread is the width of the bow.' },
}
const scenes = [
  { name: 'The Sun at Your Back', note: 'A bow in the spray of the set' },
  { name: 'Double Rainbow All the Way', note: 'Both bows at once' },
] as const

/** The bow in the spray: from the side, through your eyes, and in one drop. */
export class BowModel extends BenchModel {
  static override properties = {
    view: { state: true }, sun: { state: true }, spray: { state: true }, offset: { state: true }, color: { state: true }, bounces: { state: true },
  }
  declare private view: View
  declare private sun: number
  declare private spray: number
  declare private offset: number
  declare private color: number
  declare private bounces: 1 | 2

  constructor() {
    super()
    this.view = 'side'
    this.sun = 24
    this.spray = 0.9
    this.offset = 0.86
    this.color = 0
    this.bounces = 1
  }
  private turnSun(sun: number) { this.sun = Math.min(60, Math.max(0, Math.round(sun))) }
  protected override render() {
    return this.view === 'drop' ? this.inDrop() : this.inGorge()
  }
  private get views() {
    return html`<option-set
      label="Look at it" .value=${this.view}
      .options=${[
        { id: 'side', label: 'From the side', hint: 'Shows where the sun, your eye and the drops have to be' },
        { id: 'eye', label: 'Through your eyes', hint: 'Shows the bow as you would see it across the gorge' },
        { id: 'drop', label: 'Inside one drop', hint: 'Follows one ray of light through a drop of water' },
      ]}
      @choose=${(e: CustomEvent<View>) => { this.view = e.detail; delete this.chosen }}
    ></option-set>`
  }
  private inGorge() {
    const { sun, view } = this
    const side = view === 'side'
    const tall = plateHeight(size)
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const top = bowTop(sun)
    const sceneSun = Math.max(controls.elevation[1], sun)
    const rad = Math.PI / 180
    const along = (angle: number, reach: number) => down([eye[0] + reach * Math.cos(angle * rad), eye[1] - reach * Math.sin(angle * rad)])
    const [cx, cy] = opposite(sun)
    const ring = (angle: number, turn: number) => down([cx + angle * perDegree * Math.cos(turn * rad), Math.min(size.height - 12, cy - angle * perDegree * Math.sin(turn * rad))])
    const primary = bowRadius(red, 1)
    const callouts: Callout[] = side ? [
      { id: 'sun', name: 'Sun', at: down(sunAt(sun)), tag: [40, 16] },
      { id: 'main', name: 'Main bow', at: along(primary - 0.8 - sun, 300), tag: [430, 16] },
      { id: 'outer', name: 'Outer bow', at: along(bowRadius(red, 2) + 1 - sun, 250), tag: [300, 16] },
      { id: 'dark', name: 'Dark band', at: along(46.5 - sun, 330), tag: [560, 16] },
      { id: 'axis', name: 'Line from the sun', at: along(-sun, Math.min(290, 190 / Math.max(0.2, Math.sin(sun * rad)))), tag: [380, tall - 16] },
    ] : [
      { id: 'main', name: 'Main bow', at: ring(primary - 0.8, 62), tag: [410, 16] },
      { id: 'outer', name: 'Outer bow', at: ring(bowRadius(red, 2) + 1.4, 48), tag: [560, 16] },
      { id: 'dark', name: 'Dark band', at: ring(46.5, 124), tag: [150, 16] },
      { id: 'center', name: 'Opposite the sun', at: down([cx, Math.min(size.height - 6, cy)]), tag: [cx, tall - 16] },
    ]
    return this.bench({
      size,
      callouts,
      notes,
      now: top > 0 ? {
        title: `The sun is ${sun}° up, so the bow stands ${top.toFixed(0)}° above the horizon.`,
        text: 'The rest of the circle hangs below the horizon, where only a gorge has drops to fill it.',
      } : {
        title: `The sun is ${sun}° up, and the whole bow is below the horizon.`,
        text: 'On level ground there would be nothing to see. From the rim of a gorge you look down on it, and it can close into a circle.',
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .running=${this.running}
        .paint=${side ? (ink: Ink, seconds: number) => paintBowSide(ink, sun, this.spray, seconds) : (ink: Ink, seconds: number) => paintBowView(ink, sun, this.spray, seconds)}
        label=${side
          ? `Side view of a gorge. The sun is ${sun} degrees high behind a viewer who faces the spray. The bow's cone opens 42 degrees either side of the line from the sun.`
          : `The view across a gorge to a wide fall, with a bow in its spray. The top of the bow is ${Math.abs(top).toFixed(0)} degrees ${top > 0 ? 'above' : 'below'} the horizon.`}
      ></figure-canvas>`,
      overlay: side ? html`<drag-handle
        slot="over" label="Height of the sun" .width=${size.width} .height=${tall} .at=${down([sunAt(sun)[0] + 26, sunAt(sun)[1] - 4])} .along=${[0, -2.58] as const}
        .min=${0} .max=${60} .step=${1} .value=${sun} text=${`${sun} degrees`} hint="Drag the sun up or down" @adjust=${(e: CustomEvent<number>) => this.turnSun(e.detail)}
      ></drag-handle>` : html`<drag-handle
        slot="over" label="Height of the bow" .width=${size.width} .height=${tall} .at=${down([cx, Math.max(12, cy - primary * perDegree)])} .along=${[0, -perDegree] as const}
        .min=${-60} .max=${0} .step=${1} .value=${-sun} text=${`Top of the bow at ${top.toFixed(0)} degrees`} hint="Drag the bow. It rises as the sun goes down" @adjust=${(e: CustomEvent<number>) => this.turnSun(-e.detail)}
      ></drag-handle><span slot="over" class="print" style=${`top:${(100 * (horizon + size.margin + 3)) / tall}%;text-align:right;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000`}>Horizon</span>`,
      controls: html`${this.views}
        <group-box label="Sun and spray">
          <track-bar label="Height of the sun" .min=${0} .max=${60} .step=${1} .value=${sun} text=${`${sun}°`} hint="Measured up from the horizon"
            .ticks=${[0, 15, 30, 42, 60].map((at) => ({ at, label: `${at}°` }))} @adjust=${(e: CustomEvent<number>) => this.turnSun(e.detail)}></track-bar>
          <track-bar label="Height of the spray" .min=${0.15} .max=${1} .step=${0.05} .value=${this.spray} text=${`${(this.spray * 100).toFixed(0)}%`} .ticks=${percentMarks(20, 40, 60, 80, 100)} hint="The bow shows only where there are drops" @adjust=${(e: CustomEvent<number>) => (this.spray = e.detail)}></track-bar>
          <value-list .readings=${[
            { label: 'Top of the main bow', value: `${top.toFixed(1)}°` },
            { label: 'Top of the outer bow', value: `${(bowRadius(violet, 2) - sun).toFixed(1)}°` },
            { label: 'Center of the circle', value: `−${sun.toFixed(0)}°` },
          ]}></value-list>
        </group-box>
        <group-box label="See it on the set">
          ${scenes.map(({ name, note }) => html`<tool-key icon="scene" label=${name} hint=${`${note}. Loads the scene with the sun at ${sceneSun}°`} @click=${() => visitScene(this, name, sceneSun)}></tool-key>`)}
        </group-box>
        <p class="formula">
          <math display="block"><mtext>top</mtext><mo>=</mo><mn>${primary.toFixed(1)}</mn><mo>°</mo><mo>−</mo><mi>s</mi></math>
          ${primary.toFixed(1)}° − ${sun}° = <b>${top.toFixed(1)}°</b> above the horizon.
        </p>`,
    })
  }
  private inDrop() {
    const { offset, color, bounces } = this
    const light = spectrum[color]!
    const best = bowOffset(light.index, bounces)
    const angle = returnAngle(offset, light.index, bounces)
    const down = ([x, y]: readonly [number, number]) => [x, y + size.margin] as const
    const { points } = ray({ offset, index: light.index, bounces })
    const tall = plateHeight(size)
    const xs = Array.from({ length: 50 }, (_, i) => i / 50)
    const low = bounces === 1 ? 0 : 40
    return this.bench({
      size,
      notes,
      callouts: [
        { id: 'in', name: 'Bends in', at: down(points[1]!), tag: [190, 16] },
        { id: 'back', name: bounces === 1 ? 'Bounces' : 'Bounces twice', at: down(points[2]!), tag: [560, 16] },
        { id: 'out', name: 'Bends out', at: down(points.at(-1)!), tag: [420, tall - 16] },
      ],
      now: {
        title: `${light.name[0]!.toUpperCase()}${light.name.slice(1)} light comes back at ${angle.toFixed(1)}°.`,
        text: Math.abs(offset - best) < 0.025 ? 'This is where the rays crowd together, so this is the angle at which you see the color.' : `Rays that enter ${best.toFixed(2)} of the way out leave side by side at ${bowRadius(light.index, bounces).toFixed(1)}° and make the bow.`,
      },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .paint=${(ink: Ink) => paintDrop(ink, { offset, index: light.index, color: light.color, bounces })}
        label=${`A ray of ${light.name} light bends into a drop, reflects ${bounces === 1 ? 'once' : 'twice'} inside and leaves at ${angle.toFixed(0)} degrees to the sun's rays.`}
      ></figure-canvas>`,
      overlay: html`<drag-handle
        slot="over" label="Where the light enters" .width=${size.width} .height=${tall} .at=${down([170, points[0]![1]])} .along=${[0, (bounces === 1 ? -1 : 1) * 142] as const}
        .min=${0} .max=${0.98} .step=${0.01} .value=${offset} text=${`${offset.toFixed(2)} of the radius`} hint="Drag the ray up or down the face of the drop"
        @adjust=${(e: CustomEvent<number>) => (this.offset = e.detail)}
      ></drag-handle>`,
      controls: html`${this.views}
        <group-box label="Light">
          <track-bar label="Entry point" .min=${0} .max=${0.98} .step=${0.01} .value=${offset} text=${`${offset.toFixed(2)} r`} hint="0 is the middle of the drop and 1 is its edge" @adjust=${(e: CustomEvent<number>) => (this.offset = e.detail)}></track-bar>
          <track-bar label="Color" .min=${0} .max=${5} .step=${1} .value=${color} text=${light.name} hint="Each color bends by its own amount"
            .ticks=${spectrum.map((_, at) => ({ at }))} @adjust=${(e: CustomEvent<number>) => (this.color = e.detail)}></track-bar>
          <tool-key toggle label="Crowding point" .pressed=${Math.abs(offset - best) < 0.006} hint="Moves the ray to where the bow comes from" @click=${() => (this.offset = Math.round(best * 100) / 100)}></tool-key>
        </group-box>
        <option-set label="Bounces inside" .value=${String(bounces)} .options=${[{ id: '1', label: 'One: the main bow' }, { id: '2', label: 'Two: the outer bow' }]}
          @choose=${(e: CustomEvent<string>) => { this.bounces = e.detail === '1' ? 1 : 2; this.offset = Math.round(bowOffset(light.index, this.bounces) * 100) / 100 }}></option-set>
        <p class="formula">
          <math display="block"><mi>θ</mi><mo>=</mo>${bounces === 1
            ? mathml`<mn>4</mn><mi>r</mi><mo>−</mo><mn>2</mn><mi>i</mi>`
            : mathml`<mn>180</mn><mo>°</mo><mo>+</mo><mn>2</mn><mi>i</mi><mo>−</mo><mn>6</mn><mi>r</mi>`}</math>
          i = ${(Math.asin(offset) * 180 / Math.PI).toFixed(1)}°, r = ${(Math.asin(offset / light.index) * 180 / Math.PI).toFixed(1)}°, θ = <b>${angle.toFixed(1)}°</b><br />
          Refractive index ${light.index.toFixed(4)}.
        </p>`,
      plot: html`<graph-plot
        label="Angle the light comes back at" x-name="Entry point, from middle to edge" .xs=${xs} .top=${bounces === 1 ? 50 : 180} .at=${Math.min(49, Math.round(offset * 50))}
        .traces=${[{ name: light.name, values: xs.map((x) => returnAngle(x, light.index, bounces)) }]}
        .xMarks=${[0, 0.2, 0.4, 0.6, 0.8].map((at) => ({ at, label: String(at) }))}
        .yMarks=${(bounces === 1 ? [0, 10, 20, 30, 42] : [0, 51, 90, 135, 180]).filter((at) => at >= low || !at).map((at) => ({ at, label: `${at}°` }))}
        .sayX=${(x: number) => `Entry ${x.toFixed(2)}`} .sayY=${(v: number) => `${v.toFixed(1)}°`}
        @probe=${(e: CustomEvent<number>) => (this.offset = xs[e.detail]!)}
      ></graph-plot>`,
    })
  }
}
customElements.define('bow-model', BowModel)
