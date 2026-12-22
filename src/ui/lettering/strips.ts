import { svg, type SVGTemplateResult } from 'lit'
import type { LabelStyle } from '../../sim/macro-look'
import { dice, underline, write, type Pen, type Writing } from './pen'

/** What a label is written for. The seed names the scene and the macro. Roll
 * names just the scene, so every strip on a panel comes off one roll. */
export interface StripOptions {
  text: string
  seed: string
  roll: string
  /** 0 for the first group of a panel, 1 for the next. */
  tone: number
  /** The widest a label may be, in pixels. */
  room: number
}
export interface Strip {
  width: number
  height: number
  /** Degrees the strip was put on crooked. */
  tilt: number
  art: SVGTemplateResult
}

type Random = () => number
const near = (random: Random, middle: number, reach: number) => middle + (random() * 2 - 1) * reach
const pick = <T>(random: Random, values: readonly T[]) => values[Math.floor(random() * values.length)]!
const f = (n: number) => Math.round(n * 100) / 100

interface Setting {
  /** Lines of writing, or the plain text when the alphabet lacks a letter. */
  lines: { text: string; writing: Writing | undefined }[]
  /** Pixels in one unit of the letter. */
  scale: number
  width: number
  height: number
}

/** The space nearest the middle, so a long name breaks into two even lines. */
function halves(text: string): [string, string] {
  const middle = text.length / 2
  let at = -1
  for (let i = 1; i < text.length - 1; ++i)
    if (text[i] === ' ' && (at < 0 || Math.abs(i - middle) < Math.abs(at - middle))) at = i
  return at < 0 ? [text.slice(0, Math.ceil(middle)), text.slice(Math.ceil(middle))] : [text.slice(0, at), text.slice(at + 1)]
}

/** The system's own type is about this wide, in letter heights. Han and kana
 * fill a square. */
const square = (sign: string) => sign.charCodeAt(0) > 0x2e7f
const typed = (text: string, wide: number) =>
  [...text].reduce((sum, sign) => sum + (square(sign) ? 1 : wide), 0) * 100 / 0.72

/** Advances in a bold book face, in letter heights. Every serif is close to
 * these, so fitting a name to its plate never visibly stretches a letter. */
const serifs: ReadonlyMap<string, number> = new Map(([
  ["ijl .,:;'’!·", 0.3], ['ft-()', 0.36], ['cersz', 0.45], ['agovxy0123456789', 0.52], ['bdhknpqu', 0.58], ['w', 0.78], ['m', 0.86],
  ['IJ', 0.4], ['EFLPS', 0.62], ['ABCRTXYZ', 0.7], ['DGHKNOQUV&', 0.79], ['MW', 0.98],
] as const).flatMap(([signs, wide]) => [...signs].map(sign => [sign, wide] as const)))
const booked = (text: string) => [...text].reduce((sum, sign) => sum + (square(sign) ? 1 : serifs.get(sign) ?? 0.6), 0)

/** Squeeze the hand, then write a little smaller, then use two lines. This is
 * the order a person tries when a name will not fit on the tape. */
function fit(text: string, pen: Pen, seed: string, room: number, cap: number): Setting {
  const attempt = (line: string, size: number) => {
    let found: Writing | undefined
    for (const squeeze of [1, 0.92, 0.84, 0.76, 0.7]) {
      found = write(line, { ...pen, set: (pen.set ?? 1) * squeeze, track: (pen.track ?? (pen.letters === 'Machine' ? 24 : 0)) * squeeze }, seed)
      if (!found || found.width * size / 100 <= room) break
    }
    return { text: line, writing: found, width: found?.width ?? typed(line, 0.56) }
  }
  const one = attempt(text, cap)
  const size = Math.min(cap, room * 100 / one.width)
  if (size >= cap * 0.8 || text.length < 4)
    return { lines: [one], scale: size / 100, width: one.width * size / 100, height: size }
  const small = cap * 0.63
  const lines = halves(text).map(line => attempt(line, small))
  const widest = Math.max(...lines.map(line => line.width))
  const scale = Math.min(small / 100, room / widest)
  return { lines, scale, width: widest * scale, height: scale * 236 }
}

/** Place the written lines in a box. Colour and pen texture are left to the
 * caller, which wraps this group. */
function inscribe(set: Setting, x: number, y: number, align: 'start' | 'middle' = 'start', even?: Pen, font?: string) {
  const { lines, scale } = set
  return lines.map(({ text, writing }, i) => {
    const top = y + i * scale * 136
    if (!writing) {
      const size = scale * 100 / 0.72, wide = Math.min(set.width, typed(text, 0.56) * scale)
      return svg`<text x=${f(align === 'middle' ? x + set.width / 2 : x)} y=${f(top + scale * 100)} font-size=${f(size)}
        text-anchor=${align} textLength=${f(wide)} lengthAdjust="spacingAndGlyphs"
        style=${`font-family:${font ?? "'Segoe Print','Bradley Hand','Chalkboard SE',sans-serif"};font-weight:600`}>${text}</text>`
    }
    const left = align === 'middle' ? x + (set.width - writing.width * scale) / 2 : x
    return svg`<g transform=${`translate(${f(left)} ${f(top)}) scale(${f(scale * 100) / 100})`}>${
      even ? svg`<path d=${writing.strokes.join('')} fill="none" stroke="currentColor" stroke-width=${even.width}
          stroke-linecap=${even.bridges ? 'butt' : 'round'} stroke-linejoin=${even.bridges ? 'miter' : 'round'}/>`
        : writing.strokes.map(d => svg`<path d=${d}/>`)
    }</g>`
  })
}

/** The ragged side of paper that was ripped, from top to bottom. */
function tear(random: Random, x: number, height: number, rough: number) {
  const lean = near(random, 0, 1.6 * rough), points: [number, number][] = []
  const a = random() * 6, b = random() * 6
  for (let y = 0; y < height; y += 0.9 + random() * 1.5) {
    const t = y / height
    const wave = Math.sin(t * 5 + a) * 0.9 + Math.sin(t * 13 + b) * 0.45
    const fibre = random() < 0.13 ? near(random, 0, 1.5) : near(random, 0, 0.42)
    points.push([x + (t - 0.5) * lean + (wave + fibre) * rough, y])
  }
  points.push([x + 0.5 * lean + near(random, 0, 0.8) * rough, height])
  return points
}
const join = (points: [number, number][]) => points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')
const outline = (left: [number, number][], right: [number, number][]) => `M${join(left)}L${join([...right].reverse())}Z`

/** Short strokes across the length of a strip: the ridges in crepe paper. */
function ridges(random: Random, width: number, height: number, every: number) {
  let dark = '', light = ''
  for (let x = random() * every; x < width; x += every * (0.4 + random() * 1.2)) {
    const from = random() < 0.4 ? random() * height * 0.5 : 0
    const to = random() < 0.4 ? height * (0.5 + random() * 0.5) : height
    const mark = `M${f(x)} ${f(from)}q${f(near(random, 0, 0.7))} ${f((to - from) / 2)} ${f(near(random, 0, 0.5))} ${f(to - from)}`
    if (random() < 0.56) dark += mark
    else light += mark
  }
  return { dark, light }
}

const marker: Pen = { letters: 'Capitals', width: 14, flat: 0.7, hold: 40, wander: 1, pool: 0.2, slant: 3 }
const paperInk = ['#15171b', '#821814', '#15357c', '#174c2b']

/** Torn crepe tape with a name in marker. */
function maskingTape({ text, seed, roll, tone, room }: StripOptions): Strip {
  const random = dice(seed), batch = dice(roll)
  const tape = pick(batch, [
    ['#ecdca9', '#dfca8b'], ['#ecdca9', '#dfca8b'], ['#e2ca8c', '#cfb26c'], ['#f1ebd8', '#e2dac0'],
  ] as const)
  const height = 25
  const written = fit(text, marker, seed, room - 19, 13.4)
  const before = near(random, 8, 2), after = near(random, 10, 3)
  const width = Math.min(room, written.width + before + after)
  const left = tear(random, 2, height, 1), right = tear(random, width - 2, height, 1)
  const shape = outline(left, right)
  const crepe = ridges(random, width, height, 1.5)
  const top = (height - written.height) / 2 + near(random, 0.2, 0.6)
  const ink = paperInk[tone ? 1 + (Math.floor(batch() * 2) + tone - 1) % 3 : 0]!
  const crease = near(random, width * 0.55, width * 0.35), stain = near(random, width * 0.5, width * 0.4)
  return {
    width, height, tilt: near(random, 0, 1.5),
    art: svg`<defs>
        <linearGradient id="paper" x2="0" y2="1"><stop stop-color=${tape[0]}/><stop offset=".7" stop-color=${tape[0]}/><stop offset="1" stop-color=${tape[1]}/></linearGradient>
        <radialGradient id="stain"><stop stop-color="#a67a2c" stop-opacity=".3"/><stop offset="1" stop-color="#a67a2c" stop-opacity="0"/></radialGradient>
        <clipPath id="cut"><path d=${shape}/></clipPath>
      </defs>
      <path d=${shape} fill="url(#paper)"/>
      <g clip-path="url(#cut)">
        <ellipse cx=${f(stain)} cy=${f(random() * height)} rx=${f(9 + random() * 14)} ry="9" fill="url(#stain)"/>
        <path d=${`M${f(crease)} -1l${f(near(random, 0, 9))} ${height + 2}`} stroke="#fffdf0" stroke-width="1.6" opacity=".5"/>
        <path d=${`M${f(crease + 1.3)} -1l${f(near(random, 0, 9))} ${height + 2}`} stroke="#7a5a20" stroke-width=".7" opacity=".3"/>
        <g fill=${ink} fill-opacity=".92" color=${ink} transform=${`rotate(${f(near(random, -0.4, 1))} ${f(width / 2)} ${height / 2})`}>${inscribe(written, before, top)}</g>
        <path d=${crepe.dark} stroke="#6f5220" stroke-width=".55" fill="none" opacity=".17"/>
        <path d=${crepe.light} stroke="#fffbe9" stroke-width=".6" fill="none" opacity=".34"/>
        <path d=${`M0 .5H${f(width)}`} stroke="#fffdf2" stroke-width=".8" opacity=".6"/>
        <path d=${`M0 ${height - 0.4}H${f(width)}`} stroke="#6b4c14" stroke-width=".7" opacity=".34"/>
      </g>
      <path d=${`M${join(left)}M${join(right)}`} fill="none" stroke="#fffcec" stroke-width=".7" opacity=".75"/>`,
  }
}

/** Black cloth tape and a silver paint pen. */
function clothTape({ text, seed, roll, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 26
  const written = fit(text, { letters: 'Capitals', width: 13, wander: 0.85, pool: 0.34, slant: -1, set: 1.02 }, seed, room - 21, 13)
  const before = near(random, 10, 2), after = near(random, 10, 2)
  const width = Math.min(room, written.width + before + after)
  const left = tear(random, 2.4, height, 0.6), right = tear(random, width - 2.4, height, 0.6)
  const shape = outline(left, right)
  // Threads pull out of the weave where cloth tape is torn.
  let threads = ''
  for (const [side, away] of [[left, -1], [right, 1]] as const)
    for (const [x, y] of side) if (random() < 0.62)
      threads += `M${f(x)} ${f(y)}q${f(away * (1 + random() * 2))} ${f(near(random, 0, 1))} ${f(away * (1.2 + random() * 3.4))} ${f(near(random, 0.4, 1.6))}`
  const ink = ['#eef0ec', '#f3cb62', '#8fd6e8'][tone % 3]!
  const patch = pick(dice(roll), ['#1c1d1f', '#1c1d1f', '#23211f'])
  return {
    width, height, tilt: near(random, 0, 1.3),
    art: svg`<defs>
        <pattern id="weave" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
          <path d="M0 .55H2.2M0 1.65H2.2" stroke="#fff" stroke-opacity=".085" stroke-width=".6"/>
          <path d="M.55 0V1.1M1.65 1.1V2.2" stroke="#000" stroke-opacity=".5" stroke-width=".7"/>
        </pattern>
        <linearGradient id="sheen" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
        <clipPath id="cut"><path d=${shape}/></clipPath>
      </defs>
      <path d=${threads} stroke="#55565a" stroke-width=".55" fill="none"/>
      <path d=${shape} fill=${patch}/>
      <path d=${shape} fill="url(#weave)"/>
      <path d=${shape} fill="url(#sheen)"/>
      <g clip-path="url(#cut)"><g fill=${ink} color=${ink}>${inscribe(written, before, (height - written.height) / 2)}</g>
        <path d=${`M0 .4H${f(width)}`} stroke="#fff" stroke-width=".7" opacity=".26"/></g>`,
  }
}

/** Bright tape from the floor of a stage, cut with scissors. */
function stageTape({ text, seed, roll, tone, room }: StripOptions): Strip {
  const random = dice(seed), batch = dice(roll), height = 24
  const start = Math.floor(batch() * 4)
  const color = ['#ff5fa8', '#c6ff3d', '#ff9a2e', '#4df0ff'][(start + tone) % 4]!
  const written = fit(text, { letters: 'Capitals', width: 18, flat: 0.4, hold: 38, wander: 0.9, pool: 0.05, slant: 4, set: 0.96 }, seed, room - 18, 13)
  const width = Math.min(room, written.width + 18)
  const a = near(random, 0, 3), b = near(random, 0, 3)
  const shape = `M${f(3 + a)} 0H${f(width - 3 + b)}L${f(width - 3 - b)} ${height}H${f(3 - a)}Z`
  return {
    width, height, tilt: near(random, 0, 1.6),
    art: svg`<defs>
        <pattern id="weave" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 .5H2M0 1.5H2" stroke="#000" stroke-opacity=".07" stroke-width=".5"/><path d="M.5 0V1M1.5 1V2" stroke="#fff" stroke-opacity=".28" stroke-width=".5"/></pattern>
      </defs>
      <path class="glow" d=${shape} fill=${color}/>
      <path d=${shape} fill=${color}/><path d=${shape} fill="url(#weave)"/>
      <g fill="#111216" color="#111216">${inscribe(written, 9, (height - written.height) / 2)}</g>
      <path d=${`M${f(3 + a)} .4H${f(width - 3 + b)}`} stroke="#fff" stroke-width=".8" opacity=".6"/>`,
  }
}

/** Plastic tape from a hand-held embosser. Stretched plastic turns white. */
function embossedTape({ text, seed, roll, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 20
  const pen: Pen = { letters: 'Machine', width: 17, even: true, track: 46, set: 0.94 }
  const written = fit(text, pen, seed, room - 15, 9.4)
  const width = Math.min(room, written.width + 15)
  const colors = pick(dice(roll), [['#16171a', '#941015'], ['#941015', '#16171a'], ['#123a7c', '#941015'], ['#7a2d05', '#16171a']] as const)
  const color = colors[tone % 2]!
  const x = (width - written.width) / 2, y = (height - written.height) / 2
  return {
    width, height, tilt: near(random, 0, 0.9),
    art: svg`<defs>
        <linearGradient id="gloss" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".1" stop-color="#fff" stop-opacity=".2"/><stop offset=".42" stop-color="#fff" stop-opacity=".05"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>
        <filter id="stress" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation=".9"/></filter>
      </defs>
      <rect width=${f(width)} height=${height} rx="1" fill=${color}/>
      <g color="#fff" opacity=".5" filter="url(#stress)">${inscribe(written, x, y, 'middle', { ...pen, width: 30 })}</g>
      <rect width=${f(width)} height=${height} rx="1" fill="url(#gloss)"/>
      <g color="#000" opacity=".35" transform="translate(.5 .7)">${inscribe(written, x, y, 'middle', pen)}</g>
      <g fill="#fbfcfa" color="#fbfcfa">${inscribe(written, x, y, 'middle', pen, 'Arial,sans-serif')}</g>
      <path d=${`M${f(near(random, 3.4, 0.5))} 0v${height}`} stroke="#000" stroke-width=".5" opacity=".35"/>
      <path d=${`M${f(width - near(random, 3.4, 0.5))} 0v${height}`} stroke="#000" stroke-width=".5" opacity=".35"/>`,
  }
}

/** Letters cut into the panel and filled with paint. */
function engraved({ text, seed, tone, room }: StripOptions): Strip {
  const pen: Pen = { letters: 'Machine', width: 13, even: true, track: 40, set: 1.02 }
  const written = fit(text, pen, seed, room - 4, 9.2), height = 22
  const y = height - 7 - written.height
  return {
    width: written.width + 4, height, tilt: 0,
    art: svg`<g color="var(--wall-light)" opacity=".75" transform="translate(.6 .8)">${inscribe(written, 2, y, 'middle', pen)}</g>
      <g fill="currentColor" color=${tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)'}>${inscribe(written, 2, y, 'middle', pen, 'Arial,sans-serif')}</g>`,
  }
}

const screw = (x: number, y: number, r: number, turn: number, metal = ['#f4f2ea', '#8d8b84', '#4a4945']) => svg`
  <circle cx=${f(x + 0.4)} cy=${f(y + 0.6)} r=${r} fill="#000" opacity=".4"/>
  <circle cx=${f(x)} cy=${f(y)} r=${r} fill=${metal[1]!}/>
  <path d=${`M${f(x - r * 0.8)} ${f(y + r * 0.4)}A${f(r * 0.9)} ${f(r * 0.9)} 0 0 1 ${f(x + r * 0.4)} ${f(y - r * 0.8)}`} stroke=${metal[0]!} stroke-width=${f(r * 0.34)} fill="none"/>
  <path d=${`M${f(-r * 0.78)} 0H${f(r * 0.78)}`} transform=${`translate(${f(x)} ${f(y)}) rotate(${f(turn)})`} stroke=${metal[2]!} stroke-width=${f(r * 0.38)}/>`

/** Two-colour laminate, cut through to the core and screwed down. */
function screwPlate({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 22
  const pen: Pen = { letters: 'Machine', width: 14, even: true, track: 34 }
  const written = fit(text, pen, seed, room - 27, 9.4)
  const width = Math.min(room, Math.max(62, written.width + 29))
  const [face, edge, ink] = ([['#f4f1e6', '#15171a', '#15171a'], ['#9c1f1a', '#f4f1e6', '#fdf9ee'], ['#1d5a3c', '#f4f1e6', '#fdf9ee']] as const)[tone % 3]!
  return {
    width, height, tilt: near(random, 0, 0.35),
    art: svg`<rect width=${f(width)} height=${height} rx="1.6" fill=${edge}/>
      <rect x=".9" y=".9" width=${f(width - 1.8)} height=${height - 1.8} rx="1" fill=${face}/>
      <path d=${`M1 ${height - 1}V1H${f(width - 1)}`} fill="none" stroke="#fff" stroke-width=".7" opacity=".6"/>
      <g fill=${ink} color=${ink}>${inscribe(written, (width - written.width) / 2, (height - written.height) / 2, 'middle', pen, 'Arial,sans-serif')}</g>
      ${screw(6.4, height / 2, 2.7, random() * 180)}${screw(width - 6.4, height / 2, 2.7, random() * 180)}`,
  }
}

/** Etched brass with black enamel in the letters. */
function brassPlate({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 22
  const pen: Pen = { letters: 'Machine', width: 12.5, even: true, track: 40 }
  const written = fit(text, pen, seed, room - 22, 8.8)
  const width = Math.min(room, Math.max(58, written.width + 24))
  const ink = tone % 2 ? '#6d1410' : '#1d1405', cut = 3
  const shape = (d: number) => `M${cut + d} ${d}H${f(width - cut - d)}A${cut} ${cut} 0 0 0 ${f(width - d)} ${cut + d}V${height - cut - d}A${cut} ${cut} 0 0 0 ${f(width - cut - d)} ${height - d}H${cut + d}A${cut} ${cut} 0 0 0 ${d} ${height - cut - d}V${cut + d}A${cut} ${cut} 0 0 0 ${cut + d} ${d}Z`
  let brush = ''
  for (let i = 0; i < 26; ++i) brush += `M${f(random() * width * 0.8)} ${f(random() * height)}h${f(8 + random() * width * 0.4)}`
  return {
    width, height, tilt: 0,
    art: svg`<defs><linearGradient id="brass" x2="1" y2=".5"><stop stop-color="#e9cd84"/><stop offset=".3" stop-color="#d3ab58"/><stop offset=".52" stop-color="#f0dba0"/><stop offset=".8" stop-color="#c99f4c"/><stop offset="1" stop-color="#dcb966"/></linearGradient>
        <clipPath id="cut"><path d=${shape(0)}/></clipPath></defs>
      <path d=${shape(0)} fill="url(#brass)"/>
      <path d=${brush} stroke="#fff3cd" stroke-width=".35" opacity=".5" clip-path="url(#cut)"/>
      <path d=${shape(1.9)} fill="none" stroke=${ink} stroke-width=".55" opacity=".8"/>
      <path d=${shape(0.3)} fill="none" stroke="#fff2c4" stroke-width=".6" opacity=".7"/>
      <g fill=${ink} color=${ink}>${inscribe(written, (width - written.width) / 2, (height - written.height) / 2, 'middle', pen, 'Georgia,serif')}</g>
      ${[5.6, width - 5.6].map(x => svg`<circle cx=${f(x)} cy=${height / 2} r="1.25" fill="#8a6524"/><circle cx=${f(x - 0.3)} cy=${height / 2 - 0.3} r=".7" fill="#fbe6ad"/>`)}`,
  }
}

/** A soft stick on a rough face. The panel supplies the grain it misses. */
function chalk({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 25
  const pen: Pen = { letters: 'Print', width: 14, flat: 0.75, hold: 20, wander: 1.15, pool: 0.05, slant: 4 }
  const written = fit(text, pen, seed, room - 6, 14)
  const width = written.width + 6
  const ink = ['var(--wall-ink)', 'color-mix(in srgb, var(--wall-ink) 45%, var(--wall-mark))'][tone % 2]!
  return {
    width, height, tilt: near(random, -0.5, 1.1),
    art: svg`<defs>
        <filter id="grain" x="-4%" y="-20%" width="108%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".95 .7" numOctaves="2" seed=${Math.floor(random() * 90)} result="n"/>
          <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4.6 3.45" result="holes"/>
          <feComposite in="SourceGraphic" in2="holes" operator="in"/>
        </filter></defs>
      <g fill="currentColor" color=${ink} opacity=".16" transform="translate(1 .8)" filter="url(#grain)">${inscribe(written, 3, 5)}</g>
      <g fill="currentColor" color=${ink} filter="url(#grain)">${inscribe(written, 3, 5)}</g>`,
  }
}

/** Clear film leader with wax pencil on it. */
function filmLeader({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 27
  const pen: Pen = { letters: 'Capitals', width: 14, flat: 0.8, wander: 1.1, pool: 0.08, slant: 6, set: 0.98 }
  const written = fit(text, pen, seed, room - 14, 10.6)
  const width = Math.min(room, Math.max(54, written.width + 14))
  const ink = tone % 2 ? '#ffcf5e' : '#fff3e4'
  const holes = Array.from({ length: Math.ceil(width / 6.2) }, (_, i) => i * 6.2 + near(random, 0, 0) - 2)
  return {
    width, height, tilt: near(random, 0, 1),
    art: svg`<defs><clipPath id="cut"><rect width=${f(width)} height=${height} rx=".6"/></clipPath>
        <linearGradient id="gloss" x2="1" y2=".4"><stop stop-color="#fff" stop-opacity=".18"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity=".1"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <g clip-path="url(#cut)">
        <rect width=${f(width)} height=${height} fill="#171011"/>
        ${holes.map(x => svg`<rect x=${f(x)} y="1.6" width="3.3" height="2.8" rx=".7" fill="var(--wall-base)"/><rect x=${f(x)} y=${height - 4.4} width="3.3" height="2.8" rx=".7" fill="var(--wall-base)"/>`)}
        <path d=${`M0 .3H${f(width)}M0 ${height - 0.3}H${f(width)}`} stroke="#ffb59c" stroke-width=".5" opacity=".4"/>
        <g fill=${ink} color=${ink} fill-opacity=".95">${inscribe(written, (width - written.width) / 2, (height - written.height) / 2 + 0.2)}</g>
        <rect width=${f(width)} height=${height} fill="url(#gloss)"/>
      </g>`,
  }
}

/** Slow, light capitals between ruled lines. */
function drafting({ text, seed, tone, room }: StripOptions): Strip {
  const pen: Pen = { letters: 'Capitals', width: 9.5, wander: 0.4, pool: 0.3, slant: 7, set: 1.04, track: 8 }
  const written = fit(text, pen, seed, room - 12, 10.6), height = 23
  const width = Math.min(room, written.width + 12), top = height - 5.6 - written.height
  return {
    width, height, tilt: 0,
    art: svg`<path d=${`M0 ${f(top)}H${f(width)}`} stroke="var(--wall-ink)" stroke-width=".5" opacity=".28"/>
      <path d=${`M0 ${height - 3.4}H${f(width)}M1.4 ${height - 1.4}l3 -4M${f(width - 4.4)} ${height - 1.4}l3 -4`} stroke="var(--wall-ink)" stroke-width=".8" opacity=".85"/>
      <g fill="currentColor" color=${tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)'}>${inscribe(written, 6, top)}</g>`,
  }
}

/** A narrator's box from a comic, never quite square. */
function captionBox({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 26
  const pen: Pen = { letters: 'Capitals', width: 15.5, flat: 0.62, hold: 55, wander: 0.55, pool: 0.06, slant: 8 }
  const written = fit(text, pen, seed, room - 19, 12.2)
  const width = Math.min(room, written.width + 18)
  const j = () => near(random, 0, 1.3)
  const box = `M${f(2 + j())} ${f(2 + j())}L${f(width - 3 + j())} ${f(2 + j())}L${f(width - 3 + j())} ${f(height - 4 + j())}L${f(2 + j())} ${f(height - 4 + j())}Z`
  const fill = ['#ffd83a', '#9fe0ff', '#ffb3c6'][tone % 3]!
  return {
    width, height, tilt: near(random, 0, 0.8),
    art: svg`<path d=${box} transform="translate(2.4 2.6)" fill="#17130f"/>
      <path d=${box} fill=${fill} stroke="#17130f" stroke-width="2" stroke-linejoin="round"/>
      <g fill="#17130f" color="#17130f">${inscribe(written, (width - written.width) / 2 - 0.5, (height - written.height) / 2 - 1)}</g>`,
  }
}

/** An ivory tab that tips when an organist presses it. Reeds are red. */
function stopTab({ text, tone, room }: StripOptions): Strip {
  const height = 24, size = 13.4
  const span = (line: string, type: number) => booked(line) * type
  const long = span(text, size) > room - 14
  const lines = long && text.length > 9 ? halves(text) : [text]
  const type = lines.length > 1 ? 9.6 : size
  const wide = Math.min(room - 12, Math.max(...lines.map(line => span(line, type))))
  const width = Math.min(room, Math.max(64, wide + 16)), ink = tone % 2 ? '#a01c14' : '#191512'
  return {
    width, height, tilt: 0,
    art: svg`<defs><linearGradient id="ivory" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset=".56" stop-color="#f6ecd6"/><stop offset=".74" stop-color="#e3d2ae"/><stop offset="1" stop-color="#b99d6c"/></linearGradient></defs>
      <rect width=${f(width)} height=${height} rx="3.4" fill="#120c07"/>
      <rect x=".6" y=".4" width=${f(width - 1.2)} height=${height - 1.4} rx="3" fill="url(#ivory)"/>
      <path d=${`M3.4 1.2H${f(width - 3.4)}`} stroke="#fff" stroke-width=".9" stroke-linecap="round"/>
      ${lines.map((line, i) => svg`<text x=${f(width / 2)} y=${f(lines.length > 1 ? 9.4 + i * 9.2 : 15.4)} text-anchor="middle" fill=${ink} font-size=${type}
        textLength=${f(Math.min(wide, span(line, type)))} lengthAdjust="spacingAndGlyphs" style="font-family:'Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif;font-weight:600">${line}</text>`)}`,
  }
}

/** Paint sprayed through a cut card. Some always creeps under. */
function stencil({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 24
  const pen: Pen = { letters: 'Machine', width: 23, even: true, bridges: true, track: 36, set: 0.98 }
  const written = fit(text, pen, seed, room - 6, 12.4)
  const width = written.width + 6, y = (height - written.height) / 2
  const ink = tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)'
  return {
    width, height, tilt: near(random, 0, 0.7),
    art: svg`<defs>
        <filter id="mist" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>
        <filter id="worn" x="-2%" y="-10%" width="104%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed=${Math.floor(random() * 90)}/>
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 4.3" result="holes"/>
          <feComposite in="SourceGraphic" in2="holes" operator="in"/>
        </filter></defs>
      <g color=${ink} opacity=".3" filter="url(#mist)">${inscribe(written, 3, y, 'middle', pen)}</g>
      <g fill="currentColor" color=${ink} filter="url(#worn)">${inscribe(written, 3, y, 'middle', pen, 'Impact,sans-serif')}</g>`,
  }
}

/** A fat marker straight on the box. */
function markerOnly({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 26
  const pen: Pen = { letters: 'Print', width: 17, flat: 0.5, hold: 42, wander: 1.15, pool: 0.1, slant: 5 }
  const written = fit(text, pen, seed, room - 6, 14.6)
  const width = written.width + 6, y = 4
  const ink = tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)'
  return {
    width, height, tilt: near(random, -0.6, 1.4),
    art: svg`<g fill="currentColor" fill-opacity=".94" color=${ink}>${inscribe(written, 3, y)}
      ${written.lines.length === 1 && random() < 0.6 ? svg`<path transform=${`translate(${f(4 + random() * 3)} ${f(y + 18.4)}) scale(.12)`}
        d=${underline((written.width - 9) / 0.12, { ...pen, width: 13 }, seed)}/>` : null}</g>`,
  }
}

/** A slip of handmade paper and a wet brush. */
function paperSlip({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 27
  const pen: Pen = { letters: 'Capitals', width: 21, flat: 0.3, hold: 62, wander: 1.05, pool: 0.18, flick: 0.3, slant: 1 }
  const written = fit(text, pen, seed, room - 20, 13)
  const width = Math.min(room, written.width + 20)
  const left = tear(random, 1.4, height, 0.42), right = tear(random, width - 1.4, height, 0.42)
  const shape = outline(left, right)
  let fibres = ''
  for (let i = 0; i < 12; ++i)
    fibres += `M${f(random() * width)} ${f(random() * height)}q${f(near(random, 3, 5))} ${f(near(random, 0, 4))} ${f(near(random, 6, 9))} ${f(near(random, 0, 5))}`
  const ink = tone % 2 ? '#a3221b' : '#14110f'
  return {
    width, height, tilt: near(random, 0, 1),
    art: svg`<defs><linearGradient id="washi" x2="1" y2="1"><stop stop-color="#fbf6e8"/><stop offset="1" stop-color="#ece2c8"/></linearGradient><clipPath id="cut"><path d=${shape}/></clipPath></defs>
      <path d=${shape} fill="url(#washi)"/>
      <path d=${fibres} clip-path="url(#cut)" stroke="#a68f5e" stroke-width=".4" fill="none" opacity=".55"/>
      <g fill=${ink} color=${ink} fill-opacity=".95">${inscribe(written, 9, (height - written.height) / 2)}</g>`,
  }
}

/** One pass of ink through a mesh, with a rule to its control. */
function silkscreen({ text, seed, tone, room }: StripOptions): Strip {
  const pen: Pen = { letters: 'Machine', width: 14.5, even: true, track: 34 }
  const written = fit(text, pen, seed, room - 6, 9.6), height = 22
  const width = Math.max(56, written.width + 6), ink = tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)'
  return {
    width, height, tilt: 0,
    art: svg`<g fill="currentColor" color=${ink}>${inscribe(written, (width - written.width) / 2, height - 6.4 - written.height, 'middle', pen, 'Arial,sans-serif')}
      <path d=${`M.5 ${height - 0.4}V${height - 3}H${f(width - 0.5)}V${height - 0.4}`} fill="none" stroke="currentColor" stroke-width=".9" opacity=".75"/></g>`,
  }
}

/** Blue glaze on white tile, set in its own grout. */
function paintedTile({ text, seed, tone, room }: StripOptions): Strip {
  const pen: Pen = { letters: 'Machine', width: 17, even: true, track: 36 }
  const written = fit(text, pen, seed, room - 16, 10.6), height = 24
  const width = Math.min(room, written.width + 18), ink = tone % 2 ? '#a6231c' : '#0b3f7d'
  return {
    width, height, tilt: 0,
    art: svg`<defs><linearGradient id="glaze" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset=".4" stop-color="#f1f6f4"/><stop offset="1" stop-color="#d9e6e4"/></linearGradient></defs>
      <rect width=${f(width)} height=${height} rx="1.2" fill="#7c9a99"/>
      <rect x="1.2" y="1.2" width=${f(width - 2.4)} height=${height - 2.4} rx="1.4" fill="url(#glaze)"/>
      <rect x="3.2" y="3.2" width=${f(width - 6.4)} height=${height - 6.4} rx=".6" fill="none" stroke=${ink} stroke-width=".7" opacity=".55"/>
      <g fill=${ink} color=${ink}>${inscribe(written, (width - written.width) / 2, (height - written.height) / 2, 'middle', pen, 'Arial,sans-serif')}</g>
      <path d=${`M3 2.2H${f(width * 0.4)}`} stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`,
  }
}

/** Capitals cut with a chisel. The light catches the lower right wall. */
function carved({ text, tone, room }: StripOptions): Strip {
  const height = 24, caps = text.toUpperCase()
  const width = (line: string, size: number) => (booked(line) + line.length * 0.05) * size
  const one = [12.6, 11.6, 10.6].find(size => width(caps, size) * 0.9 <= room - 4)
  const lines = one || caps.length < 10 ? [caps] : halves(caps)
  const type = one ?? 9.4
  const wide = Math.min(room - 4, Math.max(...lines.map(line => width(line, type))))
  const cut = (dx: number, color: string, opacity: number) => lines.map((line, i) => svg`<text x=${f(wide / 2 + 2 + dx)}
    y=${f((lines.length > 1 ? 9.6 + i * 10 : 16.6) + dx)} text-anchor="middle" font-size=${type} fill=${color} opacity=${opacity}
    textLength=${f(Math.min(wide, width(line, type)))} lengthAdjust="spacingAndGlyphs"
    style="font-family:'Trajan Pro',Optima,Palatino,'Palatino Linotype','Times New Roman',serif;font-weight:700;letter-spacing:.05em">${line}</text>`)
  return {
    width: wide + 4, height, tilt: 0,
    art: svg`${cut(0.75, 'var(--wall-light)', 0.95)}${cut(0, tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)', 1)}`,
  }
}

/** A typed card slid into a tin frame. */
function typedCard({ text, seed, tone, room }: StripOptions): Strip {
  const random = dice(seed), height = 25, size = 11.4
  const caps = text.toUpperCase(), key = [...caps].some(square) ? 1 : 0.6
  const one = [size, 10.5, 9.7].find(size => caps.length * size * key <= room - 18)
  const lines = one ? [caps] : halves(caps)
  const type = one ?? 8.8
  const step = Math.min(type * key, (room - 18) / Math.max(...lines.map(line => line.length)))
  const wide = Math.max(...lines.map(line => line.length)) * step
  const width = Math.min(room, Math.max(66, wide + 20)), ink = tone % 2 ? '#a3221b' : '#1b1a1f'
  return {
    width, height, tilt: 0,
    art: svg`<defs><linearGradient id="tin" x2="1" y2="1"><stop stop-color="#f2efe6"/><stop offset=".4" stop-color="#a9a69b"/><stop offset=".6" stop-color="#d9d6cb"/><stop offset="1" stop-color="#77746a"/></linearGradient></defs>
      <rect width=${f(width)} height=${height} rx="2" fill="url(#tin)"/>
      <rect x="2.6" y="2.6" width=${f(width - 5.2)} height=${height - 5.2} fill="#f6efdb"/>
      <path d=${`M2.6 ${height - 2.6}V2.6H${f(width - 2.6)}`} fill="none" stroke="#3b382f" stroke-width=".9" opacity=".6"/>
      ${lines.map((line, row) => {
        const from = (width - line.length * step) / 2, y = lines.length > 1 ? 11 + row * 8.4 : 16.3
        // Each key strikes a little high, low, dark or light.
        return [...line].map((sign, i) => svg`<text x=${f(from + (i + 0.5) * step)} y=${f(y + near(random, 0, 0.45))} text-anchor="middle"
          font-size=${type} fill=${ink} opacity=${f(near(random, 0.9, 0.1))} style="font-family:'Courier New',Courier,monospace;font-weight:700">${sign}</text>`)
      })}`,
  }
}

/** A cast badge in a sign painter's script, with a tail under the word. It is
 * bright metal on a dark panel and enamel on a light one. */
function script({ text, seed, tone, room }: StripOptions): Strip {
  const pen: Pen = { letters: 'Print', width: 19, flat: 0.3, hold: 28, wander: 0.35, pool: 0.04, slant: 17, set: 0.94 }
  const written = fit(text, pen, seed, room - 12, 14.4), height = 26
  const width = written.width + 12, y = 3.4
  const lit = tone % 2 ? 'var(--wall-mark)' : 'var(--wall-ink)', shade = `color-mix(in srgb, ${lit} 74%, #000)`
  const tail = `M${f(width * 0.2)} ${height - 3.6}C${f(width * 0.42)} ${height - 6.8} ${f(width * 0.72)} ${height - 6.4} ${f(width - 1)} ${height - 9.4}C${f(width * 0.78)} ${height - 3.4} ${f(width * 0.48)} ${height - 4} ${f(width * 0.2)} ${height - 3.6}Z`
  const word = written.lines.length === 1 ? tail : ''
  return {
    width, height, tilt: -1.6,
    art: svg`<defs><linearGradient id="cast" x2="0" y2="1"><stop stop-color=${lit}/><stop offset=".55" stop-color=${shade}/><stop offset=".62" stop-color=${lit}/><stop offset="1" stop-color=${shade}/></linearGradient></defs>
      <g transform="translate(.9 1.3)" fill="#000" opacity="var(--badge-drop, .6)">${inscribe(written, 5, y)}<path d=${word}/></g>
      <g fill=${lit} stroke="#0007" stroke-width="3">${inscribe(written, 5, y)}</g>
      <g fill=${lit}>${inscribe(written, 5, y)}</g><path d=${word} fill="url(#cast)"/>`,
  }
}

const strips: Readonly<Record<Exclude<LabelStyle, 'Plain'>, (options: StripOptions) => Strip>> = {
  'Masking tape': maskingTape, 'Cloth tape': clothTape, 'Stage tape': stageTape, 'Embossed tape': embossedTape,
  Engraved: engraved, 'Screw plate': screwPlate, 'Brass plate': brassPlate, Chalk: chalk, 'Film leader': filmLeader,
  Drafting: drafting, 'Caption box': captionBox, 'Stop tab': stopTab, Stencil: stencil, Marker: markerOnly,
  'Paper slip': paperSlip, Silkscreen: silkscreen, 'Painted tile': paintedTile, Carved: carved, 'Typed card': typedCard, Script: script,
}
export type StripStyle = keyof typeof strips

/** Live values never reach this function, so a moving panel draws it once. */
export const makeStrip = (style: StripStyle, options: StripOptions) => strips[style](options)
