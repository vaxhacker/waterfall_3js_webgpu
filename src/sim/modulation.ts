import { controls, type Parameter, type Settings } from './settings'
export type Channel = 'A' | 'B'
export const assignable = (key: Parameter) =>
  ![
    'basin',
    'depth',
    'opening',
    'bankStart',
    'rockHeight',
    'rockWidth',
    'rockTilt',
    'monumentHeight',
    'monumentSpacing',
    'tiers',
    'caveHeight',
    'stackHeight',
    'blockSize',
    'tempo',
  ].includes(key) && !/(rate|depth|phase|division)[AB]$/.test(key)
export function frequency(s: Settings, id: Channel) {
  return s[`sync${id}`] ? s.tempo / 60 / s[`division${id}`] : s[`rate${id}`]
}
export function oscillator(s: Settings, id: Channel, t: number) {
  const phase = t * frequency(s, id) + s[`phase${id}`] / 360
  const f = phase - Math.floor(phase)
  switch (s[`shape${id}`]) {
    case 'Sine':
      return Math.sin(Math.PI * 2 * f)
    case 'Triangle':
      return 1 - 4 * Math.abs(f - 0.5)
    case 'Square':
      return f < 0.5 ? 1 : -1
    case 'Saw':
      return 2 * f - 1
    case 'Hold': {
      const x = Math.sin(Math.floor(phase) * 17.87 + id.charCodeAt(0)) * 32442
      return 2 * (x - Math.floor(x)) - 1
    }
  }
}
export function modulate(base: Settings, t: number) {
  const destinations = Object.keys(base.routes) as Parameter[]
  if (!destinations.length) return base
  const out = { ...base }
  const a = (oscillator(base, 'A', t) * base.depthA) / 100,
    b = (oscillator(base, 'B', t) * base.depthB) / 100
  for (const key of destinations) {
    const mask = base.routes[key]!
    const delta = (mask & 1 ? a : 0) + (mask & 2 ? b : 0)
    const [, min, max, step] = controls[key]
    const x = key === 'viscosity' ? base[key] * (max / min) ** delta : base[key] + (max - min) * delta
    out[key] = Math.max(min, Math.min(max, step === 1 ? Math.round(x) : x))
  }
  return out
}
