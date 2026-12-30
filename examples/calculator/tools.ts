function list(source: string) {
  const values = source
    .trim()
    .split(/[,\s]+/)
    .map(Number)
  if (!source.trim() || !values.every(Number.isFinite) || values.length > 1024)
    throw Error('Enter 1 to 1024 numbers.')
  return values
}
export function statistics(source: string, second: string) {
  const x = list(source),
    y = second.trim() ? list(second) : []
  if (y.length && x.length !== y.length) throw Error('Use equal list lengths.')
  const n = x.length
  const sum = x.reduce((a, b) => a + b, 0)
  const mean = sum / n
  const ss = x.reduce((s, a) => s + (a - mean) ** 2, 0)
  const sorted = [...x].sort((a, b) => a - b)
  const median = (sorted[Math.floor(n / 2)]! + sorted[Math.floor((n - 1) / 2)]!) / 2
  const summary = {
    n,
    sum,
    mean,
    median,
    min: sorted[0]!,
    max: sorted[n - 1]!,
    sigma: Math.sqrt(ss / n),
    s: Math.sqrt(ss / (n - 1)),
  }
  const points: [number, number][] = x.map((v, i) => (y.length ? [v, y[i]!] : [i + 1, v]))
  if (!y.length || !ss) return { summary, points }
  const avg = y.reduce((a, b) => a + b, 0) / n
  const cov = y.reduce((s, v, i) => s + (v - avg) * (x[i]! - mean), 0)
  const slope = cov / ss
  const intercept = avg - slope * mean
  const r = cov / Math.sqrt(ss * y.reduce((s, a) => s + (a - avg) ** 2, 0))
  return { summary: { ...summary, slope, intercept, r }, points }
}

export function matrix(text: string) {
  const a = text.trim().split(/[;\n]/).map(list)
  const n = a.length
  if (n > 10 || a.some(row => row.length !== n)) throw Error('Enter a square matrix up to 10 × 10.')
  const rows = a.map((row, i) => row.concat(a.map((_, j) => Number(i === j))))
  let det = 1
  for (let i = 0; i < n; i++) {
    let k = i
    for (let j = i + 1; j < n; j++) if (Math.abs(rows[j]![i]!) > Math.abs(rows[k]![i]!)) k = j
    const p = rows[k]![i]!
    if (!p) return { det: 0, inverse: [] }
    det *= k === i ? p : -p
    const temp = rows[i]!
    rows[i] = rows[k]!
    rows[k] = temp
    const pivot = rows[i]!.map(x => x / p)
    rows[i] = pivot
    for (let j = 0; j < n; j++)
      if (j !== i) {
        const multiple = rows[j]![i]!
        rows[j] = rows[j]!.map((v, m) => v - multiple * pivot[m]!)
      }
  }
  return { det, inverse: rows.map(row => row.slice(n)) }
}
