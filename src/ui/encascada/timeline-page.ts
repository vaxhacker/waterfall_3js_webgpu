import { html, nothing } from 'lit'
import { entryOf } from '@waterfallsim/studio/encyclopedia'
import { earth, written, type Dated } from '@waterfallsim/studio/encyclopedia/timeline'
import { emit } from '@waterfallsim/studio/ui/events'
import type { DateMark, Moment } from '@waterfallsim/studio/ui/reference/time-strip'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/timeline-page.css'
import { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import { eras, type Era } from '@waterfallsim/studio/ui/encascada/stops'
import '@waterfallsim/studio/ui/encascada/entry-card'
import '@waterfallsim/studio/ui/reference/option-set'
import '@waterfallsim/studio/ui/reference/time-strip'

// Little was written about falls before 1740, so those years are drawn
// closer together. The ruler for rock widens all the way to the present.
const turn = 1740
const since = (year: number) => year < turn ? (0.12 * (year - 1530)) / (turn - 1530) : 0.12 + (0.88 * (year - turn)) / (2030 - turn)
const before = (ago: number) => 1 - Math.log(ago / 1500) / Math.log(3e9 / 1500)
const rulers: Record<Era, { events: readonly Dated[]; place: (at: number) => number; marks: readonly DateMark[]; note: string }> = {
  written: {
    events: written, place: since, note: 'Years before 1740 are drawn closer together, and crowded years farther apart.',
    marks: [1550, 1600, 1650, 1700, 1750, 1800, 1850, 1875, 1900, 1925, 1950, 1975, 2000, 2025].map((year) => ({ at: since(year), label: String(year) })),
  },
  earth: {
    events: earth, place: before, note: 'The ruler widens toward the present.',
    marks: ([[1e9, '1 billion'], [1e8, '100 million'], [1e7, '10 million'], [1e6, '1 million'], [1e5, '100,000'], [1e4, '10,000'], [2e3, '2,000']] as const).map(([ago, label]) => ({ at: before(ago), label })),
  },
}
const key = ({ entry, at }: Dated) => `${entry}-${at}`

/** Dated events on a ruler. Each belongs to the article that tells it. */
export class TimelinePage extends BookPage {
  static override styles = [focus, scroll, styles]
  protected override render() {
    const { era = 'written' } = this.stop
    const { events, place, marks, note } = rulers[era]
    const chosen = events.find((event) => key(event) === this.stop.chosen) ?? events[0]
    if (!chosen) return nothing
    const moments: Moment[] = events.map((event) => ({ id: key(event), at: place(event.at), when: event.when, title: event.title }))
    return html`<page-frame heading="Timeline">
      <div class="page">
        <option-set
          row label="Show" .value=${era} .options=${Object.entries(eras).map(([id, { label, hint }]) => ({ id, label, hint }))}
          @choose=${(e: CustomEvent<Era>) => this.amend({ era: e.detail, chosen: '' })}
        ></option-set>
        <time-strip
          label=${era === 'written' ? 'Events since 1500' : 'Events in rock and ice'} .moments=${moments} .marks=${marks} .chosen=${key(chosen)}
          @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })}
          @open=${(e: CustomEvent<string>) => {
            const event = events.find((item) => key(item) === e.detail)
            if (event) emit(this, 'visit', event.entry)
          }}
        ></time-strip>
        <div class="card">
          <h3><span>${chosen.when}</span> ${chosen.title}</h3>
          <entry-card wide .entry=${entryOf(chosen.entry)}></entry-card>
          <small>${note}</small>
        </div>
      </div>
    </page-frame>`
  }
}
customElements.define('timeline-page', TimelinePage)
