import { svg } from 'lit'
import { brassDefs, dot, glowDefs, line, spark, times } from '@waterfallsim/studio/ui/brass-art'

/** How a regulator shows its setting. Each one is drawn at the value.
 * lift and drop: a carriage on a rule. fan: two opening leaves. wave: a trace.
 * slide: a bead on a rail. clock: a hand and an arc. lens: an aperture.
 * glow: a lamp. coil: a spring. hue: the color wheel. scatter: loose dots. */
export type RegulatorForm = 'lift' | 'drop' | 'fan' | 'wave' | 'slide' | 'clock' | 'lens' | 'glow' | 'coil' | 'hue' | 'scatter'

const brass = 'url(#rim)', metal = 'url(#gold)', bead = 'url(#bead)', glow = 'url(#glow)'
const cx = 54, cy = 40
const turn = (angle: number, x = cx, y = cy) => `rotate(${angle.toFixed(2)} ${x} ${y})`
const cap = (x: number, y: number, r = 4.8) => [
  dot(x, y, r + 1.5, '#0b0811', '#08070c'), dot(x, y, r, brass, '#e4c490', 0.7), dot(x, y, r * 0.67, '#271829'), dot(x, y, r * 0.5, bead),
]
const screw = (x: number, y: number) => [dot(x, y, 3, metal, '#090710', 0.85), line(`M${x - 1.6} ${y + 1.3}l3.2-2.6`, '#452c1e', 0.9)]
/** Graduations around a dial, every fifth one long. */
const marks = (count: number, start: number, step: number, r: number, long: number, x = cx, y = cy) => times(count, i =>
  line(`M${x} ${y - r}v${i % 5 ? 3 : long}`, i % 5 ? '#b09777' : '#ffe4ad', i % 5 ? 0.85 : 1.45, turn(start + i * step, x, y)))

const lift = (f: number, hue: string, down: boolean) => {
  const y = 64 - 49 * (down ? 1 - f : f)
  return svg`<rect x="43" y="4" width="22" height="72" rx="10" fill="#08060d" stroke=${brass} stroke-width="1.5"/>
    <rect x="47" y="8" width="14" height="64" rx="6" fill="#211929" stroke="#664a3b"/>
    <rect x="51" y="9" width="6" height="62" fill=${metal} rx="3"/>
    <rect x="52.5" y=${down ? 10 : y} width="3" height=${Math.max(0, down ? y - 10 : 70 - y)} fill=${hue}/>
    ${times(21, i => line(`M38 ${15 + i * 2.45}h-${i % 5 ? 4 : 10}M70 ${15 + i * 2.45}h${i % 5 ? 4 : 10}`, i % 5 ? '#a99174' : '#f9d89b', i % 5 ? 0.7 : 1.4))}
    <g transform=${`translate(54 ${y}) scale(1 ${down ? -1 : 1})`}>${dot(0, 0, 25, glow)}
      <path d="M-19 3V-3L0-10 19-3V3L0-2Z" fill=${metal} stroke="#120e17" stroke-width="1.6"/>
      ${line('M-18-2L0-9L18-2', '#f8dea4')}${line('M-17 3L0-3L17 3', brass, 1.7)}${cap(0, 0, 6)}</g>`
}
const fan = (f: number, hue: string) => {
  const angle = 10 + f * 58, r = angle * Math.PI / 180, u = Math.sin(r) * 46, v = Math.cos(r) * 46
  return svg`<path d="M3 46A54 54 0 0 1 105 46L54 65Z" fill="#100e16" stroke="#554138"/>
    ${line('M3 46A54 54 0 0 1 105 46', brass, 2)}${marks(31, -67.5, 4.5, 52, 6, 54, 64)}
    <path d=${`M54 64L${54 - u} ${64 - v}a46 46 0 0 1 ${2 * u} 0Z`} fill=${glow} stroke=${hue} stroke-width="1.2"/>
    <g opacity=".54">${times(9, i => line('M54 64V19', hue, i === 4 ? 1.6 : 1, turn((i - 4) * angle / 4, 54, 64)))}</g>
    ${[-angle, angle].map(a => svg`<g transform=${turn(a, 54, 64)}>${line('M54 65V17', '#120a0a', 5)}${line('M54 65V16', metal, 3.4)}
      ${line('M53.5 58V17', '#f8dea8')}${cap(54, 17, 3.6)}</g>`)}
    ${line('M32 69H76', brass, 3)}${screw(33, 69)}${screw(75, 69)}${cap(54, 64, 7)}`
}
const wave = (f: number, hue: string) => {
  const d = times(85, j => {
    const p = j / 84
    return `${j ? 'L' : 'M'}${j + 12} ${(40 - 14 * Math.sin(p * (1 + 5 * f) * Math.PI * 2) * Math.sin(p * Math.PI) ** 0.45).toFixed(1)}`
  }).join('')
  return svg`<rect x="4" y="15" width="100" height="50" rx="19" fill="url(#face)" stroke=${brass} stroke-width="1.7"/>
    ${line('M11 40h86', '#79664e', 1, '', '2 4')}${times(21, i => line(`M${14 + i * 4} 61v-${i % 5 ? 2 : 5}`, '#d7b77c'))}
    <g opacity=".15">${line(d, hue, 5)}</g>${line(d, hue, 1.7)}
    <path d="M9 36Q10 17 24 17H85Q96 17 100 30L9 41Z" fill="url(#lens)"/>${cap(12 + 84 * f, 62)}`
}
const slide = (f: number, hue: string, back: boolean) => {
  const x = 14 + f * 80
  return svg`<g transform=${`translate(54 23) scale(${back ? -1 : 1} 1)`}>
      ${times(4, i => line(`M${7 * i - 27} -5l6 5-6 5`, i > 1 ? hue : '#cfa968', 1.75))}${line('M-26 0H31', 'url(#ivory)', 1.6)}
      <path d="M19-6L38 0 19 6 24 0Z" fill="url(#ivory)"/></g>
    ${line('M12 44H96', '#080610', 9)}${line('M12 44H96', '#b98a50', 4)}${line('M12 43H96', '#ffebbf', 0.8)}
    ${times(21, i => line(`M${14 + i * 4} 53v${i % 5 ? 4 : 9}`, i % 5 ? '#a2896c' : '#ffe4ad', i % 5 ? 0.8 : 1.5))}
    ${screw(8, 44)}${screw(100, 44)}${dot(x, 44, 20, glow)}${cap(x, 44, 7)}`
}

const wheel = times(36, i => line('M54 17v5', `hsl(${i * 10} 80% 68%)`, 4, turn(i * 10)))
const coil = times(108, j => {
  const angle = j * 0.144, r = 1.8 + 0.18 * j
  return `${j ? 'L' : 'M'}${(cx + Math.sin(angle) * r).toFixed(1)} ${(cy + Math.cos(angle) * r).toFixed(1)}`
}).join('')

/** The five round ones share a case. */
const dial = (form: RegulatorForm, f: number, hue: string, value: number) => {
  const angle = 270 * f - 135, r = 5 + f * 15
  const knob = (a: number) => svg`<g transform=${turn(a)}>${cap(54, 12, 3.9)}</g>`
  const inside = () => {
    switch (form) {
      case 'clock': return svg`${marks(60, 0, 6, 28.5, 5)}
        <circle cx="54" cy="40" r="20" fill="none" stroke=${hue} stroke-width="2" stroke-dasharray=${`${f * 125.66} 126`} transform=${turn(-90)}/>
        <g transform=${turn(360 * f)}><path d="M54 13L57 40L55 49H53L51 40Z" fill=${brass} stroke="#ffdda4" stroke-width=".65"/></g>${cap(54, 40, 4.5)}`
      case 'lens': return svg`${marks(31, -135, 9, 29, 5)}${dot(54, 40, 27, glow)}
        ${times(8, i => line(`M54 19Q${54 + r} 22 ${54 + r} 40`, '#f6dcac9c', 1, turn(i * 45)))}
        ${dot(54, 40, r, '#100c19', '#edd6b2', 0.95)}${dot(54, 40, r - 1, bead)}${dot(54, 40, 2, '#fff1de')}${knob(angle)}`
      case 'glow': return svg`${marks(31, -135, 9, 29, 5)}${dot(54, 40, 27, glow)}
        ${times(16, i => line(`M54 ${38 - r}V${37 - r - (i % 2 ? 2 : 5)}`, hue, 1.35, turn(i * 22.5)))}
        ${dot(54, 40, r, '#100c19', '#edd6b2', 0.95)}${dot(54, 40, r - 1, bead)}${spark(54, 40, r * 0.72, '#ffffed')}${knob(angle)}`
      case 'hue': return svg`${wheel}${dot(54, 40, 17, '#100c19', '#edd6b2', 0.95)}${dot(54, 40, 14, `hsl(${360 * f} 85% 70%)`)}
        ${dot(54, 40, 14, 'url(#lens)')}${knob(360 * f)}`
      case 'scatter': return svg`${marks(31, -135, 9, 28, 4.5)}${times(25, i => dot(
          54 + Math.sin(value + i * 2.4) * Math.sqrt(i) * 4, 40 + Math.cos(value + i * 2.4) * Math.sqrt(i) * 4, i % 3 ? 0.85 : 1.6, i % 2 ? hue : '#f7d6a3'))}
        ${knob(angle)}`
      default: return svg`${marks(31, -135, 9, 28, 4.5)}<g transform=${turn(angle * 2)}>${line(coil, hue, 1.3)}
        ${line('M54 40L54 19', '#ffefc7', 1.4)}${cap(54, 40, 4)}</g>${knob(angle)}`
    }
  }
  return svg`${dot(54, 41, 36, '#0c0a11', '#09060a', 2)}${dot(54, 40, 35, brass, '#735136', 0.9)}${dot(54, 40, 32.8, '#211622', '#fae0ae', 0.7)}
    ${dot(54, 40, 30.5, 'url(#face)', brass, 1.1)}${inside()}${dot(54, 40, 30, 'url(#lens)')}
    <path d="M26 35Q43 30 73 19Q57 4 38 16Q29 22 26 35" fill="#fff" opacity=".08"/>`
}

/** Drawn 108 wide and 80 high. `f` runs from zero to one along the range. */
export function regulatorArt(form: RegulatorForm, f: number, hue: string, value: number) {
  const art = form === 'lift' || form === 'drop' ? lift(f, hue, form === 'drop')
    : form === 'fan' ? fan(f, hue) : form === 'wave' ? wave(f, hue)
    : form === 'slide' ? slide(f, hue, value < 0) : dial(form, f, hue, value)
  return svg`<defs>${brassDefs}${glowDefs(hue)}</defs>${art}`
}
