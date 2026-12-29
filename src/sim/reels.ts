import { pacificScenes } from '@waterfallsim/studio/scene/pacific-coast'
import { gorgeSeasons } from '@waterfallsim/studio/scene/places'
import { multnomahCues } from '@waterfallsim/studio/scene/multnomah-views'
import { northCarolina } from '@waterfallsim/studio/scene/north-carolina'
import { strandlineScenes } from '@waterfallsim/studio/scene/strandline-tour'
import { scenes as rockhoundScenes } from '@waterfallsim/studio/scene/rockhound-tour'
import { scenes as waterwayScenes } from '@waterfallsim/studio/scene/waterway-tour'
import { betweenTwoSeconds, heldWater } from '@waterfallsim/studio/scene/zero-tour'
import { everythingUnder, underCues } from '@waterfallsim/studio/scene/abyss-tour'
import { cues as christmasCues, scenes as christmasScenes } from '@waterfallsim/studio/scene/christmas-tour'
import { cues as railingCues, scenes as railingScenes } from '@waterfallsim/studio/scene/railing-tour'
import { cues as countCues, scenes as countScenes } from '@waterfallsim/studio/scene/count-tour'
import { scenes as synesthesiaScenes } from '@waterfallsim/studio/scene/synesthesia-tour'
import { cues as impressionCues, scenes as impressionScenes } from '@waterfallsim/studio/scene/impressions-tour'
import { cues as lostCues, scenes as lostScenes } from '@waterfallsim/studio/scene/lost-property-tour'
import { cues as nightlineCues, scenes as nightlineScenes } from '@waterfallsim/studio/scene/nightline-tour'
import { cues as longWayCues, scenes as longWayScenes } from '@waterfallsim/studio/scene/michigan-tour'
import { meridian } from '@waterfallsim/studio/scene/meridian'
import { infinityTour } from '@waterfallsim/studio/scene/infinity-tour'
import { regrowthCues, regrowthScenes } from '@waterfallsim/studio/scene/regrowth-tour'
import { ringCues, ringScenes, softCues, softScenes } from '@waterfallsim/studio/scene/softly-tour'
import { neonTour } from '@waterfallsim/studio/scene/neon-tour'
import { manchester } from '@waterfallsim/studio/scene/manchester'
import { livingScore } from '@waterfallsim/studio/scene/living-score'
import { prismsOfWinter } from '@waterfallsim/studio/scene/prisms-of-winter'
import { hempForest } from '@waterfallsim/studio/scene/hemp-tour'
import { reverseLabel } from '@waterfallsim/studio/scene/reverse-label'
import { rainCamera } from '@waterfallsim/studio/scene/rain-camera'
import { afterRain } from '@waterfallsim/studio/scene/rainbow-tour'
import { sleeves } from '@waterfallsim/studio/scene/sleeves'
import { insideTheDrop } from '@waterfallsim/studio/scene/macro-tour'
import { soundIntoLight } from '@waterfallsim/studio/scene/visualizer-tour'
import { terracedFalls } from '@waterfallsim/studio/scene/terrace-tour'
import { orbitTour } from '@waterfallsim/studio/scene/orbit-tour'
import { foundryTour } from '@waterfallsim/studio/scene/foundry-tour'
import { emptyBaths } from '@waterfallsim/studio/scene/liminal-tour'
import { machineTour } from '@waterfallsim/studio/scene/machine-tour'
import { binaryLight } from '@waterfallsim/studio/scene/sun-tour'
import { inkCurrent } from '@waterfallsim/studio/scene/ink-tours'
import { blackIndex } from '@waterfallsim/studio/scene/ink-tours'
import { quietBrush } from '@waterfallsim/studio/scene/brush-tour'
import { lightTour } from '@waterfallsim/studio/scene/light-tour'
import { retroTour } from '@waterfallsim/studio/scene/retro-tour'
import { headwaters } from '@waterfallsim/studio/scene/water-tour'
import { sugarHouse } from '@waterfallsim/studio/scene/sugar-tour'
import { starwood } from '@waterfallsim/studio/scene/starwood-tour'
import { webTour } from '@waterfallsim/studio/scene/web-tour'
import { idleTour } from '@waterfallsim/studio/scene/idle-tour'
import { juliaStudy } from '@waterfallsim/studio/scene/orbit-study'
import { secondShift } from '@waterfallsim/studio/scene/mill-tour'
import { moonfall } from '@waterfallsim/studio/scene/veil-tour'
import { truth } from '@waterfallsim/studio/scene/phase-tours'
import { kSpace } from '@waterfallsim/studio/scene/phase-tours'
import { frequencies } from '@waterfallsim/studio/scene/frequencies'
import { afterHours } from '@waterfallsim/studio/scene/after-hours'
import { lightStudy } from '@waterfallsim/studio/scene/light-study'
import { miniatures } from '@waterfallsim/studio/scene/miniatures'
import { manitoba } from '@waterfallsim/studio/scene/manitoba'
import { orchard } from '@waterfallsim/studio/scene/orchard'
import { broward } from '@waterfallsim/studio/scene/broward'
import { scenes as monsoonScenes, cues as monsoonCues } from '@waterfallsim/studio/scene/monsoon-tour'
import { cues as roofCues, scenes as roofScenes } from '@waterfallsim/studio/scene/firmament-tour'
import { headraceCues, headraceScenes } from '@waterfallsim/studio/scene/headrace-tour'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotMove } from '@waterfallsim/studio/scene/shot'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import { cues as oneHeatCues, scenes as oneHeat } from '@waterfallsim/studio/scene/crucible-tour'
import { broadcastCues, broadcastScenes } from '@waterfallsim/studio/scene/broadcast-tour'
import { scenes as dyeworksScenes, cues as dyeworksCues } from '@waterfallsim/studio/scene/dyeworks-tour'
import { cues as missingSunCues, scenes as missingSunScenes } from '@waterfallsim/studio/scene/missing-sun-tour'
import { cues as reelHomeCues, scenes as reelHomeScenes } from '@waterfallsim/studio/scene/apollo-tour'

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
  sensors?: import('@waterfallsim/studio/scene/sidechain-presets').Suggestions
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
  northCarolina,
  { name: 'Where the Falls Meet the Pacific', scenes: pacificScenes },
]

export const reels: Reel[] = [...reelsThrough119, ...laterReels]
