import { html } from 'lit'
import { diagrams, subjects, type Diagram, type Subject } from '../../encyclopedia/entry'
import { entries, entryOf, falls } from '../../encyclopedia/index'
import { sceneIndex } from '../../sim/tours'
import type { Preview } from '../browser'
import { emit } from '../events'
import type { Ink } from '../reference/brush'
import { hotWords } from '../reference/linked-text'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/home-page.css'
import { BookPage } from './book-page'
import { LiveScene } from './live-scene'
import { diagramPictures, subjectPictures } from './pictures/keys'
import { broadFall } from './pictures/montage'
import type { Stop } from './stops'
import '../reference/figure-canvas'
import '../reference/media-box'
import '../reference/picture-key'
import '../reference/tool-key'

const features = ['victoria', 'gullfoss', 'kaieteur', 'havasu', 'angel'].flatMap((id) => entryOf(id) ?? [])
const starts: readonly (readonly [id: string, words: string])[] = [
  ['kinds', 'What counts as a waterfall'],
  ['falling', 'How fast the water lands'],
  ['great-floods', 'Falls cut in a few days'],
  ['treaty', 'A river shared by treaty'],
  ['swifts', 'Birds that nest behind the water'],
  ['on-the-set', 'What the simulator can and cannot show'],
]
const shownDiagrams: readonly Diagram[] = ['retreat', 'bow', 'columns', 'pool']

/** The first page: subjects, a picture, and places to start. */
export class HomePage extends BookPage {
  static override styles = [focus, scroll, styles]
  static override properties = { ...super.properties, renderer: { attribute: false }, preview: { type: Boolean }, feature: { state: true }, playing: { state: true } }
  declare renderer?: Preview | undefined
  /** A picture of the page for the Apps menu. It draws no scene. */
  declare preview: boolean
  declare private feature: number
  declare private playing: boolean

  constructor() {
    super()
    this.preview = this.playing = false
    this.feature = 0
  }
  private go(stop: Stop) {
    emit(this, 'go', stop)
  }
  private readonly follow = (id: string) => emit(this, 'visit', id)
  protected override render() {
    const entry = features[this.feature]!
    const scene = sceneIndex(entry.scenes![0]!)
    const count = (subject: Subject) => entries.filter((item) => item.subject === subject).length
    return html`<page-frame paper icon="home" kicker="Encascada" heading="An encyclopedia of waterfalls">
      <div class="page">
        <div class="first">
          <media-box
            .label=${`${entry.title}.`} .caption=${entry.summary} .index=${this.feature} .count=${features.length}
            ?plays=${!!this.renderer && LiveScene.canPlay(scene)} ?playing=${this.playing}
            @play=${(e: CustomEvent<boolean>) => (this.playing = e.detail)}
            @page=${(e: CustomEvent<number>) => Object.assign(this, { feature: e.detail, playing: false })}
          >
            ${this.preview
              ? html`<figure-canvas class="picture" .width=${320} .height=${180} .paint=${(c: Ink) => broadFall(c, 320, 180)}></figure-canvas>`
              : html`<live-scene .index=${scene} .renderer=${this.renderer} .playing=${this.playing}></live-scene>`}
            <tool-key slot="keys" icon="page" label="Open article" hint=${`Opens ${entry.title}`} @click=${() => this.follow(entry.id)}></tool-key>
          </media-box>
          <section>
            <h3>Start here</h3>
            <ul>${starts.map(([id, words]) => html`<li>${hotWords(words, id, this.follow, `Opens ${entryOf(id)?.title ?? words}`)}</li>`)}</ul>
          </section>
        </div>
        <div class="rest">
          <p>${falls.length} waterfalls, and ${entries.length - falls.length} articles on the water, rock, wildlife and people that go with them. Each article lists its sources. ${Object.keys(diagrams).length} working diagrams show the physics, and ${falls.filter(({ scenes }) => scenes?.length).length} of the falls have a scene in the simulator.</p>
          <h3>Subjects</h3>
          <div class="keys">${(Object.keys(subjects) as Subject[]).map((id) => html`<picture-key
            .label=${subjects[id].title} .note=${`${subjects[id].note}. ${count(id)} articles.`} hint=${`Lists the articles in ${subjects[id].title}`} .paint=${subjectPictures[id]}
            @click=${() => this.go({ screen: 'contents', subject: id })}
          ></picture-key>`)}</div>
          <h3>Working diagrams</h3>
          <div class="keys four">${shownDiagrams.map((id) => html`<picture-key
            tall .label=${diagrams[id]} hint=${`Opens the diagram: ${diagrams[id]}`} .paint=${diagramPictures[id]} @click=${() => this.follow(`diagram:${id}`)}
          ></picture-key>`)}</div>
          <tool-key icon="diagrams" label="All working diagrams" hint="Shows every diagram" @click=${() => this.go({ screen: 'diagrams' })}></tool-key>
        </div>
      </div>
    </page-frame>`
  }
}
customElements.define('home-page', HomePage)
