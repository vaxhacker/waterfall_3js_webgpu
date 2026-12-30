import { type DotFrame } from '@waterfallsim/sdk/dot-matrix/frame'
import { calculate, operations, type Operation } from '@calculatorsimulator/sdk/math'
import {
  curve,
  defaults,
  domain,
  fit,
  initial,
  nameOf,
  presets,
  series,
  standard,
  validateBounds,
  zoom,
  type Bounds,
  type Workspace,
} from '@calculatorsimulator/sdk/model'
import { draw, palette } from '@calculatorsimulator/sdk/plot'
import { statistics } from '@calculatorsimulator/sdk/tools'

/** A graph can be evaluated in a worker. No component, clock or script runtime is required. */
export type GraphState = Pick<Workspace, 'graph' | 'phase' | 'ans' | 'cursor'>

export function createWorkspace(preset = 'Harmonics'): Workspace {
  const graph = presets.get(preset)
  if (!graph) throw RangeError('Unknown graph preset.')
  return structuredClone({
    version: 1,
    graph,
    display: defaults,
    points: [],
    phase: 0,
    cursor: graph.mode === 'Function' ? 1.5 : 0,
    ans: 0,
    script: '',
  } satisfies Workspace)
}

export interface TableOptions {
  start?: number
  step?: number
  count?: number
}

/** One column per enabled equation. Null marks a sample outside its domain. */
export function table(
  { graph, phase, ans }: GraphState,
  { start = 0, step = 1, count = 12 }: TableOptions = {},
) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 1024 ||
    !step ||
    ![start, step, start + (count - 1) * step].every(Number.isFinite)
  )
    throw RangeError('Use 1–1024 rows, a finite start and a nonzero step.')
  const rows = series(graph, ans)
    .map((s, i) => ({ ...s, row: i + 1 }))
    .filter(s => s.curve.enabled && s.curve.text)
  const columns = rows.map(({ row }) => ({ row, label: nameOf(graph.mode, row - 1) }))
  const samples = Array.from({ length: count }, (_, i) => {
    const input = start + i * step
    const values = rows.map(s => {
      const p = s.point(input, phase)
      return [p.x, p.y, p.value].every(Number.isFinite) ? p : null
    })
    return { input, values }
  })
  return { columns, samples }
}

export interface Analysis {
  operation: Operation
  row: number
  other?: number
  low?: number
  high?: number
  guess?: number
}

/** Rows are one-based, matching the keypad, scripts and automation. */
export function analyze({ graph, ans, phase, cursor }: GraphState, options: Analysis) {
  const { operation, row, other, guess = cursor } = options
  const [a, b] = domain(graph)
  if (!operations.includes(operation) || (graph.mode !== 'Function' && operation !== 'Value'))
    throw Error('Choose a supported graph operation.')
  const rows = series(graph, ans)
  const fn = (index?: number) => {
    const s = index === undefined ? undefined : rows[index - 1]
    if (!s || !s.curve.enabled || !s.curve.text || s.error) throw Error('Select a valid visible curve.')
    return (x: number) => s.point(x, phase).value
  }
  if (operation === 'Intersect' && other === row) throw Error('Select two different curves.')
  return calculate(
    operation,
    fn(row),
    options.low ?? a,
    options.high ?? b,
    guess,
    operation === 'Intersect' ? fn(other) : undefined,
  )
}

export const windows = ['Zoom in', 'Zoom out', 'ZStandard', 'ZTrig', 'ZSquare', 'ZoomFit'] as const
export type WindowName = (typeof windows)[number]
/** Width divided by height gives the display aspect ratio used for square units. */
export function windowBounds({ graph, phase, ans }: GraphState, name: WindowName, aspect = 1): Bounds {
  switch (name) {
    case 'Zoom in':
      return zoom(graph.bounds, 0.5)
    case 'Zoom out':
      return zoom(graph.bounds, 2)
    case 'ZStandard':
      return [...standard]
    case 'ZTrig': {
      const limit = graph.degrees ? 352.5 : (47 * Math.PI) / 24
      return [-limit, limit, -4, 4]
    }
    case 'ZSquare': {
      const [l, r, b, t] = graph.bounds
      const h = (r - l) / aspect / 2
      return validateBounds([l, r, (b + t) / 2 - h, (b + t) / 2 + h])
    }
    case 'ZoomFit':
      return fit(graph, series(graph, ans), phase)
    default:
      throw RangeError('Unknown zoom option.')
  }
}

export function scatterPlot(first: string, second = '') {
  const { summary, points } = statistics(first, second)
  const limits = (values: number[]) => [Math.min(...values) - 1, Math.max(...values) + 1] as const
  const bounds = validateBounds([...limits(points.map(p => p[0])), ...limits(points.map(p => p[1]))])
  const eq = 'slope' in summary ? String(summary.slope) + 'X + ' + summary.intercept : ''
  const graph = { ...structuredClone(initial), bounds, curves: [curve(eq, 0)] }
  return { graph, points, summary }
}

/** Paint one snapshot into a reusable SDK buffer. Omit row to hide the cursor. */
export function renderGraph(frame: DotFrame, state: Workspace, row?: number) {
  const { graph, ans, phase, display, cursor, points } = state
  if (row !== undefined && (!Number.isInteger(row) || row < 1 || row > graph.curves.length))
    throw RangeError('Invalid trace row.')
  draw(frame, {
    g: graph,
    rows: series(graph, ans),
    display,
    phase,
    points,
    active: (row ?? 1) - 1,
    cursor: row === undefined ? undefined : cursor,
  })
  return palette(display)
}
