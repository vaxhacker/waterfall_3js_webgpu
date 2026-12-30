import { guitarRig } from '@waterfallsim/studio/scene/guitar-design'
import { dub, comb } from '@waterfallsim/studio/scene/space-design'
import { blkhole } from '@waterfallsim/studio/scene/blkhole-design'
import { availableEffects, effectOrder, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { fumarole } from '@waterfallsim/studio/scene/fumarole-design'
import { audiowarmer } from '@waterfallsim/studio/scene/audiowarmer-design'
import { color, colorMix, colorPower, isColor, type ColorEffect } from '@waterfallsim/studio/scene/color-design'
import { gate } from '@waterfallsim/studio/scene/gate-design'
import { deviceKeys, eqFields, insertReverbDefaults, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { starting, vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { automated } from '@waterfallsim/studio/scene/macros'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export type InsertEdit = { add: RackEffect } | { remove: RackEffect } | { move: RackEffect; to: number }

/** Legacy scenes have a fixed set of processors, most at unity or bypassed.
 * Expose existing processing without editing the scene just by looking at it.
 * Use the base settings, so a modulation crossing zero cannot move a device. */
function visibleDevices(s: Settings, id: TrackId): readonly RackEffect[] {
  const saved = s.effectChains?.[id]
  if (saved) return saved
  const keys = deviceKeys(id)
  const routed = (key: Parameter) => automated(s, key)
  return effectOrder(s, id).filter((effect) => {
    if (s.vintageFX?.[id]?.[effect]) return true
    switch (effect) {
      case 'Tape':
        return s[keys.audioTapeBypass] < 0.5 || routed(keys.audioTapeBypass)
      case 'Converter':
        return s[keys.audioConverterBypass] < 0.5 || routed(keys.audioConverterBypass)
      case 'Glue':
        return s[keys.audioGlueMix] > 0 || routed(keys.audioGlueMix)
      case 'EQ':
        // Legacy strips and returns use different centre frequencies and Q
        // from Master. Compare each control with its own authored default.
        return eqFields.some((key) => s[keys[key]] !== defaults[keys[key]] || routed(keys[key]))
    }
    return false
  })
}

// An old EQ+ sits between Tone and the first insert. Show it once, in
// that position, without moving it across the Master fader on scene load.
export function rackOrder(s: Settings, id: TrackId, order = visibleDevices(s, id)): readonly RackEffect[] {
  if (!s.vintageEQ?.[id]) return order
  return ['EQ+', ...order.filter(name => name !== 'EQ+')]
}

export function arrangeRack(s: Settings, id: TrackId, order: readonly RackEffect[]): Partial<Settings> {
  const legacy = s.vintageEQ?.[id]
  if (legacy && order[0] === 'EQ+') {
    return { effectChains: { ...s.effectChains, [id]: order.slice(1) } }
  }
  const patch: Partial<Settings> = { effectChains: { ...s.effectChains, [id]: order } }
  const row = s.vintageFX?.[id]
  if (legacy) {
    // Move (or park on removal) the original settings atomically.
    const rest = { ...s.vintageEQ }
    delete rest[id]
    patch.vintageEQ = Object.keys(rest).length ? rest : null
    patch.vintageFX = { ...s.vintageFX, [id]: { ...row, 'EQ+': legacy } }
  } else if (order.includes('EQ+') && !s.effectChains?.[id]?.includes('EQ+')) {
    const unit = vintageUnits[0]!
    const board = row?.['EQ+'] ?? { id: unit.id, values: starting(unit) }
    patch.vintageFX = { ...s.vintageFX, [id]: { ...row, 'EQ+': { ...board, on: true } } }
  }
  return patch
}

function enableColor(patch: Partial<Settings>, s: Settings, id: TrackId, effect: ColorEffect) {
  const keys = deviceKeys(id)
  patch[keys[colorPower[effect]]] = 0
  const mix = colorMix[effect]
  if (mix && !s[keys[mix]]) patch[keys[mix]] = color.defaults[mix]
}

// One undoable gesture, still three ordinary inserts in the saved order.
export function addGuitarRig(s: Settings, id: TrackId): Partial<Settings> | undefined {
  const order = rackOrder(s, id)
  if (guitarRig.some(effect => order.includes(effect) || !availableEffects(id).includes(effect))) return
  const patch = arrangeRack(s, id, [...order, ...guitarRig])
  for (const effect of guitarRig) enableColor(patch, s, id, effect)
  return patch
}

/** One atomic settings patch per gesture. Removing a module leaves its
 * tuning available for reinsertion. The source and limiter have no slots. */
export function editRack(s: Settings, id: TrackId, edit: InsertEdit): Partial<Settings> | undefined {
  const next = [...rackOrder(s, id)]
  const patch: Partial<Settings> = {}
  if ('add' in edit) {
    const effect = edit.add
    if (!availableEffects(id).includes(effect) || next.includes(effect)) return
    next.push(effect)
    const keys = deviceKeys(id)
    if (isColor(effect)) enableColor(patch, s, id, effect)
    switch (effect) {
      case 'EQ':
        patch[keys.audioEqBypass] = 0
        if (!s[keys.audioEqMix]) patch[keys.audioEqMix] = 100
        break
      case 'Glue':
        patch[keys.audioGlueBypass] = 0
        if (!s[keys.audioGlueMix]) patch[keys.audioGlueMix] = 100
        break
      case 'BLKH0LE':
        patch[keys.audioHoleBypass] = 0
        if (!s[keys.audioHoleMix]) patch[keys.audioHoleMix] = blkhole.defaults.audioHoleMix
        break
      case 'SPACEDUB':
        patch[keys.audioDubBypass] = 0
        if (!s[keys.audioDubMix]) patch[keys.audioDubMix] = dub.defaults.audioDubMix
        break
      case 'Comb':
        patch[keys.audioCombBypass] = 0
        if (!s[keys.audioCombMix]) patch[keys.audioCombMix] = comb.defaults.audioCombMix
        break
      case 'FUMAR0LE':
        patch[keys.audioVentBypass] = 0
        if (!s[keys.audioVentMix]) patch[keys.audioVentMix] = fumarole.defaults.audioVentMix
        break
      case 'AUDIOWARMER':
        patch[keys.audioWarmBypass] = 0
        if (!s[keys.audioWarmMix]) patch[keys.audioWarmMix] = audiowarmer.defaults.audioWarmMix
        break
      case 'RIPTIDE':
        patch[keys.audioRipBypass] = 0
        if (!s[keys.audioRipMix]) patch[keys.audioRipMix] = defaults[keys.audioRipMix]
        break
      case 'UNDERTOW':
        patch[keys.audioTowBypass] = 0
        if (!s[keys.audioTowMix]) patch[keys.audioTowMix] = defaults[keys.audioTowMix]
        break
      case 'MISTBANK':
        patch[keys.audioMistBypass] = 0
        if (!s[keys.audioMistMix]) patch[keys.audioMistMix] = defaults[keys.audioMistMix]
        break
      case 'Gate':
        patch[keys.audioGateBypass] = 0
        if (!s[keys.audioGateFloor]) patch[keys.audioGateFloor] = gate.defaults.audioGateFloor
        break
      case 'Reverb':
        patch[keys.audioReverbBypass] = 0
        if (!s[keys.audioReverbMix]) patch[keys.audioReverbMix] = insertReverbDefaults.audioReverbMix
        break
      case 'Tape':
        patch[keys.audioTapeBypass] = 0
        if (keys.audioTapeMix && !s[keys.audioTapeMix]) patch[keys.audioTapeMix] = 100
        break
      case 'Converter':
        patch[keys.audioConverterBypass] = 0
        if (!s[keys.audioConverterMix]) patch[keys.audioConverterMix] = 100
        break
    }
  } else if ('remove' in edit) {
    const index = next.indexOf(edit.remove)
    if (index < 0) return
    next.splice(index, 1)
  } else {
    const from = next.indexOf(edit.move)
    const to = edit.to
    if (from < 0 || !Number.isInteger(to) || to < 0 || to >= next.length || from === to) return
    next.splice(from, 1)
    next.splice(to, 0, edit.move)
  }
  return { ...patch, ...arrangeRack(s, id, next) }
}
