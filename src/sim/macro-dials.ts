import { defineDials } from './dials'
import { isPictureLane, pictureTarget } from './scene-detectors'
import type { Parameter, Settings } from './settings'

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

// The page supplies factory assignments for terrain decisions. The
// worker receives the resolved bank, so it needs no recipe library.
let bankFor = (s: Settings) => s.macroMap
export function useMacroBanks(resolve: typeof bankFor) {
  bankFor = resolve
}

export function bankMoves(s: Settings, matches: (key: Parameter) => boolean, mask = 31, bank = bankFor(s)) {
  const { source, targets: arms } = s.octopus
  const downstream = arms.some(({ key }) => matches(key))
  const feed = (s.routes[source] ?? 0) & mask
  if (downstream && feed && (feed !== 16 || !isPictureLane(s.chainLanes[source] ?? 0) ||
    arms.some(({ key }) => pictureTarget(key) && matches(key)))) return true
  return bank.some(({ targets }, i) => {
    const route = s.routes[macroKeys[i]!]
    return route && (route & mask) !== 0 && targets.some(({ key }) => matches(key) || (downstream && key === source))
  })
}

/** Whether a setting moves by itself, directly or through a macro or arm. */
export const routedDial = (s: Settings, wanted: Parameter, bank = bankFor(s)) =>
  !!s.routes[wanted] || bankMoves(s, key => key === wanted, 31, bank)
