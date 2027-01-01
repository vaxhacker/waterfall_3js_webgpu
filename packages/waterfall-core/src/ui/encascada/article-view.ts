import { html, LitElement, type PropertyValues } from 'lit'
import { diagrams, hasHeight, isFall, type Diagram, type Entry, type Fall, type FallWithHeight } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf, titleOf } from '@waterfallsim/studio/encyclopedia'
import { coasts } from '@waterfallsim/studio/encyclopedia/land'
import { sceneIndex } from '@waterfallsim/studio/scene/tours'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { ToolKey } from '@waterfallsim/studio/ui/reference/tool-key'
import type { ArticlePage } from '@waterfallsim/studio/ui/encascada/article-page'
import { continents } from '@waterfallsim/studio/ui/encascada/atlas-page'
import { benches } from '@waterfallsim/studio/ui/encascada/benches'
import { LiveScene } from '@waterfallsim/studio/ui/encascada/live-scene'
import { diagramPictures } from '@waterfallsim/studio/ui/encascada/pictures/keys'
import { neighbors, paintBeside } from '@waterfallsim/studio/ui/encascada/pictures/lineup'
import type { Stop } from '@waterfallsim/studio/ui/encascada/stops'
import styles from '../styles/article-view.css'
import '@waterfallsim/studio/ui/encascada/article-page'
import '@waterfallsim/studio/ui/reference/figure-canvas'
import '@waterfallsim/studio/ui/reference/media-box'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/world-map'

type Picture =
  | { kind: 'scene'; name: string }
  | { kind: 'diagram'; id: Diagram }
  | { kind: 'place'; fall: Fall }
  | { kind: 'height'; fall: FallWithHeight }
const frame = { width: 320, height: 180 } as const

function picturesOf(entry: Entry): Picture[] {
  const pictures: Picture[] = (entry.scenes ?? []).map((name) => ({ kind: 'scene', name }))
  if (!isFall(entry)) return pictures
  if (entry.diagram) pictures.push({ kind: 'diagram', id: entry.diagram })
  pictures.push({ kind: 'place', fall: entry })
  if (hasHeight(entry)) pictures.push({ kind: 'height', fall: entry })
  return pictures
}

/** An article with its pictures. A scene is shown first and loaded only by
 * its own key. */
export class ArticleView extends LitElement {
  static override styles = styles
  static override properties = { stop: { attribute: false }, renderer: { attribute: false }, moving: { type: Boolean }, shown: { state: true }, playing: { state: true }, pictures: { state: true } }
  declare stop: Stop
  declare renderer?: Preview | undefined
  declare moving: boolean
  declare private shown: number
  declare private playing: boolean
  declare private pictures: readonly Picture[]

  constructor() {
    super()
    this.moving = true
    this.playing = false
    this.shown = 0
    this.pictures = []
  }
  private get page() { return this.renderRoot.querySelector<ArticlePage>('article-page') }
  override focus() {
    this.page?.focus()
  }
  get place() { return this.page?.place ?? 0 }
  set place(value) {
    if (this.page) this.page.place = value
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('stop') || changed.get('stop')?.id === this.stop.id) return
    const entry = entryOf(this.stop.id ?? '')
    this.pictures = entry ? picturesOf(entry) : []
    this.shown = 0
    this.playing = false
  }
  /** A link to a scene turns the picture box to it. Loading stays a choice. */
  private readonly visit = (event: CustomEvent<string>) => {
    if (!event.detail.startsWith('scene:') || !(event.target instanceof HTMLElement && event.target.localName === 'article-page')) return
    event.stopPropagation()
    const name = event.detail.slice(6)
    let at = this.pictures.findIndex((picture) => picture.kind === 'scene' && picture.name === name)
    if (at < 0) {
      at = this.pictures.length
      this.pictures = [...this.pictures, { kind: 'scene', name }]
    }
    this.shown = at
    this.playing = false
    void this.offer()
  }
  /** Bring the picture into view with its key ready to press. */
  private async offer() {
    await this.updateComplete
    this.renderRoot.querySelector('media-box')?.scrollIntoView({ block: 'nearest' })
    const load = this.renderRoot.querySelector<ToolKey>('tool-key[slot="keys"]')
    await load?.updateComplete
    load?.focus({ preventScroll: true })
  }
  private open(target: string) {
    emit(this, 'visit', target)
  }
  private show(picture: Picture, entry: Entry) {
    if (picture.kind === 'scene') {
      const index = sceneIndex(picture.name)
      return {
        label: `${picture.name}.`,
        caption: isFall(entry) ? 'The scene in the simulator, an interpretation of the real place at a drop of 6.48 m.' : 'A scene in the simulator.',
        plays: !!this.renderer && LiveScene.canPlay(index),
        art: html`<live-scene .index=${index} .renderer=${this.renderer} .playing=${this.playing}></live-scene>`,
        key: html`<tool-key slot="keys" icon="scene" label="Load scene" hint=${`Loads ${picture.name} in the simulator, in place of the scene you have now`} @click=${() => this.open(`scene:${picture.name}`)}></tool-key>`,
      }
    }
    if (picture.kind === 'diagram') {
      const { id } = picture
      return {
        label: `${diagrams[id]}.`, caption: 'A working diagram.', plays: false,
        art: html`<figure-canvas .width=${frame.width} .height=${frame.height} label=${`A still from the diagram: ${diagrams[id]}`} .paint=${(c: Ink) => still(c, id)}></figure-canvas>`,
        key: html`<tool-key slot="keys" icon="diagrams" label="Open diagram" hint=${`Opens the working diagram: ${diagrams[id]}`} @click=${() => this.open(`diagram:${id}`)}></tool-key>`,
      }
    }
    const { kind, fall } = picture
    if (kind === 'place') return {
      label: 'Where it is.', caption: `${fall.place}.`, plays: false,
      art: html`<world-map fixed label=${`Map with ${fall.title} marked, in ${fall.place}`} .land=${coasts} .words=${continents} .pins=${[{ id: fall.id, name: fall.title, at: fall.at }]} .chosen=${fall.id} .view=${{ at: fall.at, zoom: 2.4 }}></world-map>`,
      key: html`<tool-key slot="keys" icon="atlas" label="Open atlas" hint="Opens the map of the world at this fall" @click=${() => emit(this, 'go', { screen: 'atlas', chosen: fall.id, region: fall.region } satisfies Stop)}></tool-key>`,
    }
    const others = neighbors(fall)
    return {
      label: 'How high it is.', caption: `Beside ${others.map(({ title }) => title).join(', ')}, at one scale.`, plays: false,
      art: html`<figure-canvas .width=${frame.width} .height=${frame.height} label=${`${fall.title} drawn to scale beside ${others.map(({ title }) => title).join(', ')}`} .paint=${(c: Ink) => paintBeside(c, frame, [fall, ...others], fall.id)}></figure-canvas>`,
      key: html`<tool-key slot="keys" icon="scale" label="Compare more" hint="Opens the chart of every fall at one scale" @click=${() => emit(this, 'go', { screen: 'scale', measure: 'height', chosen: fall.id } satisfies Stop)}></tool-key>`,
    }
  }
  protected override render() {
    const entry = entryOf(this.stop?.id ?? '')
    if (!entry) return html``
    const picture = this.pictures[this.shown]
    const media = picture && this.show(picture, entry)
    const bench = !isFall(entry) && entry.diagram
    return html`<article-page .entry=${entry} .titleOf=${titleOf} .diagram=${bench ? diagrams[bench] : ''} @visit=${this.visit}>
      ${bench ? html`<div slot="bench">${benches[bench](this.moving)}</div>` : ''}
      ${media ? html`<media-box
        slot="media" .label=${media.label} .caption=${media.caption} ?plays=${media.plays} ?playing=${this.playing} .index=${this.shown} .count=${this.pictures.length}
        @page=${(e: CustomEvent<number>) => Object.assign(this, { shown: e.detail, playing: false })} @play=${(e: CustomEvent<boolean>) => (this.playing = e.detail)}
      >${media.art}${media.key}</media-box>` : ''}
    </article-page>`
  }
}
customElements.define('article-view', ArticleView)

function still(c: Ink, id: Diagram) {
  c.save()
  c.beginPath()
  c.rect(0, 0, frame.width, frame.height)
  c.clip()
  diagramPictures[id](c, frame.width, frame.height)
  c.restore()
}
