import { html } from 'lit'
import { monthNames, rivers, share, yearMean } from '@waterfallsim/studio/encyclopedia/models/year'
import { BenchModel } from '@waterfallsim/studio/ui/reference/bench-model'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import { paintYear, size } from '@waterfallsim/studio/ui/encascada/pictures/year'
import '@waterfallsim/studio/ui/reference/column-chart'

const say = (flow: number) => flow.toLocaleString('en-US', { maximumFractionDigits: flow < 10 ? 2 : flow < 100 ? 1 : 0 })

/** Twelve months of a real river, and what the fall looks like in each. */
export class YearModel extends BenchModel {
  static override properties = { river: { state: true }, month: { state: true }, playing: { state: true } }
  declare private river: number
  declare private month: number
  declare private playing: boolean
  /** Seconds left in this month while the year runs. */
  private left = 0
  private readonly run = (seconds: number) => {
    this.left -= seconds
    if (this.left > 0) return
    this.left = 1.4
    this.month = (this.month + 1) % 12
  }

  constructor() {
    super()
    this.river = 1
    this.month = 4
    this.playing = false
  }
  protected override render() {
    const { month } = this
    const river = rivers[this.river]!
    const flow = river.months[month]!
    const mean = yearMean(river)
    const part = share(river, month) / 100
    const [most, least] = [Math.max(...river.months), Math.min(...river.months)]
    return this.bench({
      size,
      callouts: [],
      notes: {},
      now: { title: `${river.name} in ${monthNames[month]}: ${say(flow)} m³/s, ${(part * 100).toFixed(0)}% of its mean.`, text: river.why },
      picture: html`<figure-canvas
        .width=${size.width} .height=${size.height} .running=${this.running} .advance=${this.playing ? this.run : undefined}
        .paint=${(ink: Ink, seconds: number) => paintYear(ink, { share: part, month }, seconds)}
        label=${`A waterfall in ${monthNames[month]} carrying ${(part * 100).toFixed(0)} percent of the mean flow of the ${river.name}.`}
      ></figure-canvas>`,
      strip: html`<play-strip
        label="Month" .text=${monthNames[month]!} hint="Moves through the year" run-hint="Runs through the months"
        .playing=${this.playing} .min=${0} .max=${11} .step=${1} .jump=${1} .value=${month}
        .ticks=${monthNames.map((name, at) => ({ at, label: name[0]! }))}
        @adjust=${(e: CustomEvent<number>) => { this.playing = false; this.month = e.detail }}
        @play=${(e: CustomEvent<boolean>) => { this.left = 1.4; this.playing = e.detail }}
      ></play-strip>
      <column-chart
        label=${`Mean flow of the ${river.name}, ${river.years}`} y-name="Cubic meters a second" .chosen=${month} .rule=${mean} rule-name=${`Mean of the year, ${say(mean)} m³/s`}
        .columns=${river.months.map((value, i) => ({ name: monthNames[i]!, short: monthNames[i]!.slice(0, 3), value, text: `${say(value)} m³/s` }))}
        @choose=${(e: CustomEvent<number>) => { this.playing = false; this.month = e.detail }}
      ></column-chart>`,
      controls: html`<option-set
          label="River" .value=${river.id} .options=${rivers.map(({ id, name, gauge }) => ({ id, label: name, hint: `Gauged at ${gauge}` }))}
          @choose=${(e: CustomEvent<string>) => (this.river = rivers.findIndex(({ id }) => id === e.detail))}
        ></option-set>
        <group-box label="This river's year">
          <value-list .readings=${[
            { label: 'Mean', value: `${say(mean)} m³/s` },
            { label: `Fullest, ${monthNames[river.months.indexOf(most)]}`, value: `${say(most)} m³/s` },
            { label: `Lowest, ${monthNames[river.months.indexOf(least)]}`, value: `${say(least)} m³/s` },
            { label: 'Fullest ÷ lowest', value: `${(most / least).toFixed(most / least < 3 ? 2 : 0)} times` },
          ]}></value-list>
        </group-box>
        <p class="formula">Gauged at ${river.gauge}, ${river.years}. The picture is the same imaginary fall for all three rivers. Only its water follows the gauge.</p>`,
    })
  }
}
customElements.define('year-model', YearModel)
