import { scenes as waterwayScenes } from './built-in/waterway-tour'
import { betweenTwoSeconds, heldWater } from './built-in/zero-tour'
import { everythingUnder, underCues } from './built-in/abyss-tour'
import { cues as christmasCues, scenes as christmasScenes } from './built-in/christmas-tour'
import { cues as railingCues, scenes as railingScenes } from './built-in/railing-tour'
import { cues as countCues, scenes as countScenes } from './built-in/count-tour'
import { scenes as synesthesiaScenes } from './built-in/synesthesia-tour'
import { cues as impressionCues, scenes as impressionScenes } from './built-in/impressions-tour'
import { cues as lostCues, scenes as lostScenes } from './built-in/lost-property-tour'
import { cues as nightlineCues, scenes as nightlineScenes } from './built-in/nightline-tour'
import { cues as longWayCues, scenes as longWayScenes } from './built-in/michigan-tour'
import { meridian } from './built-in/meridian'
import { infinityTour } from './built-in/infinity-tour'
import { regrowthCues, regrowthScenes } from './built-in/regrowth-tour'
import { ringCues, ringScenes, softCues, softScenes } from './built-in/softly-tour'
import { neonTour } from './built-in/neon-tour'
import { manchester } from './built-in/manchester'
import { livingScore } from './built-in/living-score'
import { prismsOfWinter } from './built-in/prisms-of-winter'
import { hempForest } from './built-in/hemp-tour'
import { reverseLabel } from './built-in/reverse-label'
import { rainCamera } from './built-in/rain-camera'
import { afterRain } from './built-in/rainbow-tour'
import { sleeves } from './built-in/sleeves'
import { insideTheDrop } from './built-in/macro-tour'
import { soundIntoLight } from './built-in/visualizer-tour'
import { terracedFalls } from './built-in/terrace-tour'
import { orbitTour } from './built-in/orbit-tour'
import { foundryTour } from './built-in/foundry-tour'
import { emptyBaths } from './built-in/liminal-tour'
import { machineTour } from './built-in/machine-tour'
import { binaryLight } from './built-in/sun-tour'
import { inkCurrent } from './built-in/ink-tours'
import { blackIndex } from './built-in/ink-tours'
import { quietBrush } from './built-in/brush-tour'
import { lightTour } from './built-in/light-tour'
import { retroTour } from './built-in/retro-tour'
import { headwaters } from './built-in/water-tour'
import { sugarHouse } from './built-in/sugar-tour'
import { starwood } from './built-in/starwood-tour'
import { webTour } from './built-in/web-tour'
import { idleTour } from './built-in/idle-tour'
import { juliaStudy } from './built-in/orbit-study'
import { secondShift } from './built-in/mill-tour'
import { moonfall } from './built-in/veil-tour'
import { truth } from './built-in/phase-tours'
import { kSpace } from './built-in/phase-tours'
import { frequencies } from './built-in/frequencies'
import { afterHours } from './built-in/after-hours'
import { lightStudy } from './built-in/light-study'
import { miniatures } from './built-in/miniatures'
import { manitoba } from './built-in/manitoba'
import { orchard } from './built-in/orchard'
import { broward } from './built-in/broward'
import { scenes as monsoonScenes, cues as monsoonCues } from './built-in/monsoon-tour'
import { cues as roofCues, scenes as roofScenes } from './built-in/firmament-tour'
import { headraceCues, headraceScenes } from './built-in/headrace-tour'
import type { Settings } from '../settings/settings'
import type { ShotMove } from '../camera/moves/shot'
import type { SlideOptions } from './transitions/slides'
import { cues as oneHeatCues, scenes as oneHeat } from './built-in/crucible-tour'
import { broadcastCues, broadcastScenes } from './built-in/broadcast-tour'
import { scenes as dyeworksScenes, cues as dyeworksCues } from './built-in/dyeworks-tour'
import { cues as missingSunCues, scenes as missingSunScenes } from './built-in/missing-sun-tour'
import { cues as reelHomeCues, scenes as reelHomeScenes } from './built-in/apollo-tour'

export interface ReelScene {
  name: string
  description: string
  note: string
  tags?: string[]
  options: Partial<Settings>
  exit: SlideOptions
}

/** A directed tour can revisit a scene from another angle. Name the slider
 * changes for that shot alone. The player resolves them against the preset. */
export interface ReelCue extends SlideOptions {
  scene: string
  shot?: ShotMove
  patch?: Partial<Settings>
}
export interface Reel {
  name: string
  scenes: ReelScene[]
  cues?: ReelCue[]
}

// Keep each tour, its gallery category and the appended preset order together.
export const reels: Reel[] = [
  { name: 'Committees of Manitoba', scenes: manitoba },
  { name: 'The Orchard Above the Storm', scenes: orchard },
  { name: 'Hotline Broward County', scenes: broward },
  { name: 'Minimalist', scenes: miniatures },
  { name: 'In the Light', scenes: lightStudy },
  { name: 'After Hours', scenes: afterHours },
  { name: 'Other Frequencies', scenes: frequencies },
  { name: 'Divine Moment of Truth', scenes: truth },
  { name: 'Into K-Space', scenes: kSpace },
  { name: 'Moonfall', scenes: moonfall },
  { name: 'Cloud Terraces', scenes: terracedFalls },
  { name: 'The Grand Tour', scenes: orbitTour },
  { name: 'Neon Runoff', scenes: foundryTour },
  { name: 'The Empty Baths', scenes: emptyBaths },
  { name: 'Machine Garden', scenes: machineTour },
  { name: 'Binary Light', scenes: binaryLight },
  { name: 'Paper Current', scenes: inkCurrent },
  { name: 'The Black Index', scenes: blackIndex },
  { name: 'The Quiet Brush', scenes: quietBrush },
  { name: 'Light in Transit', scenes: lightTour },
  { name: 'Disk Two', scenes: retroTour },
  { name: 'Headwaters', scenes: headwaters },
  { name: 'Sugar House', scenes: sugarHouse },
  { name: 'The Last Starwood', scenes: starwood },
  { name: 'Worlds on a Wire', scenes: webTour },
  { name: 'Idle Time', scenes: idleTour },
  { name: 'Julia After Rain', scenes: juliaStudy },
  { name: 'Second Shift', scenes: secondShift },
  { name: 'Sound into Light', scenes: soundIntoLight },
  { name: 'Inside the Drop', scenes: insideTheDrop },
  { name: 'Weightless Records', scenes: sleeves },
  { name: 'After Rain', scenes: afterRain },
  { name: 'The Rain Camera', scenes: rainCamera },
  { name: 'Reverse Label', scenes: reverseLabel },
  { name: 'Living Score', scenes: livingScore },
  { name: 'Hemp Forest', scenes: hempForest },
  { name: 'Prisms of Winter', scenes: prismsOfWinter },
  { name: 'Neon Current', scenes: neonTour },
  { name: 'Future Sound of Manchester', scenes: manchester },
  { name: '∞', scenes: infinityTour },
  { name: 'The Sunken Meridian', scenes: meridian },
  { name: 'One Heat', scenes: oneHeat, cues: oneHeatCues },
  { name: 'Please Stand By', scenes: broadcastScenes, cues: broadcastCues },
  { name: 'Under New Management', scenes: regrowthScenes, cues: regrowthCues },
  { name: 'Between Two Seconds', scenes: heldWater, cues: betweenTwoSeconds },
  { name: 'The Weather Takes a Bow', scenes: monsoonScenes, cues: monsoonCues },
  { name: 'Everything Under the Boat', scenes: everythingUnder, cues: underCues },
  { name: 'A House Without a Roof', scenes: roofScenes, cues: roofCues },
  { name: 'The Water Clocks In', scenes: headraceScenes, cues: headraceCues },
  { name: 'Colourfast', scenes: dyeworksScenes, cues: dyeworksCues },
  { name: 'Last Call at the Pier', scenes: nightlineScenes, cues: nightlineCues },
  { name: 'The Night the Sun Went Missing', scenes: missingSunScenes, cues: missingSunCues },
  { name: 'Twelve Reels Home', scenes: reelHomeScenes, cues: reelHomeCues },
  { name: 'The Water Does Impressions', scenes: impressionScenes, cues: impressionCues },
  { name: 'The Long Way to Grand Marais', scenes: longWayScenes, cues: longWayCues },
  { name: 'Lost Property', scenes: lostScenes, cues: lostCues },
  { name: 'A Week in December', scenes: christmasScenes, cues: christmasCues },
  { name: 'The Wrong Side of the Railing', scenes: railingScenes, cues: railingCues },
  { name: 'Two Thousand Rings', scenes: ringScenes, cues: ringCues },
  { name: 'Walk Softly', scenes: softScenes, cues: softCues },
  { name: 'Count Until It Lands', scenes: countScenes, cues: countCues },
  { name: 'Synesthesia', scenes: synesthesiaScenes },
  { name: 'Follow the Water', scenes: waterwayScenes },
]
