import type { Module, Patch } from '@waterfallsim/studio/scene/constellation/types'

// Rounded sidereal hours and orbital days from NASA's Planetary Fact Sheet.
// The direction of a retrograde rotation is musically significant.
export const bodies = [
  ['Mercury', 1407.6, 88],
  ['Venus', -5832.5, 224.7],
  ['Earth', 23.9, 365.2],
  ['Moon', 655.7, 27.3],
  ['Mars', 24.6, 687],
  ['Jupiter', 9.9, 4331],
  ['Saturn', 10.7, 10747],
  ['Uranus', -17.2, 30589],
  ['Neptune', 16.1, 59800],
  ['Pluto', -153.3, 90560],
] as const
export function period(p: Patch) {
  const b = bodies[p.body!]!
  const hours = p.motion ? b[2] * 24 : b[1]
  const reference = p.reference ? 365.2 * 24 : 23.9
  return { hours, steps: ((hours / reference) * p.span! * p.divide!) / p.multiply! }
}
export function orbit(p: Patch, tick: number, index: number) {
  const turns = tick / period(p).steps + (p.phase! + index * p.spread!) / 360
  const fraction = turns - Math.floor(turns)
  const phase = fraction ** (2 ** (p.warp! / 50))
  const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase)
  const n = p.quantize!
  return n > 1 ? Math.round(wave * (n - 1)) / (n - 1) : wave
}
export const device: Module = {
  id: 'spincycle',
  title: 'Spin Cycle Observatory',
  kind: 'modulator',
  accent: '#ffd177',
  outputs: 8,
  help: 'Eight phase taps follow the spin or orbit of a chosen body relative to the host clock.',
  dials: [
    { key: 'body', label: 'Body', min: 0, max: 9, step: 1, value: 4, choices: bodies.map(b => b[0]) },
    { key: 'motion', label: 'Motion', min: 0, max: 1, step: 1, value: 0, choices: ['Spin', 'Orbit'] },
    { key: 'reference', label: 'Earth cycle', min: 0, max: 1, step: 1, value: 0, choices: ['Day', 'Year'] },
    { key: 'span', label: 'Reference length', min: 1, max: 64, step: 1, value: 16, unit: ' steps' },
    { key: 'multiply', label: 'Multiply', min: 1, max: 32, step: 1, value: 1 },
    { key: 'divide', label: 'Divide', min: 1, max: 16, step: 1, value: 1 },
    { key: 'phase', label: 'Phase', min: 0, max: 359, step: 1, value: 20, unit: '°' },
    { key: 'spread', label: 'Tap spacing', min: -90, max: 90, step: 1, value: 45, unit: '°' },
    { key: 'warp', label: 'Warp', min: -100, max: 100, step: 1, value: 10, unit: '%' },
    {
      key: 'quantize',
      label: 'Levels',
      min: 1,
      max: 24,
      step: 1,
      value: 1,
      display: v => (v === 1 ? 'Smooth' : String(v)),
    },
  ],
  presets: [
    { name: 'Red Rinse', patch: { body: 4, warp: -30, spread: 22 } },
    { name: 'Venus Reverse', patch: { body: 1, reference: 1, span: 24, phase: 90, spread: -30 } },
    { name: 'Io Laundrette', patch: { body: 5, motion: 1, reference: 1, multiply: 12, quantize: 8 } },
    { name: 'Low Moon', patch: { body: 3, motion: 1, reference: 1, span: 64, divide: 2 } },
  ],
  modulate: orbit,
}
