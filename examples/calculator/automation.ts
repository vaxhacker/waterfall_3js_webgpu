import { appAutomation, command } from '@waterfallsim/sdk/automation'
import type { CalculatorSimulator } from '@calculatorsimulator/sdk/app'
import { compile, operations, type Operation } from '@calculatorsimulator/sdk/math'
import { analyze, table } from '@calculatorsimulator/sdk/graph'
import { statistics, matrix } from '@calculatorsimulator/sdk/tools'
import { backgrounds, dotShapes, skins } from '@waterfallsim/sdk/dot-matrix/frame'
import { series } from '@calculatorsimulator/sdk/model'

/** An embedder decides whether to offer any tools or keep the instance private. */
export function calculatorAutomation(app: CalculatorSimulator, prefix = 'calculator') {
  const expression = { type: 'string', minLength: 1, maxLength: 320 }
  const row = { type: 'integer', minimum: 1, maximum: 10 }
  const number = { type: 'number' }
  const text = { type: 'string', minLength: 1, maxLength: 8192 }
  const choice = (items: readonly string[]) => ({ type: 'string', enum: items })
  const flag = { type: 'boolean' }
  return appAutomation({
    prefix,
    interpreter: () => ({
      run: app.run.bind(app),
      reset() {
        /* Each submission is isolated. */
      },
    }),
    commands: [
      command(
        'graph',
        'Inspect graph',
        'Read equations, window, display, parameter and trace position. Excludes program text and local images.',
        {},
        [],
        () => {
          const { graph, display, phase, cursor, points } = app.snapshot
          return { graph, display, phase, cursor, points }
        },
        { readOnly: true, untrusted: true },
      ),
      command(
        'value',
        'Read curve',
        'Evaluate a one-based equation at X, T, θ or n in the current angle mode.',
        { row, x: number },
        ['row', 'x'],
        args => {
          const { graph, ans, phase } = app.snapshot
          const point = series(graph, ans)[Number(args.row) - 1]?.point(Number(args.x), phase)
          if (!point || !Object.values(point).every(Number.isFinite)) throw Error('Undefined point.')
          return point
        },
        { readOnly: true },
      ),
      command(
        'calculate',
        'Calculate expression',
        'Evaluate one real expression using the current cursor, animation angle and Ans.',
        { expression },
        ['expression'],
        args => {
          const { graph, phase, cursor, ans } = app.snapshot
          const answer = compile(String(args.expression), graph.degrees)(cursor, phase, ans)
          if (!Number.isFinite(answer)) throw Error('Undefined result.')
          return answer
        },
        { readOnly: true },
      ),
      command(
        'table',
        'Sample table',
        'Sample enabled curves in order. Null denotes an undefined point.',
        { start: number, step: number, count: { type: 'integer', minimum: 1, maximum: 128 } },
        [],
        args => table(app.snapshot, args),
        { readOnly: true },
      ),
      command(
        'analyze',
        'Analyze graph',
        'Evaluate a visible curve or solve a function. Use another row for Intersect.',
        { operation: choice(operations), row, other: row, low: number, high: number, guess: number },
        ['operation', 'row'],
        args =>
          analyze(app.snapshot, { ...args, row: Number(args.row), operation: args.operation as Operation }),
        { readOnly: true },
      ),
      command(
        'statistics',
        'Summarize data',
        'Summarize a numeric list, optionally fitting a second list with linear regression.',
        { first: text, second: text },
        ['first'],
        args => statistics(String(args.first), String(args.second ?? '')).summary,
        { readOnly: true },
      ),
      command(
        'matrix',
        'Analyze matrix',
        'Find the determinant and inverse. Separate rows with semicolons or newlines.',
        { rows: text },
        ['rows'],
        args => matrix(String(args.rows)),
        { readOnly: true },
      ),
      command(
        'display',
        'Edit display',
        'Change pixel geometry, palette, backdrop, grid or side keys.',
        {
          skin: choice(skins),
          shape: choice(dotShapes),
          background: choice(backgrounds),
          rails: choice(['Left', 'Right', 'Off']),
          pitch: { ...number, minimum: 2, maximum: 9 },
          size: { ...number, minimum: 0.3, maximum: 1 },
          glow: { ...number, minimum: 0, maximum: 1 },
          lines: { ...number, minimum: 0, maximum: 0.8 },
          grid: flag,
          axes: flag,
          labels: flag,
        },
        [],
        args => {
          if (Object.keys(args).length) app.setDisplay(args)
          return app.snapshot.display
        },
      ),
      command(
        'plot',
        'Set curve',
        'Replace one equation. Pass horizontal for the X expression of a parametric pair.',
        { row, expression, horizontal: expression },
        ['row', 'expression'],
        args => {
          const list = [args.row, args.expression]
          if (args.horizontal !== undefined) list.push(args.horizontal)
          return app.run('plot(' + list.map(arg => JSON.stringify(arg)).join(',') + ')')
        },
      ),
      command(
        'window',
        'Set graph bounds',
        'Set minimum and maximum for each axis in graph units.',
        { left: number, right: number, bottom: number, top: number },
        ['left', 'right', 'bottom', 'top'],
        ({ left, right, bottom, top }) => app.run(`bounds(${left},${right},${bottom},${top})`),
      ),
    ],
  })
}
