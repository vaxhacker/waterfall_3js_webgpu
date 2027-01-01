import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export type Bank = 'a' | 'b'
export const segments = 8

export function curveData(bank: Bank, points: number[], bends: number[] = []): Patch {
  const values: Patch = {}
  for (let i = 0; i <= segments; i++) {
    values[bank + i] = points[i] ?? Math.round((100 * i) / segments)
    if (i < segments) values[`${bank}bend${i}`] = bends[i] ?? 0
  }
  return values
}

// A rational interpolation preserves both ends and cannot overshoot, even with reversed ranges.
export function response(patch: Patch, bank: Bank, position: number): number {
  const x = Math.min(1, Math.max(0, position)) * segments
  const i = Math.min(segments - 1, Math.floor(x))
  const t = x - i
  const u = t / (t + (1 - t) * 2 ** (-(patch[`${bank}bend${i}`] ?? 0) / 25))
  const y = (patch[bank + i] ?? 0) * (1 - u) + (patch[bank + (i + 1)] ?? 0) * u
  return y / 100
}

export function cursor(patch: Patch, tick: number): number {
  const center = (patch.sweep ?? 50) / 100
  const phase = (tick / (patch.cycle ?? 16)) * 2 * Math.PI
  const travel = (Math.sin(phase) * (patch.travel ?? 0)) / 100
  return center + travel * (travel < 0 ? center : 1 - center)
}

export function output(patch: Patch, tick: number, index: number): number {
  const bank = index % 2 === 0 ? 'a' : 'b'
  const x = cursor(patch, tick)
  const y = response(patch, bank, bank === 'a' ? 1 - x : x)
  return ((patch[`${bank}low`] ?? 0) * (1 - y) + (patch[`${bank}high`] ?? 100) * y) / 100
}

const defaults = {
  sweep: 50,
  travel: 85,
  cycle: 16,
  alow: 0,
  ahigh: 100,
  blow: 0,
  bhigh: 100,
  ...curveData('a', [0, 22, 36, 39, 53, 78, 85, 89, 100], [18, 45, 0, -35, 24, 9, 0, -26]),
  ...curveData('b', [0, 6, 28, 41, 60, 64, 68, 93, 100], [-15, -33, 16, 14, 5, -22, -24, 40]),
}

function bankDials(bank: Bank): Dial[] {
  const prefix = bank.toUpperCase()
  const result: Dial[] = [
    { key: `${bank}low`, label: `${prefix} floor`, min: 0, max: 100, step: 1, unit: '%', value: 0 },
    { key: `${bank}high`, label: `${prefix} ceiling`, min: 0, max: 100, step: 1, unit: '%', value: 100 },
  ]
  for (const key of Object.keys(curveData(bank, []))) {
    const bend = key.includes('bend')
    const label = prefix + (bend ? ' bend ' : ' point ') + (Number(key.slice(-1)) + 1)
    result.push({
      key,
      label,
      min: bend ? -100 : 0,
      max: 100,
      step: 1,
      hidden: true,
      value: (defaults as Patch)[key] ?? 0,
    })
  }
  return result
}

export const device: Module = {
  id: 'bendbank',
  title: 'Bendbank',
  kind: 'modulator',
  accent: '#ff8fbd',
  help: 'One sweep follows two response curves in opposite directions.',
  dials: [
    { key: 'sweep', label: 'Sweep', min: 0, max: 100, step: 1, unit: '%', value: defaults.sweep },
    { key: 'travel', label: 'Travel', min: 0, max: 100, step: 1, unit: '%', value: defaults.travel },
    { key: 'cycle', label: 'Cycle', min: 1, max: 64, step: 1, value: defaults.cycle },
    ...bankDials('a'),
    ...bankDials('b'),
  ],
  presets: [
    { name: 'Glass bridge', patch: defaults },
    {
      name: 'Skip stones',
      patch: {
        ...defaults,
        cycle: 12,
        travel: 100,
        alow: 12,
        bhigh: 83,
        ...curveData('a', [0, 90, 6, 66, 12, 100, 22, 60, 0], [70, -25, 50, -12, 50, -50, 77, -31]),
        ...curveData('b', [0, 2, 72, 72, 14, 21, 80, 100, 30], [0, -75, 0, 50, 0, -70, 23, 17]),
      },
    },
    {
      name: 'Hand fade',
      patch: {
        ...defaults,
        travel: 0,
        ...curveData('a', []),
        ...curveData('b', []),
      },
    },
    {
      name: 'Slow undertow',
      patch: {
        ...defaults,
        cycle: 48,
        sweep: 38,
        travel: 92,
        blow: 90,
        bhigh: 10,
        ...curveData('a', [5, 12, 18, 42, 88, 59, 40, 39, 30]),
        ...curveData('b', [3, 5, 8, 11, 16, 27, 49, 70, 97]),
      },
    },
  ],
  modulate: output,
}
