import type { Article } from '@waterfallsim/donut/encyclopedia'

export interface Citation { title: string; url: string; scope: string }
function cite(title: string, url: string, scope: string): Citation { return { title, url, scope } }
const dlmf = (section: string, title: string, scope: string) =>
  cite('NIST Digital Library of Mathematical Functions §' + section + ' · ' + title, 'https://dlmf.nist.gov/' + section, scope)

export const sources = {
  alias: cite('L. N. Trefethen and J. A. C. Weideman (2014). The Exponentially Convergent Trapezoidal Rule. SIAM Review 56, 385–458.',
    'https://people.maths.ox.ac.uk/trefethen/sirev56-3_385.pdf#page=11',
    '§3, equations 3.7–3.10 and Figure 3.1 explain why a uniform grid retains integer multiples of its sample count. Our studies apply this after turning back by k.'),
  inscribed: cite('Wolfram MathWorld · Inscribed Angle','https://mathworld.wolfram.com/InscribedAngle.html',
    'Relates the angle at the middle pin to the central angle of the opposite arc.'),
  polygon: cite('Wolfram MathWorld · Polygon Area','https://mathworld.wolfram.com/PolygonArea.html',
    'Signed planar areas of the projections of the chord polygon.'),
  circle: cite('Wolfram MathWorld · Small Circle', 'https://mathworld.wolfram.com/SmallCircle.html',
    'Geometry of the intersection of a sphere with an offset plane. The paired polygon comparison is derived here.'),
  metric: cite('Eric W. Weisstein · First Fundamental Form', 'https://mathworld.wolfram.com/FirstFundamentalForm.html',
    'Equations 3–6 give the metric coefficients in surface coordinates.'),
  length: cite('Wolfram MathWorld · Arc Length', 'https://mathworld.wolfram.com/ArcLength.html',
    'Equations 1–3 relate a curve length to its speed and give the planar circular case.'),
  sector: cite('Wolfram MathWorld · Circular Sector', 'https://mathworld.wolfram.com/CircularSector.html',
    'Plane sector area and its relationship to the radius and arc.'),
  series: dlmf('1.8','Fourier Series','Trigonometric and complex coefficients and conventions for a full period.'),
  complex: dlmf('1.9','Calculus of a Complex Variable','Modulus, phase and the exponential representation of a pair.'),
  diff: dlmf('3.4','Differentiation','Interpolation formulas for equally spaced nodes. The step size and corner test are simulator choices.'),
  simpson: dlmf('3.5','Quadrature','§3.5(ii) gives Simpson’s rule. A cusp violates the smoothness assumptions behind the usual fourth-order estimate.'),
  characters: dlmf('27.8','Dirichlet Characters','Definition of a periodic, completely multiplicative character with zeros on non-units.'),
  zeros: dlmf('25.10','Zeros','Background on the zeros of the Riemann zeta function.'),
  table: cite('LMFDB Collaboration · Zeros of ζ(s)', 'https://www.lmfdb.org/zeros/zeta/',
    'Independent reference for ordinates. The preset uses the rounded values in math/zeros.ts.'),
  winding: cite('J. Orloff (2018). MIT 18.04, Topic 11, Argument Principle.',
    'https://ocw.mit.edu/courses/18-04-complex-variables-with-applications-spring-2018/44f1db513a6a17d655abe0b6ff7748fc_MIT18_04S18_topic11.pdf#page=3',
    '§11.2 and Theorem 11.4 connect winding and zeros for analytic functions subject to the stated boundary conditions.'),
  twist: cite('Wolfram MathWorld · Möbius Strip', 'https://mathworld.wolfram.com/MoebiusStrip.html',
    'A one-sided surface and its half-twist parametrization.'),
  fft: cite('J. W. Cooley and J. W. Tukey (1965). An Algorithm for the Machine Calculation of Complex Fourier Series.',
    'https://home.cis.rit.edu/~cnspci/references/cooley1965.pdf',
    'Factorization of the discrete Fourier transform. The sign and normalization here follow the simulator.'),
  original: cite('Math Donuts · source snapshot 76149d957',
    'https://github.com/vaxhacker/math-donuts/tree/76149d957dde2766475843d794f10cebc6ce7843/src/core',
    'The original wave lists, surface conventions and numerical inputs. The catalog trials and numerical comparisons were run for this edition.'),
} as const

export function references(article: Article): Citation[] {
  const { title: t, section } = article
  const s = sources
  if (t==='Pins' || t==='Pin geometry') return [s.length,s.polygon,s.inscribed,s.sector]
  if (t==='Reversing a Möbius ruler') return [s.twist,s.length,s.original]
  if (/^(Ruler|Inspector|Protractor|Metric and length)/.test(t)) return [s.metric,s.length,s.original]
  if (/^Compass/.test(t)) return [s.circle,s.length,s.original]
  if (t === 'Arc') return [s.length,s.sector,s.original]
  if (t==='A/B surface geometry') return [s.metric,s.length,s.original]
  if (/^A\/B/.test(t)) return [s.complex,s.original]
  if (section === 'Research') return [/Simpson|cusp/i.test(t) ? s.simpson : s.alias, s.original]
  if (/zeta|Riemann/i.test(t)) return [s.zeros,s.table,s.original]
  if (/mobius|möbius|half twist/i.test(t)) return [s.twist,s.original]
  if (/Winding|Direction & Count|Measuring near zero|pits|Measure$/.test(t)) return [s.winding,s.original]
  if (/Character|^Codes?|÷/.test(t)) return [s.characters,s.original]
  if (/transform|Read Back/.test(t)) return [s.fft,s.series,s.original]
  if (/Fourier|alias|Pull a Number/i.test(t)) return [s.series,s.alias,s.original]
  if (/Calculus|derivative|integral|Differentiating/.test(t)) return [s.diff,s.simpson]
  if (/pair|Complex|Calculator|Angles|Interference|Maths/.test(t)) return [s.complex]
  return [s.original]
}
