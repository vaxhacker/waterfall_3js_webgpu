import { manitoba } from './manitoba'
import { orchard } from './orchard'
import { broward } from './broward'
import type { Settings } from './settings'
import type { SlideOptions } from './slides'

export interface ReelScene {
  name: string
  description: string
  note: string
  options: Partial<Settings>
  exit: SlideOptions
}

// Keep each tour, its gallery category and the appended preset order together.
export const reels = [
  { name: 'Committees of Manitoba', scenes: manitoba },
  { name: 'The Orchard Above the Storm', scenes: orchard },
  { name: 'Hotline Broward County', scenes: broward },
]
