import { DotFrame, type MatrixAppearance } from '@waterfallsim/sdk/dot-matrix/frame'
import {
  analyze,
  createWorkspace,
  renderGraph,
  scatterPlot,
  table,
  windowBounds,
} from '@calculatorsimulator/sdk/graph'
import { CalculationTape } from '@calculatorsimulator/sdk/home'
import { readWorkspace } from '@calculatorsimulator/sdk/model'
import { compile } from '@calculatorsimulator/sdk/math'
import { matrix } from '@calculatorsimulator/sdk/tools'

// Exercise a customer installation with neither Lit nor Babel installed.
const sheet = createWorkspace('Quadratics')
const settings: Partial<MatrixAppearance> = { shape: 'hex', pitch: 3.5 }
Object.assign(sheet.display, settings)
sheet.graph.bounds = windowBounds(sheet, 'ZSquare', 2)
const frame = new DotFrame(160, 80)
const colors = renderGraph(frame, readWorkspace(sheet), 1)
if (!frame.pixels.includes(5) || !colors[5]) throw Error('Expected the first curve')
const zero = analyze(sheet, { row: 1, operation: 'Zero', guess: 1 })
if (Math.abs(zero.x - 2) > 1e-8 || table(sheet).samples[0]?.values[0]?.value !== -4)
  throw Error('Unexpected graph values')
const tape = new CalculationTape()
tape.submit('2(3+4)')
tape.store('B')
if (
  tape.evaluate('B+Ans') !== 28 ||
  compile('X^2')(3) !== 9 ||
  Math.abs(matrix('2 1;5 3').det - 1) > 1e-10 ||
  scatterPlot('1,2,3', '2,4,6').points.length !== 3
)
  throw Error('Unexpected calculation')
