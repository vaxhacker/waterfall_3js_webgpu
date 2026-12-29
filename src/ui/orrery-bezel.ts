import { svg, type SVGTemplateResult } from 'lit'
import { arcMark, inlayMetal, markSpan } from '@waterfallsim/studio/ui/makers-mark'
import { arc, diamond, place, rotate, screw, segment, slope, ticks, times } from '@waterfallsim/studio/ui/round-parts'

export type DialView = 'orbit' | 'observatory' | 'clock'
const every = (n: number, keep: (i: number) => boolean) => times(n, i => i).filter(keep).map(i => i * 360 / n)
/** Three lengths of line on one ring. */
const scale = (r: number, n: number, major: number, mid: number, [s, m, l]: readonly [number, number, number], color: string, width: number) => svg`
  <g stroke=${color}><path d=${ticks(r, every(n, i => i % mid !== 0), s)} stroke-width=${width * .9} opacity=".65"/>
  <path d=${ticks(r, every(n, i => i % mid === 0 && i % major !== 0), m)} stroke-width=${width * 1.22} opacity=".88"/>
  <path d=${ticks(r, every(n, i => i % major === 0), l)} stroke-width=${width * 1.6}/></g>`

const figure = (view: DialView, a: number) => view === 'observatory' ? `${(90 - Math.min(a, 360 - a))}°`.replace('-', '−')
  : view === 'clock' ? String(a / 15 || 24) : a === 0 ? '0°' : a > 180 ? `−${360 - a}` : String(a)

/** The maker's name lies flush in the outer ring, in the same brass. A plate
 * let into the ring gives the letters their height. They are cut larger on
 * a small dial, where the ring itself would leave them unreadable. */
function inlay(compact: boolean) {
  const cap = compact ? 2.05 : 1.45
  const inner = compact ? 320.5 : 324, outer = compact ? 353 : 350, base = (inner + outer) / 2 + 5 * cap
  const half = markSpan(base, cap) / 2 + (compact ? 5 : 4)
  return svg`<g class="inlay"><path d=${segment(inner, outer, 180 - half, 180 + half)} fill="#0a1623" stroke="url(#metal)" stroke-width="2"/>
    ${[-1, 1].map(side => svg`<path d=${diamond(2.6, 5)} transform=${`${place((inner + outer) / 2, 180 + side * (half - 2))} ${rotate(side * half)}`} fill="url(#metal)"/>`)}
    ${arcMark(base, cap)}</g>`
}

/** Everything engraved. It is drawn once for each view and size. */
function draw(view: DialView, compact: boolean): SVGTemplateResult {
  const n = compact ? 8 : 12
  const ring = (r: number, stroke: string, width = 1) => svg`<circle r=${r} fill="none" stroke=${stroke} stroke-width=${width}/>`
  return svg`${ring(312, '#050c15', 64)}${ring(343, 'url(#metal)', 2)}${ring(340, '#51391e')}
    <g opacity=".67">${scale(342, compact ? 360 : 720, 30, 5, [3, 3, 3], '#fed58e', .82)}</g>
    ${ring(331, 'url(#enamel)', 14)}${ring(338, 'url(#metal)', 1.2)}${ring(324, 'url(#metal)', 3.4)}
    <path d=${arc(324, 271, 355) + arc(324, 106, 151)} fill="none" stroke="#fff2c6" stroke-width="1.1"/>
    ${ring(303, 'url(#enamel)', 38)}${ring(321, '#050a0f', 1.5)}
    ${view === 'clock' ? scale(319, 144, 6, 3, [3, 5, 7], '#f2dfb9', compact ? 1.58 : 1.1)
      : scale(319, compact ? 72 : 180, compact ? 9 : 15, compact ? 3 : 5, [3, 5, 7], '#f2dfb9', compact ? 1.58 : 1.1)}
    <g class="figures" font-size=${compact ? 23 : 20}>${times(n, i => {
      const a = i * 360 / n
      return svg`<text transform=${`${rotate(a)} translate(0 -300) ${rotate(a > 90 && a < 270 ? 180 : 0)}`} y=${compact ? 7 : 6}>${figure(view, a)}</text>`
    })}</g>
    ${ring(284, 'url(#metal)', 2.4)}${ring(280, '#0c0f14', 4)}${ring(278, 'url(#lip)', 1.1)}`
}
const drawn = new Map<string, SVGTemplateResult>()
export function bezel(view: DialView, compact: boolean) {
  const id = view + compact
  let plate = drawn.get(id)
  if (!plate) {
    plate = draw(view, compact)
    drawn.set(id, plate)
  }
  return plate
}
export const nameplate = { wide: inlay(false), compact: inlay(true) }

/** Screws and markers with a little play. They sway after a real gesture. */
export const trim = svg`${times(8, i => svg`<g transform=${place(331, i * 45 + 22.5)}>${screw(3)}</g>`)}
  ${[0, 90, 270].map(a => svg`<g transform=${`${rotate(a)} translate(0 -331)`}><path d=${diamond(8, 6)} fill="url(#metal)"/>
    <path d=${diamond(5, 3.3)} fill="#08111b"/><path d=${diamond(1.8, 1.6)} fill="#fff3d5"/></g>`)}`

export const bezelDefs = svg`${inlayMetal}${slope('silver', [[0, '#dff6ff'], [47, '#aad3df'], [85, '#5eb8e1'], [100, '#2281a4']])}`

const net = [-60, -30, 30, 60].map(a => {
  const y = -245 * Math.sin(a * Math.PI / 180), x = Math.sqrt(277 ** 2 - y ** 2)
  return `M${-x.toFixed(1)} ${y.toFixed(1)}H${x.toFixed(1)}`
}).join('')
export const horizonLine = svg`<path d="M-278 0H278" stroke="#ebc987" opacity=".52"/>
  ${[-1, 1].map(k => svg`<path d=${`M${238 * k} 0H${277 * k}`} stroke="#ebc987" stroke-width="2"/><path d=${diamond(5, 3, 235 * k)} fill="#ebc987"/>`)}`
export const parallels = net
/** The short pointer rides on the inner lip and never reaches the falls. */
export const pointer = svg`<path d="M0-258L-4-266 0-286 4-266Z" stroke="#271804" fill="url(#needle)"/>
  <path d="M-8-274 0-293 8-274 0-261Z" stroke="#35200b" fill="url(#polish)"/><path d=${diamond(3, 8, 0, -276)} fill="#08111b"/>
  <path d=${arc(283, -6, 6)} fill="none" stroke="#ffe6a5" stroke-width="2.5"/>`
/** The hour hand turns once in a model day. */
export const hourHand = svg`<path d="M0 37L-4 5-1.5-257 0-283 1.5-257 4 5Z" stroke="#3d270e" stroke-width=".75" fill="url(#needle)"/>
  <path d="M-6-264 0-290 6-264 0-252Z" stroke="#35200b" fill="url(#polish)"/><path d=${diamond(3, 11, 0, -271)} fill="#92dcef"/>
  <path d=${diamond(3, 12, 0, 27)} fill="url(#polish)"/><path class="guide" d=${arc(262, -22, 22)} fill="none" stroke="#ebc987" stroke-width="1.6"/>`
