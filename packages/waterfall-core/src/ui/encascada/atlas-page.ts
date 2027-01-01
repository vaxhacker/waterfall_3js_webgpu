import { html } from 'lit'
import { regions, type Region } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf, falls } from '@waterfallsim/studio/encyclopedia'
import { coasts } from '@waterfallsim/studio/encyclopedia/land'
import { emit } from '@waterfallsim/studio/ui/events'
import { wholeWorld, type MapView, type MapWord, type WorldMap } from '@waterfallsim/studio/ui/reference/world-map'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/atlas-page.css'
import { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import '@waterfallsim/studio/ui/encascada/entry-card'
import '@waterfallsim/studio/ui/reference/choice-box'
import '@waterfallsim/studio/ui/reference/find-list'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/world-map'

const views: Record<Region, MapView> = {
  'north-america': { at: [46, -100], zoom: 2.7 },
  'south-america': { at: [-8, -62], zoom: 2.6 },
  europe: { at: [58, 4], zoom: 5 },
  africa: { at: [2, 20], zoom: 2.3 },
  asia: { at: [25, 95], zoom: 3 },
  oceania: { at: [-24, 160], zoom: 2.6 },
  antarctica: { at: [-74, 90], zoom: 1.8 },
  sea: { at: [64, -24], zoom: 3.4 },
}
export const continents: readonly MapWord[] = [
  { text: 'NORTH AMERICA', at: [46, -101] }, { text: 'SOUTH AMERICA', at: [-13, -57] }, { text: 'EUROPE', at: [51, 24] }, { text: 'AFRICA', at: [18, 14] },
  { text: 'ASIA', at: [50, 92] }, { text: 'AUSTRALIA', at: [-25, 134] }, { text: 'ANTARCTICA', at: [-81, 60] },
]
const places = [{ id: '', label: 'Whole world' }, ...Object.entries(regions).map(([id, label]) => ({ id, label }))]

/** The falls on a map of the world, and the same falls in a list. */
export class AtlasPage extends BookPage {
  static override styles = [focus, scroll, styles]
  private get map() { return this.renderRoot.querySelector<WorldMap>('world-map')! }
  protected override render() {
    const { region = '', chosen = '' } = this.stop
    const here = falls.filter((fall) => !region || fall.region === region)
    const pins = here.map(({ id, title, at }) => ({ id, name: title, at }))
    return html`<page-frame heading="Atlas">
      <div class="page">
        <div class="map">
          <world-map
            label=${`Map with ${pins.length} ${pins.length === 1 ? 'waterfall' : 'waterfalls'}. The list beside it holds the same falls`} .land=${coasts} .pins=${pins} .words=${continents} .chosen=${chosen} .view=${region ? views[region] : wholeWorld}
            @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })} @open=${(e: CustomEvent<string>) => emit(this, 'visit', e.detail)}
          ></world-map>
          <div class="keys">
            <choice-box label="Show" .options=${places} .value=${region} hint="Goes to one part of the world" @choose=${(e: CustomEvent<Region | ''>) => this.amend({ region: e.detail, chosen: '' })}></choice-box>
            <tool-key label="Closer" hint="Brings the map closer" @click=${() => this.map.closer(1.5)}></tool-key>
            <tool-key label="Farther" hint="Shows more of the world" @click=${() => this.map.closer(1 / 1.5)}></tool-key>
            <small>Coastlines: Natural Earth. Robinson projection.</small>
          </div>
        </div>
        <div class="list">
          <find-list
            label="Falls on the map" .items=${here.map(({ id, title, place }) => ({ id, title, note: place }))} .chosen=${chosen}
            @choose=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })} @open=${(e: CustomEvent<string>) => emit(this, 'visit', e.detail)}
          ></find-list>
          <entry-card .entry=${entryOf(chosen)} empty="Pick a fall on the map or in the list."></entry-card>
        </div>
      </div>
    </page-frame>`
  }
}
customElements.define('atlas-page', AtlasPage)
