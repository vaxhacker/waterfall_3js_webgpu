// A few words for writing WebAssembly SIMD as formulas. Every value is a pair
// of 64-bit floats, the left and the right ear. A kernel is a list of lines.
//
//   const { get, put, lines } = kernel()
//   put('power', mul(get('volts'), get('amps')))

const pair = value => {
  const text = Number.isInteger(value) ? `${value}.0` : String(value)
  return `(v128.const f64x2 ${text} ${text})`
}
const word = value => (typeof value === 'number' ? pair(value) : value)
const call = name => (...values) => `(${name} ${values.map(word).join(' ')})`
/** Apply an operation of two values from left to right over any number of them. */
const chain = name => (...values) => values.map(word).reduce((a, b) => `(${name} ${a} ${b})`)

export const add = chain('f64x2.add'), sub = chain('f64x2.sub')
export const mul = chain('f64x2.mul'), div = chain('f64x2.div')
export const max = chain('f64x2.pmax'), min = chain('f64x2.pmin')
export const sqrt = call('f64x2.sqrt'), abs = call('f64x2.abs')

// A comparison fills an ear with ones or zeros. `only` keeps the value of the
// ears where it holds and makes the others zero.
export const above = call('f64x2.gt'), below = call('f64x2.lt')
export const atLeast = call('f64x2.ge'), atMost = call('f64x2.le'), differs = call('f64x2.ne')
export const both = chain('v128.and'), either = chain('v128.or'), only = both
export const pick = (where, yes, no) => `(v128.bitselect ${word(yes)} ${word(no)} ${where})`
export const inBoth = where => `(i64x2.all_true ${where})`
export const inAny = where => `(v128.any_true ${where})`

const bits = hex => `(v128.const i64x2 ${hex} ${hex})`
const addBits = call('i64x2.add')
// 1.5 · 2^52. Adding it to a small number leaves that number, rounded to an
// integer, in the lowest bits. Subtracting it again gives the integer as a float.
const ROUND = 6755399441055744
// ln 2 in two parts. The first has enough zero bits at its end that a multiple
// of it up to 2^20 is exact.
const LN2 = 6.93147180369123816490e-1, LN2_REST = 1.90821492927058770002e-10

/** Lines of one function, with a local variable for every name that is used. */
export function kernel() {
  const locals = new Set(), lines = []
  let serial = 0
  const get = name => {
    locals.add(name)
    return `(local.get $${name})`
  }
  const put = (name, value) => {
    const variable = get(name)
    lines.push(`(local.set $${name} ${word(value)})`)
    return variable
  }
  /** Compute once and use often. */
  const keep = value => put(`_${serial++}`, value)
  const polynomial = (x, [first, ...rest]) => (rest.length ? add(first, mul(x, polynomial(x, rest))) : word(first))

  // Both functions use the reduction and the coefficients of fdlibm (Sun
  // Microsystems, 1993), which browsers use for Math.exp and Math.log as well.
  // The error stays below one unit in the last place.

  /** e^x for x from −700 to 700. */
  function exp(x) {
    const value = keep(x)
    const rounded = keep(add(mul(value, Math.LOG2E), ROUND))
    const power = keep(sub(rounded, ROUND))
    const high = keep(sub(value, mul(power, LN2))), low = keep(mul(power, LN2_REST))
    const r = keep(sub(high, low)), square = keep(mul(r, r))
    const c = keep(sub(r, mul(square, polynomial(square, [
      1.66666666666666019037e-1, -2.77777777770155933842e-3, 6.61375632143793436117e-5,
      -1.65339022054652515390e-6, 4.13813679705723846039e-8,
    ]))))
    const fraction = sub(1, sub(sub(low, div(mul(r, c), sub(2, c))), high))
    // Multiply by 2^power by adding it to the exponent bits.
    return keep(addBits(fraction, `(i64x2.shl ${rounded} (i32.const 52))`))
  }

  /** ln(x) + extra for a normal x above zero. */
  function log(x, extra = 0) {
    // Split x into 2^power · (1 + f) with 1 + f between √½ and √2.
    const moved = keep(addBits(x, bits('0x95f6200000000')))
    const power = keep(sub(addBits(`(i64x2.shr_u ${moved} (i32.const 52))`, ROUND), ROUND + 1023))
    const f = keep(sub(addBits(call('v128.and')(moved, bits('0x000fffffffffffff')), bits('0x3fe6a09e00000000')), 1))
    const s = keep(div(f, add(2, f))), z = keep(mul(s, s)), w = keep(mul(z, z))
    const series = add(
      mul(w, polynomial(w, [3.999999999940941908e-1, 2.222219843214978396e-1, 1.531383769920937332e-1])),
      mul(z, polynomial(w, [
        6.666666666666735130e-1, 2.857142874366239149e-1, 1.818357216161805012e-1, 1.479819860511658591e-1,
      ])))
    const half = keep(mul(0.5, f, f))
    const small = add(mul(s, add(half, series)), add(mul(power, LN2_REST), extra))
    return keep(sub(mul(power, LN2), sub(sub(half, small), f)))
  }

  /** ln(1 + x) for x from 0. What rounding takes from 1 + x is given back. */
  function log1p(x) {
    const sum = keep(add(1, x))
    return log(sum, div(sub(x, sub(sum, 1)), sum))
  }

  let labels = 0
  return {
    get, put, keep, exp, log, log1p, lines,
    /** Repeat the body until every ear is done, or the turns are used up. */
    until(done, turns, body) {
      const id = labels++
      lines.push(`(local.set $turns (i32.const ${turns}))`, `(block $out${id} (loop $again${id}`)
      body(where => lines.push(`(br_if $out${id} ${inBoth(where)})`), done)
      lines.push('(local.set $turns (i32.sub (local.get $turns) (i32.const 1)))', `(br_if $again${id} (local.get $turns))))`)
    },
    /** Lines that run only if the condition holds, and the lines that run if not. */
    when(condition, yes, no) {
      lines.push(`(if ${condition} (then`)
      yes()
      if (no) { lines.push(') (else'); no() }
      lines.push('))')
    },
    /** The local variables. Call it last, when every name has been used. */
    declare: () => [...locals].map(name => `(local $${name} v128)`).join(' '),
  }
}
