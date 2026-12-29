import { gorgeSeasons } from './places'
import { multnomahCues } from './multnomah-views'
import { strandlineScenes } from './strandline-tour'
import { pacificScenes } from './pacific-coast'
import { scenes as rockhoundScenes } from './rockhound-tour'
import { scenes as waterwayScenes } from './waterway-tour'
import { betweenTwoSeconds, heldWater } from './zero-tour'
import { everythingUnder, underCues } from './abyss-tour'
import { cues as christmasCues, scenes as christmasScenes } from './christmas-tour'
import { cues as railingCues, scenes as railingScenes } from './railing-tour'
import { cues as countCues, scenes as countScenes } from './count-tour'
import { scenes as synesthesiaScenes } from './synesthesia-tour'
import { cues as impressionCues, scenes as impressionScenes } from './impressions-tour'
import { cues as lostCues, scenes as lostScenes } from './lost-property-tour'
import { cues as nightlineCues, scenes as nightlineScenes } from './nightline-tour'
import { cues as longWayCues, scenes as longWayScenes } from './michigan-tour'
import { meridian } from './meridian'
import { infinityTour } from './infinity-tour'
import { regrowthCues, regrowthScenes } from './regrowth-tour'
import { ringCues, ringScenes, softCues, softScenes } from './softly-tour'
import { neonTour } from './neon-tour'
import { manchester } from './manchester'
import { livingScore } from './living-score'
import { prismsOfWinter } from './prisms-of-winter'
import { hempForest } from './hemp-tour'
import { reverseLabel } from './reverse-label'
import { rainCamera } from './rain-camera'
import { afterRain } from './rainbow-tour'
import { sleeves } from './sleeves'
import { insideTheDrop } from './macro-tour'
import { soundIntoLight } from './visualizer-tour'
import { terracedFalls } from './terrace-tour'
import { orbitTour } from './orbit-tour'
import { foundryTour } from './foundry-tour'
import { emptyBaths } from './liminal-tour'
import { machineTour } from './machine-tour'
import { binaryLight } from './sun-tour'
import { inkCurrent } from './ink-tours'
import { blackIndex } from './ink-tours'
import { quietBrush } from './brush-tour'
import { lightTour } from './light-tour'
import { retroTour } from './retro-tour'
import { headwaters } from './water-tour'
import { sugarHouse } from './sugar-tour'
import { starwood } from './starwood-tour'
import { webTour } from './web-tour'
import { idleTour } from './idle-tour'
import { juliaStudy } from './orbit-study'
import { secondShift } from './mill-tour'
import { moonfall } from './veil-tour'
import { truth } from './phase-tours'
import { kSpace } from './phase-tours'
import { frequencies } from './frequencies'
import { afterHours } from './after-hours'
import { lightStudy } from './light-study'
import { miniatures } from './miniatures'
import { manitoba } from './manitoba'
import { orchard } from './orchard'
import { broward } from './broward'
import { scenes as monsoonScenes, cues as monsoonCues } from './monsoon-tour'
import { cues as roofCues, scenes as roofScenes } from './firmament-tour'
import { headraceCues, headraceScenes } from './headrace-tour'
import type { Settings } from './settings'
import type { ShotMove } from './shot'
import type { SlideOptions } from './slides'
import { cues as oneHeatCues, scenes as oneHeat } from './crucible-tour'
import { broadcastCues, broadcastScenes } from './broadcast-tour'
import { scenes as dyeworksScenes, cues as dyeworksCues } from './dyeworks-tour'
import { cues as missingSunCues, scenes as missingSunScenes } from './missing-sun-tour'
import { cues as reelHomeCues, scenes as reelHomeScenes } from './apollo-tour'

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
  /** Keep these scenes in the gallery after retiring their tour.
   * Old tour bookmarks open the named tour instead. */
  tourRedirect?: string
  cues?: ReelCue[]
}

// Keep each tour, its gallery category and the appended preset order together.
export const reelsThrough119: Reel[] = [
  { name: 'Committees of Manitoba', scenes: manitoba },
  { name: 'The Orchard Above the Storm', scenes: orchard },
  { name: 'Hotline Broward County', scenes: broward },
  { name: 'Minimalist', scenes: miniatures, tourRedirect: 'The Quiet Brush' },
  { name: 'In the Light', scenes: lightStudy, tourRedirect: 'After Rain' },
  { name: 'After Hours', scenes: afterHours, tourRedirect: 'Midnight desktop' },
  { name: 'Other Frequencies', scenes: frequencies },
  { name: 'Divine Moment of Truth', scenes: truth },
  { name: 'Into K-Space', scenes: kSpace },
  { name: 'Moonfall', scenes: moonfall, tourRedirect: 'After dark' },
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
  { name: 'Headwaters', scenes: headwaters, tourRedirect: 'Water study' },
  { name: 'Sugar House', scenes: sugarHouse },
  { name: 'The Last Starwood', scenes: starwood },
  { name: 'Worlds on a Wire', scenes: webTour },
  { name: 'Idle Time', scenes: idleTour },
  { name: 'Julia After Rain', scenes: juliaStudy },
  { name: 'Second Shift', scenes: secondShift },
  { name: 'Sound into Light', scenes: soundIntoLight },
  { name: 'Inside the Drop', scenes: insideTheDrop, tourRedirect: 'Sugar House' },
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
  { name: 'The River Collects Rocks', scenes: rockhoundScenes },
  { name: 'Where the Tide Turns', scenes: strandlineScenes },
]

// The seven standalone tours after the original reels keep their positions.
// Append new reels here so both the scene list and the tour list grow at the end.
export const laterReels: Reel[] = [
  { name: 'Crossing Multnomah Creek', cues: multnomahCues,
    scenes: gorgeSeasons.map(scene => ({ ...scene, exit: { mode: 'Fade', hold: 10, in: .65, out: .65 } })) },
  { name: 'Where the Falls Meet the Pacific', scenes: pacificScenes },
]

export const reels: Reel[] = [...reelsThrough119, ...laterReels]
