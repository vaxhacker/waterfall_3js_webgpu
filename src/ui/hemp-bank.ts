import { html, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bankRow, bankSites, paintRow, rows, type Site } from '@waterfallsim/studio/ui/growroom-bank'
import { plate } from '@waterfallsim/studio/ui/growroom-glass'
import { plantLook, plantPictures, type PlantPicture } from '@waterfallsim/studio/ui/growroom-plant'
import { growroomKeys } from '@waterfallsim/studio/ui/growroom-settings'
import { shrubLook, type ShrubLook } from '@waterfallsim/studio/ui/growroom-shrubs'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { Sway } from '@waterfallsim/studio/ui/sway'
import styles from './styles/growroom-layer.css'

const look = ['hempForm', 'hempLeaf', 'hempWidth', 'hempFlower', 'hempResin', 'hempTint'] as const
/** Room beside the bank, so a leaning row never shows its cut edge. */
const margin = 8

/** The planted beds, one canvas for each row. Rows lean one after another. */
export class HempBank extends LivePicture {
  static override styles = styles
  static override properties = { settings: { attribute: false }, running: { type: Boolean } }
  declare settings: Settings
  declare running?: boolean
  private readonly sway = new Sway()
  private sites: { pattern: Settings['plantLayout']; at: readonly Site[] } | undefined
  private hemp: { key: string; pictures: readonly PlantPicture[] } | undefined
  private shrubs: { unit: number; look: ShrubLook } | undefined
  private readonly drawn: string[] = []

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const old = changes.get('settings')
    return !old || changes.size !== 1 || growroomKeys.some(key => this.settings[key] !== old[key]) ||
      old.sway !== this.settings.sway || old.breeze !== this.settings.breeze || old.hempFlex !== this.settings.hempFlex
  }

  protected override *paint({ width, height, density }: Sheet) {
    const s = this.settings, high = Math.round(height * density), unit = high / plate
    const wide = Math.round(width * density), side = Math.round(margin * unit), full = wide + side * 2, axis = full / unit / 2
    if (this.sites?.pattern !== s.plantLayout) this.sites = { pattern: s.plantLayout, at: bankSites(s.plantLayout) }
    const { at } = this.sites
    // Draw the pictures that this bank needs, and keep them for the next change.
    const beds = rows.map((_, row) => bankRow(s, row, at)), growing = beds.flatMap(bed => bed.plants)
    const key = look.map(name => s[name]).join() + unit
    if (this.hemp?.key !== key && growing.some(plant => plant.kind === 'hemp')) {
      const stamps = yield* plantLook(s, 56 * unit)
      this.hemp = { key, pictures: yield* plantPictures(s, stamps, 150 * unit) }
    }
    if (this.shrubs?.unit !== unit) this.shrubs = { unit, look: yield* shrubLook(90 * unit) }
    const finished: (() => void)[] = []
    for (const [row, bed] of beds.entries()) {
      const holds = bed.plants.some(plant => plant.kind === 'hemp') ? key : ''
      const drawing = JSON.stringify([full, bed, s.rootShade, holds, holds && s.hempHeight])
      if (drawing === this.drawn[row]) continue
      const top = Math.floor(bed.top * unit), picture = new OffscreenCanvas(full, Math.max(1, Math.ceil(bed.bottom * unit) - top))
      const c = picture.getContext('2d')
      if (c && bed.plants.length) {
        c.scale(unit, unit)
        paintRow(c, axis, full / unit, { ...bed, top: top / unit }, s, this.hemp?.pictures ?? [], this.shrubs.look)
      }
      finished.push(() => {
        const canvas = this.layers[row]!
        showPicture(canvas, picture)
        canvas.style.cssText = `inset:${top / high * 100}% ${-side / wide * 100}% auto;width:${full / wide * 100}%;height:${picture.height / high * 100}%;transform-origin:50% ${(bed.soil * unit - top) / picture.height * 100}%`
        this.drawn[row] = drawing
      })
      yield
    }
    // All rows change together. A half-planted bank is never on screen.
    for (const show of finished) show()
  }

  private get layers() {
    return [...this.renderRoot.querySelectorAll('canvas')]
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.sway.stop()
  }
  protected override refresh() {
    const s = this.settings
    if (!this.hasUpdated) return
    this.style.setProperty('--bend', `${Math.min(2.4, s.sway * (0.7 + 0.8 * s.hempFlex)).toFixed(3)}deg`)
    this.sway.update(this.layers, this.showing && !!this.running && s.foliage && s.sway > 0 && s.breeze > 0, Math.max(0.24, s.breeze))
  }
  protected override render() {
    return rows.map(() => html`<canvas></canvas>`)
  }
}
customElements.define('hemp-bank', HempBank)
