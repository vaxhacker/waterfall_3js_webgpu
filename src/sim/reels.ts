import {terracedFalls} from './terrace-tour'
import {orbitTour} from './orbit-tour'
import {foundryTour} from './foundry-tour'
import {lastExit} from './liminal-tour'
import {machineTour} from './machine-tour'
import {ticketTour} from './ticket-tour'
import {binaryLight} from './sun-tour'
import {inkCurrent} from './ink-tours'
import {blackIndex} from './ink-tours'
import {moonfall} from './veil-tour'
import {truth} from './phase-tours'
import {kSpace} from './phase-tours'
import {frequencies} from './frequencies'
import {afterHours} from './after-hours'
import {lightStudy} from './light-study'
import {miniatures} from './miniatures'
import { meridian } from './meridian'
import { manitoba } from './manitoba'
import { orchard } from './orchard'
import { broward } from './broward'
import type { Settings } from './settings'
import type { SlideOptions } from './slides'

export interface ReelScene {
  name: string
  description: string
  note: string
  tags?: string[]
  options: Partial<Settings>
  exit: SlideOptions
}

// Keep each tour, its gallery category and the appended preset order together.
export const reels = [
  { name: 'Committees of Manitoba', scenes: manitoba },
  { name: 'The Orchard Above the Storm', scenes: orchard },
  { name: 'Hotline Broward County', scenes: broward },
  { name: 'The Meridian Isles', scenes: meridian },
  { name: 'Minimalist', scenes: miniatures },
  { name: 'In the Light', scenes: lightStudy },
  { name: 'After Hours', scenes: afterHours },
  { name: 'Other Frequencies', scenes: frequencies },
  { name: 'Divine Moment of Truth', scenes: truth },
  { name: 'Into K-Space', scenes: kSpace },
  { name: 'Moonfall', scenes: moonfall },
  { name: 'Cloud Terraces', scenes: terracedFalls },
  {name:'The Grand Tour',scenes:orbitTour},
  {name:'Neon Runoff',scenes:foundryTour},
  {name:'Last Exit',scenes:lastExit},
  {name:'Machine Garden',scenes:machineTour},
  {name:'The Return Ticket',scenes:ticketTour},
  {name:'Binary Light',scenes:binaryLight},
  {name:'Paper Current',scenes:inkCurrent,guests:[ticketTour[0]!]},
  {name:'The Black Index',scenes:blackIndex},
]
