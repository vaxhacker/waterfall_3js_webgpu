import { html, svg } from 'lit'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { bankSites } from '@waterfallsim/studio/ui/growroom-bank'
import { css, mix, plantInk } from '@waterfallsim/studio/ui/growroom-ink'
import { plantShape } from '@waterfallsim/studio/ui/growroom-plant'

type Form = Settings['hempForm']

/** A small leaf without teeth. At this size they would only blur the edge. */
const leaf = (wide: number) => ([[1, 0], [0.92, 0.56], [0.7, 1.16], [0.4, 1.85]] as const).flatMap(([long, angle]) => (angle ? [-1, 1] : [1]).map(sign => {
  const x = Math.sin(angle * sign) * long * 10, y = -Math.cos(angle) * long * 10, w = wide * long
  return `M0 0Q${(x * 0.45 - y * w).toFixed(1)} ${(y * 0.45 + x * w).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Q${(x * 0.45 + y * w).toFixed(1)} ${(y * 0.45 - x * w).toFixed(1)} 0 0`
})).join('')

type Tone = (light: number) => string
/** A stacked flower: pairs of swollen lobes that narrow toward the point. */
function cola(x: number, top: number, high: number, fat: number, tone: Tone) {
  const tiers = Math.max(3, Math.round(high / 2.6))
  return svg`<g transform=${`translate(${x} ${top})`}>
    ${Array.from({ length: tiers }, (_, i) => {
      const t = 1 - i / tiers, y = high * t, wide = fat * mix(0.42, 1, Math.sqrt(t)) * (i ? 1 : 0.8), tall = high / tiers * 0.95
      return svg`<g><ellipse cx=${wide * 0.5} cy=${y} rx=${wide * 0.6} ry=${tall} fill=${tone(0.5)}/>
        <ellipse cx=${-wide * 0.5} cy=${y - 0.3} rx=${wide * 0.6} ry=${tall} fill=${tone(0.72)}/>
        <ellipse cy=${y - tall * 0.35} rx=${wide * 0.56} ry=${tall} fill=${tone(0.95)}/>
        <path d=${`M${-wide * 0.7} ${y - 0.6}l-1.2-1.1M${wide * 0.45} ${y - tall * 0.6}l1.3-1`} stroke="#f0913c" stroke-width=".7" stroke-linecap="round"/></g>`
    })}
    <path d=${`M${-fat * 0.3} ${high * 0.12}Q0 ${-high * 0.22} ${fat * 0.3} ${high * 0.12}Z`} fill=${tone(1)}/>
  </g>`
}

const ground = 40.5
function plant(form: Form, x: number, high: number) {
  const shape = plantShape(form), ink = plantInk({ ...defaults, hempForm: form })
  const path = leaf(Math.min(0.4, shape.width / shape.length * 2.5)), tiers = Math.min(5, shape.branches)
  const size = high < 18 ? 0.6 : 0.98, broad = Math.min(11, high * shape.reach)
  const long = Math.min(16, high * (0.2 + shape.flower * 1.05)), fat = shape.flower && Math.min(5, long * shape.radius / shape.flower * 1.15), top = ground - high
  const bract: Tone = light => css(ink.bract(light))
  return svg`<g transform=${`translate(${x} 0)`}>
    <path d=${`M0 ${ground}V${top + 2}`} stroke=${css(ink.leaf(0.45))} stroke-width="1.4"/>
    ${Array.from({ length: tiers }, (_, i) => {
      const t = i / tiers, y = ground - high * mix(0.2, 0.74, t), wide = broad * mix(1, 0.5, t)
      return [1, -1].map(side => svg`<path d=${`M0 ${y + 2}L${side * wide * 0.6} ${y}`} stroke=${css(ink.leaf(0.4))} stroke-width=".8"/>
        <path transform=${`translate(${side * wide * 0.6} ${y}) rotate(${side * mix(88, 52, t)}) scale(${size * mix(1, 0.66, t)})`} d=${path} fill=${css(ink.leaf(mix(0.6, 0.92, t) - side * 0.12))}/>
        ${shape.flower && t > 0.3 ? cola(side * wide * 0.62, y - long * 0.34, long * 0.42, fat * 0.56, bract) : ''}`)
    })}
    ${shape.flower ? cola(0, top, long, fat, bract)
      : [-34, 34, 0].map(angle => svg`<path transform=${`translate(0 ${top + 6}) rotate(${angle}) scale(${size * 0.8})`} d=${path} fill=${css(ink.leaf(angle ? 0.8 : 1))}/>`)}
  </g>`
}

// One plant, a close stand or a level row. The form reads before the name does.
const stands: Partial<Record<Form, readonly (readonly [number, number])[]>> = {
  'Low screen of green': [[12, 15], [30, 16.4], [48, 15.4], [66, 16]],
  'Tall stand': [[24, 34], [54, 35], [39, 36]],
}

/** The outline of one hemp form, in the colors that its leaves have in the scene. */
export function formThumb(form: Form) {
  const high = 17 + plantShape(form).height * 8.4
  return html`<svg viewBox="0 0 78 44" aria-hidden="true">
    <rect width="78" height="44" rx="4" fill="#0d2b27"/>
    <path d="M4 0H74Q78 0 78 4V24Q39 12 0 24V4Q0 0 4 0Z" fill="#1f5650"/><circle cx="65" cy="8" r="4" fill="#ffcf85" opacity=".85"/>
    <path d="M0 39.6H78V40Q78 44 74 44H4Q0 44 0 40Z" fill="#4a3322"/>
    ${(stands[form] ?? [[39, Math.min(36, high)]]).map(([x, tall]) => plant(form, x, tall))}
  </svg>`
}

const crown = leaf(0.26)
/** The same beds seen from above. Water runs down the middle. */
export function patternThumb(pattern: Settings['plantLayout']) {
  return html`<svg viewBox="0 0 78 44" aria-hidden="true">
    <rect width="78" height="44" rx="4" fill="#21472f"/>
    <path d="M35 0Q31 12 35 22T34 44H45Q48 32 44 22T43 0Z" fill="#59c5bd"/>
    <path d="M37 2Q35 12 38 22T38 42M41 3Q39 13 41 23T42 41" fill="none" stroke="#dff8ee" stroke-width=".8" opacity=".8"/>
    ${bankSites(pattern).filter(site => site.kind === 'hemp' && Math.abs(site.x) < 2.7).map(({ row, x, seed }) => svg`
      <g transform=${`translate(${39 + Math.sign(x) * (3 + Math.abs(x) * 12)} ${5 + row * 6.8}) rotate(${seed * 53 % 360})`}>
        <circle r="2.9" fill="#0c2718" opacity=".6"/><path d=${crown} transform="scale(.31)" fill=${row % 2 ? '#a9d565' : '#c3e67c'}/></g>`)}
  </svg>`
}
