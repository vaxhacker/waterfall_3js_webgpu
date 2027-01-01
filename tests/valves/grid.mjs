// Offline 12AX7 comparison. Run node tests/valves/grid.mjs in the project root.
// All electrical quantities use SI units. See docs/audio/GRID-STUDY.md.
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../../packages/waterfall-core/music/waterfallmusic/guitar/triode.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const built = Buffer.from(outputFiles[0].contents).toString('base64')
const { triode } = await import(`data:text/javascript;base64,${built}`)

// Dempwolf & Zölzer, DAFx 2011, Table 1. G, mu, gamma, C, Gg, xi, Cg, Ig0.
const fits = new Map([
  ['RSD-1', [2.242e-3, 103.2, 1.26, 3.40, 6.177e-4, 1.314, 9.901, 8.025e-8]],
  ['RSD-2', [2.173e-3, 100.2, 1.28, 3.19, 5.911e-4, 1.358, 11.76, 4.527e-8]],
  ['EHX-1', [1.371e-3, 86.9, 1.349, 4.56, 3.263e-4, 1.156, 11.99, 3.917e-8]],
])

function check(u, v, plate) {
  // §3.1 gives the outer bounds. §6.3 warns especially about a positive
  // grid below 20 V plate voltage. A negative Ia near cutoff can arise
  // from the fitted grid offset. Do not silently clamp or integrate it.
  if (!(u >= -5 && u <= 3 && v >= 20 && v <= 300 && plate >= 0))
    throw new RangeError(`Outside 12AX7 comparison domain: Vgk=${u}, Vpk=${v}, Ia=${plate}`)
}

// Equations 9–12. Both voltages are relative to the cathode.
const soft = z => Math.max(0, z) + Math.log1p(Math.exp(-Math.abs(z)))
function emission(fit, u, v) {
  const [G, mu, gamma, C, Gg, xi, Cg, offset] = fit
  const z = C * (u + v / mu)
  const effective = soft(z) / C
  const forward = soft(Cg * u) / Cg
  const cathode = G * effective ** gamma
  const grid = Gg * forward ** xi + offset
  const dk = G * gamma * effective ** (gamma - 1) / (1 + Math.exp(-z))
  const dg = Gg * xi * forward ** (xi - 1) / (1 + Math.exp(-Cg * u))
  return { cathode, grid, plate: cathode - grid, dg, gm: dk - dg, ga: dk / mu }
}

export function currents(name, u, v) {
  const fit = fits.get(name)
  if (!fit) throw new RangeError(name)
  const result = emission(fit, u, v)
  check(u, v, result.plate)
  return result
}

// Solve the six node corrections together, with partial pivoting. The last
// column holds the KCL residual. Reuse the rows on successive Newton steps.
const n = 6
function correct(rows, volts) {
  for (let i = 0; i < n; i++) {
    let best = i
    for (let j = i + 1; j < n; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[best][i])) best = j
    const pivot = rows[best]
    rows[best] = rows[i]
    rows[i] = pivot
    if (!pivot[i]) throw Error('Singular triode circuit')
    for (let j = i + 1; j <= n; j++) pivot[j] /= pivot[i]
    for (let k = 0; k < n; k++) {
      if (k === i) continue
      for (let j = i + 1; j <= n; j++) rows[k][j] -= rows[k][i] * pivot[j]
    }
  }
  for (let i = 0; i < n; i++) volts[i] -= rows[i][n]
}

// Same external parts as tests/fixtures/valves.cir at 60% Sag. Solve all
// nodes from scratch, independently of the audio engine's reduced system.
function socket(fit, cin, rate) {
  const [input, g, k, p, output, rail, ground] = [0, 1, 2, 3, 4, 5, -1]
  const volts = Float64Array.of(0, 0, 1.3, 180, 0, 266)
  const caps = [
    [input, g, cin], [g, k, 2.3e-12], [p, k, 0.9e-12], [g, p, 2.4e-12],
    [p, output, 33e-9], [rail, ground, 4.7e-6], [k, ground, 10e-6],
  ].map(([a, b, c]) => ({ a, b, admittance: 2 * c * rate, history: 0 }))
  const matrix = () => Array.from({ length: n }, () => new Float64Array(n + 1))
  const circuit = matrix(), rows = matrix(), rhs = new Float64Array(n)
  function connect(a, b, y) {
    circuit[a][a] += y
    if (b === ground) return
    circuit[b][b] += y
    circuit[a][b] -= y
    circuit[b][a] -= y
  }
  connect(input, ground, 1 / 10000)
  connect(g, ground, 1e-6)
  connect(k, ground, 1 / 1500)
  connect(p, rail, 1 / 100000)
  connect(output, ground, 1 / 470000)
  connect(rail, ground, 1 / 10800)

  function solve(drive, dc) {
    rhs.fill(0)
    rhs[input] = drive / 10000
    rhs[rail] = 275 / 10800
    for (const { a, b, history } of caps) {
      rhs[a] += history
      if (b !== ground) rhs[b] -= history
    }
    for (let step = 0; step < 20; step++) {
      for (let i = 0; i < n; i++) {
        const row = rows[i]
        row.set(circuit[i])
        row[n] = -rhs[i]
        for (let j = 0; j < n; j++) row[n] += row[j] * volts[j]
      }
      const u = volts[g] - volts[k], v = volts[p] - volts[k]
      const { grid, plate, cathode, dg, gm, ga } = emission(fit, u, v)
      rows[g][n] += grid
      rows[p][n] += plate
      rows[k][n] -= cathode
      if (rows.every(row => Math.abs(row[n]) < 2e-12)) {
        check(u, v, plate)
        for (const cap of caps) {
          const { a, b, admittance } = cap
          const drop = volts[a] - (b === ground ? 0 : volts[b])
          // Trapezoidal companion source, initialized with zero DC current.
          cap.history = dc ? admittance * drop : 2 * admittance * drop - cap.history
        }
        return { plate: volts[p], u, v, grid, charge: cin * (volts[input] - volts[g]) }
      }
      // Jacobian of the currents leaving each electrode.
      rows[g][g] += dg
      rows[g][k] -= dg
      rows[p][g] += gm
      rows[p][p] += ga
      rows[p][k] -= gm + ga
      rows[k][g] -= dg + gm
      rows[k][p] -= ga
      rows[k][k] += dg + gm + ga
      correct(rows, volts)
    }
    throw Error('Triode KCL did not converge')
  }

  const idle = solve(0, true)
  for (const { a, b, admittance } of caps) connect(a, b, admittance)
  return { idle, tick: drive => solve(drive, false) }
}

function music(rate, recovery) {
  const tube = triode(rate, recovery)
  tube.set(1, 18, 1, 0.6)
  function snapshot() {
    if (tube.meter.faults) throw Error('Music solver fault')
    const { gridCathode: u, plateCathode: v, gridCurrent: grid, inputCharge: charge } = tube.inspect()
    check(u, v, tube.meter.current)
    return { plate: tube.meter.plate, u, v, grid, charge }
  }
  return {
    idle: snapshot(),
    tick(volts) {
      tube.tick(volts / (1.2 * 10 ** 0.9))
      return snapshot()
    },
  }
}

// Two runs share the same burst. At 41 ms silence the second pilot, then
// subtract its output to remove the burst tail from the next 20 ms.
export function measure(name, recovery, peak = 2, rate = 192000) {
  const ms = rate / 1000
  const fit = fits.get(name)
  if (
    (!fit && name !== 'Music') || !Number.isFinite(recovery) || recovery < 0 || recovery > 1 ||
    !Number.isFinite(peak) || peak < 0.075 || !Number.isInteger(ms) || ms <= 2
  )
    throw new RangeError('Invalid grid comparison configuration')
  const make = () => (fit ? socket(fit, 22e-9 * (4.7 / 22) ** recovery, rate) : music(rate, recovery))
  const tone = make(), tail = make()
  // Charge entering through Cin must supply the grid, 1 MΩ return, and
  // both parasitic branches. The two solvers use slightly different theta.
  const theta = fit ? 0.5 : 0.501
  const sink = a => a.grid + (a.plate - a.v + a.u) / 1e6
  let flow = 0, previous = sink(tone.idle), balance = 0
  let count = 0, gridCharge = 0, inputChange = 0
  let minGrid = Infinity, maxGrid = -Infinity, minPlate = Infinity, maxPlate = -Infinity
  let beforeCos = 0, beforeSin = 0, afterCos = 0, afterSin = 0
  for (let i = 0; i < 61 * ms; i++) {
    const t = i / ms
    const c = Math.cos(2 * Math.PI * t), s = Math.sin(2 * Math.PI * t)
    const burst = Math.max(0, Math.min(1, (t - 5) * 20, (40.05 - t) * 20))
    const source = (0.075 + (peak - 0.075) * burst) * s
    const a = tone.tick(source), b = tail.tick(t < 41 ? source : 0)
    minGrid = Math.min(minGrid, a.u)
    maxGrid = Math.max(maxGrid, a.u)
    minPlate = Math.min(minPlate, a.v)
    maxPlate = Math.max(maxPlate, a.v)
    if (t >= 1 && t < 5) {
      beforeCos += c * a.plate
      beforeSin += s * a.plate
    }
    if (t >= 5 && t <= 40) {
      gridCharge += a.grid * (t === 5 || t === 40 ? 0.5 : 1) / rate
      if (a.u > 0) count++
    }
    if (i && t <= 41) {
      const current = sink(a)
      flow += ((1 - theta) * previous + theta * current) / rate
      previous = current
    }
    if (t === 41) {
      const du = a.u - tone.idle.u, dv = a.v - tone.idle.v
      inputChange = a.charge - tone.idle.charge
      balance = inputChange - flow - 2.3e-12 * du - 2.4e-12 * (du - dv)
    }
    if (t >= 41) {
      afterCos += c * (a.plate - b.plate)
      afterSin += s * (a.plate - b.plate)
    }
  }
  const before = Math.hypot(beforeCos, beforeSin) / (2 * ms)
  const after = Math.hypot(afterCos, afterSin) / (10 * ms)
  return {
    name, recovery, peak, rate, idle: tone.idle.plate, minGrid, maxGrid, minPlate, maxPlate,
    positiveSamples: count, gridCharge, inputChange, balance, before, after, loss: 20 * Math.log10(before / after),
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] === '--dc') {
    // Sylvania 12AX7 typical Class A1 operating points for comparison.
    // The units are V, A, S and Ω.
    for (const [u, v, plate, gm, rp] of [[-1, 100, 0.5e-3, 1.25e-3, 80000], [-2, 250, 1.2e-3, 1.6e-3, 62500]]) {
      console.log(JSON.stringify({ name: 'Sylvania', u, v, plate, gm, rp }))
      for (const name of fits.keys()) {
        const a = currents(name, u, v)
        console.log(JSON.stringify({ name, u, v, plate: a.plate, gm: a.gm, rp: 1 / a.ga }))
      }
    }
  } else {
    for (const name of ['Music', ...fits.keys()]) {
      for (const recovery of [0, 1]) console.log(JSON.stringify(measure(name, recovery)))
    }
  }
}
