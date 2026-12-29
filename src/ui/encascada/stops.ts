import type { Order, Scope } from '@waterfallsim/studio/encyclopedia/contents'
import type { Region } from '@waterfallsim/studio/encyclopedia/entry'

export const measures = {
  height: { label: 'Height', unit: 'm', hint: 'From the lip to the foot, all steps together' },
  width: { label: 'Width', unit: 'm', hint: 'Along the lip' },
  flow: { label: 'Flow', unit: 'm³/s', hint: 'What passes each second, on average' },
} as const
export type Measure = keyof typeof measures

export const eras = {
  written: { label: 'Since 1500', hint: 'First accounts, surveys, power, floods and eruptions' },
  earth: { label: 'Rock and ice', hint: 'From the oldest rock to the last floods' },
} as const
export type Era = keyof typeof eras

/** The places the top bar leads to. */
export const screens = {
  contents: { title: 'Contents', hint: 'Browse by subject or place, or search every article' },
  atlas: { title: 'Atlas', hint: 'Shows the falls on a map of the world' },
  scale: { title: 'To scale', hint: 'Stands the falls side by side at one scale' },
  timeline: { title: 'Timeline', hint: 'Puts the story of falls and lava in order' },
  diagrams: { title: 'Diagrams', hint: 'Opens the working diagrams' },
  calculator: { title: 'Calculator', hint: 'Opens the waterfall calculator in this book' },
} as const satisfies Record<string, { title: string; hint: string }>
export type Screen = keyof typeof screens

/** One place a reader has been, and what was chosen there. */
export interface Stop {
  screen: Screen | 'article'
  /** The article on show. */
  id?: string
  /** The item the bar, pin or column is on. */
  chosen?: string
  query?: string
  scope?: Scope
  order?: Order
  feature?: number
  region?: Region | ''
  media?: 'diagram' | 'scene' | ''
  measure?: Measure
  /** The value at the top of the chart. */
  top?: number
  era?: Era
}
