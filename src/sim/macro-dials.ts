import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { lfoBit, lfoMask, sidechainBit } from '@waterfallsim/studio/scene/lfo-sources'
import { isPictureLane, pictureTarget } from '@waterfallsim/studio/scene/scene-detectors'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

const master = (index: number) =>
  [
    50,
    `Macro ${index}`,
    0,
    100,
    0.1,
    '%',
    'Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments.',
  ] as const

export const sceneMasters = defineDials({
  macro1: master(1),
  macro2: master(2),
  macro3: master(3),
  macro4: master(4),
  macro5: master(5),
  macro6: master(6),
  macro7: master(7),
  macro8: master(8),
  macro9: master(9),
  macro10: master(10),
  macro11: master(11),
  macro12: master(12),
})

export type MacroKey = keyof typeof sceneMasters.controls
export const primaryMacroCount = 8
export const macroKeys = Object.keys(sceneMasters.controls) as MacroKey[]
export const isMacro = (key: string): key is MacroKey => Object.hasOwn(sceneMasters.controls, key)

export const macroScales = ['Auto', 'Linear', 'Log', 'S curve', 'Stairs'] as const
export type MacroScale = (typeof macroScales)[number]
export interface MacroTarget {
  readonly scale?: MacroScale
  readonly steps?: number
  readonly key: Parameter
  readonly low: number
  readonly high: number
  readonly home: number
  readonly at: number
  readonly curve: number
}

export interface SceneMacro {
  readonly section?: string
  readonly label: string
  readonly targets: readonly MacroTarget[]
}

// Keep resources alive at a momentary zero of a sequenced control, too.
export function hasPatternRoute(s: Settings, matches: (key: Parameter) => boolean) {
  return !!s.px24?.on && s.px24.lanes.some(lane => !lane.muted && matches(lane.key))
}

// The page supplies factory assignments from the authored scene. A
// standalone audio graph or terrain worker reads the supplied bank and
// stays independent of the recipe library, scene catalog and Three.js.
let bankFor = (s: Settings) => s.macroMap
export function useMacroBanks(resolve: typeof bankFor) {
  bankFor = resolve
}

const anySource = lfoMask | sidechainBit

export function bankMoves(s: Settings, matches: (key: Parameter) => boolean, mask = anySource, resolve = bankFor) {
  // Audio-only patches can omit the scene routing tables. A direct arm
  // still works without a macro bank, and never needs a recipe lookup.
  const { routes, octopus } = s
  if (!routes) return false
  if (hasPatternRoute(s, matches)) return true
  const downstream = octopus?.targets.some(({ key }) => matches(key))
  if (downstream) {
    const { source, targets, mix } = octopus
    if (mix && !mix.bypass && mix.sources.some(({ lane }) => {
      const bit = typeof lane === 'number' || lane === 'Manual' ? sidechainBit : lfoBit(lane)
      return (bit & mask) && (typeof lane !== 'number' || !isPictureLane(lane) ||
        targets.some(({ key }) => pictureTarget(key) && matches(key)))
    })) return true
    const feed = !mix && (routes[source] ?? 0) & mask
    if (feed && (feed !== 16 || !isPictureLane(s.chainLanes?.[source] ?? 0) ||
      targets.some(({ key }) => pictureTarget(key) && matches(key)))) return true
  }
  return resolve(s)?.some(({ targets }, i) => {
    const route = routes[macroKeys[i]!]
    return route && (route & mask) !== 0 && targets.some(({ key }) => matches(key) || (downstream && !octopus.mix && key === octopus.source))
  }) ?? false
}

/** Whether a setting moves by itself, directly or through a macro or arm. */
export const routedDial = (s: Settings, wanted: Parameter, resolve = bankFor) =>
  !!s.routes?.[wanted] || bankMoves(s, key => key === wanted, anySource, resolve)
