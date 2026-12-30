import { WaterfallScript, display, type Value, type Host } from '@waterfallsim/sdk/script/runtime'
import {
  curve,
  colors,
  strokes,
  type Stroke,
  maxRows,
  modes,
  validateBounds,
  validateDisplay,
  type Display,
  series,
  tau,
  type Graph,
  type Mode,
} from '@calculatorsimulator/sdk/model'
import { compile } from '@calculatorsimulator/sdk/math'

export const samples = {
  'Wave bank': `mode("Function")
bounds(-8,8,-5,5)
clear()
for(let i = 1; i <= 4; i++) {
  plot(i, (5-i) + "*sin(" + i + "*X+A)")
}
trace(1.5)
value(1,1.5)`,
  Flower: `mode("Polar")
clear()
bounds(-7,7,-5,5)
plot(1,"4cos(7θ+A)")
plot(2,"3sin(7θ-A)")
phase(0.5)`,
  Lissajous: `mode("Parametric")
clear()
bounds(-8,8,-5,5)
plot(1,"4cos(5T)","6sin(3T+A)")
trace(0.8)`,
  Oscilloscope: `mode("Parametric")
clear()
bounds(-7,7,-5,5)
for(let i=1; i<=4; i++) {
  plot(i, "3.8cos(5T + A + " + i/5 + ")", "5sin(4T)")
  style(i, i+2, "Line")
}
trace(0.5)`,
  'Amber scope': `mode("Function")
clear()
screen("Amber","square","Circuit")
dots(4,0.85,0.4,0.2)
bounds(-8,8,-4,4)
plot(1,"2sin(2X+A) + 0.75sin(6X−A)")
plot(2,"2cos(X−A)")
style(2,2,"Dot")
trace(2)`,
  Scatter: `mode("Function")
clear()
bounds(-10,10,-6,6)
for (let i=-9; i<=9; i++) {
  point(i,3*Math.cos(i/2))
}
plot(1,"3cos(X/2)")`,
}
export interface Session {
  display: Display
  graph: Graph
  points: [number, number][]
  phase: number
  cursor: number
}

export const reference = [
  'mode("Function" | "Parametric" | "Polar" | "Sequence")',
  'clear() · bounds(xmin,xmax,ymin,ymax)',
  'screen(palette, pixels, backdrop) · dots(pitch, fill, glow, scanlines)',
  'plot(row, expression, optionalX) · visible(row, bool)',
  'value(row, x) · point(x,y) · phase(radians) · trace(x)',
  'style(row, ink, optionalStroke) · calc(expression) · print(value)',
].join('\n')

// Buffer all edits until the interpreter and result formatter both succeed.
export function runScript(input: Session, source: string, ans = 0) {
  let changed = false
  const state = structuredClone(input)
  const g = state.graph
  const lines: string[] = []
  const commands = new Map<string, [number, number]>([
    ['help', [0, 1]],
    ['mode', [1, 1]],
    ['clear', [0, 0]],
    ['bounds', [4, 4]],
    ['plot', [2, 3]],
    ['visible', [2, 2]],
    ['style', [2, 3]],
    ['screen', [3, 3]],
    ['dots', [4, 4]],
    ['value', [2, 2]],
    ['point', [2, 2]],
    ['phase', [1, 1]],
    ['trace', [1, 1]],
    ['calc', [1, 1]],
    ['print', [1, 1]],
  ])
  const host: Host = {
    knows: name => commands.has(name),
    call(name, args, spend): Value {
      const [min, max] = commands.get(name)!
      if (args.length < min || args.length > max) throw Error('Check arguments to ' + name)
      const number = (i: number) => {
        const n = args[i]
        if (typeof n !== 'number' || !Number.isFinite(n)) throw Error('Expected a finite number.')
        return n
      }
      function text(i: number) {
        const s = args[i]
        if (typeof s !== 'string') throw Error('Expected text.')
        spend(s.length * 2)
        return s
      }
      const row = () => {
        const index = number(0) - 1
        if (!Number.isInteger(index) || index < 0 || index >= maxRows(g.mode)) throw Error('Invalid row.')
        return index
      }
      if (!['help', 'print', 'calc', 'value'].includes(name)) changed = true
      switch (name) {
        case 'help': {
          if (!args.length) return [...commands.keys()]
          const id = text(0)
          if (id === 'help') return 'help() or help("command")'
          if (!commands.has(id)) throw Error('Unknown command.')
          return reference
            .split(' · ')
            .flatMap(line => line.split('\n'))
            .find(s => s.startsWith(id + '('))
        }
        case 'clear':
          g.curves = [curve('', 0)]
          state.points = []
          break
        case 'bounds':
          g.bounds = validateBounds([number(0), number(1), number(2), number(3)])
          break
        case 'mode': {
          const mode = text(0) as Mode
          if (!modes.includes(mode)) throw Error('Invalid graph mode.')
          g.mode = mode
          g.degrees = false
          g.interval = mode === 'Sequence' ? [0, 50, 1] : [0, tau, tau / 900]
          break
        }
        case 'plot': {
          const i = row(),
            y = text(1),
            x = args.length === 3 ? text(2) : ''
          compile(y, g.degrees)
          if (g.mode === 'Parametric' || x) compile(x, g.degrees)
          while (g.curves.length <= i) g.curves.push(curve('', g.curves.length))
          g.curves[i] = curve(y, i, x)
          break
        }
        case 'point':
          if (state.points.length >= 1024) throw Error('Use at most 1024 points.')
          state.points.push([number(0), number(1)])
          break
        case 'screen':
          state.display = validateDisplay({
            ...state.display,
            skin: text(0) as Display['skin'],
            shape: text(1) as Display['shape'],
            background: text(2) as Display['background'],
          })
          break
        case 'dots':
          state.display = validateDisplay({
            ...state.display,
            pitch: number(0),
            size: number(1),
            glow: number(2),
            lines: number(3),
          })
          break
        case 'style': {
          const c = g.curves[row()]
          const ink = number(1) - 1
          const stroke = args.length === 3 ? (text(2) as Stroke) : c?.stroke
          if (
            !c ||
            !Number.isInteger(ink) ||
            ink < 0 ||
            ink >= colors.length ||
            !stroke ||
            !strokes.includes(stroke)
          )
            throw Error('Use an existing row, ink 1–10 and a valid stroke.')
          c.color = ink
          c.stroke = stroke
          break
        }
        case 'visible': {
          const c = g.curves[row()]
          if (!c || typeof args[1] !== 'boolean') throw Error('Check row and visibility.')
          c.enabled = args[1]
          break
        }
        case 'phase':
          state.phase = ((number(0) % tau) + tau) % tau
          break
        case 'trace':
          state.cursor = number(0)
          break
        case 'value': {
          spend(1000)
          const result = series(g, ans)[row()]?.point(number(1), state.phase).value
          if (result === undefined || !Number.isFinite(result)) throw Error('Undefined value.')
          return result
        }
        case 'calc': {
          const result = compile(text(0), g.degrees)(state.cursor, state.phase, ans)
          if (!Number.isFinite(result)) throw Error('Undefined calculation.')
          return result
        }
        case 'print': {
          const line = display(args[0])
          spend(line.length)
          lines.push(line)
          break
        }
      }
      return undefined
    },
  }
  let result: Value
  const output = new WaterfallScript().run(source, host, value => {
    result = value
    return value === undefined ? '' : display(value)
  })
  if (g.curves.length > maxRows(g.mode)) throw Error('Clear the previous rows before changing mode.')
  if (output) lines.push(output)
  return { state, changed, result, output: lines.join('\n') || 'Graph updated' }
}
