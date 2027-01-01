import { add, cis, lengthOf, mul, scale, type Pair } from '@waterfallsim/donut/math'

import { readPoint, type Scene } from '@waterfallsim/donut/scene'

function div(a: Pair, b: Pair): Pair | null {
  const m = Math.max(Math.abs(b.x),Math.abs(b.y))
  if (!m) return null
  const x = b.x/m, y = b.y/m
  const q = x*x+y*y
  return { x: ((a.x/m)*x + (a.y/m)*y)/q, y: ((a.y/m)*x - (a.x/m)*y)/q }
}
function angle(p: Pair) {
  return !p.x && !p.y ? null : (Math.atan2(p.y,p.x)*180/Math.PI + 360) % 360
}

const real = (x: number): Pair => ({ x, y: 0 })
function scalar(p: Pair) {
  if (p.y !== 0) throw RangeError('Expected a real number.')
  return p.x
}
function checked(p: Pair | null): Pair {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw RangeError('Undefined result or out of range.')
  return p
}
function power(a: Pair, b: number) {
  if (!a.x && !a.y && b <= 0) throw RangeError('Undefined power at zero.')
  if (a.y === 0 && (a.x >= 0 || Number.isInteger(b))) return real(a.x ** b)
  const theta = angle(a)
  if (theta === null) throw RangeError('Undefined power at zero.')
  return scale(cis((theta > 180 ? theta - 360 : theta)*b), lengthOf(a)**b)
}

/** Small expression grammar with complex arithmetic. No host language
 * evaluation, object access or function lookup outside this allowlist. */
export function calculate(source: string, scene: Scene, ans: Pair = real(0)): Pair {
  const s = source.toLowerCase().replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi')
  if (!s.trim() || s.length > 300) throw SyntaxError('Enter an expression of 1–300 characters.')
  const tokens: string[] = s.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|\S/g) ?? []
  let index = 0
  const { x, y } = readPoint(scene)
  const pair = { x, y }
  const vars = new Map<string,Pair>([
    ['i',{x:0,y:1}],['pi',real(Math.PI)],['e',real(Math.E)],['ans',ans],['z',pair],
    ['u',real(scene.probe.u)],['v',real(scene.probe.v)],['x',real(pair.x)],['y',real(pair.y)],
  ])
  const peek = () => tokens[index] ?? ''
  const eat = (token: string) => {
    if (peek() !== token) return false
    index++
    return true
  }
  const close = () => { if (!eat(')')) throw SyntaxError('Expected a closing parenthesis.') }
  function atom(): Pair {
    if (eat('(')) { const p = expression(); close(); return p }
    const name = tokens[index++]
    if (!name) throw SyntaxError('Expected a value.')
    if (/^[\d.]/.test(name)) return checked(real(Number(name)))
    const value = vars.get(name)
    if (value) return value
    if (!eat('(')) throw SyntaxError('Unknown value “' + name + '”.')
    const p = expression()
    close()
    switch (name) {
      case 'abs': return real(lengthOf(p))
      case 'arg': {
        const d = angle(p)
        if (d === null) throw RangeError('Zero has no direction.')
        return real(d)
      }
      case 're': return real(p.x)
      case 'im': return real(p.y)
      case 'conj': return { x: p.x, y: -p.y }
      case 'cis': return cis(scalar(p))
      case 'sin': return real(cis(scalar(p)).y)
      case 'cos': return real(cis(scalar(p)).x)
      case 'tan': { const t = cis(scalar(p)); return real(t.y/t.x) }
      case 'sqrt': return power(p,.5)
      case 'ln': return real(Math.log(scalar(p)))
      case 'exp': return real(Math.exp(scalar(p)))
      default: throw SyntaxError('Unknown function “' + name + '”.')
    }
  }
  function unary(): Pair {
    if (eat('-')) return scale(unary(),-1)
    if (eat('+')) return unary()
    const a = checked(atom())
    return eat('^') ? checked(power(a,scalar(unary()))) : a
  }
  function product() {
    let p = unary()
    while (peek() === '*' || peek() === '/') {
      const op = tokens[index++]
      const b = unary()
      p = checked(op === '*' ? mul(p,b) : div(p,b))
    }
    return p
  }
  function expression() {
    let p = product()
    while (peek() === '+' || peek() === '-') {
      const op = tokens[index++]
      p = checked(add(p,scale(product(), op === '+' ? 1 : -1)))
    }
    return p
  }
  const result = expression()
  if (peek()) throw SyntaxError('Unexpected “' + peek() + '”. Use × between factors.')
  return checked(result)
}
