import { svg, type SVGTemplateResult } from 'lit'

/** Drawn parts for round instruments: engraved scales, hands, screws and
 * jewels in gilt brass and blue enamel. Angles are in degrees, clockwise
 * from the top. Put `metals` once in every SVG that uses the parts. */
const rad = Math.PI / 180
export const polar = (r: number, a: number) => ({ x: r * Math.sin(a * rad), y: -r * Math.cos(a * rad) })
export const point = (r: number, a: number) => {
  const { x, y } = polar(r, a)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}
export const rotate = (a: number) => `rotate(${a.toFixed(3)})`
export const place = (r: number, a: number) => `translate(${point(r, a)})`
export const times = <T>(n: number, draw: (i: number) => T) => Array.from({ length: n }, (_, i) => draw(i))
export const arc = (r: number, from: number, to: number) =>
  `M${point(r, from)}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(r, to)}`
/** Lines across a ring, `length` inwards from its outer edge. */
export const ticks = (r: number, angles: readonly number[], length: number) =>
  angles.map(a => `M${point(r, a)}L${point(r - length, a)}`).join('')
export const diamond = (w: number, h: number, x = 0, y = 0) => `M${x - w} ${y}l${w} ${-h} ${w} ${h} ${-w} ${h}Z`
export const starPath = 'M0-10Q.75-.9 7 0 .75.9 0 10-.75.9-7 0-.75-.9 0-10Z'
/** A piece of a ring between two angles, for a plate let into it. */
export const segment = (inner: number, outer: number, from: number, to: number) =>
  `${arc(outer, from, to)}L${point(inner, to)}A${inner} ${inner} 0 ${to - from > 180 ? 1 : 0} 0 ${point(inner, from)}Z`

type Stop = readonly [offset: number, color: string, opacity?: number]
const stops = (list: readonly Stop[]) => list.map(([offset, color, opacity = 1]) =>
  svg`<stop offset=${offset + '%'} stop-color=${color} stop-opacity=${opacity}/>`)
export const slope = (id: string, list: readonly Stop[], [x1, y1, x2, y2]: readonly [number, number, number, number] = [0, 0, 1, 1]) =>
  svg`<linearGradient id=${id} x1=${x1} y1=${y1} x2=${x2} y2=${y2}>${stops(list)}</linearGradient>`
export const glow = (id: string, list: readonly Stop[], cx = .5, cy = .5, r = .5) =>
  svg`<radialGradient id=${id} cx=${cx} cy=${cy} r=${r}>${stops(list)}</radialGradient>`

export const metals: SVGTemplateResult = svg`
  ${slope('metal', [[0, '#a46b29'], [13, '#ffeac0'], [24, '#efcc87'], [39, '#91612d'], [51, '#eabc6b'], [64, '#f8d693'], [80, '#9e6f37'], [95, '#edcd94'], [100, '#fff2cf']])}
  ${slope('polish', [[0, '#93632b'], [21, '#ffefc4'], [37, '#e7b567'], [58, '#885321'], [73, '#d2984d'], [100, '#ffeabd']], [0, 0, 1, 0])}
  ${slope('lip', [[0, '#fff0bf'], [30, '#c5a065'], [54, '#62441f'], [82, '#e3bc79'], [100, '#fff3d1']])}
  ${slope('needle', [[0, '#644523'], [26, '#fff2c1'], [50, '#edd19a'], [51, '#c0955d'], [100, '#754619']], [0, 0, 1, 0])}
  ${slope('enamel', [[0, '#223e5a'], [13, '#132639'], [24, '#1c344d'], [43, '#0a1827'], [52, '#08121e'], [81, '#08121b'], [100, '#152639']])}
  ${slope('well', [[0, '#152b44'], [78, '#0d1a2b'], [100, '#07111e']])}
  ${glow('sapphire', [[0, '#fcfee9'], [12, '#d7fdff'], [30, '#55c3eb'], [62, '#0f6487'], [82, '#093854'], [100, '#091523']], .3, .23, .78)}
  ${glow('gilt', [[0, '#fff9df'], [20, '#f6d48f'], [60, '#cb9647'], [76, '#97612c'], [90, '#5b3311'], [100, '#b78946']], .25, .23, .85)}
  ${glow('shade', [[0, '#000', .94], [77, '#000', .78], [100, '#000', 0]])}`

export const jewel = (r: number) => svg`<circle cx="1" cy="2" r=${r * 1.32} fill="url(#shade)"/>
  <circle r=${r} fill="url(#lip)" stroke="#181008" stroke-width="1.1"/><circle r=${r * .81} fill="#201608"/>
  <circle r=${r * .69} fill="url(#polish)"/><circle r=${r * .57} fill="url(#sapphire)" stroke="#060c17" stroke-width="1.1"/>
  <circle cx=${-.17 * r} cy=${-.26 * r} r=${.095 * r} fill="#fff"/>`

export const screw = (r: number) => svg`<circle r=${r + 1} fill="#030c17" stroke="url(#metal)" stroke-width=".64"/>
  <circle r=${r} fill="url(#gilt)"/><g transform="rotate(37)"><path d=${`M${-r * .74} .35H${r * .74}`} stroke="#ffeec0"/>
  <path d=${`M${-r * .74}-.35H${r * .74}`} stroke="#483117"/></g>`
