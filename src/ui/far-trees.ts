import { html } from 'lit'
import { nextFrame } from '@waterfallsim/studio/ui/brushwork'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import type { RedwoodLook } from '@waterfallsim/studio/ui/redwood-drawing'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { sheetOf } from '@waterfallsim/studio/ui/sheet-helper'
import { scaleTop } from '@waterfallsim/studio/ui/tree-scale'
import styles from './styles/far-trees.css'

interface FarTree { /** Place across the picture. */ at: number, height: number, girth: number, seed: number, fog: number }
const row: readonly FarTree[] = [
  { at: .94, height: 88, girth: 4, seed: 15, fog: .9 },
  { at: .31, height: 92, girth: 4.4, seed: 19, fog: .9 },
  { at: .5, height: 102, girth: 4.6, seed: 9, fog: .93 },
  { at: .76, height: 109, girth: 5.4, seed: 12, fog: .93 },
]
const pair: readonly FarTree[] = [
  { at: .59, height: 100, girth: 4.6, seed: 9, fog: .93 },
  { at: .9, height: 88, girth: 4.4, seed: 12, fog: .93 },
]
const grown: Omit<RedwoodLook, 'height' | 'girth'> = {
  kind: 'Coast redwood', limbs: .36, crown: .8, lean: .1, flare: 1, hollow: 0, bark: 1, color: .7, moss: .3,
}

/** Trunks and crowns almost gone in the fog, to the scale of the tree beside them. */
export class FarTrees extends LivePicture {
  static override styles = styles
  private drawn = ''

  protected override *paint({ width, height, density }: Sheet) {
    const size = [width, height, density].join()
    if (size === this.drawn) return
    // Let the two foreground pictures queue first on the shared worker.
    if (!this.drawn) yield nextFrame
    // Kept from the graphics card, or the page would wait for the card before it could show the sheet.
    const whole = new OffscreenCanvas(Math.round(width * density), Math.round(height * density)), c = whole.getContext('2d', { willReadFrequently: true })
    for (const { at, fog, seed, ...size } of width < 450 ? pair : row) {
      const subject = { of: 'far tree', scale: height / scaleTop, at: at * width, fog, seed, look: { ...grown, ...size } } as const
      c?.drawImage(yield* sheetOf({ width, height, density, subject }), 0, 0)
    }
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), whole)
    this.drawn = size
  }
  protected override render() {
    return html`<canvas></canvas>`
  }
}
customElements.define('far-trees', FarTrees)
