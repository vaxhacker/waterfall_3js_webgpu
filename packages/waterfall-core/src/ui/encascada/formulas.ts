import { html, mathml, type TemplateResult } from 'lit'
import type { FormulaName } from '@waterfallsim/studio/encyclopedia/entry'

type Symbol = readonly [name: string, meaning: string]
const set = (math: TemplateResult, ...symbols: readonly Symbol[]) =>
  html`<math display="block">${math}</math><p>${symbols.map(([name, meaning], i) => html`${i ? ', ' : ''}<i>${name}</i> ${meaning}`)}.</p>`
const i = (name: string) => mathml`<mi>${name}</mi>`
const n = (number: string) => mathml`<mn>${number}</mn>`
const o = (sign: string) => mathml`<mo>${sign}</mo>`
const sub = (name: string, below: string) => mathml`<msub><mi>${name}</mi><mtext>${below}</mtext></msub>`
const over = (top: TemplateResult, below: TemplateResult) => mathml`<mfrac><mrow>${top}</mrow><mrow>${below}</mrow></mfrac>`
const root = (inside: TemplateResult) => mathml`<msqrt><mrow>${inside}</mrow></msqrt>`
const up = (base: TemplateResult, power: TemplateResult) => mathml`<msup><mrow>${base}</mrow><mrow>${power}</mrow></msup>`
const g: Symbol = ['g', '9.81 m/s²']

/** Each formula as it would be printed, with what its letters stand for. */
export const formulas: Record<FormulaName, TemplateResult> = {
  crossing: set(mathml`${i('Q')}${o('=')}${o('∑')}${i('A')}${i('v')}<mi>cos</mi>${i('θ')}`,
    ['Q', 'total discharge in m³/s'], ['A', 'wet area of each strip in m²'], ['v', 'strip speed in m/s'], ['θ', 'angle to the downstream normal']),
  storage: set(mathml`${i('ΔV')}${o('=')}${o('(')}${sub('Q', 'in')}${o('−')}${sub('Q', 'out')}${o(')')}${i('Δt')}`,
    ['ΔV', 'volume gained in m³'], ['Q', 'mean total inflow or outflow in m³/s'], ['Δt', 'time in seconds']),
  wave: set(mathml`${i('c')}${o('=')}${root(mathml`${i('g')}${i('d')}`)}`,
    ['c', 'long wave speed relative to the water in m/s'], g, ['d', 'depth in meters']),
  jump: set(mathml`${over(sub('d', '2'), sub('d', '1'))}${o('=')}${over(mathml`${root(mathml`${n('1')}${o('+')}${n('8')}${up(i('F'), n('2'))}`)}${o('−')}${n('1')}`, n('2'))}`,
    ['d₁, d₂', 'depths before and after the jump in meters'], ['F', 'upstream Froude number, greater than one']),
  thickness: set(mathml`${i('b')}${o('=')}${over(i('q'), i('v'))}`,
    ['b', 'equivalent liquid thickness in meters'], ['q', 'liquid flow per meter of width in m²/s'], ['v', 'speed through the section in m/s']),
  retraction: set(mathml`${i('u')}${o('=')}${root(over(mathml`${n('2')}${i('σ')}`, mathml`${i('ρ')}${i('b')}`))}`,
    ['u', 'rim speed in m/s'], ['σ', 'surface tension in N/m'], ['ρ', 'liquid density in kg/m³'], ['b', 'sheet thickness in meters']),
  capillary: set(mathml`${sub('ℓ', 'c')}${o('=')}${root(over(i('σ'), mathml`${i('Δρ')}${i('g')}`))}`,
    ['ℓc', 'capillary length in meters'], ['σ', 'surface tension in N/m'], ['Δρ', 'difference in density in kg/m³'], g),
  power: set(mathml`${i('P')}${o('=')}${i('η')}${i('ρ')}${i('g')}${i('Q')}${i('H')}`,
    ['P', 'power in watts'], ['η', 'efficiency, 0 to 1'], ['ρ', 'density of water, 1,000 kg/m³'], g, ['Q', 'flow in m³/s'], ['H', 'head in meters']),
  'free-fall': set(mathml`${i('v')}${o('=')}${root(mathml`${n('2')}${i('g')}${i('H')}`)}<mspace width="2em"></mspace>${i('t')}${o('=')}${root(over(mathml`${n('2')}${i('H')}`, i('g')))}`,
    ['v', 'speed at the foot in m/s'], ['t', 'time in seconds'], g, ['H', 'height in meters']),
  drag: set(mathml`${sub('v', 'steady')}${o('=')}${root(over(mathml`${n('4')}${sub('ρ', 'w')}${i('g')}${i('d')}`, mathml`${n('3')}${sub('ρ', 'a')}${i('C')}`))}`,
    ['ρ', 'density, of water 1,000 and of air 1.2 kg/m³'], g, ['d', 'size in meters'], ['C', 'drag coefficient']),
  'drop-speed': set(mathml`${sub('v', 'steady')}${o('=')}${n('9.65')}${o('−')}${n('10.3')}${up(i('e'), mathml`${o('−')}${n('0.6')}${i('d')}`)}`,
    ['v', 'speed in m/s'], ['d', 'drop diameter in millimeters']),
  discharge: set(mathml`${i('Q')}${o('=')}${i('w')}${i('d')}${i('v')}`,
    ['Q', 'flow in m³/s'], ['w', 'width in meters'], ['d', 'mean depth in meters'], ['v', 'mean speed in m/s']),
  'critical-depth': set(mathml`${sub('d', 'c')}${o('=')}<mroot><mrow>${over(up(i('q'), n('2')), i('g'))}</mrow><mn>3</mn></mroot><mspace width="2em"></mspace>${sub('d', 'edge')}${o('≈')}${n('0.715')}${sub('d', 'c')}`,
    ['d', 'depth in meters'], ['q', 'flow for each meter of width in m²/s'], g),
  reach: set(mathml`${i('x')}${o('=')}${i('v')}${root(over(mathml`${n('2')}${i('H')}`, i('g')))}`,
    ['x', 'distance out from the lip in meters'], ['v', 'speed at the lip in m/s'], ['H', 'height in meters'], g),
  jet: set(mathml`${i('v')}${o('=')}${sub('v', '0')}${root(over(mathml`${n('5.2')}${i('b')}`, i('x')))}`,
    ['v', 'speed on the center line'], ['v₀', 'speed where the sheet strikes'], ['b', 'thickness of the sheet there in meters'], ['x', 'distance down through the pool in meters, once it is more than 5.2 b']),
  stone: set(mathml`${i('D')}${o('=')}${over(up(i('v'), n('2')), mathml`${n('2')}${i('g')}${up(n('0.86'), n('2'))}${o('(')}${i('s')}${o('−')}${n('1')}${o(')')}`)}`,
    ['D', 'size of stone that can just be moved in meters'], ['v', 'speed of the water in m/s'], g, ['s', 'density of rock over water, 2.65']),
  bow: set(mathml`${mathml`<mi>sin</mi>`}${i('i')}${o('=')}${i('n')}${mathml`<mi>sin</mi>`}${i('r')}<mspace width="2em"></mspace>${i('θ')}${o('=')}${n('4')}${i('r')}${o('−')}${n('2')}${i('i')}`,
    ['i', 'angle at which light meets the drop'], ['r', 'angle inside it'], ['n', 'refractive index of water'], ['θ', 'angle of the returned light from the line of the sun']),
  bubble: set(mathml`${i('f')}${o('=')}${over(n('1'), mathml`${n('2')}${i('π')}${i('R')}`)}${root(over(mathml`${n('3')}${i('γ')}${i('p')}`, i('ρ')))}`,
    ['f', 'pitch in hertz'], ['R', 'radius of the bubble in meters'], ['γ', '1.4 for air'], ['p', 'pressure, about 101,000 Pa'], ['ρ', 'density of water']),
  overhang: set(mathml`${sub('L', 'break')}${o('=')}${root(over(mathml`${i('h')}${i('S')}`, mathml`${n('3')}${i('γ')}`))}`,
    ['L', 'overhang in meters'], ['h', 'thickness of the cap in meters'], ['S', 'strength in tension in MPa'], ['γ', 'weight of the rock, about 0.025 MN/m³']),
  columns: set(mathml`${i('L')}${o('=')}${over(mathml`<mtext>Pe</mtext>${i('κ')}`, i('v'))}`,
    ['L', 'width of a column in meters'], ['Pe', 'a pure number, about 0.3'], ['κ', 'thermal diffusivity, 6.5 × 10⁻⁷ m²/s'], ['v', 'speed of the cracks']),
  ice: set(mathml`${i('h')}${o('=')}${i('α')}${root(i('D'))}`,
    ['h', 'thickness of ice in meters'], ['α', 'a constant for the place'], ['D', 'degree-days of frost, in °C times days']),
  sight: set(mathml`${i('H')}${o('=')}${i('d')}${o('(')}<mi>tan</mi>${i('a')}${o('+')}<mi>tan</mi>${i('b')}${o(')')}`,
    ['H', 'height in meters'], ['d', 'level distance to the fall in meters'], ['a', 'angle up to the lip'], ['b', 'angle down to the foot']),
  'stream-power': set(mathml`${i('R')}${o('=')}${i('K')}${up(i('A'), i('m'))}`,
    ['R', 'speed of retreat'], ['K', 'how easily the rock wears'], ['A', 'area the river drains above the fall'], ['m', 'a power found by fitting']),
  travertine: set(mathml`${up(mathml`<mi>Ca</mi>`, mathml`<mn>2</mn><mo>+</mo>`)}${o('+')}${n('2')}${up(mathml`<msub><mi>HCO</mi><mn>3</mn></msub>`, o('−'))}${o('→')}<msub><mi>CaCO</mi><mn>3</mn></msub>${o('+')}<msub><mi>CO</mi><mn>2</mn></msub>${o('+')}<msub><mi>H</mi><mn>2</mn></msub>${i('O')}`,
    ['CaCO₃', 'the new stone'], ['CO₂', 'the gas that leaves']),
  froude: set(mathml`<mi>F</mi>${o('=')}${over(i('v'), root(mathml`${i('g')}${i('d')}`))}`,
    ['F', 'the Froude number, which has no unit'], ['v', 'speed of the water in m/s'], g, ['d', 'depth in meters']),
  gap: set(mathml`${i('s')}${o('=')}${i('g')}${i('t')}${i('T')}${o('−')}${over(mathml`${i('g')}${up(i('T'), n('2'))}`, n('2'))}`,
    ['s', 'gap between two lumps in meters'], g, ['t', 'time the first has been falling in seconds'], ['T', 'head start in seconds']),
  melt: set(mathml`<msub><mi>log</mi><mn>10</mn></msub>${i('μ')}${o('=')}${i('A')}${o('+')}${over(i('B'), mathml`${i('T')}${o('−')}${i('C')}`)}`,
    ['μ', 'viscosity in Pa·s'], ['T', 'temperature in kelvins, °C + 273'], ['A, B, C', 'three numbers fitted to one kind of melt']),
  glow: set(mathml`${i('q')}${o('=')}${i('ε')}${i('σ')}${up(i('T'), n('4'))}`,
    ['q', 'heat sent out in W/m²'], ['ε', 'emissivity, about 0.95 for lava'], ['σ', '5.67 × 10⁻⁸ W/(m²·K⁴)'], ['T', 'temperature of the surface in kelvins']),
  'lava-slope': set(mathml`${i('u')}${o('=')}${over(mathml`${i('ρ')}${i('g')}${up(i('d'), n('2'))}<mi>sin</mi>${i('θ')}`, mathml`${n('3')}${i('μ')}`)}`,
    ['u', 'mean speed in m/s'], ['ρ', 'density in kg/m³'], g, ['d', 'depth in meters'], ['θ', 'slope of the ground'], ['μ', 'viscosity in Pa·s']),
  crust: set(mathml`${i('H')}${o('=')}${n('0.078')}${root(i('t'))}`,
    ['H', 'thickness of the crust in meters'], ['t', 'time since the lava arrived in hours']),
}
