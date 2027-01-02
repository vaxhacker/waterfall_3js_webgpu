// The tubes of WaterfallMusic's Amp and Pedal as WebAssembly SIMD kernels. The
// left and the right ear are solved together, in the two halves of a vector.
//
//   Two small suns glow in panes of glass,
//   one for each ear, and the currents pass.
//   Newton walks down till the voltages rest,
//   and whoever gets there first waits for the guest.
//
// Units are volts, amperes, ohms and seconds. The sound runs at the internal
// rate of the device, two to eight times the rate of the song.
//
// Why a kernel: a tube has no closed formula. Each sample takes a few Newton
// steps, and each step an exp and a log. That was two thirds of the Amp's time.
// JavaScript has no SIMD, and a kernel that calls Math.exp for each ear gives much
// of the gain away. So exp and log are written out here as well, see simd.mjs.
//
// One sample of both ears fills one vector. So there is no odd tail, and blocks
// may have any length from one sample. The ears need different numbers of Newton
// steps. The one that is done keeps its value while the other one goes on.
//
// Keep guitar/preamp.ts, guitar/triode.ts and guitar/reactive.ts in sync with these circuits.
// tests/guitar-tubes.test.mjs compares both implementations, allowing for
// rounding differences in exp and log.
//
// The host in guitar/tubes.ts requires SIMD when constructing a matched
// stereo pair. Compilation happens before processing, once per realm.
// Mono solves one ear in JavaScript. A refused stereo compile stops setup
// and never changes the selected solver.
//
// Only this generator needs WABT. Run from the project root with Node 20+
//   npm exec --package=wabt@1.0.39 -- node tools/tube-wasm/generate.mjs --check
// Drop --check to refresh the bytes, or set WAT2WASM to a local executable.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  above, abs, add, atLeast, atMost, below, both, differs, div, either, inAny, inBoth, kernel, max, min, mul, only,
  pick, sqrt, sub,
} from './simd.mjs'

// One page of 64 KB that never grows, so the views of the host stay valid. In bytes:
//      0  up to 64 vectors, the fixed values of the circuit
//   1024  up to 64 vectors, what it remembers from one sample to the next
//   2048  the sound, up to 3,968 vectors, read and overwritten in place
// Every vector is two 64-bit floats, left and right. All devices take turns with
// this page. The host puts a circuit's values and memory in before each block and
// takes the memory out after it. Nothing may wait in between.
const FIXED = 0, STATE = 1024, VECTOR = 16

/** A function that runs the samples from $at to $end through one circuit. */
function circuit(name, fixed, state, sample) {
  const k = kernel()
  const slots = [...fixed.map((key, i) => [key, FIXED + i * VECTOR]), ...state.map((key, i) => [key, STATE + i * VECTOR])]
  for (const [key, at] of slots) k.put(key, `(v128.load offset=${at} (i32.const 0))`)
  k.lines.push('(loop $sample')
  const out = sample(k, Object.fromEntries(fixed.map(key => [key, k.get(key)])), '(v128.load (local.get $at))')
  k.lines.push(
    `(v128.store (local.get $at) ${out})`,
    `(local.set $at (i32.add (local.get $at) (i32.const ${VECTOR})))`,
    '(br_if $sample (i32.lt_u (local.get $at) (local.get $end))))',
    ...state.map((key, i) => `(v128.store offset=${STATE + i * VECTOR} (i32.const 0) ${k.get(key)})`))
  return `(func (export "${name}") (param $at i32) (param $end i32) (local $turns i32) ${k.declare()}\n${k.lines.join('\n')})`
}

/** Koren's law for the plate current, with its slopes over both voltages.
 * Without voltage at the plate there is no current. */
function plateCurrent({ put, get, keep, exp, log, log1p }, c, grid, plate) {
  const w = keep(div(1, sqrt(add(300, mul(plate, plate)))))
  const t = keep(mul(c.kp, add(c.offset, mul(grid, w))))
  // ln(1 + e^t) is t itself long before e^t becomes too large.
  const linear = keep(above(t, 30)), e = exp(max(min(t, 30), -700))
  const h = keep(div(pick(linear, t, log1p(e)), c.kp))
  const share = keep(pick(linear, 1, div(e, add(1, e))))
  const field = keep(mul(plate, h)), flows = keep(above(field, 1e-290))
  const current = put('current', only(mul(c.scale, exp(max(mul(c.exponent, log(pick(flows, field, 1))), -700))), flows))
  const slope = keep(only(div(mul(c.exponent, current), field), above(field, 1e-30)))
  put('overGrid', mul(slope, plate, share, w))
  put('overPlate', mul(slope, sub(h, mul(share, grid, plate, plate, w, w, w))))
  return { current, overGrid: get('overGrid'), overPlate: get('overPlate') }
}

// ---- guitar/preamp.ts: two tubes in a row with a common supply ----
const cascade = circuit('cascade', [
  'kp', 'offset', 'scale', 'exponent', 'plateG', 'rk', 'feed', 'reservoir', 'bypassA', 'bypassB', 'drive', 'inputZ',
  'inputG', 'firstR', 'firstG', 'millerA', 'historyR', 'brightness', 'ra', 'rb', 'dividerG', 'fraction', 'perFraction',
  'secondR', 'secondG', 'gridG', 'couplingZ', 'upper', 'outputG', 'outputZ', 'level', 'gridShare',
], ['rail', 'ka', 'kb', 'pa', 'pb', 'coupling', 'output', 'input', 'bright', 'gridA', 'gridB', 'heard'], (k, c, x) => {
  const { get, put, keep } = k
  const [rail, ka, kb, pa, pb, coupling, output, input, bright, gridA, gridB, heard] =
    ['rail', 'ka', 'kb', 'pa', 'pb', 'coupling', 'output', 'input', 'bright', 'gridA', 'gridB', 'heard'].map(get)

  /** The plate voltage at which a tube and its load draw the same current.
   * Newton, kept between two bounds. Above the knee the next grid draws too. */
  function solve(name, { grid, open, r, last, knee, gridG, share }) {
    const v = put(name, min(open, max(0, last)))
    const left = put('left', 0), right = put('right', open)
    const silent = keep(both(atMost(open, knee ?? 0), atMost(open, 0)))
    const light = keep(atMost(open, knee ? mul(share, max(0, sub(0, knee))) : 0))
    const done = put('done', either(silent, light))
    k.until(done, 24, leave => {
      leave(done)
      const { current, overPlate } = plateCurrent(k, c, grid, v)
      const over = knee && keep(sub(v, knee))
      const drawn = knee ? add(current, mul(gridG, max(0, over))) : current
      const slope = knee ? add(overPlate, only(gridG, above(over, 0))) : overPlate
      const error = keep(sub(add(v, mul(r, drawn)), open))
      put('done', either(done, below(abs(error), 1e-7)))
      // Neither plate will use a new bracket once both currents balance.
      leave(done)
      const low = keep(below(error, 0))
      put('left', pick(low, v, left))
      put('right', pick(low, right, v))
      const next = keep(sub(v, div(error, add(1, mul(r, slope)))))
      const inside = both(atLeast(next, left), atMost(next, right))
      put(name, pick(done, v, pick(inside, next, mul(0.5, add(left, right)))))
    })
    const unlit = knee ? div(add(open, mul(share, knee)), add(1, share)) : open
    return put(name, pick(silent, open, pick(light, unlit, v)))
  }

  // A circuit at rest stays exactly silent until the first sound.
  const fed = keep(x)
  put('heard', either(heard, differs(fed, 0)))
  const source = keep(sub(mul(c.drive, fed), input))
  const first = keep(mul(c.firstR, add(mul(source, c.inputG), mul(c.millerA, gridA))))
  const gridCurrentA = keep(mul(max(0, sub(first, ka)), c.firstG))
  put('gridA', sub(first, mul(c.firstR, gridCurrentA)))
  put('input', add(input, mul(c.inputZ, sub(source, gridA), c.inputG)))

  const history = keep(mul(c.historyR, gridB)), passed = keep(mul(c.brightness, bright))
  const offset = keep(add(coupling, passed, history))
  put('pa', add(ka, solve('plateA', {
    grid: keep(sub(gridA, ka)), open: keep(sub(mul(c.ra, add(mul(rail, c.plateG), mul(offset, c.dividerG))), ka)),
    r: c.ra, last: sub(pa, ka), knee: keep(sub(add(offset, mul(sub(kb, history), c.perFraction)), ka)),
    gridG: c.gridG, share: c.gridShare,
  })))
  const second = keep(add(history, mul(c.fraction, sub(pa, offset))))
  const gridCurrentB = keep(mul(max(0, sub(second, kb)), c.secondG))
  put('gridB', sub(second, mul(c.secondR, gridCurrentB)))
  const link = keep(add(mul(sub(pa, offset), c.dividerG), mul(c.fraction, gridCurrentB)))
  put('coupling', add(coupling, mul(c.couplingZ, link)))
  put('bright', add(passed, mul(c.upper, link)))

  put('pb', add(kb, solve('plateB', {
    grid: keep(sub(gridB, kb)), open: keep(sub(mul(c.rb, add(mul(rail, c.plateG), mul(output, c.outputG))), kb)),
    r: c.rb, last: sub(pb, kb),
  })))
  const out = keep(mul(sub(pb, output), c.outputG))
  put('output', add(output, mul(c.outputZ, out)))

  const currentA = keep(mul(sub(rail, pa), c.plateG)), currentB = keep(mul(sub(rail, pb), c.plateG))
  put('ka', add(ka, mul(c.bypassA, sub(mul(c.rk, add(sub(currentA, link), gridCurrentA)), ka))))
  put('kb', add(kb, mul(c.bypassB, sub(mul(c.rk, add(sub(currentB, out), gridCurrentB)), kb))))
  put('rail', add(rail, mul(c.reservoir, sub(sub(275, mul(c.feed, add(currentA, currentB))), rail))))
  return only(mul(c.level, out), heard)
})

// ---- guitar/triode.ts: one tube with its capacitances and grid current ----
const GRID_OHMS = 2000, GRID_KNEE = 0.045, SUPPLY = 275
const triode = circuit('triode', [
  'kp', 'offset', 'scale', 'exponent', 'drive', 'pad', 'step', 'tap', 'inputG', 'outputG', 'supplyG', 'gridG', 'plateG',
  'bypassG', 'inverse', 'gridC', 'plateC', 'bridge', 'aa', 'bb', 'dd', 'railG', 'inputStep', 'outputStep', 'outputR',
  'hasTap',
], ['u', 'v', 'cathode', 'supply', 'inputCap', 'outputCap', 'chargeU', 'chargeV', 'last', 'heard'], (k, c, x) => {
  const { get, put, keep } = k
  const [u, v, cathode, supply, inputCap, outputCap, chargeU, chargeV, last, heard] =
    ['u', 'v', 'cathode', 'supply', 'inputCap', 'outputCap', 'chargeU', 'chargeV', 'last', 'heard'].map(get)
  const gridLoad = where => only(1 / GRID_OHMS, where)

  const fed = keep(x)
  put('heard', either(heard, differs(fed, 0)))
  const volts = keep(mul(c.drive, min(8, max(-8, fed))))
  const reservoir = keep(add(SUPPLY, mul(c.tap, sub(supply, SUPPLY))))
  const g0 = keep(mul(c.inputG, sub(volts, inputCap)))
  const p0 = keep(add(mul(c.outputG, outputCap), mul(c.supplyG, reservoir)))
  const k0 = keep(mul(add(g0, p0, mul(c.bypassG, cathode)), c.inverse))
  const towards = keep(mul(c.bridge, sub(chargeU, chargeV)))
  const rhsG = keep(add(sub(g0, mul(c.gridG, k0)), mul(c.gridC, chargeU), towards))
  const rhsP = keep(sub(add(sub(p0, mul(c.plateG, k0)), mul(c.plateC, chargeV)), towards))

  // After an overload the last voltages can lie on the other side of the grid's
  // knee. Start from the passive circuit there. Newton solves the full laws.
  const a = put('a', u), b = put('b', v)
  const strayed = sub(rhsG, mul(c.bb, b), mul(c.aa, a), div(max(0, a), GRID_OHMS))
  const jump = keep(above(abs(strayed), mul(c.aa, 0.5)))
  // The grid and plate laws depend only on a, b and fixed tube parameters.
  // When both ears converge we finish the sample at exactly those voltages,
  // so the next Newton solve can reuse both currents and all three slopes.
  // Wasm zeroes locals at entry. Nothing is reused across calls or sockets.
  const done = get('done')
  k.when(inAny(jump), () => {
    // The overload estimate changes the starting point of at least one ear.
    put('done', 0)
    const passive = keep(sub(mul(rhsG, c.dd), mul(c.bb, rhsP)))
    const guess = keep(div(passive, sub(mul(add(c.aa, gridLoad(above(passive, 0))), c.dd), mul(c.bb, c.bb))))
    const upper = keep(div(sub(rhsP, mul(c.bb, guess)), c.dd))
    const plate = keep(pick(above(guess, 0.5), min(upper, 1), upper))
    const rest = keep(sub(rhsG, mul(c.bb, plate)))
    put('b', pick(jump, plate, b))
    put('a', pick(jump, div(rest, add(c.aa, gridLoad(above(rest, 0)))), a))
  })

  // The grid conducts softly above its knee. Most samples stay far below it.
  const grid = get('grid'), gridSlope = get('gridSlope')
  function conduct() {
    const z = keep(div(a, GRID_KNEE)), soft = keep(atLeast(z, -30))
    k.when(inAny(soft), () => {
      const linear = keep(above(z, 30)), e = k.exp(max(min(z, 30), -700))
      put('grid', only(pick(linear, div(a, GRID_OHMS), mul(GRID_KNEE / GRID_OHMS, k.log1p(e))), soft))
      put('gridSlope', only(pick(linear, 1 / GRID_OHMS, div(e, mul(GRID_OHMS, add(1, e)))), soft))
    }, () => {
      put('grid', 0)
      put('gridSlope', 0)
    })
  }
  const current = get('current'), gm = get('gm'), ga = get('ga')
  k.until(done, 24, leave => {
    // A partial or rejected solve also invalidates the pair. Within the
    // loop only a successful exit can leave both bits set.
    k.when(`(i32.eqz ${inBoth(done)})`, () => {
      conduct()
      const flows = keep(above(b, 0))
      const plate = plateCurrent(k, c, a, pick(flows, b, 1))
      put('current', only(plate.current, flows))
      put('gm', only(plate.overGrid, flows))
      put('ga', only(plate.overPlate, flows))
    })
    const fg = keep(sub(add(mul(c.aa, a), mul(c.bb, b), grid), rhsG))
    const fp = keep(sub(add(mul(c.bb, a), mul(c.dd, b), current), rhsP))
    put('done', below(max(abs(fg), abs(fp)), 2e-11))
    leave(done)
    const ag = keep(add(c.aa, gridSlope)), ap = keep(add(c.bb, gm)), d = keep(add(c.dd, ga))
    const det = keep(sub(mul(ag, d), mul(c.bb, ap)))
    const du = keep(div(sub(mul(d, fg), mul(c.bb, fp)), det)), dv = keep(div(sub(mul(ag, fp), mul(ap, fg)), det))
    // Limit a step that would cross the cutoff or empty the plate.
    const crossing = both(below(a, 0), below(du, sub(a, 0.6)))
    const damp = keep(max(1, div(abs(dv), 100), pick(crossing, div(sub(0, du), sub(0.6, a)), 1)))
    const fall = keep(div(dv, damp))
    put('a', pick(done, a, sub(a, div(du, damp))))
    put('b', pick(done, b, sub(b, pick(above(b, 0.1), min(fall, mul(0.85, b)), fall))))
  })

  // Advance only the ears whose currents balance. The other one repeats.
  const advance = (name, value) => put(name, pick(done, value, get(name)))
  advance('u', a)
  advance('v', b)
  const kathode = keep(sub(k0, mul(add(mul(c.gridG, a), mul(c.plateG, b)), c.inverse)))
  const plate = keep(add(b, kathode)), rail = keep(add(plate, mul(c.railG, sub(reservoir, plate))))
  advance('chargeU', add(chargeU, mul(c.step, sub(a, chargeU))))
  advance('chargeV', add(chargeV, mul(c.step, sub(b, chargeV))))
  advance('cathode', add(cathode, mul(c.step, sub(kathode, cathode))))
  advance('supply', pick(differs(c.hasTap, 0), add(supply, mul(c.step, sub(rail, supply))), SUPPLY))
  advance('inputCap', add(inputCap, mul(sub(volts, add(a, kathode), inputCap), c.inputStep)))
  advance('last', mul(c.outputR, sub(outputCap, plate)))
  advance('outputCap', add(outputCap, mul(sub(plate, outputCap), c.outputStep)))
  return only(mul(c.pad, last), heard)
})

// Reactive power stage. One lane per ear, each containing its own push-pull
// pair, transformer and moving coil. All voltages and currents are SI.
// The fixed vector order mirrors reactiveOutput.circuit. Only accepted Newton
// roots commit storage. This loop and its voltage bracket stay inside a sample.
const reactive = circuit(
  'reactive',
  [
    'plate',
    'screen',
    'bias',
    'ia',
    'knee',
    'rg',
    'gm',
    'ig',
    'capture',
    'base',
    'rs',
    'idle',
    'rk',
    'charge',
    'decouple',
    'selfBias',
    'overdrive',
    'screenGrid',
    'n',
    'nominal',
    'beta',
    'gain',
    'copper',
    'zL',
    'leakShare',
    'zM',
    'zK',
    'mechanical',
    'conductance',
    'integrate',
    'reluctance',
    'coercion',
  ],
  ['supplyDrop', 'screenDrop', 'cathode', 'mass', 'spring', 'winding', 'flux', 'memory', 'secondary', 'terminal'],
  (k, c, x) => {
    const { keep, put, get } = k
    const neg = x => `(f64x2.neg ${x})`
    const equal = (a, b) => `(f64x2.eq ${a} ${b})`
    const b = keep(sub(c.plate, get('supplyDrop'), get('cathode')))
    const grid2 = keep(sub(c.screen, get('supplyDrop'), get('screenDrop'), get('cathode')))
    const shift = keep(add(get('cathode'), mul(sub(c.screen, grid2), c.screenGrid)))
    const onset = keep(sub(add(c.bias, get('cathode')), 1))
    const span = keep(add(b, c.knee)),
      limit = keep(div(b, c.n)),
      bottom = keep(neg(limit))
    const history = keep(add(get('mass'), get('spring')))
    const emf = keep(sub(get('winding'), div(mul(7.2, history), c.mechanical)))
    const command = keep(mul(c.gain, x))
    const inf = '(v128.const f64x2 inf inf)'
    const low = put('low', neg(inf)),
      high = put('high', inf),
      last = put('last', inf)
    const u = put('u', max(bottom, min(limit, get('secondary'))))
    const done = put('done', 0)
    const i = get('coil'),
      f = get('field'),
      z = get('minor')

    // Each side of the push-pull pair conducts independently. The slope
    // of the grid limiter enters the transconductance term squared.
    function side(label, g, v) {
      const over = keep(sub(g, onset)),
        slope = keep(pick(above(over, 0), div(2, add(2, over)), 1))
      const grid = keep(pick(above(over, 0), add(onset, mul(over, slope)), g))
      const a = keep(max(0, add(1, div(sub(grid, shift), c.overdrive))))
      const root = keep(sqrt(a))
      const potential = put(label + 'Potential', mul(c.ia, a, root))
      const volts = put(label + 'Volts', max(0, v))
      const denom = keep(add(volts, c.knee))
      const scale = keep(div(span, mul(b, denom)))
      const current = put(label + 'Current', mul(potential, volts, scale))
      return { current, gp: div(mul(potential, scale), denom), trans: mul(root, slope, slope, volts, scale) }
    }

    // Test KCL at the same secondary voltage as the reference. A lane
    // that finishes first keeps its voltage until its partner is done.
    k.until(done, 32, leave => {
      const grid = keep(sub(command, mul(c.beta, u))),
        swing = keep(mul(c.n, u))
      const A = side('A', grid, sub(b, swing)),
        B = side('B', neg(grid), add(b, swing))
      put('coil', mul(c.conductance, sub(u, emf)))
      const change = keep(mul(c.integrate, add(get('secondary'), u)))
      put('field', add(get('flux'), change))
      const distance = keep(add(0.22, abs(change)))
      put('minor', div(add(mul(0.22, get('memory')), change), distance))
      const sq = keep(mul(0.06, f, f)),
        den = keep(add(1, sq)),
        curve = keep(add(1, div(mul(29, sq), den)))
      const im = keep(add(mul(c.reluctance, f, curve), mul(c.coercion, z)))
      const residual = keep(sub(add(i, im), mul(c.n, sub(A.current, B.current))))
      const size = keep(abs(residual)),
        positive = keep(above(residual, 0))
      const clipped = either(both(equal(u, limit), below(residual, 0)), both(equal(u, bottom), positive))
      put('done', either(done, atMost(size, 1e-11), clipped))
      leave(done)
      const gp = keep(mul(c.knee, add(A.gp, B.gp))),
        trans = keep(mul(c.gm, add(A.trans, B.trans)))
      const df = keep(add(curve, div(mul(58, sq), mul(den, den))))
      const sign = pick(above(change, 0), 1, pick(below(change, 0), -1, change))
      const dz = keep(div(sub(1, mul(sign, z)), distance))
      const slope = keep(
        add(
          c.conductance,
          mul(c.n, add(mul(c.n, gp), mul(c.beta, trans))),
          mul(c.integrate, add(mul(c.reluctance, df), mul(c.coercion, dz))),
        ),
      )
      // A stalled or out-of-bracket Newton step takes the midpoint.
      put('high', pick(positive, u, high))
      put('low', pick(positive, low, u))
      const next = keep(max(bottom, min(limit, sub(u, div(residual, slope)))))
      const slow = both(above(low, neg(inf)), below(high, inf), above(size, mul(0.5, last)))
      const midpoint = div(add(max(bottom, low), min(limit, high)), 2)
      const step = pick(slow, midpoint, pick(both(above(next, low), below(next, high)), next, midpoint))
      put('u', pick(done, u, step))
      put('last', size)
    })

    // Commit the paired storage once per sample. If a lane exhausts its
    // budget it keeps its previous terminal voltage and every history.
    const advance = (key, value) => put(key, pick(done, value, get(key)))
    const speed = keep(div(sub(mul(7.2, i), history), c.mechanical))
    advance('terminal', sub(u, mul(c.copper, i), mul(c.leakShare, add(get('winding'), mul(c.zL, i)))))
    advance('secondary', u)
    advance('flux', f)
    advance('memory', z)
    advance('winding', sub(neg(get('winding')), mul(2, c.zL, i)))
    advance('mass', sub(neg(get('mass')), mul(2, c.zM, speed)))
    advance('spring', add(get('spring'), mul(2, c.zK, speed)))

    // Both screens see the same grid supply. Account for the plate
    // current diverted into each screen before updating the reservoir.
    const ratio = keep(div(grid2, add(grid2, c.knee)))
    function screen(label) {
      const p = get(label + 'Potential'),
        v = get(label + 'Volts'),
        a = get(label + 'Current')
      const share = div(grid2, add(grid2, v, c.knee))
      const diverted = max(0, sub(p, max(0, a)))
      return only(add(mul(c.base, p, ratio), mul(c.capture, share, diverted)), both(above(p, 0), above(grid2, 0)))
    }
    const screens = keep(add(screen('A'), screen('B')))
    const extra = keep(sub(add(get('ACurrent'), get('BCurrent'), screens), c.idle))
    const move = (key, step, target) => advance(key, add(get(key), mul(step, sub(target, get(key)))))
    move('supplyDrop', c.charge, min(mul(0.3, c.plate), mul(c.rs, max(0, extra))))
    move('screenDrop', c.decouple, min(mul(0.3, c.screen), mul(c.rg, sub(screens, mul(2, c.ig)))))
    move('cathode', c.selfBias, max(mul(-0.5, c.bias), min(c.bias, mul(c.rk, extra))))
    return div(get('terminal'), c.nominal)
  },
)

const wat = `(module (memory (export "memory") 1 1)\n${cascade}\n${triode}\n${reactive})`

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--check'))
  throw Error('Usage: node tools/tube-wasm/generate.mjs [--check]')
const target = new URL('../../examples/mixer/waterfallmusic/guitar/tubes.ts', import.meta.url)
const source = readFileSync(target, 'utf8')
const declaration = /^const tubeBytes =\n? *'[A-Za-z0-9+/=]*'$/gm
if (source.match(declaration)?.length !== 1) throw Error('Expected one tubeBytes string in guitar/tubes.ts')
const dir = mkdtempSync(join(tmpdir(), 'waterfall-tubes-'))
try {
  const text = join(dir, 'tubes.wat'), binary = join(dir, 'tubes.wasm')
  writeFileSync(text, wat)
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [text, '-o', binary], { stdio: 'inherit' })
  const bytes = readFileSync(binary)
  if (!WebAssembly.validate(bytes)) throw Error('Invalid Wasm or unavailable SIMD support')
  const updated = source.replace(declaration, `const tubeBytes =\n  '${bytes.toString('base64')}'`)
  if (source !== updated) {
    if (args.length) throw Error('Wasm bytes out of date. Run tools/tube-wasm/generate.mjs without --check.')
    writeFileSync(target, updated)
  }
  console.log(`guitar/tubes.ts matches the circuits (${bytes.length} bytes)`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
