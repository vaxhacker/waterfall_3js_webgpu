import { vector } from '@calastudio/sdk/art'
import { channelPath, mouth, rim, trace } from '@calastudio/sdk/flow'
import { readDesign, type Design } from '@calastudio/sdk/document'
import { filename } from '@calastudio/sdk/files'

export const span = Math.PI * 25
/** A travelling dashed highlight with an exact three-bend period for a portable SVG. */
export function currentMarks(design: Design) {
  if (!design.glow) return ''
  const route = trace(design.turns, design.inlet)
  const d = channelPath(route)
  const stroke = (w: number, color: string) => `<path d="${d}" stroke="${color}" stroke-width="${w}"/>`
  const port = (i: number, ink: string) => {
    const [x, y] = rim(mouth(i))
    return `<circle cx="${x * 100}" cy="${y * 100}" r="15" fill="${ink}" stroke="#975a29" stroke-width="6"/>`
  }
  return `<g stroke-linecap="round" fill="none" opacity="${design.glow / 100}">
${stroke(18, '#063247')}${stroke(13, '#067c98')}${stroke(8, '#20d5d6')}${stroke(4, '#a0fff3')}
<path d="${d}" stroke="#fffde4" stroke-width="6" stroke-dasharray="${span * 0.42} ${span * 2.58}">
<animate attributeName="stroke-dashoffset" from="0" to="${-3 * span}" dur="${3 / design.speed}s" repeatCount="indefinite"/>
</path>${port(route.inlet, '#82ffff')}${port(route.outlet, '#ffed8c')}</g>`
}
/** A vector print with optional motion. It has no script, linked assets or document metadata. */
export function movingVector(design: Design) {
  const safe = readDesign(design)
  return vector(safe).replace('</svg>', `${currentMarks(safe)}\n</svg>`)
}
export function currentFile(design: Design) {
  return new File([movingVector(design)], `${filename(design)}-stream.svg`, { type: 'image/svg+xml' })
}
