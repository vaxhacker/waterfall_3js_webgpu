import { compile, type Expression } from '@calculatorsimulator/sdk/math'
import { skins, backgrounds, dotShapes, type MatrixAppearance } from '@waterfallsim/sdk/dot-matrix/frame'

export const modes = ['Function', 'Parametric', 'Polar', 'Sequence'] as const
export type Mode = (typeof modes)[number]
export const strokes = ['Line', 'Thick', 'Dot', 'Above', 'Below', 'Path', 'Animate'] as const
export type Stroke = (typeof strokes)[number]
export const colors = [
  '#a6ff66',
  '#ff9c44',
  '#53e7ff',
  '#ff6e92',
  '#ceb1ff',
  '#ffe970',
  '#6fffc2',
  '#f6faf7',
  '#ff6451',
  '#88aaff',
]
export { skins, backgrounds }
export type Bounds = [number, number, number, number]
export interface Display extends MatrixAppearance {
  rails: 'Left' | 'Right' | 'Off'
  grid: boolean
  axes: boolean
  labels: boolean
}
export const defaults: Display = {
  shape: 'round',
  pitch: 3.3,
  size: 0.9,
  glow: 0.38,
  lines: 0,
  skin: 'Aurora',
  background: 'Plain',
  rails: 'Right',
  grid: true,
  axes: true,
  labels: true,
}
export interface Curve {
  text: string
  horizontal: string
  enabled: boolean
  color: number
  stroke: Stroke
  seed: number
}
export const curve = (text: string, index: number, horizontal = ''): Curve => ({
  text,
  horizontal,
  enabled: true,
  color: index % colors.length,
  stroke: 'Line',
  seed: 1,
})
export interface Graph {
  mode: Mode
  curves: Curve[]
  bounds: Bounds
  interval: [number, number, number]
  degrees: boolean
}
export const variable = (mode: Mode) =>
  ({ ['Function']: 'X', Polar: 'θ', Parametric: 'T', Sequence: 'n' })[mode]
export const nameOf = (mode: Mode, i: number) =>
  mode === 'Sequence' ? 'uvw'[i]! : (mode === 'Polar' ? 'R' : 'Y') + (i + 1)
export const maxRows = (mode: Mode) => ({ ['Function']: 10, Parametric: 6, Polar: 6, Sequence: 3 })[mode]
export const standard: Bounds = [-10, 10, -10, 10]
export const tau = 2 * Math.PI
function graph(mode: Mode, bounds: Bounds, strings: string[], xs: string[] = [], limit = tau): Graph {
  return {
    mode,
    bounds,
    degrees: false,
    interval: mode === 'Sequence' ? [0, 50, 1] : [0, limit, limit / 900],
    curves: strings.map((text, i) => curve(text, i, xs[i])),
  }
}
export const presets = new Map<string, Graph>([
  [
    'Harmonics',
    graph('Function', [-8, 8, -5, 5], ['2.8sin(X + A) + sin(3X)', '2cos(1.5X − A)', '0.4X + sin(2X + A)']),
  ],
  ['Box with lid', graph('Function', [0, 10, 0, 450], ['X(20 − 2X)(25 − 2X)/2'])],
  ['Quadratics', graph('Function', [-6, 6, -5, 8], ['X² − 4', '−0.5X² + 3', 'X + 1'])],
  ['Ripple', graph('Function', [-12, 12, -1, 2], ['sin(3X + A)/X', 'sin(X − A)/X'])],
  ['Tangent', graph('Function', [-7, 7, -4, 4], ['tan(X + A)', 'sin(X)', 'cos(X)'])],
  [
    'Orbit weave',
    graph('Parametric', [-8, 8, -5, 5], ['4sin(4T + A)', '3cos(3T − A)'], ['6sin(3T)', '5sin(2T + A)']),
  ],
  [
    'Spirograph',
    graph('Parametric', [-8, 8, -5, 5], ['3sin(T) − 1.5sin(11T + A)'], ['3cos(T) + 1.5cos(11T + A)']),
  ],
  ['Rose', graph('Polar', [-7, 7, -5, 5], ['4cos(5θ + A)', '3sin(5θ − A)'])],
  ['Spiral', graph('Polar', [-7, 7, -5, 5], ['0.17θ', '0.17θ + 0.45'], [], 8 * Math.PI)],
  ['Sequence', graph('Sequence', [-1, 31, -3, 4], ['2sin(0.6n + A)', '0.94prev'])],
  ['Blank', graph('Function', standard, [''])],
])
export const initial = presets.get('Harmonics')!
export function validateBounds(bounds: Bounds) {
  const [a, b, c, d] = bounds
  if (
    bounds.length !== 4 ||
    !bounds.every(n => Number.isFinite(n) && Math.abs(n) <= 1e10) ||
    b - a < 1e-5 ||
    d - c < 1e-5
  )
    throw Error('Check the window limits. Each span must be at least 0.00001.')
  return bounds
}
export function zoom([a, b, c, d]: Bounds, k: number, u = 0.5, v = 0.5): Bounds {
  const x = (b - a) * (1 - k),
    y = (d - c) * (1 - k)
  return validateBounds([a + u * x, b - (1 - u) * x, c + v * y, d - (1 - v) * y])
}
export type Point = { x: number; y: number; value: number }
export interface Series {
  curve: Curve
  error: string
  point: (u: number, a: number) => Point
}
function compileRow(g: Graph, c: Curve, ans: number): Series {
  let y: Expression, x: Expression
  const [start, end] = g.interval
  const values: number[] = []
  let phase = NaN
  try {
    y = compile(c.text, g.degrees)
    if (g.mode === 'Parametric') x = compile(c.horizontal, g.degrees)
  } catch (e) {
    return {
      curve: c,
      error: c.text || c.horizontal ? String((e as Error).message) : '',
      point: () => ({ x: NaN, y: NaN, value: NaN }),
    }
  }
  return {
    curve: c,
    error: '',
    point: (u, a) => {
      if (g.mode === 'Sequence') {
        const n = Math.round(u)
        if (phase !== a) {
          phase = a
          values.length = 0
        }
        const index = n - start
        if (n > end || index < 0 || index > 4095) return { x: n, y: NaN, value: NaN }
        while (values.length <= index) values.push(y(start + values.length, a, ans, values.at(-1) ?? c.seed))
        const value = values[index]!
        return { x: n, y: value, value }
      }
      const value = y(u, a, ans)
      if (g.mode === 'Polar') {
        const angle = u * (g.degrees ? Math.PI / 180 : 1)
        return { x: value * Math.cos(angle), y: value * Math.sin(angle), value }
      }
      return { x: g.mode === 'Parametric' ? x(u, a, ans) : u, y: value, value }
    },
  }
}
export const series = (g: Graph, ans = 0) => g.curves.map(c => compileRow(g, c, ans))
export function domain(g: Graph): [number, number] {
  return g.mode === 'Function' ? [g.bounds[0], g.bounds[1]] : [g.interval[0], g.interval[1]]
}
export function fit(g: Graph, rows: Series[], phase: number): Bounds {
  const [a, b] = domain(g)
  let lo = Infinity,
    hi = -Infinity
  for (const row of rows)
    if (row.curve.enabled) {
      for (let i = 0; i <= 512; i++) {
        const { y } = row.point(a + ((b - a) * i) / 512, phase)
        if (Number.isFinite(y)) {
          lo = Math.min(lo, y)
          hi = Math.max(hi, y)
        }
      }
    }
  const pad = Math.max(0.2, (hi - lo) * 0.1)
  return validateBounds([g.bounds[0], g.bounds[1], lo - pad, hi + pad])
}

export interface Workspace {
  version: 1
  graph: Graph
  points: [number, number][]
  display: Display
  phase: number
  cursor: number
  ans: number
  script: string
}
export const scriptLimit = 8192

export function validateInterval(mode: Mode, interval: Graph['interval']) {
  const [a, b, s] = interval
  if (
    ![a, b, s].every(n => Number.isFinite(n) && Math.abs(n) < 1e10) ||
    a >= b ||
    s <= 0 ||
    (b - a) / s > 4096 ||
    (mode === 'Sequence' && (!Number.isInteger(a) || !Number.isInteger(b) || s !== 1 || b - a >= 4096))
  )
    throw Error('Check the interval. Use up to 4096 steps. Sequences use integer limits and step 1.')
  return interval
}

/** Restore data only. The embedded program is never run on open. */
export function readWorkspace(data: unknown): Workspace {
  const w = structuredClone(data) as Workspace
  const invalid = () => {
    throw Error('Invalid CalculatorSimulator document.')
  }
  const numbers = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
  const range = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
  if (
    !w ||
    w.version !== 1 ||
    !w.display ||
    !w.graph ||
    !Number.isFinite(w.ans) ||
    !Number.isFinite(w.cursor) ||
    !range(w.phase, 0, tau) ||
    typeof w.script !== 'string' ||
    w.script.length > scriptLimit ||
    !Array.isArray(w.points) ||
    w.points.length > 1024 ||
    !w.points.every(p => numbers(p, 2))
  )
    invalid()
  const { graph: g, display: d } = w
  if (
    !modes.includes(g.mode) ||
    typeof g.degrees !== 'boolean' ||
    !numbers(g.bounds, 4) ||
    !numbers(g.interval, 3) ||
    !Array.isArray(g.curves) ||
    g.curves.length < 1 ||
    g.curves.length > maxRows(g.mode)
  )
    invalid()
  validateBounds(g.bounds)
  validateInterval(g.mode, g.interval)
  for (const c of g.curves) {
    if (
      !c ||
      typeof c.enabled !== 'boolean' ||
      !Number.isInteger(c.color) ||
      c.color < 0 ||
      c.color >= colors.length ||
      !strokes.includes(c.stroke) ||
      !Number.isFinite(c.seed) ||
      [c.text, c.horizontal].some(s => typeof s !== 'string' || s.length > 320)
    )
      invalid()
  }
  validateDisplay(d)
  return w
}

export function validateDisplay(d: Display) {
  const range = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
  if (
    !dotShapes.includes(d.shape) ||
    !skins.includes(d.skin) ||
    !backgrounds.includes(d.background) ||
    !range(d.pitch, 2, 9) ||
    !range(d.size, 0.3, 1) ||
    !range(d.glow, 0, 1) ||
    !range(d.lines, 0, 0.8) ||
    !['Left', 'Right', 'Off'].includes(d.rails) ||
    [d.labels, d.axes, d.grid].some(v => typeof v !== 'boolean')
  )
    throw Error('Check palette, pixels, backdrop and display values.')
  return d
}
