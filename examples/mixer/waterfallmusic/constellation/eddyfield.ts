import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const modes = ['X', 'Y', 'Z', 'C', 'E']
export const divisions = ['1/16', '1/8', '1/4', '1/2']
export const outlets = [0, 1, 2, 3]
export type Current = [number, number, number, number, number]

const span = 24
const overlap = 6
const cycle = span * 65536
const strength: Current = [1.2, 0.85, 0.45, 0.65, 0.36]
const wrap = (v: number) => v - cycle * Math.floor(v / cycle)

/**
 * Five-mode Galerkin projection of forced, incompressible 2-D Navier–Stokes.
 * Stream function = sum a[k] cos(k·r) on a periodic square. Retain two
 * interacting triads X+Y=Z and Y+C=E. Laplacian weights are 1,2,5,4,10.
 * The quadratic terms conserve both energy and enstrophy in isolation.
 */
export function tendency([x, y, z, c, e]: Current, stir: number, nu: number, force: Current): Current {
  return [
    force[0] - nu * x - stir * 1.5 * y * z,
    force[1] - nu * 2 * y + stir * (x * z - 3 * c * e),
    force[2] - nu * 5 * z - stir * 0.1 * x * y,
    force[3] - nu * 4 * c + stir * 2 * y * e,
    force[4] - nu * 10 * e - stir * 0.2 * y * c,
  ]
}

/** Velocity (∂ψ/∂y, −∂ψ/∂x) in the same local control field. */
export function velocity(field: Current, x: number, y: number) {
  const a = field[0] * Math.sin(x)
  const b = field[1] * Math.sin(x + y)
  const c = field[2] * Math.sin(2 * x + y)
  const d = field[3] * Math.sin(2 * y)
  const e = field[4] * Math.sin(x + 3 * y)
  return { u: -b - c - 2 * d - 3 * e, v: a + b + 2 * c + e }
}

function advance(a: Current, b: Current, dt: number): Current {
  return [a[0] + dt * b[0], a[1] + dt * b[1], a[2] + dt * b[2], a[3] + dt * b[3], a[4] + dt * b[4]]
}

// Bounded random access. Even a seek hours into playback needs at most
// two short integrations. Each window owns its own seeded stirring forces.
function evolve(p: Patch, window: number, age: number) {
  let state = (Math.imul(p.seed!, 0x9e3779b1) ^ Math.imul(window + 1, 0x85ebca77)) >>> 0
  function noise() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2147483648 - 1
  }
  const stir = p.coupling! / 85
  const nu = 0.024 + p.viscosity! * 0.00095
  let field = strength.map(v => v * noise()) as Current
  let force: Current = [0, 0, 0, 0, 0]
  // Explicit midpoint, six substeps per subdivision and a shorter final step.
  const count = age * 6
  for (let i = 0; i < count; i++) {
    if (i % 12 === 0) {
      force = [0.58 * noise(), 0.55 * noise(), 0.32 * noise(), 0.51 * noise(), 0.46 * noise()]
    }
    const dt = 0.08 * Math.min(1, count - i)
    const mid = advance(field, tendency(field, stir, nu, force), dt / 2)
    field = advance(field, tendency(mid, stir, nu, force), dt)
  }
  return field
}

export function currentAt(p: Patch, position: number): Current {
  const t = wrap(position)
  const window = Math.floor(t / span)
  const age = t - window * span
  const current = evolve(p, window, age)
  if (age >= overlap) return current
  const previous = evolve(p, (window + 65535) % 65536, age + span)
  const f = age / overlap
  const blend = f * f * (3 - 2 * f)
  return current.map((v, i) => previous[i]! + blend * (v - previous[i]!)) as Current
}

/** Both continuous and sampled motion follow the host's fractional sixteenth. */
export function positionAt(p: Patch, tick: number) {
  if (p.hold) return p.mark!
  const duration = 2 ** p.division!
  const phase = (time: number) => (p.sync ? Math.floor(time / duration) : time / duration)
  return wrap(p.mark! + (phase(tick) - phase(p.origin!)))
}

/** Preserve motion through a latch or division edit. Restart changes only phase. */
export function retime(p: Patch, tick: number, edit: Patch, restart = false): Patch {
  return { ...edit, origin: Math.max(0, tick), mark: restart ? 0 : positionAt(p, tick) }
}

export function levelAt(p: Patch, field: Current, index: number) {
  const mode = p['mode' + index]!
  const amount = 0.5 + 0.5 * Math.tanh(field[mode]! / strength[mode]!)
  const low = p['low' + index]!
  const high = p['high' + index]!
  return low + (high - low) * amount
}

export function modulate(p: Patch, tick: number, index: number) {
  return levelAt(p, currentAt(p, positionAt(p, tick)), index)
}

export function fullRange(): Patch {
  return Object.fromEntries(
    outlets.flatMap(i => [
      ['low' + i, 0],
      ['high' + i, 1],
    ]),
  )
}

const dials: Dial[] = [
  { key: 'coupling', label: 'Coupling', min: 0, max: 100, step: 1, value: 78, unit: '%' },
  { key: 'viscosity', label: 'Viscosity', min: 0, max: 100, step: 1, value: 35, unit: '%' },
  { key: 'seed', label: 'Seed', min: 1, max: 999, step: 1, value: 41 },
  { key: 'division', label: 'Division', min: 0, max: 3, step: 1, value: 1, choices: divisions, hidden: true },
  { key: 'sync', label: 'Sync', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'hold', label: 'Hold', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'origin', label: 'Origin', min: 0, max: 1e12, step: 0.001, value: 0, hidden: true },
  { key: 'mark', label: 'Position', min: 0, max: cycle, step: 0.001, value: 0, hidden: true },
  ...outlets.flatMap(i => [
    {
      key: 'mode' + i,
      label: 'Output ' + (i + 1) + ' mode',
      min: 0,
      max: 4,
      step: 1,
      value: i,
      choices: modes,
      hidden: true,
    },
    {
      key: 'low' + i,
      label: 'Output ' + (i + 1) + ' low',
      min: 0,
      max: 1,
      step: 0.01,
      value: [0.04, 0.18, 0.23, 0.12][i]!,
      hidden: true,
    },
    {
      key: 'high' + i,
      label: 'Output ' + (i + 1) + ' high',
      min: 0,
      max: 1,
      step: 0.01,
      value: [0.95, 0.85, 0.76, 0.98][i]!,
      hidden: true,
    },
  ]),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export const device: Module = {
  id: 'eddyfield',
  title: 'Eddy Spaghetti',
  help: 'Five currents stir four outputs. Sync steps on the beat grid. Hold keeps the last values.',
  accent: '#ffb76a',
  kind: 'modulator',
  modulate,
  dials,
  presets: [
    { name: 'Al dente', patch: { ...base } },
    {
      name: 'Arrabbiata',
      patch: {
        ...base,
        ...fullRange(),
        seed: 319,
        coupling: 98,
        viscosity: 12,
        sync: 1,
        division: 0,
        mode0: 4,
        mode1: 3,
        mode2: 0,
        mode3: 1,
      },
    },
    {
      name: 'Slow simmer',
      patch: {
        ...base,
        seed: 82,
        coupling: 39,
        viscosity: 76,
        division: 3,
        low0: 0.25,
        high0: 0.76,
        low1: 0.37,
        high1: 0.68,
        low3: 0.34,
        high3: 0.64,
        mode3: 4,
      },
    },
  ],
}
