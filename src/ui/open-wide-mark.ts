import { svg } from 'lit'

/** One word squeezed onto a toothbrush, a stroke for each pull of the tube.
 * The handle leaves the window at the side of its word. */
const brush = (name: string, letters: readonly string[], from: number, handle: readonly [number, number]) => {
  const paste = letters.map((d) => svg`<path d=${d}/>`)
  const tufts = Array.from({ length: 12 }, (_, i) => `M${from + i * 17} 65V80h13.500V65Z`).join('')
  return svg`<svg class=${name} viewBox="0 0 228 92" preserveAspectRatio=${name === 'open' ? 'xMinYMid' : 'xMaxYMid'} aria-hidden="true">
    <path class="tufts" d=${tufts}/><path class="stem" d=${`M${handle[0]} 85H${handle[1]}`}/><path class="sheen" d=${`M${handle[0]} 82H${handle[1]}`}/>
    <g class="shade" transform="translate(1.500 3)">${paste}</g><g class="paste">${paste}</g><g class="stripe">${paste}</g>
    <g class="gleam" transform="translate(-3 -3.200)">${paste}</g></svg>`
}
/** The two halves of the name stand on either side of the lamp. */
export const openWideMark = [
  brush('open', ['M37 11A22 25 0 1 0 37.010 11Z', 'M78 61V11H92A14.500 14.500 0 0 1 92 40H78', 'M151 11H124V61H151M124 36H147', 'M171 61V11L208 61V11'], 14, [-40, 218]),
  brush('wide', ['M20 11 34 61 49.500 24 65 61 79 11', 'M100 11V61', 'M121 11V61H130A25 25 0 0 0 130 11Z', 'M205 11H177V61H205M177 36H201'], 12, [10, 268]),
]
