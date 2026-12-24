import { html } from 'lit'
import { drawTrees, mapRadius } from './tree-above'
import type { ChristmasTree } from '../gpu/christmas/shape'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { BankMap } from './bank-map'
import { ChosenTree } from './chosen-tree'
import { plantingOf } from './planting'
import styles from './styles/tree-map.css'
import { turnHandle } from './tree-handles'

/** The scene from above with its Christmas trees. */
export class TreeMap extends BankMap<ChristmasTree> {
  static override styles = [BankMap.styles, styles]
  protected override readonly names = { setting: 'xmasTrees', one: 'tree', all: 'Christmas trees' } as const
  protected override readonly ring = new ChosenTree(this)
  /** What the trees on the canvas were drawn from. */
  private drawn = ''

  protected override place(settings: Settings, land: Terrain) { return plantingOf(settings, land) }
  protected override placed() { this.drawn = '' }
  protected override words({ slot, height }: ChristmasTree) {
    return { name: 'Tree', label: `${height.toFixed(1)} meters tall`, facing: `${Math.round(this.placing?.heading(slot) ?? 0)}°` }
  }
  protected override room({ radius }: ChristmasTree) {
    const size = mapRadius(radius * this.unit)
    return { body: Math.max(46, 2 * size), reach: Math.max(28, size + 8) }
  }
  protected override picture() { return html`<canvas class="trees" aria-hidden="true"></canvas>` }
  protected override mark() { return '' as const }
  protected override handle(heading: number) { return turnHandle(90 - heading) }

  protected override updated(changed: Parameters<BankMap<ChristmasTree>['updated']>[0]) {
    super.updated(changed)
    const { settings: s, size: { w, h }, area, unit, placing } = this, canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.trees'), density = Math.min(2, devicePixelRatio)
    const now = s && [w, h, density, s.xmasLightColor, s.xmasLights, s.xmasTheme, s.xmasBaubles, s.xmasSnow, s.xmasFull].join()
    if (!canvas || !placing || !(w > 0 && h > 0) || now === this.drawn) return
    this.drawn = now
    canvas.width = Math.round(w * density)
    canvas.height = Math.round(h * density)
    const pen = canvas.getContext('2d')
    pen?.scale(density, density)
    if (pen) drawTrees(pen, s, placing.all, (meters) => (meters - area.x) * unit, (meters) => (meters - area.z) * unit, unit)
  }
}
customElements.define('tree-map', TreeMap)
