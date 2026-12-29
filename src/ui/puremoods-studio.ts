import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues } from 'lit'
import { mood, moodOf, moods } from '@waterfallsim/studio/scene/mood-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/mood-dial'
import { sleeve } from '@waterfallsim/studio/ui/mood-art'
import styles from './styles/puremoods.css'

const stops = ['Off', ...moods.map(({ name }) => name)]

export class PuremoodsStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false } }
  declare live?: Settings

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live')
    if (changes.size === 1 && previous && this.live) return moodOf(previous) !== moodOf(this.live)
    return super.shouldUpdate(changes)
  }

  private readonly choose = ({ detail }: CustomEvent<number>) => this.tune({ audioMood: detail })

  protected override render() {
    const { own } = this, live = this.live ?? own
    return html`<article aria-label=${appTitles.puremoods} data-mood=${moodOf(live)?.name ?? 'Off'}>
      <header><maker-mark></maker-mark>${this.routing('audioMood')}</header>
      <div class="cover">
        ${sleeve}
        <mood-dial .scene=${this.sliderVisit} .stops=${stops} .value=${Math.round(own.audioMood)} .live=${Math.round(live.audioMood)} label="Mood" setting="audioMood"
          .tip=${mood.advice.audioMood} @choose=${this.choose}></mood-dial>
      </div>
    </article>`
  }
}
customElements.define('puremoods-studio', PuremoodsStudio)
