import { html, nothing } from 'lit'
import { rockOutline, seatRock } from '../gpu/placed-rock'
import type { CascadeTransit } from '../sim/cascade'
import { placedDefaults, placedDials } from '../sim/placed-rock'
import { rockProblem, RockViewer, underFalls, type RockView } from '../sim/rock-view'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { SettingsPanel } from './fields'
import type { RockPatch } from './rock-view'
import { VisibleMeter } from './visible-meter'
import styles from './styles/bouncer-studio.css'
import './rock-formation-controls'
import './rock-view'

/** One rock to put under the falls, and the banks around it. The drawings
 * read the scene's own collision map and contacts. */
export class BouncerStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, preview: { type: Boolean },
    readTerrain: { attribute: false }, readTransit: { attribute: false },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTerrain?: () => Terrain | undefined
  declare readTransit?: () => CascadeTransit
  private readonly viewer = new RockViewer()
  private view: RockView | undefined
  private land: Terrain | undefined

  constructor() {
    super()
    this.compactSliders = true
    new VisibleMeter(this, 100, () => true, () => this.look())
  }
  /** The renderer moves the rock on its next frame. Follow it a few times a
   * second, so a drag spends its time on the falls and not on this drawing. */
  private look() {
    const terrain = this.readTerrain?.(), transit = this.readTransit?.()
    if (!terrain || !transit) {
      // A new scene has no land until the renderer has prepared it.
      if (!this.land) return
      this.view = this.land = undefined
      this.requestUpdate()
      return
    }
    const view = this.viewer.read(this.live ?? this.settings, terrain, transit), land = terrain.bare ?? terrain
    if (view === this.view && land === this.land) return
    this.view = view
    this.land = land
    this.requestUpdate()
  }
  protected override willUpdate() {
    if (!this.view) this.look()
  }

  private readonly edit = (event: CustomEvent<RockPatch>) => {
    event.stopPropagation()
    this.tune(event.detail)
  }
  private readonly takeOut = () => this.tune({ boulder: false })
  private readonly add = () => {
    const s = this.settings, patch: Partial<Settings> = { boulder: true }
    if (!s.rockSpray) patch.rockSpray = 1
    // The first time, stand it under the middle of these falls.
    if (placedDials.every(key => s[key] === placedDefaults[key])) {
      Object.assign(patch, underFalls(this.view, s))
    }
    this.tune(patch)
  }

  private status(problem: string) {
    const s = this.settings, { view } = this
    if (problem) return html`<p class="status" data-warn>${problem}${s.boulder ? ' Your rock is kept, but not shown.' : ''}</p>`
    if (!this.land) return html`<p class="status">This scene is still loading.</p>`
    if (!s.boulder) return html`<p class="status">No rock yet.${s.rockSpray ? '' : ' Adding one also turns on Rock spray, so the water breaks on it.'}</p>`
    if (!s.rockSpray) return html`<p class="status" data-warn>Rock spray is off, so the main falls pass through the rock.
      <button type="button" class="turn-on" @click=${() => this.tune({ rockSpray: 1 })}>Turn on Rock spray</button></p>`
    if (!view?.strands.length) return html`<p class="status" data-warn>No water is falling.</p>`
    return html`<p class="status">${view.taken > .01
      ? html`<b>${Math.round(view.taken * 100)}%</b> of the falls strikes the rock`
      : 'The falls miss the rock. Drag it under the water.'}</p>`
  }

  protected override render() {
    const s = this.live ?? this.settings, problem = rockProblem(s), { land } = this
    const rock = s.boulder && !problem && land ? seatRock(s, land) : undefined
    const settled = rock && rock.y < s.boulderY - .02
    const view = (plane: 'front' | 'plan') => html`<rock-view .plane=${plane} .view=${this.view} .land=${land} .rock=${rock}
      .outline=${rock ? rockOutline(rock, plane) : []} .still=${!!this.preview}></rock-view>`
    return html`<section class="bouncer" aria-label="Bouncer" @rock-edit=${this.edit} @rock-remove=${this.takeOut}>
      <header>
        ${this.status(problem)}
        ${this.settings.boulder
          ? html`<button type="button" class="place" data-setting="boulder" @click=${this.takeOut}>Remove rock</button>`
          : html`<button type="button" class="place" data-setting="boulder" data-primary ?disabled=${!!problem || !land} @click=${this.add}>Put a rock in the falls</button>`}
      </header>
      <div class="views">${view('front')}${view('plan')}</div>
      <div class="controls">
        <section aria-label="This rock" ?data-off=${!rock}>
          <h2>This rock</h2>
          ${placedDials.map(key => this.slider(key))}
          ${settled ? html`<p class="note">It rests at ${rock.y.toFixed(2)} m here. Move it against the cliff to raise it.</p>` : nothing}
        </section>
        <section aria-label="Both banks">
          <h2>Both banks</h2>
          <rock-formation-controls .settings=${this.settings} .pins=${this.pins} compactSliders></rock-formation-controls>
        </section>
      </div>
    </section>`
  }
}
customElements.define('bouncer-studio', BouncerStudio)
