import { html } from 'lit'
import { high, low, middle, regions, sayFigure, type Region } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf, falls } from '@waterfallsim/studio/encyclopedia'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Bar } from '@waterfallsim/studio/ui/reference/scale-bars'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/scale-page.css'
import { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import { paintBlock, paintCliff, paintGorge } from '@waterfallsim/studio/ui/encascada/pictures/lineup'
import { measures, type Measure } from '@waterfallsim/studio/ui/encascada/stops'
import '@waterfallsim/studio/ui/encascada/entry-card'
import '@waterfallsim/studio/ui/reference/choice-box'
import '@waterfallsim/studio/ui/reference/option-set'
import '@waterfallsim/studio/ui/reference/scale-bars'
import '@waterfallsim/studio/ui/reference/track-bar'

const places = [{ id: '', label: 'Whole world' }, ...Object.entries(regions).map(([id, label]) => ({ id, label }))]
/** Where the chart stands when it opens. */
const start: Record<Measure, number> = { height: 1000, width: 3000, flow: 3000 }

/** Falls with one measure, greatest first. */
function barsOf(measure: Measure, region: Region | ''): Bar[] {
  const { unit } = measures[measure]
  const known = falls.flatMap(({ id, title, region: place, [measure]: value }) =>
    value === undefined || (region && place !== region) ? [] : [{ id, title, value }])
  return known.sort((a, b) => middle(b.value) - middle(a.value)).map(({ id, title, value }) => ({
    id, name: title, low: low(value), high: high(value), text: sayFigure(value, unit),
  }))
}
/** The slider runs in equal steps of proportion, from 10 to the greatest. */
const steps = 100
const topAt = (step: number, most: number) => Number((10 * (most / 10) ** (step / steps)).toPrecision(2))
const stepOf = (top: number, most: number) => Math.round((steps * Math.log(top / 10)) / Math.log(most / 10))
/** Values to print under the slider. The greatest one comes after these. */
const marks: Record<Measure, readonly number[]> = { height: [10, 100, 1000], width: [10, 100, 1000], flow: [10, 1000, 100_000] }

/** The falls side by side at one scale. */
export class ScalePage extends BookPage {
  static override styles = [focus, scroll, styles]
  static override properties = { ...super.properties, moving: { type: Boolean } }
  declare moving: boolean

  constructor() {
    super()
    this.moving = false
  }
  protected override render() {
    const { measure = 'height', region = '' } = this.stop
    const { unit, label } = measures[measure]
    const all = barsOf(measure, '')
    const bars = region ? barsOf(measure, region) : all
    const chosen = bars.find(bar => bar.id === this.stop.chosen)?.id ?? ''
    const most = Math.max(20, ...all.map((bar) => bar.high))
    const top = this.stop.top ?? start[measure]
    const tall = measure === 'height'
    return html`<page-frame heading="To scale">
      <div class="page">
        <div class="keys">
          <option-set
            row label="Compare" .value=${measure} .options=${Object.entries(measures).map(([id, item]) => ({ id, label: item.label, hint: item.hint }))}
            @choose=${(e: CustomEvent<Measure>) => this.amend({ measure: e.detail, top: start[e.detail] })}
          ></option-set>
          <choice-box label="Place" .options=${places} .value=${region} hint="Keeps the falls of one part of the world" @choose=${(e: CustomEvent<Region | ''>) => this.amend({ region: e.detail, chosen: '' })}></choice-box>
          ${bars.length ? html`<track-bar
            label="Top of the chart" .min=${0} .max=${steps} .step=${1} .value=${stepOf(top, most)} text=${`${top.toLocaleString('en-US')} ${unit}`}
            .ticks=${[...marks[measure], topAt(steps, most)].map((value) => ({ at: stepOf(value, most), label: value.toLocaleString('en-US') }))} hint="Stretches the chart to compare small falls, or shrinks it to fit great ones"
            @adjust=${(e: CustomEvent<number>) => this.amend({ top: topAt(e.detail, most) })}
          ></track-bar>` : ''}
        </div>
        ${bars.length ? html`<scale-bars
          .label=${`${label} of falls, greatest first`} .bars=${bars} .chosen=${chosen} .top=${top} .unit=${unit} .running=${tall && this.moving}
          .paint=${tall ? paintCliff : paintBlock} .ground=${tall ? paintGorge : undefined}
          @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })} @open=${(e: CustomEvent<string>) => emit(this, 'visit', e.detail)}
        ></scale-bars>
        <div class="card">
          <entry-card wide .entry=${entryOf(chosen)} .empty=${tall
            ? 'Pick a fall. The water comes down each cliff in the time it would take with no air in the way. Pale rock at the top marks what sources disagree about.'
            : 'Pick a fall. A paler part marks what sources disagree about, or a range over the year.'}></entry-card>
        </div>` : html`<p class="empty" role="status">${region && regions[region]} · No ${label.toLowerCase()} measurements available.</p>`}
      </div>
    </page-frame>`
  }
}
customElements.define('scale-page', ScalePage)
