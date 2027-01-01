import { clamp, type IceBrush } from '@waterfallsim/studio/ui/ice-brush'

export const red = '#d4242b', navy = '#16357c', cream = '#f7f1e0'

type Span = readonly [from: number, to: number]
interface Glyph { width: number; outline: readonly Span[]; snow: Span; ice: Span }
/** Block capitals on a unit square, with the ledges where snow lies and ice hangs. */
const glyphs = {
  I: { width: .5, outline: [[0, 0], [1, 0], [1, .23], [.79, .23], [.79, .77], [1, .77], [1, 1], [0, 1], [0, .77], [.21, .77], [.21, .23], [0, .23]], snow: [0, 1], ice: [0, 1] },
  C: { width: .84, outline: [[.17, 0], [.83, 0], [1, .14], [1, .39], [.7, .39], [.7, .25], [.3, .25], [.3, .75], [.7, .75], [.7, .61], [1, .61], [1, .86], [.83, 1], [.17, 1], [0, .86], [0, .14]], snow: [.1, .9], ice: [.12, .88] },
  L: { width: .74, outline: [[0, 0], [.42, 0], [.42, .74], [.72, .74], [.72, .58], [1, .58], [1, 1], [0, 1]], snow: [0, .42], ice: [0, 1] },
  E: { width: .78, outline: [[0, 0], [1, 0], [1, .32], [.72, .32], [.72, .235], [.39, .235], [.39, .39], [.76, .39], [.76, .61], [.39, .61], [.39, .765], [.72, .765], [.72, .68], [1, .68], [1, 1], [0, 1]], snow: [0, 1], ice: [0, 1] },
} as const satisfies Record<string, Glyph>
const word = ['I', 'C', 'I', 'C', 'L', 'E'] as const, gap = .07
const total = word.reduce((sum, letter) => sum + glyphs[letter].width + gap, -gap)

/** Snow along a ledge, in soft lumps with a blue underside. */
function snow(brush: IceBrush, from: number, to: number, y: number, h: number) {
  const { ctx } = brush, w = to - from, n = Math.max(2, Math.round(w / (h * 1.5))), step = w / n
  const lumps = (low: number, high: number, end: number) => Array.from({ length: n + 1 }, (_, i) => h * (i === 0 || i === n ? end : brush.range(low, high)))
  const top = lumps(.75, 1.25, .35), under = lumps(.15, 1.15, .4), at = (list: number[], i: number) => list[i] ?? 0
  ctx.beginPath()
  ctx.moveTo(from - h * .3, y + 2)
  ctx.quadraticCurveTo(from - h * .45, y - h * .7, from + step / 2, y - at(top, 0) - h * .4)
  for (let i = 1; i < n; i++) ctx.quadraticCurveTo(from + step * i, y - at(top, i) - h * .3, from + step * (i + .5), y - (at(top, i) + at(top, i + 1)) / 2)
  ctx.quadraticCurveTo(to + h * .45, y - h * .7, to + h * .3, y + 2)
  ctx.quadraticCurveTo(to + h * .2, y + at(under, n) + h * .3, to - step / 2, y + at(under, n) * .5)
  for (let i = n - 1; i > 0; i--) ctx.quadraticCurveTo(from + step * i, y + at(under, i) * 1.7, from + step * (i - .5), y + at(under, i) * .3)
  ctx.quadraticCurveTo(from - h * .2, y + h * .5, from - h * .3, y + 2)
  ctx.closePath()
  brush.cast('rgba(10,30,80,.45)', 3, 2.5, () => brush.ink('#fff'))
  brush.clipped(() => {
    brush.rect(from - h, y - h * 2, w + h * 2, h * 4, brush.down(y - h * 1.3, y + h * 1.1, ['#ffffff', '#ffffff', '#e8f5fd', '#a6d0ee']))
    for (let i = 0; i < w / 7; i++) brush.oval(brush.range(from, to), y + brush.range(-h, h * .4), brush.range(.5, 1.2), brush.range(.5, 1), i % 3 ? '#b9dcf2' : '#fff', .8)
  })
}

function icicles(brush: IceBrush, from: number, to: number, y: number, longest: number) {
  const { ctx } = brush
  for (let x = from + brush.range(0, 4); x < to - 4;) {
    const w = Math.min(brush.range(6, 13), to - x), l = longest * brush.range(.3, 1) * (w / 13 + .3), tip = x + w * brush.range(.4, .6)
    ctx.beginPath()
    ctx.moveTo(x, y - 3)
    ctx.lineTo(x + w, y - 3)
    ctx.quadraticCurveTo(x + w * .82, y + l * .5, tip, y + l)
    ctx.quadraticCurveTo(x + w * .16, y + l * .4, x, y - 3)
    ctx.closePath()
    brush.ink(brush.linear(x, y, x + w, y + 3, ['#ffffff', '#bfe6f8', '#f6fdff', '#79bfe6']), '#1d4d92', .9)
    brush.line([x + w * .32, y, tip - 1, y + l * .7], 'white', 1.3, .95)
    x += w + brush.range(-1, 7)
  }
}

/** ICICLE in snow-capped block letters, printed in red and two blues with
 * the plates a hair out of register. */
export function paintLettering(brush: IceBrush, { x, y, width, height: h }: { x: number; y: number; width: number; height: number }) {
  const { ctx } = brush, unit = width / total, bold = clamp((h - 36) / 62), depth = Math.round(5 + bold * 6), line = 5 + bold * 6
  const each = (draw: (glyph: Glyph, at: number, w: number) => void) => {
    let at = x
    for (const letter of word) {
      const glyph = glyphs[letter]
      draw(glyph, at, glyph.width * unit)
      at += (glyph.width + gap) * unit
    }
  }
  const trace = (glyph: Glyph, at: number, w: number, dx = 0, dy = 0) => {
    ctx.beginPath()
    for (const [px, py] of glyph.outline) ctx.lineTo(at + px * w + dx, y + py * h + dy)
    ctx.closePath()
  }
  ctx.save()
  ctx.lineJoin = 'round'
  brush.cast('rgba(20,40,90,.4)', 8, 5, () => each((g, at, w) => {
    trace(g, at, w, depth, depth)
    brush.ink(navy, navy, line)
  }))
  for (let i = depth; i >= 0; i--) each((g, at, w) => {
    trace(g, at, w, i, i)
    brush.ink(undefined, i % 3 ? navy : '#1d4596', line)
  })
  each((g, at, w) => {
    trace(g, at, w)
    brush.ink(undefined, '#fffdf4', line * .82)
    trace(g, at, w, -2.2, 1.6)
    brush.ink('#5fb7dd')
  })
  const face = brush.down(y, y + h, ['#f0474a', red, '#c61c25', '#a9151e'])
  brush.seed = 88
  each((g, at, w) => {
    trace(g, at, w)
    brush.ink(face)
    brush.clipped(() => {
      // Printed dots swell toward the foot of each letter.
      for (let py = y + h * .42, row = 0; py < y + h; py += 5, row++) for (let px = at - 5 + row % 2 * 2.5; px < at + w + 5; px += 5) {
        const r = 2.5 * clamp((py - y - h * .4) / h * 1.5)
        brush.oval(px, py, r, r, '#8f1119', .55)
      }
      trace(g, at, w, 1.6, 2.4)
      brush.ink(undefined, 'rgba(255,205,190,.85)', 2)
      for (let i = 0; i < 26; i++) brush.oval(brush.range(at, at + w), brush.range(y, y + h), brush.range(.4, 1.7), brush.range(.3, 1), '#f8e3d4', brush.range(.2, .7))
    })
  })
  ctx.restore()
  brush.seed = 991
  each(({ ice: [from, to] }, at, w) => icicles(brush, at + from * w + 2, at + to * w + 3, y + h + line * .64, 11 + bold * 12))
  each(({ snow: [from, to] }, at, w) => snow(brush, at + from * w, at + to * w, y - 1, 6 + bold * 8))
  each((g, at, w) => { if (g === glyphs.L) snow(brush, at + .75 * w, at + w, y + h * .58, 3 + bold * 5) })
}

/** A name on a painted sign, printed twice so the second colour shows. */
export function paintSlogan(brush: IceBrush, x: number, y: number, size: number) {
  const font = `italic 700 ${size}px Georgia, "Liberation Serif", serif`
  brush.text('Pure as the falls.', x + 1.4, y + 1.2, font, '#6fbfe0')
  brush.text('Pure as the falls.', x, y, font, navy)
}
