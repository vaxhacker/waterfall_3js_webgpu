export function* patches(device, random, count = 36) {
  const d = device.dials
  const base = Object.fromEntries(d.map(f => [f.key, f.value]))
  function all(label, fn) {
    return [label, Object.fromEntries(d.map((f, i) => [f.key, fn(f, i)]))]
  }
  yield ['base', base]
  for (const p of device.presets) yield ['program ' + p.name, { ...base, ...p.patch }]
  for (const bound of ['min', 'max']) yield all(bound, f => f[bound])
  for (const odd of [0, 1]) yield all('split' + odd, (f, i) => ((i + odd) % 2 ? f.max : f.min))
  for (let n = 0; n < count; n++)
    yield all('combo' + n, (f, i) => {
      if (n % 3 === 0) return random() < 0.5 ? f.max : f.min
      if (n % 3 === 1 && (f.hidden || f.advanced)) return f.value
      if (n % 3 === 1) return random() < 0.5 ? f.max : f.min
      const res = f.min + Math.round((random() * (f.max - f.min)) / f.step) * f.step
      return Math.min(f.max, Math.max(f.min, +res.toFixed(8)))
    })
  for (const f of d)
    for (const bound of ['min', 'max']) yield [bound + ' ' + f.key, { ...base, [f.key]: f[bound] }]
}
