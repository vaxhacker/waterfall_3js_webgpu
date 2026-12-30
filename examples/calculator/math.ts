export type Expression = (x: number, phase?: number, ans?: number, previous?: number) => number
type Fn = (x: number, phase: number, ans: number, previous: number) => number
type Binary = (x: number, y: number) => number
const factorial = (n: number) => {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN
  let value = 1
  for (let i = 2; i <= n; i++) value *= i
  return value
}
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}
const choose = (n: number, r: number, combinations: boolean) => {
  if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r > n || n > 1e6) return NaN
  if (combinations) r = Math.min(r, n - r)
  let value = 1
  for (let i = 0; i < r && Number.isFinite(value); i++) {
    const factor = n - i
    if (combinations) {
      // Cancel first so the remaining divisor divides the previous coefficient exactly.
      const common = gcd(factor, i + 1)
      value = (value / ((i + 1) / common)) * (factor / common)
    } else value *= factor
  }
  return value
}
const ops = new Map<string, [number, Binary]>([
  ['or', [1, (a, b) => Number(!!a || !!b)]],
  ['xor', [1, (a, b) => Number(!!a !== !!b)]],
  ['and', [2, (a, b) => Number(!!a && !!b)]],
  ['=', [3, (a, b) => Number(a === b)]],
  ['!=', [3, (a, b) => Number(a !== b)]],
  ['<', [3, (a, b) => Number(a < b)]],
  ['>', [3, (a, b) => Number(a > b)]],
  ['<=', [3, (a, b) => Number(a <= b)]],
  ['>=', [3, (a, b) => Number(a >= b)]],
  ['+', [4, (a, b) => a + b]],
  ['-', [4, (a, b) => a - b]],
  ['*', [5, (a, b) => a * b]],
  ['/', [5, (a, b) => a / b]],
  ['ncr', [6, (a, b) => choose(a, b, true)]],
  ['npr', [6, (a, b) => choose(a, b, false)]],
  ['^', [7, Math.pow]],
])
const pair = new Map<string, Binary>([
  ['min', Math.min],
  ['max', Math.max],
  ['mod', (a, b) => a % b],
  ['atan2', Math.atan2],
  ['hypot', Math.hypot],
  ['ncr', (n, r) => choose(n, r, true)],
  ['npr', (n, r) => choose(n, r, false)],
])
const unary = new Map<string, (a: number) => number>([
  ['ln', Math.log],
  ['log', Math.log10],
  ['sqrt', Math.sqrt],
  ['abs', Math.abs],
  ['exp', Math.exp],
  ['floor', Math.floor],
  ['int', Math.floor],
  ['ipart', Math.trunc],
  ['fpart', x => x - Math.trunc(x)],
  ['ceil', Math.ceil],
  ['round', Math.round],
  ['sign', Math.sign],
  ['sinh', Math.sinh],
  ['cosh', Math.cosh],
  ['tanh', Math.tanh],
  ['asinh', Math.asinh],
  ['acosh', Math.acosh],
  ['atanh', Math.atanh],
  ['not', x => Number(!x)],
  ['cbrt', Math.cbrt],
])

/** TI-83 EOS order, including left-to-right powers and implied multiplication.
 * X, θ, T and n are the independent variable. A is the animation parameter. */
export function compile(text: string, degrees = false): Expression {
  if (text.length > 320) throw Error('Use up to 320 characters.')
  const unit = degrees ? Math.PI / 180 : 1
  const tokens =
    text
      .toLowerCase()
      .replaceAll('−', '-')
      .replaceAll('×', '*')
      .replaceAll('÷', '/')
      .replaceAll('²', '^2')
      .replaceAll('√', 'sqrt')
      .replaceAll('π', ' pi ')
      .match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|atan2|[a-z]+|[<>!]=|\S/g) ?? []
  if (tokens.length > 128) throw Error('Expression is too long.')
  let pos = 0
  const peek = () => tokens[pos] ?? ''
  function expect(token: string) {
    if (peek() !== token) throw Error('Expected ' + token)
    pos++
  }
  function atom(): Fn {
    const symbol = tokens[pos++]
    if (!symbol) throw Error('Enter a value.')
    if (/^[.\d]/.test(symbol)) {
      const n = Number(symbol)
      if (!Number.isFinite(n)) throw Error('Invalid number.')
      return () => n
    }
    if (symbol === '-' || symbol === '+') {
      const right = expression(7)
      return symbol === '+' ? right : (...args) => -right(...args)
    }
    if (symbol === '(') {
      const inner = expression()
      expect(')')
      return inner
    }
    if (['x', 't', 'n', 'θ', 'theta'].includes(symbol)) return x => x
    if (symbol === 'a') return (_, a) => a
    if (symbol === 'ans') return (_, __, ans) => ans
    if (symbol === 'prev') return (_, __, ___, p) => p
    if (symbol === 'pi') return () => Math.PI
    if (symbol === 'e') return () => Math.E
    const trig: Record<string, (v: number) => number> = {
      sin: v => Math.sin(v * unit),
      cos: v => Math.cos(v * unit),
      tan: v => (Math.abs(Math.cos(v * unit)) < 1e-14 ? NaN : Math.tan(v * unit)),
      asin: v => Math.asin(v) / unit,
      acos: v => Math.acos(v) / unit,
      atan: v => Math.atan(v) / unit,
    }
    const fn = unary.get(symbol) ?? (Object.hasOwn(trig, symbol) ? trig[symbol] : undefined)
    const two = pair.get(symbol)
    if (!fn && !two) throw Error('Unknown name ' + symbol)
    expect('(')
    const first = expression()
    if (two) {
      expect(',')
      const second = expression()
      expect(')')
      if (symbol === 'atan2') return (...args) => Math.atan2(first(...args), second(...args)) / unit
      return (...args) => two(first(...args), second(...args))
    }
    expect(')')
    return (...args) => fn!(first(...args))
  }
  function expression(min = 1): Fn {
    let left = atom()
    while (peek()) {
      const token = peek()
      const before = left
      if (token === '!' || token === '°') {
        pos++
        left = (...args) =>
          token === '!' ? factorial(before(...args)) : (before(...args) * Math.PI) / 180 / unit
        continue
      }
      const implicit = !ops.has(token) && /^[a-zθ(π]/.test(token)
      const op = ops.get(implicit ? '*' : token)
      if (!op || op[0] < min) break
      if (!implicit) pos++
      const right = expression(op[0] + 1)
      left = (...args) => op[1](before(...args), right(...args))
    }
    return left
  }
  const fn = expression()
  if (peek()) throw Error('Unexpected ' + peek())
  return (x, a = 0, ans = 0, p = NaN) => fn(x, a, ans, p)
}

export function format(x: number, precision = 9) {
  if (!Number.isFinite(x)) return '—'
  return String(Number(x.toPrecision(precision)))
}
export type Scalar = (x: number) => number
export const operations = ['Value', 'Zero', 'Minimum', 'Maximum', 'Intersect', 'dy/dx', 'Integral'] as const
export type Operation = (typeof operations)[number]
export function calculate(op: Operation, f: Scalar, a: number, b: number, at: number, other?: Scalar) {
  if (![a, b, at].every(Number.isFinite)) throw Error('Use finite bounds.')
  const result = (x: number, value = f(x)) => {
    if (!Number.isFinite(value)) throw Error('Undefined on this interval.')
    return { x, value }
  }
  if (op === 'Value') return result(at)
  if (op === 'dy/dx') {
    const h = 1e-5 * Math.max(1, Math.abs(at))
    const l = (f(at) - f(at - h)) / h,
      r = (f(at + h) - f(at)) / h
    if (Math.abs(l - r) > 0.002 * Math.max(1, Math.abs(l), Math.abs(r))) throw Error('No stable slope.')
    return result(at, (l + r) / 2)
  }
  if (op === 'Integral') {
    const area = (n: number) => {
      const h = (b - a) / n
      let sum = f(a) + f(b)
      for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h)
      return (sum * h) / 3
    }
    const fine = area(1024)
    if (Math.abs(fine - area(512)) > 1e-5 * Math.max(1, Math.abs(fine)))
      throw Error('Try a smaller interval.')
    return result(b, fine)
  }
  if (a >= b) throw Error('Left bound must be smaller.')
  if (op === 'Intersect' && !other) throw Error('Choose a second curve.')
  if (op === 'Zero' || op === 'Intersect') {
    const g = (x: number) => f(x) - (op === 'Intersect' ? other!(x) : 0)
    const roots: number[] = []
    for (let i = 0; i < 256; i++) {
      let lo = a + ((b - a) * i) / 256,
        hi = a + ((b - a) * (i + 1)) / 256
      const left = g(lo),
        right = g(hi)
      if (!Number.isFinite(left) || !Number.isFinite(right) || left * right > 0) continue
      if (left === 0) roots.push(lo)
      else if (right === 0) roots.push(hi)
      else {
        for (let j = 0; j < 58; j++) {
          const mid = (lo + hi) / 2
          if (g(mid) * left > 0) lo = mid
          else hi = mid
        }
        const x = (lo + hi) / 2
        if (Math.abs(g(x)) < 1e-7) roots.push(x)
      }
    }
    if (!roots.length) throw Error('No crossing found in this interval.')
    return result(roots.reduce((x, y) => (Math.abs(x - at) < Math.abs(y - at) ? x : y)))
  }
  const score = (x: number) => f(x) * (op === 'Minimum' ? 1 : -1)
  const step = (b - a) / 256
  let best = a
  for (let i = 1; i <= 256; i++) {
    const x = a + i * step
    if (!Number.isFinite(score(x))) throw Error('Undefined on this interval.')
    if (score(x) < score(best)) best = x
  }
  let l = Math.max(a, best - step),
    r = Math.min(b, best + step)
  for (let i = 0; i < 66; i++) {
    const p = l + (r - l) / 3,
      q = r - (r - l) / 3
    if (score(p) < score(q)) r = q
    else l = p
  }
  const refined = (l + r) / 2
  return result(score(refined) < score(best) ? refined : best)
}
