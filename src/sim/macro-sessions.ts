import { once } from '@waterfallsim/studio/scene/once'
import { isMacro, macroKeys, type MacroKey } from '@waterfallsim/studio/scene/macro-dials'
import { macros } from '@waterfallsim/studio/scene/macros'
import { applyPatch } from '@waterfallsim/studio/scene/recipe'
import { modulate, retune, type ChainSignal } from '@waterfallsim/studio/scene/modulation'
import { preset, presets, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { macroStopPositions, type Held } from '@waterfallsim/studio/scene/drivers'
import type { Cue, Tour } from '@waterfallsim/studio/scene/tours'

// Each part names two faders in the scene's normal eight-control bank.
// C carries the opening gesture. D answers it as the picture settles.
type Part = readonly [
  scene: string,
  lead: MacroKey,
  reply: MacroKey,
  hold: number,
  depth: number,
  echo: number,
  phase: number,
  rate: number,
  answer: number,
]

const parts: readonly Part[] = [
  ['Hidden Sanctuary', 'macro1', 'macro2', 11, 34, 27, 312, 0.08, 0.14],
  ['The Ferryman’s Toll', 'macro1', 'macro2', 13, 32, 37, 298, 0.11, 0.06],
  ['Motor Oil Mirage', 'macro1', 'macro3', 11, 34, 28, 247, 0.085, 0.055],
  ['Copper Mine', 'macro1', 'macro2', 10, 29, 38, 281, 0.12, 0.19],
  ['First Draw', 'macro2', 'macro4', 13, 35, 31, 315, 0.075, 0.11],
  ['A Pocket of Air', 'macro1', 'macro4', 11, 22, 35, 266, 0.09, 0.08],
  ['Twelve Places at Midnight', 'macro1', 'macro2', 12, 38, 31, 320, 0.085, 0.045],
  ['Jupiter · The Turning Sea', 'macro1', 'macro4', 14, 29, 34, 295, 0.07, 0.05],
  ['The Drowned Choir', 'macro1', 'macro2', 12, 32, 34, 236, 0.11, 0.16],
  ['A Quiet Appetite', 'macro1', 'macro3', 10, 39, 27, 116, 0.145, 0.105],
  ['A Vein of Glass', 'macro1', 'macro3', 15, 29, 37, 332, 0.08, 0.115],
  ['The Sun at Your Back', 'macro1', 'macro2', 11, 37, 33, 225, 0.095, 0.065],
]

// Match the quiet end of each envelope with the next entrance.
// These are ordinary output EQ trims in dB, local to the tour.
const mix = new Map([
  ['A Pocket of Air', 2.5],
  ['A Quiet Appetite', 1.8],
  ['A Vein of Glass', -1.8],
])

function performance([scene, lead, reply, hold, depth, echo, phase, rate, answer]: Part, order: number): Cue {
  const index = presets.findIndex((p) => p.name === scene)
  if (index < 0) throw Error('Unknown macro tour scene ' + scene)
  const cascade = [1, 5, 6, 9, 10].includes(order)
  // This arrangement only needs two free oscillators. It leaves the original
  // audio, motion, sidechain and A/B modulation in the hands of the scene.
  const resolved = once((): Settings => {
    const s = preset(index)
    return {
      ...s,
      intro: 0,
      audioEqTrim: mix.get(scene) ?? s.audioEqTrim,
      routes: { ...s.routes, [lead]: 4, [reply]: 8 },
      syncC: false,
      syncD: false,
      shapeC: 'Sine',
      shapeD: 'Sine',
      rateC: rate,
      rateD: answer,
      phaseC: 0,
      phaseD: phase,
      depthC: depth,
      depthD: echo,
      envelopeC: true,
      envelopeD: true,
      loopC: false,
      loopD: false,
      attackC: 0.95,
      attackD: 3.4,
      decayC: 0.4,
      decayD: 0.6,
      sustainC: 98,
      sustainD: 94,
      holdC: hold - 1,
      holdD: hold - 3,
      releaseC: 2.3,
      releaseD: 1.8,
    }
  })
  return {
    scene,
    hold,
    mode: cascade ? 'Cascade morph' : 'Soft morph',
    out: cascade ? 1.5 : 1.2,
    in: cascade ? 1.8 : 1.4,
    feather: cascade ? 84 : 97,
    warp: cascade ? 11 : 3,
    get settings() {
      return resolved()
    },
  }
}

export const macroTour: Tour = {
  name: 'Macro Sessions',
  loop: true,
  openMacros: true,
  cues: parts.map(performance),
}

// Hand control back for this play of the cue only. Faders are edited
// independently, so direct routes on individual children remain active.
export function performMacros(base: Settings, patch: Partial<Settings>, time: number, input: ChainSignal,
  held = typeof input === 'number' ? undefined : input.held?.(base)) {
  const names = Object.keys(patch)
  const keys = names.filter(isMacro)
  // The look of the panel moves nothing, so the tour goes on under it.
  if (!names.length || names.some(key => !isMacro(key) && key !== 'macroLook')) return
  return takeMacros(base, keys, patch, time, input, held)
}

function takeMacros(base: Settings, keys: MacroKey[], patch: Partial<Settings>, time: number,
  input: ChainSignal, held?: ReadonlyMap<Parameter, Held>) {
  const routes = { ...base.routes }
  const routeAmounts = { ...base.routeAmounts }
  const routeRanges = { ...base.routeRanges }
  const chainLanes = { ...base.chainLanes }
  for (const key of keys) {
    delete routes[key]
    delete routeAmounts[key]
    delete routeRanges[key]
    delete chainLanes[key]
  }
  // Commit the press before any routes that will keep playing. Name the
  // affected controls in the same edit so their pivots settle there too.
  const positions = held?.size ? { ...patch } : patch
  if (held?.size) {
    const bank = macros(base)
    const take = (key: Parameter, stopping: boolean) => {
      const hand = held.get(key)
      if (hand && patch[key] === undefined) positions[key] = stopping ? hand.valueIn(base, true) : base[key]
    }
    for (const key of keys) {
      const stopping = !!base.routes[key]
      const slot = bank[macroKeys.indexOf(key)]
      for (const target of slot?.targets ?? []) {
        take(target.key, stopping)
        if (target.key === base.octopus.source) for (const arm of base.octopus.targets) take(arm.key, stopping)
      }
    }
  }
  const next = applyPatch(base, positions, held)
  return retune(base, { ...next, routes, routeAmounts, routeRanges, chainLanes }, time, input)
}

// Stop at the current positions, including when the last non-looping
// cue ends. Keep unrelated LFOs and the editable tour unchanged. A fader that
// someone holds stays where they have it, and so does what it moves.
export function settleTourMacros(base: Settings, time: number, input: ChainSignal, held?: ReadonlyMap<Parameter, Held>) {
  const keys = macroKeys.filter(key => base.routes[key])
  if (!keys.length) return base
  const live = modulate(base, time, input)
  const positions = macroStopPositions(base, live, keys, held)
  return takeMacros(base, keys, positions, time, input, held)
}
