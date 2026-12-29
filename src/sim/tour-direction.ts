import type { TransitionShape } from './transition'
import { shots, type ShotMove } from './shot'

// Exit shaping and short camera moves, by the one-based stops in the editor.
// Timings stay in their original scores. No new movement over a matched view.
type Direction = Partial<TransitionShape> & { shot?: ShotMove }

const move = (push: number, yaw: number, tilt: number) =>
  ({ ...shots['Slow push'], push, yaw, tilt, start: 28, finish: 84 })

const rain = { waveScale: 1.3, waveRate: 0.55 }
const syrup = { waveScale: 1.65, waveRate: 0.25 }
const blue = { waveScale: 1.7, waveRate: -0.25 }
const garden = { waveScale: 1.4, waveRate: 0.35 }
const paper = { waveScale: 2.1, waveRate: 0.2 }
const dusk = { waveScale: 1.25, waveRate: 0.45 }
const brass = { waveScale: 0.75, waveRate: 0.75 }
const neon = { waveScale: 0.9, waveRate: -0.6 }
const glass = { waveScale: 1.55, waveRate: 0.35 }
const analog = { waveScale: 0.8, waveRate: 0.65 }
const orbit = { waveScale: 2.15, waveRate: -0.3 }

const coolFade = { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 3, fadeLight: 5, fadeTint: 58, fadeHue: 199 }
// In North Carolina only the third view leaves the site. A slightly longer
// curve marks the halfway point. Ease back on the return to Sliding Rock.
const siteFades: Record<number, Direction> = {}
for (let visit = 1; visit <= 27; visit++) siteFades[3 * visit] = coolFade
siteFades[42] = { ...coolFade, fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 4, fadeLight: 6 }
siteFades[81] = { ...coolFade, fadeOutEase: 1.09, fadeInEase: 0.92, fadeLight: 4 }

export const tourDirections: Record<string, Record<number, Direction>> = {
  'Opening night': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4, stagger: 34, warp: 16, feather: 80 },
    2: { shot: move(6, -2, 0) },
    3: { shot: move(-7, 3, 1) },
    4: { ...dusk, waterReveal: 16, edgeLight: 5, stagger: 42, warp: 20, feather: 80 },
    6: { ...dusk, waterReveal: 10, edgeLight: 3, warp: 13, feather: 80 },
  },
  'In One Breath': {
    3: { ...rain, waterReveal: 37 },
    4: { ...rain, waterReveal: 46 },
  },
  'Macro Sessions': {
    2: { ...syrup, waterReveal: 21, edgeLight: 5, stagger: 34 },
    5: { ...syrup, waterReveal: 21, edgeLight: 5 },
    7: { shot: move(-6, 2, 1) },
    8: { ...syrup, waterReveal: 26, edgeLight: 6 },
    11: { ...syrup, waterReveal: 17, edgeLight: 4, stagger: 27 },
  },
  'Music in Three Colours': {
    1: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    3: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6, stagger: 42 },
    6: { ...neon, waterReveal: 8, prism: 10, edgeLight: 4, stagger: 27 },
  },
  'Signal orbit': {
    1: { bitRows: 32, bitSteps: 7, bitLoss: 3, bitShift: 46 },
    2: { bitRows: 32, bitSteps: 7, bitLoss: 3, bitShift: 46, shot: move(-4, -2, 0) },
    3: { ringCycles: -1, ringCount: 8, ringBend: 6, ringColor: 51 },
    4: { ringCycles: 1.5, ringCount: 11, ringBend: 6, ringColor: 51 },
  },
  'Chasing daylight': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4, stagger: 34 },
    4: { ...dusk, waterReveal: 16, edgeLight: 5, stagger: 42 },
    8: { ...dusk, waterReveal: 10, edgeLight: 3 },
  },
  '300% Electronica': {
    1: { waterReveal: 10, waveScale: 0.9, prism: 13, edgeLight: 5, stagger: 34 },
    5: { waterReveal: 12, waveScale: 0.9, prism: 16, edgeLight: 6, stagger: 42 },
    8: { waterReveal: 8, waveScale: 0.9, prism: 10, edgeLight: 4 },
  },
  'The Bell of Briarfall': {
    3: { irisEdge: 17 },
    7: { irisEdge: 21 },
    8: { ringCycles: 1.5, ringCount: 11, ringBend: 6, ringColor: 51 },
  },
  'Fractal Fever': {
    1: { ...glass, prism: 10, stagger: 34 },
    2: { ...glass, prism: 10 },
    3: { ...glass, prism: 10, stagger: 34 },
    4: { ...glass, prism: 12 },
    5: { ...glass, prism: 10, stagger: 34 },
    6: { ...glass, prism: 8 },
  },
  'Water study': {
    2: { ...rain, waterReveal: 37, warp: 16, feather: 80 },
    3: { ...rain, waterReveal: 37, warp: 16, feather: 80, shot: move(8, -3, 0) },
    4: { ...rain, waterReveal: 46, warp: 20, feather: 80, shot: move(-8, 2, 1) },
    6: { ...rain, waterReveal: 30, warp: 13, feather: 80 },
  },
  'Orbital drift': {
    1: { ...orbit, prism: 4, edgeLight: 3, stagger: 34, warp: 16, feather: 80, shot: move(-7, 3, 1) },
    3: { ...orbit, prism: 5, edgeLight: 4, stagger: 42, warp: 20, feather: 80 },
    5: { ...orbit, prism: 3, edgeLight: 3, stagger: 27, warp: 13, feather: 80, shot: move(6, -3, -1) },
  },
  'Night shift': {
    2: { wipeEdge: 14 },
    3: { irisEdge: 21 },
    4: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 1, fadeLight: 4, fadeTint: 58, fadeHue: 247 },
  },
  'After dark': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4, warp: 16, feather: 80, shot: move(5, 2, 0) },
    3: { ...dusk, waterReveal: 16, edgeLight: 5, warp: 20, feather: 80, shot: move(-7, -2, 1) },
    5: { ...dusk, waterReveal: 10, edgeLight: 3, warp: 13, feather: 80 },
  },
  'Signal damage': {
    1: { ...analog, prism: 6, stagger: 34, warp: 16, feather: 80 },
    5: { ...analog, prism: 8, stagger: 42, warp: 20, feather: 80 },
  },
  'Infinite mirrors': {
    1: { ...glass, prism: 10, warp: 16, feather: 80 },
    3: { ...glass, prism: 12, warp: 20, feather: 80 },
    5: { ...glass, prism: 8, warp: 13, feather: 80 },
  },
  'Beyond the glass': {
    2: { ...glass, prism: 10, stagger: 34, warp: 16, feather: 80, shot: move(-6, 3, 1) },
    5: { ...glass, prism: 12, stagger: 42, warp: 20, feather: 80 },
    6: { shot: move(7, -3, 0) },
    7: { ...glass, prism: 8, stagger: 27, warp: 13, feather: 80 },
  },
  'Life below the falls': {
    1: { ...blue, waterReveal: 26, prism: 3, warp: 16, feather: 80 },
    3: { ...blue, waterReveal: 33, prism: 4, warp: 20, feather: 80 },
    5: { ...blue, waterReveal: 21, prism: 3, warp: 13, feather: 80 },
  },
  'The Orrery': {
    3: { ...orbit, prism: 4, edgeLight: 3 },
    4: { ...orbit, prism: 5, edgeLight: 4, stagger: 42 },
    6: { ...orbit, prism: 3, edgeLight: 3, stagger: 27 },
  },
  'From ice to ocean': {
    1: { ...rain, waterReveal: 37 },
    4: { ...rain, waterReveal: 46 },
    6: { ...rain, waterReveal: 30 },
  },
  'Midnight desktop': {
    1: { bitSteps: 7 },
    5: { ringColor: 51 },
  },
  'Twenty falls': {
    3: { waterReveal: 37, waveScale: 1.3 },
    6: { waterReveal: 37, waveScale: 1.3 },
    12: { waterReveal: 46, waveScale: 1.3, stagger: 42 },
    20: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 3, fadeLight: 4, fadeTint: 58, fadeHue: 199 },
  },
  'Impossible atlas': {
    2: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 5, fadeLight: 5, fadeTint: 58, fadeHue: 18 },
    6: { waterReveal: 16, waveScale: 1.25, edgeLight: 5, stagger: 42 },
    8: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 4, fadeLight: 4, fadeTint: 58, fadeHue: 18 },
  },
  'Committees of Manitoba': {
    2: { ...analog, prism: 6 },
    7: { ...analog, prism: 5 },
  },
  'The Orchard Above the Storm': {
    1: { ...garden, waterReveal: 17 },
    4: { ...garden, waterReveal: 17 },
    6: { ...garden, waterReveal: 21 },
    8: { bias: 7 },
  },
  'Hotline Broward County': {
    2: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    5: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6 },
    8: { waterReveal: 8, waveScale: 0.9, prism: 10, edgeLight: 4 },
  },
  'Other Frequencies': {
    2: { ...blue, waterReveal: 26, prism: 3 },
    3: { ringColor: 51 },
    6: { ...blue, waterReveal: 33, prism: 4 },
    9: { ...blue, waterReveal: 21, prism: 3 },
  },
  'Divine Moment of Truth': {
    1: { ...glass, prism: 10 },
    4: { ...glass, prism: 8 },
  },
  'Into K-Space': {
    2: { ...analog, prism: 8 },
  },
  'Cloud Terraces': {
    2: { ...garden, waterReveal: 17 },
    4: { ...garden, waterReveal: 21 },
    6: { ...garden, waterReveal: 14 },
  },
  'The Grand Tour': {
    2: { ...orbit, prism: 4, edgeLight: 3 },
    4: { ...orbit, prism: 4, edgeLight: 3 },
    6: { ...orbit, prism: 5, edgeLight: 4 },
    8: { ...orbit, prism: 3, edgeLight: 3 },
  },
  'Neon Runoff': {
    1: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    3: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    5: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6 },
    7: { ...neon, waterReveal: 8, prism: 10, edgeLight: 4 },
  },
  'The Empty Baths': {
    1: { ...blue, waterReveal: 26, prism: 3 },
    3: { ...blue, waterReveal: 33, prism: 4 },
    5: { ...blue, waterReveal: 21, prism: 3 },
  },
  'Machine Garden': {
    1: { ...brass, waterReveal: 19, edgeLight: 6 },
    2: { ...brass, waterReveal: 24, edgeLight: 8 },
  },
  'Binary Light': {
    1: { ...orbit, prism: 4, edgeLight: 3 },
    3: { ...orbit, prism: 5, edgeLight: 4 },
    4: { ...orbit, prism: 3, edgeLight: 3 },
  },
  'Paper Current': {
    1: { ...paper, waterReveal: 10 },
    3: { ...paper, waterReveal: 12 },
  },
  'The Black Index': {
    2: { ...paper, waterReveal: 10 },
    3: { ...paper, waterReveal: 12 },
  },
  'The Quiet Brush': {
    1: { ...paper, waterReveal: 10 },
    3: { ...paper, waterReveal: 12 },
  },
  'Light in Transit': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4 },
    3: { ...dusk, waterReveal: 16, edgeLight: 5 },
    4: { ...dusk, waterReveal: 10, edgeLight: 3 },
  },
  'Disk Two': {
    2: { ...analog, prism: 6 },
    4: { ...analog, prism: 8 },
    6: { ...analog, prism: 5 },
  },
  'Sugar House': {
    1: { ...syrup, waterReveal: 21, edgeLight: 5 },
    2: { ...syrup, waterReveal: 26, edgeLight: 6 },
    3: { ...syrup, waterReveal: 17, edgeLight: 4 },
  },
  'The Last Starwood': {
    1: { ...garden, waterReveal: 17 },
    3: { ...garden, waterReveal: 21 },
    5: { ...garden, waterReveal: 14 },
  },
  'Worlds on a Wire': {
    1: { ...analog, prism: 6 },
    3: { ...analog, prism: 8 },
    5: { ...analog, prism: 5 },
  },
  'Idle Time': {
    4: { ...analog, prism: 8 },
    7: { ...analog, prism: 5 },
  },
  'Julia After Rain': {
    1: { ...glass, prism: 10 },
    3: { ...glass, prism: 12 },
    5: { ...glass, prism: 8 },
  },
  'Second Shift': {
    1: { ...brass, waterReveal: 19, edgeLight: 6 },
    3: { ...brass, waterReveal: 24, edgeLight: 8 },
    4: { ...brass, waterReveal: 16, edgeLight: 5 },
  },
  'Sound into Light': {
    1: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    3: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6 },
    5: { ...neon, waterReveal: 8, prism: 10, edgeLight: 4 },
  },
  'Weightless Records': {
    2: { ...glass, prism: 10, shot: move(-8, 2, 1) },
    3: { ...glass, prism: 12, shot: move(6, -3, 0) },
  },
  'After Rain': {
    2: { ...glass, prism: 10 },
    4: { ...glass, prism: 12 },
    6: { ...glass, prism: 8 },
  },
  'The Rain Camera': {
    2: { waterReveal: 37 },
    4: { waterReveal: 37 },
    6: { waterReveal: 46 },
    8: { waterReveal: 30 },
  },
  'Reverse Label': {
    1: { ...analog, prism: 6 },
    3: { ...analog, prism: 8 },
    4: { ...analog, prism: 5 },
  },
  'Living Score': {
    1: { ...garden, waterReveal: 17, shot: move(4, 1, 0) },
    4: { ...garden, waterReveal: 21 },
    7: { ...garden, waterReveal: 14 },
    9: { shot: move(-4, -1, 0) },
  },
  'Hemp Forest': {
    1: { ...garden, waterReveal: 17 },
    3: { ...garden, waterReveal: 21 },
    5: { ...garden, waterReveal: 14 },
  },
  'Prisms of Winter': {
    1: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 5, fadeLight: 5, fadeTint: 58, fadeHue: 18 },
    2: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 6, fadeLight: 6, fadeTint: 58, fadeHue: 18 },
    3: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 4, fadeLight: 4, fadeTint: 58, fadeHue: 18 },
  },
  'Neon Current': {
    1: neon,
    3: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    5: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6 },
    7: { ...neon, waterReveal: 8, prism: 10, edgeLight: 4 },
  },
  'Future Sound of Manchester': {
    1: rain,
    3: rain,
    5: { ...rain, waterReveal: 46 },
    7: { ...rain, waterReveal: 30 },
  },
  '∞': {
    1: { ...blue, waterReveal: 26, prism: 3 },
    3: { ...blue, waterReveal: 33, prism: 4 },
    4: { ...blue, waterReveal: 21, prism: 3 },
  },
  'The Sunken Meridian': {
    1: { ...brass, waterReveal: 19, edgeLight: 6 },
    2: { ...brass, waterReveal: 24, edgeLight: 8 },
  },
  'One Heat': {
    7: { ...brass, waterReveal: 19, edgeLight: 6 },
  },
  'Please Stand By': {
    3: { matchPause: 19 },
    9: { matchPause: 24 },
    10: { ...analog, prism: 5 },
  },
  'Under New Management': {
    4: { ...garden, waterReveal: 17 },
    5: { ...garden, waterReveal: 21 },
    7: { ...garden, waterReveal: 14 },
  },
  'Between Two Seconds': {
    3: { bias: 9 },
    4: { ...glass, prism: 10, stagger: 34 },
    6: { bias: 11 },
    9: { bias: 7 },
  },
  'The Weather Takes a Bow': {
    1: { matchPause: 19 },
    7: { matchPause: 24 },
    8: { matchPause: 16 },
  },
  'Everything Under the Boat': {
    2: { prism: 3 },
    7: { bias: 7 },
  },
  'A House Without a Roof': {
    3: orbit,
    4: { matchPause: 19 },
    10: orbit,
    11: orbit,
  },
  'The Water Clocks In': {
    1: { matchPause: 19 },
    7: { ...rain, waterReveal: 46, stagger: 42 },
    10: { ...rain, waterReveal: 30 },
  },
  'Colourfast': {
    1: { ...paper, waterReveal: 10 },
    12: { ...paper, waterReveal: 8 },
  },
  'Last Call at the Pier': {
    1: { matchPause: 19 },
    8: { matchPause: 16 },
  },
  'The Night the Sun Went Missing': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4 },
    5: { ...dusk, waterReveal: 13, edgeLight: 4 },
    11: { ...dusk, waterReveal: 10, edgeLight: 3 },
  },
  'Twelve Reels Home': {
    4: { prism: 4 },
    6: { ...orbit, prism: 4, edgeLight: 3 },
    10: { ...orbit, prism: 5, edgeLight: 4 },
    11: { ...orbit, prism: 3, edgeLight: 3 },
  },
  'The Water Does Impressions': {
    2: { ...paper, waterReveal: 10 },
    8: { ...paper, waterReveal: 12 },
    12: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 1, fadeLight: 4, fadeTint: 58, fadeHue: 38 },
  },
  'The Long Way to Grand Marais': {
    2: { ...rain, waterReveal: 37 },
    5: { ...rain, waterReveal: 46 },
    8: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 3 },
  },
  'Lost Property': {
    1: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 5, fadeLight: 5, fadeTint: 58, fadeHue: 18 },
    4: { ...dusk, waterReveal: 13, edgeLight: 4 },
    9: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 6, fadeLight: 6, fadeTint: 58, fadeHue: 18 },
    11: { ...dusk, waterReveal: 10, edgeLight: 3 },
  },
  'A Week in December': {
    1: { ...dusk, waterReveal: 13, edgeLight: 4 },
    3: { ...dusk, waterReveal: 16, edgeLight: 5 },
    4: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 4 },
  },
  'The Wrong Side of the Railing': {
    3: { ...rain, waterReveal: 37 },
    5: { ...rain, waterReveal: 37 },
    8: { ...rain, waterReveal: 46 },
    10: { ...rain, waterReveal: 30 },
  },
  'Two Thousand Rings': {
    1: { ...garden, waterReveal: 17 },
    3: { ...garden, waterReveal: 21 },
    4: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 2 },
  },
  'Walk Softly': {
    1: { ...garden, waterReveal: 17 },
    3: { ...garden, waterReveal: 21 },
    5: { ...garden, waterReveal: 14 },
  },
  'Count Until It Lands': {
    1: { matchPause: 19 },
    3: { matchPause: 19 },
    5: { matchPause: 24 },
    7: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 3 },
  },
  'Synesthesia': {
    2: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 4 },
    3: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 5 },
    5: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 3 },
  },
  'Follow the Water': {
    1: { ...rain, waterReveal: 37 },
    3: { ...rain, waterReveal: 46 },
    5: { ...rain, waterReveal: 30 },
  },
  'The River Collects Rocks': {
    4: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 2, fadeLight: 5, fadeTint: 58, fadeHue: 38 },
    8: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 2, fadeLight: 6, fadeTint: 58, fadeHue: 38 },
  },
  'Where the Tide Turns': {
    2: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 5, fadeLight: 6, fadeTint: 58, fadeHue: 222 },
  },
  'The Deer Were Here First': {
    1: { ...garden, waterReveal: 17 },
    7: { ...garden, waterReveal: 14 },
  },
  'Bring a Coat': {
    3: { fadeLight: 5, fadeTint: 58, fadeHue: 199 },
    5: { ...rain, waterReveal: 46 },
  },
  'Eight Ways to Say No': {
    2: { ...brass, waterReveal: 19, edgeLight: 6 },
    4: { ...brass, waterReveal: 19, edgeLight: 6 },
    6: { ...brass, waterReveal: 24, edgeLight: 8 },
    8: { ...brass, waterReveal: 16, edgeLight: 5 },
  },
  'Once Around the Power Station': {
    1: { bias: 9 },
    3: { bias: 9 },
    5: { bias: 11 },
    7: { bias: 7 },
  },
  'Environments': {
    2: { waterReveal: 26, prism: 3 },
    4: { waterReveal: 26, prism: 3 },
    6: { waterReveal: 33, prism: 4 },
    8: { waterReveal: 21, prism: 3 },
  },
  'Dub at Low Water': {
    1: { ...blue, waterReveal: 26, prism: 3 },
    3: { ...blue, waterReveal: 33, prism: 4 },
    4: { shot: move(-5, -3, 1) },
    5: { ...blue, waterReveal: 21, prism: 3 },
  },
  'Night Glass FM': {
    1: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    3: { ...neon, waterReveal: 10, prism: 13, edgeLight: 5 },
    5: { ...neon, waterReveal: 12, prism: 16, edgeLight: 6 },
    7: { ...neon, waterReveal: 8, prism: 10, edgeLight: 4 },
  },
  'Crossing Multnomah Creek': {
    1: { fadeOutEase: 1.11, fadeInEase: 0.9, fadeBlur: 3, fadeLight: 5, fadeTint: 58, fadeHue: 199 },
    7: { fadeOutEase: 1.14, fadeInEase: 0.88, fadeBlur: 4, fadeLight: 6, fadeTint: 58, fadeHue: 199 },
    8: { fadeOutEase: 1.09, fadeInEase: 0.92, fadeBlur: 3, fadeLight: 4, fadeTint: 58, fadeHue: 199 },
  },
  'North Carolina Waterfalls': siteFades,
  'Where the Falls Meet the Pacific': {
    1: { ...dusk, warp: 4, waterReveal: 18 },
    2: { ...rain, warp: 6, waterReveal: 28 },
    3: { ...blue, warp: 5, waterReveal: 36 },
    4: { ...glass, warp: 3, waterReveal: 14 },
  },
}
