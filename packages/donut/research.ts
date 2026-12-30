import { calculus } from '@waterfallsim/donut/calculus'
import {
  add, cis, lengthOf, mul, PRESETS, presetTerms, scale, SHAPES, storedPair, ZERO, type Pair, type Term,
} from '@waterfallsim/donut/math'
import { arcReading, ruler } from '@waterfallsim/donut/survey'
import { opening, position, sample } from '@waterfallsim/donut/scene'

/** Measure the coefficient of k by direct sampling. Shift the sample grid
 * by offset sample spacings without changing the angles used for demodulation. */
export function sampleCoefficient(terms: Term[], k: number, n: number, offset = 0): Pair {
  if (!Number.isInteger(n) || n < 1 || !Number.isFinite(k) || !Number.isFinite(offset)) throw RangeError('Invalid grid')
  return sample(opening(), () => {
    let sum = ZERO
    for (let j = 0; j < n; j++) {
      const angle = (j + offset) * 360 / n
      sum = add(sum, mul(storedPair(SHAPES.donut, terms, angle, 0), cis(-k * angle)))
    }
    return scale(sum, 1/n)
  })
}

export function gridTrial(terms: Term[], k: number, n: number) {
  if (!Number.isInteger(k) || terms.some(t => !Number.isInteger(t.n) || t.m !== 0))
    throw RangeError('The grid study uses whole numbers on a single circle.')
  const sum = (rows: Term[]) => rows.reduce((total,t) => add(total,t.amount), ZERO)
  const expected = sum(terms.filter(t => t.n === k))
  const first = sampleCoefficient(terms, k, n)
  const half = sampleCoefficient(terms, k, n, .5)
  const combined = scale(add(first, half), .5)
  const twice = sampleCoefficient(terms, k, n*2)
  const survivors = terms.filter(t => (t.n - k) % (2*n) === 0)
  const predicted = sum(survivors)
  const error = (a: Pair,b: Pair) => Math.hypot(a.x-b.x, a.y-b.y)
  return { expected, first, half, combined, twice, predicted, survivors: survivors.map(t => t.n),
    before: error(first, expected), after: error(combined, expected),
    mismatch: Math.max(error(combined, twice), error(combined, predicted)) }
}

/** Every eligible preset supplies one list, including repeated lists in
 * different scenes. Compare equal, improved and worse complex errors. */
export function gridSurvey() {
  const rows = []
  for (const p of PRESETS) {
    const terms = presetTerms(p)
    if (!terms.length || terms.some(t => !Number.isInteger(t.n) || t.m !== 0)) continue
    const target = terms.find(t => lengthOf(t.amount) > 0)
    if (!target) continue
    for (let n = 1; n <= 16; n++) {
      const { before, after, mismatch } = gridTrial(terms, target.n, n)
      rows.push({ id: p.id, k: target.n, n, before, after, mismatch })
    }
  }
  const tolerance = 1e-8
  const better = rows.filter(r => r.before - r.after > tolerance)
  const worse = rows.filter(r => r.after - r.before > tolerance)
  return { rows, better: better.length, worse: worse.length, unchanged: rows.length - better.length - worse.length,
    worst: worse.sort((a,b) => (b.after - b.before) - (a.after - a.before))[0],
    mismatch: Math.max(...rows.map(r => r.mismatch)), tolerance }
}

/** Move the first sample through one whole grid cell. This varies origin
 * without changing sample count, underlying list, or target. */
export function phaseSweep(terms: Term[], k: number, n: number, steps = 360) {
  if (!Number.isInteger(steps) || steps < 1) throw RangeError('Use at least one whole step.')
  const { expected } = gridTrial(terms,k,n)
  const error = (p: Pair) => Math.hypot(p.x - expected.x,p.y - expected.y)
  const rows = Array.from({length: steps}, (_,j) => {
    const a = sampleCoefficient(terms,k,n,j/steps)
    const b = sampleCoefficient(terms,k,n,j/steps+.5)
    return { offset: j/steps, before: error(a), after: error(scale(add(a,b),.5)) }
  })
  const better = rows.filter(r => r.before-r.after > 1e-8).length
  const worse = rows.filter(r => r.after-r.before > 1e-8).length
  return { rows, better, worse, unchanged: steps - better - worse }
}

/** A second experiment with an independent closed-form baseline. The mean
 * length of 1 + exp(i(nA+phase)) is 4/pi for every positive integer n.
 * Report both true error and the app's refinement diagnostic in mean units. */
export function cuspSurvey() {
  const expected = 4/Math.PI
  const rows = []
  for (const n of [1,2,3,5,7,11,13,16,17,31,64,99]) {
    for (let phase = 0; phase < 360; phase += 5) {
      const s = opening()
      const c = calculus({ ...s, component: 'length', upper: 1, terms: [
        { id: 'base', n: 0, m: 0, amount: {x:1,y:0} },
        { id: 'test', n, m: 0, amount: cis(phase) },
      ] })
      const mean = c.area / 360, error = Math.abs(mean - expected)
      rows.push({ n, phase, panels: c.points.length-1, mean, error, refinement: c.refinement/360 })
    }
  }
  const largest = rows.reduce((a,b) => a.error >= b.error ? a : b)
  const underestimated = rows.filter(r => r.error > r.refinement + 1e-12)
  return { rows, expected, largest, underestimated: underestimated.length }
}

/**
 * Compare equal angular meshes on a plane and sphere. Divide the two
 * measured perimeters before comparing with the small-circle identity.
 */
export function compassSurvey() {
  const base = opening()
  const sheet = { ...base, ...position('sheet'), probe:{u:.5,v:.5} }
  const sphere = { ...base, ...position('sphere') }
  const rows = []
  for (let i = 10; i <= 60; i++) {
    const radius = i/100
    const expected = Math.sin(radius)/radius
    for (const segments of [32,512]) {
      const plane = arcReading({...sheet,loopSize:radius},true,segments).length
      for (const colatitude of [0,90,180]) {
        const s = { ...sphere, loopSize:radius, probe:{u:37,v:colatitude} }
        const globe = arcReading(s,true,segments).length
        const raw = globe/(2*Math.PI*radius), paired = globe/plane
        rows.push({radius,segments,colatitude,plane,globe,expected,raw,paired,
          rawError:Math.abs(raw-expected),error:Math.abs(paired-expected)})
      }
    }
  }
  return { rows, discrepancy:Math.max(...rows.map(row => row.error)),
    rawError:Math.max(...rows.map(row => row.rawError)) }
}

/** Mirror 899 paths across the Möbius seam. Compare the same chord and
 * coordinate interpolation in reverse order. Run on demand for the worksheet. */
export function seamSurvey(segments = 512) {
  const s = {...opening(),...position('mobius')}
  const rows = Array.from({length:899},(_,i) => {
    const u = (i+1)/10
    const a = {u,v:.99}, b = {u:360-u,v:.01}
    const f = ruler({...s,probe:a,probe2:b},segments)
    const r = ruler({...s,probe:b,probe2:a},segments)
    return {u1:u,v1:a.v,u2:b.u,v2:b.v,segments,chord:f.chord,forward:f.length,reverse:r.length,
      discrepancy:Math.abs(f.length-r.length),change:f.change}
  })
  return {rows,max:Math.max(...rows.map(row => row.discrepancy))}
}

export function studyData() {
  const grid = gridSurvey()
  const phase = phaseSweep(presetTerms(PRESETS.find(p => p.id === 'd-smeared')!),1,5)
  const cusps = cuspSurvey()
  const coarsePhases = cusps.rows.filter(r => r.phase%30 === 0)
  const coarseMax = Math.max(...coarsePhases.map(r => r.error))
  return { grid, phase, cusps, compass:compassSurvey(), coarseMax, ratio: cusps.largest.error/coarseMax }
}

export function tableCsv(rows: readonly Record<string,string | number>[]) {
  if (!rows.length) return ''
  const columns = Object.keys(rows[0]!)
  return [columns.join(','), ...rows.map(row => columns.map(key =>
    '"' + String(row[key]).replaceAll('"','""') + '"').join(','))].join('\r\n') + '\r\n'
}
