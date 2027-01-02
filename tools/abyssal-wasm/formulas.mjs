// Turns formulas into WebAssembly text, so that a kernel can be read next to
// the TypeScript around it. Names, operators and their order are the same as
// there. Every operation becomes one instruction in the order it is written,
// which keeps results equal to JavaScript to the last bit.
//
//   struct Filter { g: f64, low: pair }
//   export fn smooth(s: Filter, bus: i32, n: i32, target: f64) {
//     let low = s.low
//     ...
//     pair[at] = low
//   }
//
// Types: f64 is a number as in JavaScript. pair is two of them, the left and
// the right ear. quad is four f32 that lie in a row, as they come from a line. i32
// is a whole number, an address in bytes or a condition. A struct is the address of
// its fields. A number next to a pair counts for both ears. A comparison of pairs is
// a mask for pick(). s.x[i] is one half of a field that is a pair, with i 0 or 1, or
// the i-th of several i32 that begin with x.
//
// Statements: let, =, +=, if, else, do { } while (), return at the end of an fn. let
// takes the type of its value, an f64 for a plain number. let way: i32 = 0 names it.
// ramp x = s.x to goal over n leads a setting in a straight line through n frames, from
// where the last block left it. Its pace would reach the goal in a whole block, which the
// constant BLOCK gives. Fewer frames end on the way: a fast fader that had to arrive
// within a few frames would be a step, and crackle. x_step is what one frame adds. walk
// x, y moves such settings on by one frame. The field has the type ramp, or ramps for a
// pair. The host starts it as NaN: the first goal counts at once.
// hold(s) keeps the fields of a struct in registers until release(s), which writes
// back those that changed. Any fn that gets s in between works on them as well.
// A plain fn is copied to where it is called. A shared fn is there once and gets
// called, which saves bytes where that is done once a block or once a frame. An
// export fn is called by the host. Loads and stores name their type: f64[a], pair[a], i32[a], f32[a],
// f32x2[a] for two neighbours as a pair, f32at[a, b] and f64at[a, b] for a pair from
// two places, f32x2at[a, b] for a quad of two neighbours each.
// sizeof(Name) is the size of a struct in bytes.

const SIZES = { f64: 8, pair: 16, i32: 4, ramp: 8, ramps: 16 }
/** What a ramp is when nothing leads it. */
const RAMPS = { ramp: 'f64', ramps: 'pair' }
const PLACES = ['f64', 'pair', 'i32', 'quad', 'f32', 'f32x2', 'f32at', 'f64at', 'f32x2at']
const WASM = { f64: 'f64', pair: 'v128', i32: 'i32', quad: 'v128' }

/** Cut the text into words and keep the line of each, for error messages. */
function words(text) {
  const found = []
  text.split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '')
    const pattern = /\s*(\d+(?:\.\d+)?(?:e[+-]?\d+)?|[A-Za-z_]\w*|[+\-*]=|[<>=!]=|<<|>>|[-+*/%&|<>=(){}[\],:.])/gy
    let at = 0
    // The pattern is sticky, so the matches end at the first thing it cannot read.
    for (const match of code.matchAll(pattern)) {
      found.push({ word: match[1], line: i + 1 })
      at = match.index + match[0].length
    }
    if (code.slice(at).trim()) throw Error(`Line ${i + 1}: cannot read "${code.slice(at).trim()}"`)
  })
  return found
}

/** Operators by rank, the loosest first. All group from the left. */
const RANKS = [['|'], ['&'], ['==', '!=', '<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/']]
const BINARY = {
  f64: { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '==': 'eq', '!=': 'ne', '<': 'lt', '>': 'gt', '<=': 'le', '>=': 'ge' },
  i32: {
    '+': 'add', '-': 'sub', '*': 'mul', '&': 'and', '|': 'or', '<<': 'shl', '>>': 'shr_u',
    '==': 'eq', '!=': 'ne', '<': 'lt_s', '>': 'gt_s', '<=': 'le_s', '>=': 'ge_s',
  },
}
BINARY.pair = BINARY.f64
const number = (value, type) => {
  if (type === 'i32') return `(i32.const ${value})`
  const text = Number.isInteger(value) ? value + '.0' : String(value)
  return type === 'pair' ? `(v128.const f64x2 ${text} ${text})` : `(f64.const ${text})`
}

/** Translate a source. Returns the module's text and the layout of its structs. */
export function translate(text) {
  const all = words(text)
  let next = 0
  const peek = (ahead = 0) => all[next + ahead]?.word
  const fail = message => {
    throw Error(`Line ${all[Math.min(next, all.length - 1)].line}: ${message}`)
  }
  const take = wanted => {
    const word = peek()
    if (wanted !== undefined && word !== wanted) fail(`expected ${wanted}, found ${word}`)
    next++
    return word
  }
  const given = word => peek() === word && !!take()

  const constants = new Map(), structs = new Map(), copies = new Map(), shared = new Map(), functions = []

  /** The names and types between two brackets. */
  function fields(close) {
    const list = []
    while (!given(close)) {
      const name = take()
      take(':')
      list.push({ name, type: take() })
      given(',')
    }
    return list
  }
  const plain = type => (structs.has(type) ? 'i32' : (RAMPS[type] ?? type))

  /** Translate one function of the module. Returns its code and what it gives back. */
  function body(params) {
    const locals = []
    let result
    let lines = [], serial = 0
    let scope = new Map()
    const declare = (name, type) => {
      const local = '$' + name + '_' + serial++
      locals.push(`(local ${local} ${WASM[plain(type)]})`)
      scope.set(name, { local, type })
      return local
    }
    const typed = ({ value, type, code }, wanted) => {
      if (type === 'number') return number(value, wanted)
      if (plain(type) === wanted) return code
      if (type === 'f64' && wanted === 'pair') return `(f64x2.splat ${code})`
      return fail(`${type} where ${wanted} is needed`)
    }
    const is = (type, code) => ({ type, code })
    /** An address and a fixed distance from it, which an instruction can hold. */
    const place = ({ base, offset = 0, ...rest }) =>
      base ? [offset ? ` offset=${offset}` : '', base] : ['', typed(rest, 'i32')]

    const LOADS = {
      f64: at => is('f64', `(f64.load${at})`),
      i32: at => is('i32', `(i32.load${at})`),
      pair: at => is('pair', `(v128.load${at})`),
      quad: at => is('quad', `(v128.load${at})`),
      f32: at => is('f64', `(f64.promote_f32 (f32.load${at}))`),
      f32x2: at => is('pair', `(f64x2.promote_low_f32x4 (v128.load64_zero${at}))`),
    }
    const load = (kind, at) => {
      if (!kind.endsWith('at')) return LOADS[kind](place(at[0]).join(' '))
      const [[oa, a], [ob, b]] = at.map(place)
      if (kind === 'f32x2at') return is('quad', `(v128.load64_lane${ob} 1 ${b} (v128.load64_zero${oa} ${a}))`)
      if (kind === 'f64at') return is('pair', `(v128.load64_lane${ob} 1 ${b} (v128.load64_zero${oa} ${a}))`)
      return is('pair', `(f64x2.promote_low_f32x4 (v128.load32_lane${ob} 1 ${b} (v128.load32_zero${oa} ${a})))`)
    }
    const store = (kind, at, value) => {
      if (kind === 'f32at') {
        const [[oa, a], [ob, b]] = at.map(place)
        const both = declare('stored', 'pair')
        lines.push(
          `(local.set ${both} (f32x4.demote_f64x2_zero ${typed(value, 'pair')}))`,
          `(v128.store32_lane${oa} 0 ${a} (local.get ${both}))`,
          `(v128.store32_lane${ob} 1 ${b} (local.get ${both}))`,
        )
        return
      }
      const [offset, address] = place(at[0])
      lines.push({
        f64: () => `(f64.store${offset} ${address} ${typed(value, 'f64')})`,
        i32: () => `(i32.store${offset} ${address} ${typed(value, 'i32')})`,
        pair: () => `(v128.store${offset} ${address} ${typed(value, 'pair')})`,
        f32: () => `(f32.store${offset} ${address} (f32.demote_f64 ${typed(value, 'f64')}))`,
        f32x2: () => `(v128.store64_lane${offset} 0 ${address} (f32x4.demote_f64x2_zero ${typed(value, 'pair')}))`,
      }[kind]())
    }

    /** Functions that are one instruction, by the type of what goes in. */
    const same = (x, f) => {
      const type = x.some(v => v.type === 'pair') ? 'pair' : 'f64'
      return is(type, f(type === 'pair' ? 'f64x2' : 'f64', x.map(v => typed(v, type)).join(' ')))
    }
    const extreme = (name, x) => {
      if (x.some(v => v.type === 'pair')) return same(x, (t, v) => `(${t}.${name} ${v})`)
      const [a, b] = x.map(v => `(f64x2.splat ${typed(v, 'f64')})`)
      return is('f64', `(f64x2.extract_lane 0 (f64x2.${name} ${a} ${b}))`)
    }
    const ONES = 6755399441055744
    const BUILT_IN = {
      sqrt: (...x) => same(x, (t, v) => `(${t}.sqrt ${v})`),
      abs: (...x) => same(x, (t, v) => `(${t}.abs ${v})`),
      floor: (...x) => same(x, (t, v) => `(${t}.floor ${v})`),
      // As Math.min and Math.max for all but NaN and -0. f64.min looks after those with
      // jumps, so a single number goes through the instruction for a pair.
      min: (...x) => extreme('pmin', x),
      max: (...x) => extreme('pmax', x),
      /** A number without its fraction as an i32, and the way back. */
      int: x => is('i32', `(i32.trunc_sat_f64_s ${typed(x, 'f64')})`),
      /** The same for a number that is whole already, in two instructions instead of six.
       * Next to 1.5 * 2^52 the last bit of an f64 counts ones. */
      whole: x => is('i32', `(i32.wrap_i64 (i64.reinterpret_f64 (f64.add ${typed(x, 'f64')} (f64.const ${ONES}))))`),
      float: x => is('f64', `(f64.convert_i32_s ${typed(x, 'i32')})`),
      /** The same for both ears. first() and second() take the two out. */
      wholes: x => is('pair', `(f64x2.add ${typed(x, 'pair')} ${number(ONES, 'pair')})`),
      first: x => is('i32', `(i32x4.extract_lane 0 ${typed(x, 'pair')})`),
      second: x => is('i32', `(i32x4.extract_lane 2 ${typed(x, 'pair')})`),
      two: (a, b) => is('pair', `(f64x2.replace_lane 1 (f64x2.splat ${typed(a, 'f64')}) ${typed(b, 'f64')})`),
      left: x => is('f64', `(f64x2.extract_lane 0 ${typed(x, 'pair')})`),
      right: x => is('f64', `(f64x2.extract_lane 1 ${typed(x, 'pair')})`),
      swap: x => {
        const v = keep(x)
        return is('pair', `(i8x16.shuffle 8 9 10 11 12 13 14 15 0 1 2 3 4 5 6 7 ${v} ${v})`)
      },
      /** Two quads woven together: the first two of each, or the last two. */
      weave: (a, b) => is('quad', `(i8x16.shuffle 0 1 2 3 16 17 18 19 4 5 6 7 20 21 22 23 ${typed(a, 'quad')} ${typed(b, 'quad')})`),
      weaveLast: (a, b) => is('quad', `(i8x16.shuffle 8 9 10 11 24 25 26 27 12 13 14 15 28 29 30 31 ${typed(a, 'quad')} ${typed(b, 'quad')})`),
      /** Number 0 and 2 of a quad as a pair, and number 1 and 3. */
      evens: x => {
        const v = keep(x)
        return is('pair', `(f64x2.promote_low_f32x4 (i8x16.shuffle 0 1 2 3 8 9 10 11 0 1 2 3 8 9 10 11 ${v} ${v}))`)
      },
      odds: x => {
        const v = keep(x)
        return is('pair', `(f64x2.promote_low_f32x4 (i8x16.shuffle 4 5 6 7 12 13 14 15 4 5 6 7 12 13 14 15 ${v} ${v}))`)
      },
      /** The first or the last half of a quad as a pair. */
      head: x => is('pair', `(f64x2.promote_low_f32x4 ${typed(x, 'quad')})`),
      tail: x => {
        const v = keep(x)
        return is('pair', `(f64x2.promote_low_f32x4 (i8x16.shuffle 8 9 10 11 12 13 14 15 8 9 10 11 12 13 14 15 ${v} ${v}))`)
      },
      /** One of two values. select asks a condition, pick a mask for each ear. */
      select: (where, yes, no) => {
        const type = [yes, no].some(v => v.type === 'pair') ? 'pair' : yes.type === 'number' ? no.type : yes.type
        const t = type === 'number' ? 'f64' : plain(type)
        return is(t, `(select ${typed(yes, t)} ${typed(no, t)} ${typed(where, 'i32')})`)
      },
      pick: (mask, yes, no) =>
        is('pair', `(v128.bitselect ${typed(yes, 'pair')} ${typed(no, 'pair')} ${typed(mask, 'pair')})`),
      /** The natural logarithm of the host. There is no instruction for it. */
      log: x => is('f64', `(call $log ${typed(x, 'f64')})`),
      /** The left halves of two pairs as one, and the right halves. */
      lefts: (a, b) => is('pair', `(i8x16.shuffle 0 1 2 3 4 5 6 7 16 17 18 19 20 21 22 23 ${typed(a, 'pair')} ${typed(b, 'pair')})`),
      rights: (a, b) => is('pair', `(i8x16.shuffle 8 9 10 11 12 13 14 15 24 25 26 27 28 29 30 31 ${typed(a, 'pair')} ${typed(b, 'pair')})`),
      all: mask => is('i32', `(i64x2.all_true ${typed(mask, 'pair')})`),
      any: mask => is('i32', `(v128.any_true ${typed(mask, 'pair')})`),
    }
    const keep = value => {
      const type = value.type === 'number' ? 'f64' : value.type
      const local = declare('_', type)
      lines.push(`(local.set ${local} ${typed(value, plain(type))})`)
      return `(local.get ${local})`
    }

    /** Copy a plain fn to this place, with names of its own. */
    function copy({ params, start }, values) {
      const outer = scope, back = next
      const inner = new Map()
      params.forEach(({ name, type }, i) => {
        scope = inner
        const value = values[i] ?? fail('argument missing')
        const local = declare(name, type)
        if (value.held) scope.get(name).held = value.held
        lines.push(`(local.set ${local} ${typed(value, plain(type))})`)
      })
      scope = inner
      next = start
      take('{')
      let result
      while (!given('}')) {
        if (given('return')) {
          const value = expression()
          result = is(value.type === 'number' ? 'f64' : value.type, keep(value))
        } else statement()
      }
      scope = outer
      next = back
      return result
    }

    function call(name, values) {
      const { params } = shared.get(name)
      if (values.length !== params.length) fail('wrong number of arguments')
      if (values.some(value => value.held)) fail('release it before ' + name)
      return `(call $${name} ${values.map((value, i) => typed(value, plain(params[i].type))).join(' ')})`
    }

    function list(close) {
      const values = []
      while (!given(close)) {
        values.push(expression())
        given(',')
      }
      return values
    }

    function single() {
      const word = take()
      if (/^\d/.test(word)) return { type: 'number', value: Number(word) }
      if (word === '-') {
        const x = single()
        if (x.type === 'number') return { type: 'number', value: -x.value }
        return same([x], (t, v) => `(${t}.neg ${v})`)
      }
      if (word === '(') {
        const inside = expression()
        take(')')
        return inside
      }
      if (peek() === '[' && PLACES.includes(word)) {
        take()
        return load(word, list(']'))
      }
      if (word === 'sizeof') {
        take('(')
        const { bytes } = structs.get(take()) ?? fail('no such struct')
        take(')')
        return { type: 'number', value: bytes }
      }
      if (peek() === '(') {
        take()
        const values = list(')')
        if (copies.has(word)) return copy(copies.get(word), values)
        if (shared.has(word)) {
          // Other code could run between here and the use of the value.
          const { result } = shared.get(word)
          return is(result, keep(is(result, call(word, values))))
        }
        return (BUILT_IN[word] ?? fail('unknown function ' + word))(...values)
      }
      if (constants.has(word)) return { type: 'number', value: constants.get(word) }
      const known = scope.get(word) ?? fail('unknown name ' + word)
      if (peek() === '.') {
        take()
        const name = take()
        return field(known, name, undefined, given('[') ? half() : undefined)
      }
      return { ...is(known.type, `(local.get ${known.local})`), ...(known.held && { held: known.held }) }
    }
    /** The number between the brackets after a field. */
    function half() {
      const index = typed(expression(), 'i32')
      take(']')
      return index
    }
    /** Read a field, or write value to it. index chooses a half of it. */
    function field({ local, type, held }, name, value, index) {
      const { offset, type: of } = structs.get(type)?.fields.get(name) ?? fail(`${type} has no ${name}`)
      if (index) {
        if (held) fail('release it before taking a half')
        const unit = of === 'i32' ? 'i32' : 'f64'
        const at = [{ base: `(i32.add (local.get ${local}) (i32.shl ${index} (i32.const ${unit === 'i32' ? 2 : 3})))`, offset }]
        return value ? store(unit, at, value) : load(unit, at)
      }
      if (held) {
        const register = held.get(name)
        if (!value) return is(of, `(local.get ${register.local})`)
        register.changed = true
        return lines.push(`(local.set ${register.local} ${typed(value, plain(of))})`)
      }
      const at = [{ base: `(local.get ${local})`, offset }]
      if (value) return store(plain(of), at, value)
      const { code } = load(plain(of), at)
      return is(of, code)
    }

    function binary(rank = 0) {
      if (rank === RANKS.length) return single()
      let a = binary(rank + 1)
      while (RANKS[rank].includes(peek())) {
        const sign = take()
        const b = binary(rank + 1)
        if (a.type === 'number' && b.type === 'number') {
          a = { type: 'number', value: { '+': a.value + b.value, '-': a.value - b.value, '*': a.value * b.value, '/': a.value / b.value }[sign] }
          continue
        }
        const kinds = [a, b].map(x => plain(x.type))
        const type = kinds.includes('pair') ? 'pair' : kinds.includes('f64') ? 'f64' : 'i32'
        const name = BINARY[type][sign] ?? (type === 'pair' && { '&': 'and', '|': 'or' }[sign]) ?? fail(`no ${sign} for ${type}`)
        const prefix = type !== 'pair' ? type : sign === '&' || sign === '|' ? 'v128' : 'f64x2'
        const code = `(${prefix}.${name} ${typed(a, type)} ${typed(b, type)})`
        const truth = ['==', '!=', '<', '>', '<=', '>='].includes(sign) && type === 'f64'
        // An instruction can add a fixed distance to an address by itself.
        const offset = type === 'i32' && sign === '+' && b.type === 'number' && b.value >= 0 ? b.value : undefined
        a = { ...is(truth ? 'i32' : type, code), ...(offset !== undefined && { base: a.base ?? typed(a, 'i32'), offset: (a.offset ?? 0) + offset }) }
      }
      return a
    }
    const expression = () => binary()

    /** The lines of a block between braces. */
    function block() {
      const outer = lines
      lines = []
      take('{')
      while (!given('}')) statement()
      const inside = lines
      lines = outer
      return inside
    }
    function condition() {
      take('(')
      const value = expression()
      take(')')
      return typed(value, 'i32')
    }

    function statement() {
      const word = take()
      if (word === 'let') {
        const name = take()
        const wanted = given(':') && take()
        take('=')
        const value = expression()
        const type = wanted || (value.type === 'number' ? 'f64' : value.type)
        const code = typed(value, plain(type))
        lines.push(`(local.set ${declare(name, type)} ${code})`)
      } else if (word === 'if') {
        const asked = condition()
        const yes = block()
        const no = given('else') ? block() : []
        lines.push(`(if ${asked} (then`, ...yes, no.length ? ') (else' : '', ...no, '))')
      } else if (word === 'do') {
        const turn = block()
        take('while')
        const outer = lines
        lines = turn
        const again = condition()
        lines = outer
        lines.push('(loop $again', ...turn, `(br_if $again ${again}))`)
      } else if (word === 'return') {
        const value = expression()
        if (peek() !== '}') fail('return belongs at the end')
        result = value.type === 'number' ? 'f64' : plain(value.type)
        lines.push(typed(value, result))
      } else if (word === 'ramp') {
        const name = take()
        take('=')
        const known = scope.get(take())
        take('.')
        const key = take()
        take('to')
        const old = field(known, key)
        const type = plain(old.type), unit = type === 'pair' ? 'f64x2' : 'f64'
        const goal = keep(is(type, typed(expression(), type)))
        take('over')
        const count = keep(is('i32', typed(expression(), 'i32')))
        const whole = constants.get('BLOCK') ?? fail('BLOCK is not set')
        const last = keep(old)
        const from = declare(name, type)
        const step = declare(name + '_step', type)
        scope.get(name).step = step
        const begun = `(${unit}.eq ${last} ${last})`
        lines.push(
          `(local.set ${from} (${type === 'pair' ? 'v128.bitselect' : 'select'} ${last} ${goal} ${begun}))`,
          `(local.set ${step} (${unit}.div (${unit}.sub ${goal} (local.get ${from})) ${number(whole, type)}))`,
        )
        const walked = `(${unit}.mul ${typed(is('f64', `(f64.convert_i32_s ${count})`), type)} (local.get ${step}))`
        field(known, key, is(type,
          `(select ${goal} (${unit}.add (local.get ${from}) ${walked}) (i32.eq ${count} (i32.const ${whole})))`))
      } else if (word === 'walk') {
        do {
          const { local, type, step } = scope.get(take()) ?? fail('no such ramp')
          lines.push(`(local.set ${local} (${type === 'pair' ? 'f64x2' : 'f64'}.add (local.get ${local}) (local.get ${step ?? fail('not a ramp')})))`)
        } while (given(','))
      } else if (word === 'hold') {
        take('(')
        const known = scope.get(take())
        take(')')
        const held = new Map()
        for (const [name, { type }] of structs.get(known.type).fields) {
          const { code } = field(known, name)
          const at = locals.length
          locals.push(`(local $held_${at} ${WASM[plain(type)]})`)
          lines.push(`(local.set $held_${at} ${code})`)
          held.set(name, { local: '$held_' + at, type })
        }
        known.held = held
      } else if (word === 'release') {
        take('(')
        const known = scope.get(take())
        take(')')
        const { held } = known
        delete known.held
        for (const [name, { local, type, changed }] of held)
          if (changed) field(known, name, is(type, `(local.get ${local})`))
      } else if (peek() === '[' && PLACES.includes(word)) {
        take()
        const at = list(']')
        take('=')
        store(word, at, expression())
      } else if (peek() === '(') {
        take()
        const values = list(')')
        if (shared.has(word)) lines.push(call(word, values))
        else copy(copies.get(word) ?? fail('unknown function ' + word), values)
      } else {
        const known = scope.get(word) ?? fail('unknown name ' + word)
        const name = given('.') ? take() : undefined
        const index = name && given('[') ? half() : undefined
        const sign = take()
        let value = expression()
        if (index && sign !== '=') fail('a half can only be set')
        const type = name ? structs.get(known.type).fields.get(name).type : known.type
        if (sign !== '=') {
          const old = name ? field(known, name) : is(type, `(local.get ${known.local})`)
          const t = plain(type)
          const op = BINARY[t][sign[0]] ?? fail('unknown sign ' + sign)
          value = is(t, `(${t === 'pair' ? 'f64x2' : t}.${op} ${typed(old, t)} ${typed(value, t)})`)
        }
        if (name) field(known, name, value, index)
        else lines.push(`(local.set ${known.local} ${typed(value, plain(type))})`)
      }
    }

    const head = params.map(({ name, type }) => {
      scope.set(name, { local: '$' + name, type })
      return `(param $${name} ${WASM[plain(type)]})`
    })
    lines = block()
    const gives = result ? `(result ${WASM[result]})` : ''
    return { result, code: `${head.join(' ')} ${gives} ${locals.join(' ')}\n${lines.filter(Boolean).join('\n')}` }
  }

  const skip = () => {
    let depth = 0
    do {
      const word = take()
      depth += word === '{' ? 1 : word === '}' ? -1 : 0
    } while (depth)
  }
  while (next < all.length) {
    const word = take()
    if (word === 'const') {
      const name = take()
      take('=')
      constants.set(name, Number(take()))
    } else if (word === 'struct') {
      const name = take()
      take('{')
      const known = new Map()
      let bytes = 0
      for (const { name: key, type } of fields('}')) {
        const size = SIZES[plain(type)] ?? fail('unknown type ' + type)
        // The layout has the size of the struct under this name.
        if (key === 'bytes') fail('bytes is taken')
        bytes = Math.ceil(bytes / size) * size
        known.set(key, { offset: bytes, type })
        bytes += size
      }
      structs.set(name, { fields: known, bytes: Math.ceil(bytes / 16) * 16 })
    } else if (word === 'fn') {
      const name = take()
      take('(')
      copies.set(name, { params: fields(')'), start: next })
      skip()
    } else if (word === 'export' || word === 'shared') {
      take('fn')
      const name = take()
      take('(')
      const params = fields(')')
      const { result, code } = body(params)
      if (word === 'shared') shared.set(name, { params, result })
      const title = word === 'shared' ? '$' + name : `(export "${name}")`
      functions.push({ name, hidden: word === 'shared', count: params.length, code: `(func ${title} ${code})` })
    } else fail('unknown word ' + word)
  }

  const layout = Object.fromEntries([...structs].map(([name, { fields, bytes }]) => [
    name, { bytes, ...Object.fromEntries([...fields].map(([key, { offset, type }]) => [key, [RAMPS[type] ? type : plain(type), offset]])) },
  ]))
  return {
    wat: `(module (import "env" "memory" (memory 1)) (import "env" "log" (func $log (param f64) (result f64)))\n${functions.map(f => f.code).join('\n')})`,
    layout,
    functions: Object.fromEntries(functions.filter(f => !f.hidden).map(f => [f.name, f.count])),
  }
}
