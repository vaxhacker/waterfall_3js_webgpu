import { html } from 'lit'
import { high, low, middle, regions, sayFigure, type Fall, type Region } from '../../encyclopedia/entry'
import { entryOf, falls } from '../../encyclopedia/index'
import { emit } from '../events'
import type { Bar } from '../reference/scale-bars'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/scale-page.css'
import { BookPage } from './book-page'
import { paintBlock, paintCliff, paintGorge } from './pictures/lineup'
import { measures, type Measure } from './stops'
import './entry-card'
import '../reference/choice-box'
import '../reference/option-set'
import '../reference/scale-bars'
import '../reference/track-bar'

const places = [{ id: '', label: 'Whole world' }, ...Object.entries(regions).map(([id, label]) => ({ id, label }))]
/** Where the chart stands when it opens. */
const start: Record<Measure, number> = { height: 1000, width: 3000, flow: 3000 }
const stage: Bar = { id: 'on-the-set', name: 'In the simulator', low: 6.48, high: 6.48, text: '6.48 m' }

/** Falls with one measure, greatest first. The simulator's own drop stands
 * at the end of the heights. */
export function barsOf(measure: Measure, region: Region | ''): Bar[] {
  const { unit } = measures[measure]
  const known = falls.filter((fall): fall is Fall & Required<Pick<Fall, Measure>> => fall[measure] !== undefined && (!region || fall.region === region))
  const bars = known.sort((a, b) => middle(b[measure]) - middle(a[measure])).map((fall) => ({
    id: fall.id, name: fall.title, low: low(fall[measure]), high: high(fall[measure]), text: sayFigure(fall[measure], unit),
  }))
  return measure === 'height' ? [...bars, stage] : bars
}
/** The slider runs in equal steps of proportion, from 10 to the greatest. */
const steps = 100
const topAt = (step: number, most: number) => Number((10 * (most / 10) ** (step / steps)).toPrecision(2))
const stepOf = (top: number, most: number) => Math.round((steps * Math.log(top / 10)) / Math.log(most / 10))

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
    const { measure = 'height', region = '', chosen = '' } = this.stop
    const { unit, label } = measures[measure]
    const bars = barsOf(measure, region)
    const most = Math.max(20, ...barsOf(measure, '').map((bar) => bar.high))
    const top = this.stop.top ?? start[measure]
    const tall = measure === 'height'
    return html`<page-frame icon="scale" kicker="Falls side by side" heading="To scale">
      <div class="page">
        <div class="keys">
          <option-set
            row label="Compare" .value=${measure} .options=${Object.entries(measures).map(([id, item]) => ({ id, label: item.label, hint: item.hint }))}
            @choose=${(e: CustomEvent<Measure>) => this.amend({ measure: e.detail, top: start[e.detail] })}
          ></option-set>
          <choice-box label="Place" .options=${places} .value=${region} hint="Keeps the falls of one part of the world" @choose=${(e: CustomEvent<Region | ''>) => this.amend({ region: e.detail, chosen: '' })}></choice-box>
          <track-bar
            label="Top of the chart" .min=${0} .max=${steps} .step=${1} .value=${stepOf(top, most)} text=${`${top.toLocaleString('en-US')} ${unit}`} hint="Stretches the chart to compare small falls, or shrinks it to fit great ones"
            @adjust=${(e: CustomEvent<number>) => this.amend({ top: topAt(e.detail, most) })}
          ></track-bar>
        </div>
        <scale-bars
          .label=${`${label} of falls, greatest first`} .bars=${bars} .chosen=${chosen} .top=${top} .unit=${unit} .running=${tall && this.moving}
          .paint=${tall ? paintCliff : paintBlock} .ground=${tall ? paintGorge : undefined}
          @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })} @open=${(e: CustomEvent<string>) => emit(this, 'visit', e.detail)}
        ></scale-bars>
        <div class="card">
          <entry-card wide .entry=${entryOf(chosen)} .empty=${tall
            ? 'Pick a fall. The water comes down each cliff in the time it would take with no air in the way. Pale rock at the top marks what sources disagree about.'
            : 'Pick a fall. A paler part marks what sources disagree about, or a range over the year.'}></entry-card>
        </div>
      </div>
    </page-frame>`
  }
}
customElements.define('scale-page', ScalePage)
