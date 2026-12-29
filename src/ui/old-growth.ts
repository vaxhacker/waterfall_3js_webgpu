import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { choices } from '@waterfallsim/studio/ui/catalog'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks, type TreeGroup } from '@waterfallsim/studio/ui/old-growth-settings'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import type { RedwoodLook } from '@waterfallsim/studio/ui/redwood-drawing'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/far-trees'
import '@waterfallsim/studio/ui/foot-drawing'
import { previewPicture } from '@waterfallsim/studio/ui/preview-picture'
import grove from './samples/far.inline.webp'
import trunk from './samples/foot.inline.webp'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/redwood-glass'
import '@waterfallsim/studio/ui/tall-type'
import '@waterfallsim/studio/ui/tree-scale'
import styles from './styles/old-growth.css'

type TreeChoice = 'redwoodKind' | 'redwoodPlace' | 'redwoodLog'
const names = (key: TreeChoice): readonly FaceChoice[] => choices[key][1].map(id => ({ id, label: id }))
const picks: Readonly<Record<TreeChoice, readonly FaceChoice[]>> = {
  redwoodKind: names('redwoodKind'), redwoodPlace: names('redwoodPlace'), redwoodLog: names('redwoodLog'),
}
const previewGrove = previewPicture('oldgrowth', 'grove', grove)
const previewTrunk = previewPicture('oldgrowth', 'trunk', trunk)
const looks: readonly FaceChoice[] = Object.keys(treeLooks).map(id => ({ id, label: id }))
const feet = (metres: number) => Math.round(metres * 3.28084)

/** The window for giant redwoods: an example of one, its foot up close and
 * the whole tree to scale, whose top sets the height. It never shows the scene. */
export class OldGrowthStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    preview: { type: Boolean }, live: { attribute: false }, watchVideo: { attribute: false }, visible: { state: true }, growing: { state: true }, fallback: { state: true }, chosen: { state: true },
  }
  declare preview?: boolean
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Metres of the trunk in the picture of its foot, once there is one. */
  declare private visible: number | undefined
  declare private growing?: boolean
  declare private fallback?: boolean
  /** The look applied last. */
  declare private chosen: string | undefined

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return oldGrowthKeys.some(key => previous[key] !== live[key])
  }

  /** A scene without trees has no look, and another one that comes later is not this one edited. */
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') && !planted(this.settings)) {
      this.chosen = undefined
      this.growing = false
    }
  }
  private slide(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, idle: oldGrowthIdle(key, this.settings), inPlace: true })
  }
  private pick(key: TreeChoice, name: string) {
    return html`<div class="pick"><span>${name}</span>${this.pin(key, name)}
      <face-picker setting=${key} .label=${name} .hint=${advice[key]} .value=${this.settings[key]} .options=${picks[key]}
        @choose=${(event: CustomEvent<string>) => this.tune({ [key]: event.detail })}></face-picker></div>`
  }
  private group(name: TreeGroup, more: unknown = nothing) {
    return html`<section aria-label=${name} data-group=${name}><h3>${name}</h3><div>
      ${Object.entries(treeGroups[name]).map(([key, label]) => this.slide(key as Parameter, label))}${more}</div></section>`
  }
  private apply(name: string) {
    this.chosen = name
    this.tune(plantTrees(this.settings, treeLooks[name]))
  }
  /** The button goes away, so the height takes over its focus. */
  private async plant() {
    this.growing = !!this.watchVideo
    this.tune(plantTrees(this.settings))
    await this.updateComplete
    this.renderRoot.querySelector('.height flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, height = (this.live ?? s).redwoodHeight, grown = planted(s)
    const look: RedwoodLook = {
      kind: s.redwoodKind, height: s.redwoodHeight, girth: s.redwoodGirth, limbs: s.redwoodLimbs / 100, crown: s.redwoodCrown,
      lean: s.redwoodLean, flare: s.redwoodFlare, hollow: s.redwoodHollow, bark: s.redwoodBark, color: s.redwoodColor, moss: s.redwoodMoss,
    }
    const wait = !this.preview && this.watchVideo && (grown && this.growing ? 'Growing redwoods…' : !this.visible && !this.fallback ? 'Rendering tree…' : '')
    const matching = looks.find(({ id }) => matchesRecipe(s, treeLooks[id] ?? {}))?.id
    return html`<article aria-label=${appTitles.oldgrowth}>
      ${this.preview ? previewGrove() : html`<far-trees aria-hidden="true"></far-trees>`}
      <div class="picture">
        ${this.preview ? previewTrunk() : html`
          ${this.visible ? nothing : html`<foot-drawing .look=${look} .ferns=${s.redwoodFerns}>${previewTrunk()}</foot-drawing>`}
          <redwood-glass .watchVideo=${this.watchVideo}
            @grove-busy=${(event: CustomEvent<boolean>) => { this.growing = event.detail }}
            @tree-shown=${(event: CustomEvent<number | undefined>) => { this.visible = event.detail ?? undefined; this.fallback = !this.visible }}></redwood-glass>`}
        <h2><tall-type text=${appTitles.oldgrowth} width="13.5"></tall-type></h2>
        ${wait ? html`<span class="working" role="status">
          <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 2h12M4 18h12M5 2c0 6 5 6 5 8s-5 2-5 8M15 2c0 6-5 6-5 8s5 2 5 8"/></svg>
          ${wait}</span>` : nothing}
        ${grown ? nothing : html`<button class="plant" @click=${this.plant}>Grow redwoods</button>`}
      </div>
      <tree-scale ?preview=${this.preview} role="img" aria-label=${`A redwood of ${Math.round(height)} meters beside a person and the falls`}
        .look=${look} .watchVideo=${this.watchVideo} .height=${height} .ferns=${s.redwoodFerns} .inView=${this.visible}></tree-scale>
      <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.chosen}
        .note=${matching || !this.chosen ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
      <div class="height">
        <p aria-hidden="true"><tall-type quiet width="21" text=${Math.round(height)}></tall-type><span><b>m</b>${feet(height)} ft</span></p>
        ${this.slider('redwoodHeight', 'Height')}
      </div>
      <div class="groups">
        ${this.group('Crown')}
        ${this.group('Trunk')}
        ${this.group('Foot', this.pick('redwoodLog', 'Fallen log'))}
        ${this.group('Grove', html`${this.pick('redwoodKind', 'Kind')}${this.pick('redwoodPlace', 'Where they stand')}`)}
      </div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('old-growth-studio', OldGrowthStudio)
