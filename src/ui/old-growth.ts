import { html, nothing, type PropertyValues } from 'lit'
import type { CameraRig } from '../sim/camera'
import type { Redwood } from '../gpu/redwoods/sites'
import type { VideoFeed } from '../gpu/video-monitor'
import { fitCrop, heightInPicture, inPicture, pictureAspect, wholeScene } from '../sim/scene-crop'
import type { Parameter, Settings } from '../sim/settings'
import { advice } from './advice'
import { choices } from './catalog'
import type { FaceChoice } from './face-picker'
import { InstrumentPanel } from './instrument-panel'
import { oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks, type TreeGroup } from './old-growth-settings'
import { matchesRecipe } from './preset-picker'
import './face-picker'
import './far-trees'
import './maker-mark'
import './program-bar'
import './scene-glass'
import './tall-type'
import './tree-scale'
import styles from './styles/old-growth.css'

type TreeChoice = 'redwoodKind' | 'redwoodPlace' | 'redwoodLog'
const names = (key: TreeChoice): readonly FaceChoice[] => choices[key][1].map(id => ({ id, label: id }))
const picks: Readonly<Record<TreeChoice, readonly FaceChoice[]>> = {
  redwoodKind: names('redwoodKind'), redwoodPlace: names('redwoodPlace'), redwoodLog: names('redwoodLog'),
}
const looks: readonly FaceChoice[] = Object.keys(treeLooks).map(id => ({ id, label: id }))
const feet = (metres: number) => Math.round(metres * 3.28084)

/** The window for giant redwoods: the foot of the nearest one as the scene
 * shows it, and the whole tree to scale, whose top sets the height. */
export class OldGrowthStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false }, readTrunks: { attribute: false }, visible: { state: true }, chosen: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined
  declare readTrunks?: (() => readonly Redwood[] | undefined) | undefined
  /** Metres of the trunk in the picture. */
  declare private visible: number | undefined
  /** The look applied last. */
  declare private chosen: string | undefined

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return oldGrowthKeys.some(key => previous[key] !== live[key])
  }

  /** The first giant, or the next one that the camera sees, from its foot to
   * the top of the picture. */
  private readonly foot = (shape: number) => {
    const camera = this.rig?.camera
    if (!camera) return wholeScene
    const aspect = pictureAspect(camera)
    for (const { wood, x, y, z } of this.readTrunks?.() ?? []) {
      const at = wood === 'tree' ? inPicture(camera, x, y + 3, z) : undefined
      if (!at || at.x < .04 || at.x > .96) continue
      const crop = fitCrop(aspect, shape, at.x), top = heightInPicture(camera, x, z, crop.y - crop.height / 2)
      this.see(top === undefined ? top : top - y)
      return crop
    }
    this.see(undefined)
    return fitCrop(aspect, shape, .5)
  }
  /** The camera breathes a little. The lines beside the picture need not follow that. */
  private see(metres: number | undefined) {
    const seen = metres !== undefined && metres > 1 && metres < this.settings.redwoodHeight ? Math.round(metres) : undefined
    if (seen !== this.visible && planted(this.settings)) this.visible = seen
  }

  private slide(key: Parameter, name: string) {
    return this.liveLevel(key, { name, live: this.live, idle: oldGrowthIdle(key, this.settings) })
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
    this.tune({ ...treeLooks[name] })
  }
  /** The button goes away, so the height takes over its focus. */
  private async plant() {
    this.tune(plantTrees(this.settings))
    await this.updateComplete
    this.renderRoot.querySelector('.height flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  protected override render() {
    const s = this.settings, height = (this.live ?? s).redwoodHeight, grown = planted(s)
    const matching = looks.find(({ id }) => matchesRecipe(s, treeLooks[id] ?? {}))?.id
    return html`<article aria-label="OLD GROWTH">
      <far-trees aria-hidden="true"></far-trees>
      <div class="picture">
        <scene-glass .watchVideo=${this.watchVideo} .cut=${this.foot} label="The foot of a redwood at the falls, live"></scene-glass>
        <h2><tall-type text="OLD GROWTH" width="13.5"></tall-type></h2>
        ${grown ? nothing : html`<button class="plant" @click=${this.plant}>Grow redwoods</button>`}
      </div>
      <tree-scale role="img" aria-label=${`A redwood of ${Math.round(height)} meters beside a person and the falls`}
        .look=${{
          kind: s.redwoodKind, height: s.redwoodHeight, girth: s.redwoodGirth, limbs: s.redwoodLimbs / 100, crown: s.redwoodCrown,
          lean: s.redwoodLean, flare: s.redwoodFlare, hollow: s.redwoodHollow, bark: s.redwoodBark, color: s.redwoodColor, moss: s.redwoodMoss,
        }} .watchVideo=${this.watchVideo} .height=${height} .ferns=${s.redwoodFerns} .inView=${grown ? this.visible : undefined}></tree-scale>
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
