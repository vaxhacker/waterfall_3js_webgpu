/** Declare each numeric property once. The same record powers initial values,
 * slider domains, scene validation, search, mappings and accessible hints. */
type Dial = readonly [
  value: number,
  label: string,
  min: number,
  max: number,
  step: number,
  unit: string,
  help: string,
]
/** Keep the slider, automatic macro span, modulation and scene
 * transitions in the same coordinate system for wide positive ranges. */
export function logarithmicDial(key: string) {
  return (
    key === 'gasPressure' ||
    key === 'skinDepth' ||
    key === 'viscosity' ||
    key === 'magmaViscosity' ||
    key === 'orreryYear' ||
    key === 'orreryMoonPeriod' ||
    key === 'orreryPlanetPeriod' ||
    key === 'frontDistance' ||
    /(?:Rip[ABC]|Mist(?:Early|Late))Hz$/.test(key) ||
    /Tow(?:Low|Mid|High|Cut|[1-4](?:Pitch|Attack|Release))$/.test(key) ||
    key.includes('WarmLowHz') ||
    key.includes('WarmHighHz') ||
    key.includes('ConverterWideHz') ||
    key.includes('VentHz') ||
    key.includes('GateAttack') ||
    key.includes('GateHold') ||
    key.includes('GateRelease') ||
    key === 'audioNoiseMachineTone' ||
    key === 'audioNoiseMachineARate' ||
    key === 'audioNoiseMachineBRate' ||
    key === 'audioWf2080Attack' ||
    key === 'audioWf2080Release' ||
    key === 'audioWf2080Speed'
  )
}

type Catalog = Record<string, Dial>
type Range = readonly [string, number, number, number, string]
export function defineDials<const T extends Catalog>(entries: T) {
  type Key = keyof T
  const defaults = {} as Record<Key, number>
  const controls = {} as Record<Key, Range>
  const advice = {} as Record<Key, string>
  for (const key of Object.keys(entries) as Key[]) {
    const [value, label, min, max, step, unit, help] = entries[key]!
    defaults[key] = value
    controls[key] = [label, min, max, step, unit]
    advice[key] = help
  }
  return { controls, defaults, advice }
}

/** Append a device's optional controls without mutating its configured bank. */
export function extendDials<Key extends string, const T extends Catalog>(
  base: { defaults: Record<Key, number>; controls: Record<Key, Range>; advice: Record<Key, string> },
  additions: T,
) {
  const extra = defineDials(additions)
  return {
    defaults: { ...base.defaults, ...extra.defaults },
    controls: { ...base.controls, ...extra.controls },
    advice: { ...base.advice, ...extra.advice },
  }
}
