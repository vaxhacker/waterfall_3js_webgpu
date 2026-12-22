import type { Region, Subject } from '../../encyclopedia/entry'
import type { IconName } from '../reference/pixel-icon'

export const measures = {
  height: { label: 'Height', unit: 'm', hint: 'From the lip to the foot, all steps together' },
  width: { label: 'Width', unit: 'm', hint: 'Along the lip' },
  flow: { label: 'Flow', unit: 'm³/s', hint: 'What passes each second, on average' },
} as const
export type Measure = keyof typeof measures

export const eras = {
  written: { label: 'Since 1500', hint: 'First accounts, surveys, power and floods' },
  earth: { label: 'Rock and ice', hint: 'From the oldest rock to the last floods' },
} as const
export type Era = keyof typeof eras

/** The places the top bar leads to. */
export const screens = {
  home: { title: 'Home', icon: 'home', hint: 'Shows the subjects and a few places to start' },
  find: { title: 'Find', icon: 'find', hint: 'Searches every article by word, subject, place and picture' },
  contents: { title: 'Contents', icon: 'contents', hint: 'Lists every article from A to Z' },
  atlas: { title: 'Atlas', icon: 'atlas', hint: 'Shows the falls on a map of the world' },
  scale: { title: 'To scale', icon: 'scale', hint: 'Stands the falls side by side at one scale' },
  timeline: { title: 'Timeline', icon: 'timeline', hint: 'Puts the story of the falls in order' },
  diagrams: { title: 'Diagrams', icon: 'diagrams', hint: 'Opens the working diagrams' },
} as const satisfies Record<string, { title: string; icon: IconName; hint: string }>
export type Screen = keyof typeof screens

/** One place a reader has been, and what was chosen there. */
export interface Stop {
  screen: Screen | 'article'
  /** The article on show. */
  id?: string
  /** The item the bar, pin or column is on. */
  chosen?: string
  query?: string
  subject?: Subject | ''
  region?: Region | ''
  media?: 'diagram' | 'scene' | ''
  measure?: Measure
  /** The value at the top of the chart. */
  top?: number
  era?: Era
}
