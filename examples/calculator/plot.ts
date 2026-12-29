import { type DotFrame, schemes } from '@waterfallsim/sdk/dot-matrix/frame'
import { colors, domain, type Display, type Graph, type Series } from '@calculatorsimulator/sdk/model'

export const light = (d: Display) => d.skin === 'Paper' || d.skin === 'Game LCD'
export function palette(d: Display) {
  const base = schemes[d.skin]
  const inks = colors.map((hex, i) => {
    if (d.skin === 'Paper')
      return [
        0x23773b, 0xdc4514, 0x295ea2, 0xad1e62, 0x7750b4, 0x997426, 0x007e66, 0x17171f, 0xdb3636, 0x58669a,
      ][i]!
    if (d.skin === 'Aurora' || d.skin === 'Midnight') return Number.parseInt(hex.slice(1), 16)
    return base[4 - (i % 3)]!
  })
  return [...base, ...inks]
}

function label(f: DotFrame, x: number, y: number, n: number) {
  if (Math.abs(n) < 0.0001) return
  const s = String(Number(n.toFixed(4)))
  if (s.length > 6 || x < 1 || y < 1 || x + s.length * 4 >= f.width || y + 5 >= f.height) return
  f.text(x, y, s, 3)
}
function units(distance: number, pixels: number, spacing: number) {
  const needed = distance / Math.max(2, Math.round(pixels / spacing))
  const unit = 10 ** Math.floor(Math.log10(needed))
  return [1, 2, 5, 10].find(n => n * unit >= needed)! * unit
}

export interface Plot {
  g: Graph
  rows: Series[]
  display: Display
  active: number
  phase: number
  cursor: number | undefined
  points: readonly [number, number][]
}
export function draw(frame: DotFrame, { g, rows, display: d, phase, active, cursor, points }: Plot) {
  frame.clear()
  const [left, right, bottom, top] = g.bounds
  const w = frame.width - 1,
    h = frame.height - 1
  const X = (x: number) => ((x - left) / (right - left)) * w
  const Y = (y: number) => ((top - y) / (top - bottom)) * h
  const ox = Math.round(X(0)),
    oy = Math.round(Y(0))
  const stepX = units(right - left, w, 25),
    stepY = units(top - bottom, h, 19)
  function ticks(start: number, end: number, step: number, mark: (n: number) => void) {
    const first = Math.ceil(start / step)
    for (let i = 0; i < 256 && (first + i) * step <= end; i++) mark((first + i) * step)
  }
  if (d.axes) {
    frame.line(ox, 0, ox, h, 2)
    frame.line(0, oy, w, oy, 2)
  }
  ticks(left, right, stepX, n => {
    const x = Math.round(X(n))
    if (n === 0 && d.axes) return
    if (d.grid) for (let y = 0; y < h; y += 2) frame.dot(x, y, 1)
    if (d.axes) frame.line(x, oy - 1, x, oy + 1, 3)
    if (d.labels && n !== 0 && x > 6 && x < w - 6)
      label(frame, x - (n < 0 ? 3 : 1), Math.max(2, Math.min(h - 6, oy + 4)), n)
  })
  ticks(bottom, top, stepY, n => {
    const y = Math.round(Y(n))
    if (n === 0 && d.axes) return
    if (d.grid) for (let x = 0; x < w; x += 2) frame.dot(x, y, 1)
    if (d.axes) frame.line(ox - 1, y, ox + 1, y, 3)
    if (d.labels && n !== 0) label(frame, Math.max(2, Math.min(w - 12, ox + 4)), y - 2, n)
  })

  const [from, to] = domain(g)
  const count =
    g.mode === 'Function'
      ? 2 * w
      : g.mode === 'Sequence'
        ? to - from
        : Math.min(4096, Math.ceil((to - from) / g.interval[2]))
  for (const row of rows) {
    const { curve: c } = row
    if (!c.enabled || !c.text || row.error) continue
    const ink = c.color + 5
    let px = NaN,
      py = NaN
    const limit =
      c.stroke === 'Path' || c.stroke === 'Animate' ? Math.floor((phase / (2 * Math.PI)) * count) : count
    for (let i = c.stroke === 'Animate' ? limit : 0; i <= limit; i++) {
      const u = from + (i * (to - from)) / Math.max(1, count)
      const point = row.point(u, phase)
      const x = X(point.x),
        y = Y(point.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        px = py = NaN
        continue
      }
      if (c.stroke === 'Above' || c.stroke === 'Below') {
        const begin = c.stroke === 'Above' ? 0 : Math.max(0, Math.ceil(y))
        const end = c.stroke === 'Above' ? Math.min(h, Math.floor(y)) : h
        for (let j = begin + ((Math.round(x) + begin) % 3); j <= end; j += 3) frame.dot(x, j, ink)
      }
      if (c.stroke === 'Dot' || g.mode === 'Sequence') {
        if (g.mode !== 'Function' || i % 6 === 0) frame.dot(x, y, ink)
        if (g.mode === 'Sequence') {
          frame.dot(x + 1, y, ink)
          frame.dot(x, y + 1, ink)
        }
      } else {
        // An asymptote jumps between opposite sides of the frame. Refine
        // large segments so a steep continuous line can still cross it.
        let join = Number.isFinite(px)
        if (join && Math.hypot(x - px, y - py) > h / 3) {
          const mid = row.point(u - (to - from) / (2 * count), phase)
          join = Math.hypot(X(mid.x) - (x + px) / 2, Y(mid.y) - (y + py) / 2) < h / 8
        }
        if (join) {
          frame.line(px, py, x, y, ink)
          if (c.stroke === 'Thick') {
            frame.line(px + 1, py, x + 1, y, ink)
            frame.line(px, py + 1, x, y + 1, ink)
          }
        } else frame.dot(x, y, ink)
        if (i === limit && (c.stroke === 'Path' || c.stroke === 'Animate')) {
          frame.line(x - 1, y, x + 1, y, ink)
          frame.line(x, y - 1, x, y + 1, ink)
        }
      }
      px = x
      py = y
    }
  }
  for (const [x, y] of points) {
    frame.line(X(x) - 1, Y(y), X(x) + 1, Y(y), 4)
    frame.line(X(x), Y(y) - 1, X(x), Y(y) + 1, 4)
  }
  const row = rows[active]
  if (cursor === undefined || !row?.curve.enabled || row.error) return
  const p = row.point(cursor, phase)
  const x = Math.round(X(p.x)),
    y = Math.round(Y(p.y))
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  for (let j = 0; j <= h; j += 3) if (Math.abs(j - y) > 4) frame.dot(x, j, 3)
  for (let a = 0; a < 2 * Math.PI; a += 0.16) frame.dot(x + 3 * Math.cos(a), y + 3 * Math.sin(a), 4)
  frame.dot(x, y, 4)
}
