import { loadHorses } from '@waterfallsim/studio/graphics/horse-herd'
import '@waterfallsim/studio/ui/study/study-frame'
import { herdPicture } from '@waterfallsim/studio/ui/ranch/herd-picture'
import { html, LitElement } from 'lit'
import { coats, horseLimit, stances, type PlacedHorse } from '@waterfallsim/studio/scene/placed-horses'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Site } from '@waterfallsim/studio/ui/sites'
import '@waterfallsim/studio/ui/study/contact-sheet'
import shared from '../styles/heydude.css'
import styles from '../styles/horse-yard.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { ChosenHorse } from '@waterfallsim/studio/ui/ranch/horse-map'
import { paddockOf } from '@waterfallsim/studio/ui/ranch/paddock'
import { herd } from '@waterfallsim/studio/ui/ranch/herd'

const swatches = coats.map((coat, i) => ({
  id: coat, label: coat, name: `${herd[i + 1]![0]} · ${coat}`,
  picture: html`<i style=${`background:var(--herd) no-repeat ${(i + 1) % 3 * 50}% ${Math.floor((i + 1) / 3) * 25}% / 300% 500%`}></i>`,
}))

/** The only surface that accepts horse placement. Scene edits travel through
 * the same tune event as the rest of the studio, including during a drag. */
export class HorseYard extends LitElement {
  static override styles = [shared, styles]
  static override properties = {
    settings: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false },
    picture: { state: true }, terrain: { state: true }, land: { state: true }, wish: { state: true }, failure: { state: true },
  }
  declare settings?: Settings
  declare readTerrain?: () => Terrain | undefined
  declare readLand?: () => Terrain | undefined
  declare private picture: boolean
  declare private terrain: Terrain | undefined
  declare private land: Terrain | undefined
  declare private wish: PlacedHorse
  declare private failure: string
  private readonly ring = new ChosenHorse(this)

  constructor() {
    super()
    this.picture = false
    this.wish = { coat: 'Bay', stance: 'Standing', x: 0, z: 0, heading: 0 }
    this.failure = ''
    new VisibleMeter(this, 400, () => true, () => this.look())
  }
  private look() {
    this.land = this.readLand?.()
    this.terrain = this.readTerrain?.() ?? this.land
  }
  protected override firstUpdated() { this.look() }
  private get paddock() { return this.settings && this.land && paddockOf(this.settings, this.land) }
  private tune(horses: string) {
    this.failure = ''
    emit(this, 'tune', { horses })
  }
  private add(site?: Site) {
    const pen = this.paddock
    if (!pen) return
    const coat = coats.find(color => !pen.all.some(h => h.coat === color)) ?? this.wish.coat
    const added = pen.add(pen.count ? { ...this.wish, coat, stance: 'Standing' } : this.wish, pen.offer, site)
    if (!added) {
      this.failure = 'No room there. Try another mark or a standing pose.'
      return
    }
    this.ring.slot = added.slot
    this.tune(added.text)
  }
  private async view() {
    if (this.picture) {
      this.picture = false
      return
    }
    try {
      await loadHorses()
      this.picture = true
      this.failure = ''
    } catch {
      this.failure = 'Could not load the horse models. Try again.'
    }
  }
  private edit(patch: Partial<PlacedHorse>) {
    const pen = this.paddock
    if (!pen?.count) {
      this.wish = { ...this.wish, ...patch }
      this.failure = ''
      return
    }
    const text = pen.change(pen.chosen(this.ring.slot), patch, pen.offer)
    if (text === undefined) this.failure = 'Too steep or crowded. Move to another mark first.'
    else this.tune(text)
  }
  protected override render() {
    const pen = this.paddock
    if (!pen) return html`<p>Waiting for the scene terrain…</p>`
    const slot = pen.chosen(this.ring.slot)
    const horse = pen.at(slot)
    const { coat, stance } = horse ?? this.wish
    const show = this.picture && !!horse
    const hidden = pen.slots.filter(Boolean).length - pen.count
    return html`<main>
      <section aria-label="Place horses">
        <h3>${show ? 'Ranch view' : 'Waterfall map'} <span>${pen.count} / ${horseLimit}</span>
          <button ?disabled=${!horse} @click=${this.view}>${show ? 'Show map' : 'View herd'}</button>
        </h3>
        ${show ? html`<study-frame label="The herd on the ranch" .draw=${(ctx: CanvasRenderingContext2D) =>
          herdPicture(ctx, pen.all)}></study-frame>` : html`<horse-map .settings=${this.settings} .terrain=${this.terrain} .land=${this.land} .offer=${pen.offer}
          @tune=${() => { this.failure = '' }} @place-add=${(e: CustomEvent<Site>) => this.add(e.detail)}></horse-map>`}
        <div class="actions">
          <button class="add" ?disabled=${pen.full || !pen.offer.sites.length} @click=${() => this.add()}>+ Add horse</button>
          <button ?disabled=${!horse} @click=${() => this.tune(pen.remove(slot))}>Remove</button>
          <button ?disabled=${!this.settings?.horses} @click=${() => this.tune('')}>Clear all</button>
        </div>
        <output aria-live="polite">${this.failure || (hidden ? 'Some horses have no footing here.' :
          !pen.offer.sites.length ? 'No dry, level spots here. Try another scene.' :
          show ? 'The ranch shows your herd on level ground. Choose Show map to move a horse.' :
          horse ? 'Drag a horse or tap a horseshoe to move it. Drag the gold arrow to turn.' :
          'Tap a horseshoe on this map or choose Add horse.')}</output>
      </section>
      <aside>
        <h3>${horse ? `Horse ${slot + 1}` : 'First horse'} <span>${coat}</span></h3>
        <contact-sheet label="Coat" .options=${swatches} .value=${coat}
          @choose=${(e: CustomEvent<PlacedHorse['coat']>) => this.edit({ coat: e.detail })}></contact-sheet>
        <h4>Pose</h4>
        <div role="group" aria-label="Pose">${stances.map(pose => html`<button aria-pressed=${pose === stance}
          @click=${() => this.edit({ stance: pose })}>${pose}</button>`)}</div>
        ${horse ? html`<h4>Heading · ${Math.round(horse.heading)}°</h4>
          <div role="group" aria-label="Heading">
            ${[-45, 45].map(turn => html`<button @click=${() => this.edit({ heading: horse.heading + turn })}>
              ${turn < 0 ? '↻ 45°' : '↺ 45°'}</button>`)}
          </div>
          <p>${horse.x.toFixed(2)} m across · ${horse.z.toFixed(2)} m forward</p>` :
          html`<p>Choose a coat and pose, then pick a spot on the map. The falls are at the top.</p>`}
      </aside>
    </main>`
  }
}
customElements.define('horse-yard', HorseYard)
