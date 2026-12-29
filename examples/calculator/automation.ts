import { appAutomation, command } from '@waterfallsim/sdk/automation'
import type { CalculatorSimulator } from '@calculatorsimulator/sdk/app'
import { compile } from '@calculatorsimulator/sdk/math'
import { series } from '@calculatorsimulator/sdk/model'

/** An embedder decides whether to offer any tools or keep the instance private. */
export function calculatorAutomation(app: CalculatorSimulator, prefix = 'calculator') {
  const expression = { type: 'string', minLength: 1, maxLength: 320 }
  const row = { type: 'integer', minimum: 1, maximum: 10 }
  const number = { type: 'number' }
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
