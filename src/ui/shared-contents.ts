import { html, LitElement, nothing } from 'lit'
import { tourFlashes } from '@waterfallsim/studio/scene/flashes'
import { presets } from '@waterfallsim/studio/scene/settings'
import type { SharedDocument } from '@waterfallsim/studio/scene/shared-document'
import { sceneIndex, tourDuration } from '@waterfallsim/studio/scene/tours'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { counted } from '@waterfallsim/studio/ui/sharing-text'
import styles from './styles/shared-contents.css'
import '@waterfallsim/studio/ui/thumbnail'

interface Row {
  id: number
  scene: number
  label: string
  detail: string
  flashes: boolean
}

/** What is inside something shared. Choosing a row only marks it: row 0 is the
 * scene when there is one, then the tours in order. Names come from
 * strangers, so they are only ever bound as text. */
export class SharedContents extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { found: { attribute: false }, chosen: { type: Number } }
  declare found: SharedDocument
  declare chosen: number

  private rows() {
    const { scene, tours } = this.found
    const rows: Omit<Row, 'id'>[] = []
    if (scene)
      rows.push({
        scene: scene.index,
        label: presets[scene.index]!.name,
        detail: scene.changed ? 'Scene · with changes' : 'Scene',
        flashes: scene.flashes,
      })
    for (const tour of tours)
      rows.push({
        scene: sceneIndex(tour.cues[0]!.scene),
        label: tour.name,
        detail: `Tour · ${counted(tour.cues.length, 'stop')} · ${tourDuration(tour)}`,
        flashes: tourFlashes(tour),
      })
    return rows.map((row, id): Row => ({ ...row, id }))
  }
  private row(row: Row, several: boolean) {
    const text = html`<scene-thumb .index=${row.scene}></scene-thumb>
      <span><b>${row.label}</b><small>${row.detail}${row.flashes ? html` · <em>Flashes</em>` : nothing}</small></span>`
    return several
      ? html`<label><input type="radio" name="open" .checked=${row.id === this.chosen}
          @change=${() => emit(this, 'choose-row', row.id)} />${text}</label>`
      : html`<div class="row">${text}</div>`
  }
  protected override render() {
    const { title, by, favorites, unreadable } = this.found
    const rows = this.rows()
    const several = rows.length > 1
    return html`${title ? html`<h3>${title}</h3>` : nothing}
      ${by ? html`<p class="by">Made by ${by}</p>` : nothing}
      <div class="rows" role=${several ? 'radiogroup' : nothing} aria-label=${several ? 'Choose what to open' : nothing}>
        ${rows.map(row => this.row(row, several))}
      </div>
      ${favorites.length ? html`<p><b>${counted(favorites.length, 'favorite scene')}</b> ${favorites.slice(0, 4).join(', ')}${favorites.length > 4 ? ' and more' : ''}</p>` : nothing}
      ${unreadable ? html`<p>${counted(unreadable, 'item')} could not be read. ${unreadable === 1 ? 'It' : 'They'} may come from a newer version.</p>` : nothing}`
  }
}
customElements.define('shared-contents', SharedContents)
