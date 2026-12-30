import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import { colorMix, colorPower, isColor, type ColorEffect } from '@waterfallsim/studio/scene/color-design'
import { availableEffects, effectOrder, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { bands, eqKey, eqPlan, filterChoices, hasGain, outputEQDefaults, type EQSolo } from '@waterfallsim/sdk/audio/eq/bands'
import { gate, gateWorks } from '@waterfallsim/studio/scene/gate-design'
import { bindingDefault, deviceKeys, eqFields, type Binding, type KeyMap, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { hasTaps } from '@waterfallsim/studio/scene/multitap-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { TapeReturn } from '@waterfallsim/studio/scene/tape-design'
import type { VintageBanks } from '@waterfallsim/studio/scene/vintage-effects'

type RouteFrame = Partial<Record<Binding, number> & VintageBanks>

// Every rack host must name its power control. Gate and Peak have no mix.
const stems = {
  EQ: 'Eq', Glue: 'Glue', Tape: 'Tape', Converter: 'Converter', Gate: 'Gate', Reverb: 'Reverb',
  SPACEDUB: 'Dub', Comb: 'Comb', AUDIOWARMER: 'Warm', BLKH0LE: 'Hole', FUMAR0LE: 'Vent',
  RIPTIDE: 'Rip', MISTBANK: 'Mist', UNDERTOW: 'Tow',
} as const satisfies Record<Exclude<RackEffect, ColorEffect | 'EQ+'>, string>

export function deviceControls(name: RackEffect) {
  // A standalone EQ+ board uses its own switch. It has no host dials.
  if (name === 'EQ+') return [undefined, undefined] as const
  if (isColor(name)) return [colorPower[name], colorMix[name]] as const
  const wet = name === 'Gate' ? undefined : (`audio${stems[name]}Mix` as const)
  return [`audio${stems[name]}Bypass`, wet] as const
}

// Bind once per host. The two return heads have their own bypass and are
// always fully wet. An attached EQ+ follows the same switches as its host.
export function hostEnabled(id: TrackId, name: RackEffect) {
  const keys = deviceKeys(id)
  const [power, wet] = deviceControls(name)
  if (!power) return (_s: RouteFrame) => true
  const bypass = keys[power], mix = wet && keys[wet]
  const off = bindingDefault(bypass)
  const blend = mix ? bindingDefault(mix) : 100
  return (s: RouteFrame) => (s[bypass] ?? off) < .5 && (!mix || (s[mix] ?? blend) > 0)
}

export function eqProbe(keys: KeyMap) {
  // A legacy strip can contain a flat EQ without an explicit rack entry.
  // Frequency, Q and on/off have no effect with unity gain. Probe only
  // fields that can wake a flat stereo path, even on a reused live frame.
  const shapes = bands.map(({ id }) => ({
    gain: keys[eqKey('audio', `${id}Gain`)],
    type: keys[eqKey('audio', `${id}Type`)],
  }))
  return (s: RouteFrame) => {
    if ((s[keys.audioEqBypass] ?? 0) >= 0.5 || s[keys.audioEqMix] === 0) return false
    if (s[keys.audioEqMode] || s[keys.audioEqTrim] || s[keys.audioEqLowCut] ||
        (s[keys.audioEqHighCut] ?? 20000) < 20000) return true
    for (const band of shapes) {
      const shape = filterChoices[Math.round(s[band.type] ?? 0)]
      if (!shape || s[band.gain] || !hasGain(shape[1])) return true
    }
    return false
  }
}

// A settings-only prediction for a single installed processor. Playback
// supplies its live audition and worklet support. The graph itself owns
// readiness, bypass ramps and tails, which a saved scene cannot predict.
export function processorRoute(id: TrackId) {
  const keys = deviceKeys(id)
  const enabled = new Map(availableEffects(id).map(name => [name, hostEnabled(id, name)] as const))
  const needsEQ = eqProbe(keys)
  const eq = { ...outputEQDefaults }
  return (s: RouteFrame, name: RackEffect, worklets = true, solo?: EQSolo) => {
    const engaged = enabled.get(name)
    if (!engaged) throw Error(`Unknown processor ${name} on ${id}`)
    if (!engaged(s)) return false
    if (name === 'EQ+') return worklets && !s.vintageEQ?.[id] && !!s.vintageFX?.[id]?.[name]?.on
    // Flat EQ and a Gate with a 0 dB floor can still carry a live board.
    if (worklets && s.vintageFX?.[id]?.[name]?.on) return true
    if (name === 'Reverb') return true
    if (name === 'EQ') {
      if (!solo && !needsEQ(s)) return false
      for (const key of eqFields) eq[key] = s[keys[key]] ?? bindingDefault(keys[key])
      const { wet, dry, common, lanes, mode } = eqPlan('audio', eq, solo)
      return Math.abs(dry + wet - 1) > 1e-8 || !!(wet && (common.length ||
        lanes.some(lane => lane.filters.length || (mode && lane.level !== 1))))
    }
    return worklets && (name !== 'Gate' || gateWorks(0, s[keys.audioGateFloor] ?? gate.defaults.audioGateFloor))
  }
}

const returnProcessors = { TapeA: processorRoute('TapeA'), TapeB: processorRoute('TapeB') }

// A bypassed return generator passes a parallel feed only when tone or
// an insert is actually processing it. A blank multitap pattern stays wet
// and silent, even with processors after it.
export function returnPasses(s: Settings, id: TapeReturn) {
  if (id === 'TapeA' && s.audioReturnEchoBypass < .5) return s.audioReturnEchoMode < .5 || hasTaps(s)
  if (id === 'TapeB' && s.audioReturnReverbBypass < .5) return true
  // The fixed EQ+ stays in circuit independently of the tone switch.
  if (s.vintageEQ?.[id]?.on) return true
  const tone = analogKeys(id)
  if (s[tone.Bypass] < .5 && (Math.round(s[tone.Model]) || s[tone.Low] || s[tone.Mid] || s[tone.High])) return true
  return effectOrder(s, id).some(name => returnProcessors[id](s, name))
}
