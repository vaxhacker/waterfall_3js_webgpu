// Report the raw stream before any level matching. The two low passes
// split broad regions for diagnosis. Their bands overlap, so their powers
// must not be summed to infer total level or treated as FFT bins.
const rounded = x => Number(x.toPrecision(6))
export const columns = ['peak', 'rms', 'dc', 'step', 'stepFrame', 'first', 'side', 'correlation', 'tail', 'last20ms',
  'low', 'body', 'high', 'residual', 'overFrames']

export function measure(input, output, rate) {
  const { l, r, stop } = output, n = l.length
  const bass = -Math.expm1(-2 * Math.PI * 180 / rate), air = -Math.expm1(-2 * Math.PI * 4000 / rate)
  let peak = 0, ll = 0, rr = 0, lr = 0, dcL = 0, dcR = 0, step = 0, stepFrame = 0
  let first = -1, tail = 0, late = 0, low = 0, body = 0, high = 0, residual = 0, over = 0
  let a = 0, b = 0, c = 0, d = 0
  const end = n - Math.min(n, Math.round(.02 * rate))
  for (let i = 0; i < n; i++) {
    const x = l[i], y = r[i], level = Math.max(Math.abs(x), Math.abs(y))
    if (!Number.isFinite(level)) throw Error(`nonfinite sample at frame ${i}`)
    if (level > 1) over++
    if (first < 0 && level > 1e-6) first = i
    peak = Math.max(peak, level)
    const change = Math.max(Math.abs(x - (l[i - 1] ?? 0)), Math.abs(y - (r[i - 1] ?? 0)))
    if (change > step) { step = change; stepFrame = i }
    ll += x*x
    rr += y*y
    lr += x*y
    dcL += x
    dcR += y
    if (i >= stop) tail += x*x + y*y
    if (i >= end) late += x*x + y*y
    a += bass * (x - a)
    b += bass * (y - b)
    c += air * (x - c)
    d += air * (y - d)
    low += a*a + b*b
    body += (c-a)**2 + (d-b)**2
    high += (x-c)**2 + (y-d)**2
    residual += (x-input.l[i])**2 + (y-input.r[i])**2
  }
  // A sampler clip can end on its final clock boundary, with no post-roll.
  const rms = (power, length = n) => length === 0 ? 0 : Math.sqrt(Math.max(0, power) / (2 * length))
  return [peak, rms(ll + rr), Math.max(Math.abs(dcL), Math.abs(dcR)) / n, step, stepFrame, first,
    rms((ll + rr - 2*lr) / 2), ll && rr ? lr / Math.sqrt(ll * rr) : 0, rms(tail, n-stop),
    rms(late, n-end), rms(low), rms(body), rms(high), rms(residual), over].map(rounded)
}

export function validate(row, probe) {
  if (!row.every(Number.isFinite)) throw Error('undefined response')
  if (row[0] > 16) throw Error(`runaway peak ${row[0]}`)
  if (probe === 'silence' && row[0] > 1e-7) throw Error(`idle leak ${row[0]}`)
}
