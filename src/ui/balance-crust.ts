import { html, LitElement, svg } from 'lit'
import { crust, type Plate } from '@waterfallsim/studio/ui/crust'

const side = 100, bare = '#1d201b'
const plates = crust(side, side, { size: 3.7, seed: 'balance' })
/** Broad waves, so plates that touch mostly agree and the growth stands in islands. */
const wave = ({ x, y }: Plate, phase: number) => .5 + .5 * Math.sin(x * .15 + phase * 2.1 + 1.7 * Math.sin(y * .112 + phase))
  * Math.cos(y * .176 - phase * 1.3 + 1.3 * Math.sin(x * .1 + phase * 2))
const pick = (colors: readonly string[], at: number) => colors[Math.min(colors.length - 1, Math.floor(at * colors.length))] ?? bare

/** The color of a plate in a diamond with nothing at its foot, one growth at
 * its left corner, another at its right, and both at the top. */
export function plateColor(plate: Plate, left: readonly string[], right: readonly string[]) {
  const x = plate.x / side, y = plate.y / side
  const grown = [1.5 - x - y, .5 + x - y].map((amount, i) => {
    const needs = .72 * wave(plate, i ? 4 : 1) + .28 * (i ? plate.chance : plate.tone)
    return needs < amount * 1.02 - .06 ? needs / amount : Infinity
  }) as [number, number]
  if (Math.min(...grown) === Infinity) return bare
  // Both could live here. The one that needs less of its amount holds the place.
  return grown[0] < grown[1] ? pick(left, plate.tone * 97 % 1) : pick(right, plate.chance * 89 % 1)
}

/** What each point of a balance-pad looks like on stone. */
export class BalanceCrust extends LitElement {
  static override properties = { left: { attribute: false }, right: { attribute: false } }
  declare left: readonly string[]
  declare right: readonly string[]
  constructor() {
    super()
    this.left = this.right = []
  }
  protected override render() {
    const layers = new Map<string, string>()
    for (const plate of plates) {
      const color = plateColor(plate, this.left, this.right)
      layers.set(color, (layers.get(color) ?? '') + plate.path)
    }
    return html`<svg viewBox="0 0 ${side} ${side}" width="100%" height="100%" aria-hidden="true">
      <rect width=${side} height=${side} fill="#10120e"/>${[...layers].map(([color, path]) => svg`<path fill=${color} d=${path}/>`)}</svg>`
  }
}
customElements.define('balance-crust', BalanceCrust)
