import { bank13 } from '@waterfallsim/studio/scene/collections/bank13'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import { dissolve, shoot } from '@waterfallsim/studio/scene/shoot'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotMove } from '@waterfallsim/studio/scene/shot'
import type { Zone } from '@waterfallsim/studio/scene/zones'

// The water does impressions. In every scene it looks like something else for
// as long as you watch: a leaking moon, a sleeping leopard, a folded wing.
// The settings live in bank13. This file has the words, the sound and the exits.
const act = shoot(
  {
    drift: 0.12,
    panArc: 1.4,
    tiltArc: 0.4,
    audioResponse: 18,
    // No lamp shows its housing. A tube that belongs to one scene would fly
    // through the picture on the way to the next.
    keyHousing: 0,
    fillHousing: 0,
    rimHousing: 0,
  },
  ['Opus 5.6', 'The Water Does Impressions'],
)

export const scenes = [
  act(
    'The Moon Has a Leak',
    'Full moon · Gold water',
    'The full moon sits on the cliff and pours out through a hole near the bottom. By morning it will be a crescent.',
    'Ambient drift',
    {
      theme: 'Amber',
      audioField: 12,
      audioRoar: 16,
      audioSpray: 12,
      audioDrops: 26,
      audioCrickets: 18,
      audioWf2080: 52,
      audioWf2080Sound: 2,
      audioWf2080Bright: -8,
      audioPanFord: 46,
      audioPanFordInterval: 0,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
    },
    // Gold and white ink meet in green. Go through the dark instead.
    { mode: 'Fade', hold: 16, out: 1.6, in: 1.8 },
    ['full moon', 'night', 'gold', 'thread'],
  ),
  act(
    'The River Practices Its Loops',
    'White pool · One line of ink',
    'One line of black ink, one long row of loops. Nobody has taught it the rest of the alphabet.',
    'Rain glass',
    {
      theme: 'Polar',
      liquid: 'Honey',
      audioField: 10,
      audioRoar: 8,
      audioSpray: 6,
      audioDrops: 18,
      audioSankyoku: 92,
      audioSankyokuCycle: 8,
      audioSankyokuKotoPulses: 9,
      audioSankyokuKotoRests: 3,
      audioSankyokuKotoMix: 84,
      audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 0,
      audioSankyokuSeed: 144,
      audioSankyokuRange: 6,
      audioSankyokuEvolve: 30,
      audioTempo: 76,
      tempo: 76,
    },
    dissolve(15, 4),
    ['ink', 'handwriting', 'paper', 'white'],
  ),
  act(
    'The Leopard Is Asleep',
    'Cavern · Lamp behind torn water',
    'A lamp behind the fall finds every hole in it. The spots run down the back of something very large that breathes and does not wake.',
    'Drones',
    {
      theme: 'Amber',
      audioField: 8,
      audioRoar: 18,
      audioSpray: 10,
      audioDrops: 6,
      audioCrickets: 34,
      audioDidgeridoo: 58,
      audioDidgeridooVowel: 14,
      audioDidgeridooBreath: 72,
      audioDidgeridooLips: 30,
      audioDidgeridooPulses: 3,
      audioDidgeridooAccents: 18,
      audioTempo: 72,
      tempo: 72,
    },
    dissolve(13, 4),
    ['cave', 'lamplight', 'spots', 'surges'],
  ),
  act(
    'Please Do Not Pull the Thread',
    'Lake cliff · Low sun on striped stone',
    'The whole cliff is knitted in stripes, and one white thread hangs out over the lake. It comes from somewhere important.',
    'Ambient drift',
    {
      theme: 'Amber',
      audioField: 20,
      audioRoar: 8,
      audioSpray: 16,
      audioDrops: 8,
      audioSwell: 64,
      audioCycle: 7,
      audioBirdsong: 12,
      audioSankyoku: 84,
      audioSankyokuCycle: 12,
      audioSankyokuKotoPulses: 5,
      audioSankyokuKotoRests: 2,
      audioSankyokuKotoMix: 88,
      audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 0,
      audioSankyokuSeed: 71,
      audioSankyokuRange: 7,
      audioTempo: 64,
      tempo: 64,
    },
    // The next curtain comes down over the lake.
    { mode: 'Wipe', hold: 13, out: 0.8, in: 1.7, wipeAngle: 90, wipeEdge: 5 },
    ['lake cliff', 'stripes', 'thread', 'low sun'],
  ),
  act(
    'The House Lights Go Down',
    'Red water · One follow spot',
    'The curtain comes down and keeps coming down. The spot is still looking for whoever is supposed to take the bow.',
    'Drones',
    {
      theme: 'Volcanic glass',
      audioField: 8,
      audioRoar: 30,
      audioSpray: 16,
      audioDrops: 0,
      audioWf2080: 32,
      audioWf2080Sound: 1,
      audioWf2080Bright: -14,
      audioWf2080Attack: 2.2,
      audioWf2080Hold: 2,
      audioPanFord: 28,
      audioPanFordInterval: 5,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
    },
    // Closes on the curtain and opens again from the pupil.
    { mode: 'Iris', hold: 14, out: 1.3, in: 1.9, irisX: 50, irisY: 57, irisEdge: 12 },
    ['theater', 'curtain', 'red', 'spotlight'],
  ),
  act(
    'The Pool Opens One Eye',
    'Whirlpool · Amber moon in dark water',
    'The moon fell into the whirlpool and turned into an eye. It has not blinked yet, and neither should you.',
    'Deep current',
    {
      theme: 'Polar',
      audioField: 8,
      audioRoar: 26,
      audioSpray: 8,
      audioDrops: 14,
      audioPanFord: 36,
      audioPanFordInterval: 4,
      audioPanFordBars: 4,
      audioPanFordNotes: 2,
      audioWf2080: 30,
      audioWf2080Sound: 0,
      audioWf2080Bright: -26,
    },
    // It blinks.
    { mode: 'Fade', hold: 14, out: 0.35, in: 0.55 },
    ['whirlpool', 'moon', 'eye', 'from above'],
  ),
  act(
    'Zebra, Very Close',
    'Open highlands · Seven streams on black rock',
    'White water, black rock, a yellow afternoon. You are standing much too close, and it has not noticed you yet.',
    'Falls',
    {
      theme: 'Polar',
      audioField: 12,
      audioRoar: 34,
      audioSpray: 26,
      audioDrops: 0,
      audioEuclid: 58,
      audioRing1Voice: 1,
      audioRing1Steps: 16,
      audioRing1Pulses: 3,
      audioRing1Pitch: -7,
      audioRing1Level: 84,
      audioRing2Voice: 3,
      audioRing2Steps: 16,
      audioRing2Pulses: 7,
      audioRing2Pitch: 2,
      audioRing2Level: 44,
      audioRing3Voice: 7,
      audioRing3Steps: 12,
      audioRing3Pulses: 5,
      audioRing3Pitch: 5,
      audioRing3Level: 30,
      audioHumanize: 12,
      audioTempo: 92,
      tempo: 92,
    },
    dissolve(13, 4, 40),
    ['stripes', 'black and white', 'yellow sky', 'surges'],
  ),
  act(
    'Cream, No Sugar',
    'Cedar water · Foam for cream',
    'The river came out of the cedars as dark as coffee. Somebody put in the cream and went to look for a spoon.',
    'Deep current',
    {
      theme: 'Amber',
      audioField: 12,
      audioRoar: 14,
      audioSpray: 8,
      audioDrops: 22,
      audioBrin: 64,
      audioBrinBows: 18,
      audioBrinFelt: 96,
      audioBrinFeltCycle: 22,
      audioBrinGlass: 26,
      audioBrinSeed: 133,
      audioPanFord: 14,
      audioPanFordInterval: 1,
      audioPanFordBars: 2,
      audioPanFordNotes: 4,
    },
    // The camera comes up from above to the side. Any faster, and the arms of
    // cream would flicker past on a phone.
    dissolve(14, 6, 40),
    ['whirlpool', 'dark water', 'cream', 'from above'],
  ),
  act(
    'One Wing, Folded',
    'Open highlands · Dusk on white water',
    'Every wave lies over the next one like a feather. If you see the other wing, step back.',
    'Ambient drift',
    {
      theme: 'Orchid',
      audioField: 14,
      audioRoar: 26,
      audioSpray: 22,
      audioDrops: 0,
      audioChoir: 38,
      audioVowel: 62,
      audioBrin: 72,
      audioBrinBows: 82,
      audioBrinFelt: 38,
      audioBrinGlass: 54,
      audioBrinSeed: 64,
    },
    dissolve(13, 4),
    ['dusk', 'feathers', 'white water', 'surges'],
  ),
  act(
    'Something Is Standing in the Cave',
    'Cavern · Five white legs',
    'Five white legs come down out of the dark. Whatever stands on them has not moved since you came in.',
    'Drones',
    {
      theme: 'Graphite',
      audioField: 6,
      audioRoar: 30,
      audioSpray: 14,
      audioDrops: 16,
      audioChoir: 20,
      audioVowel: 10,
      audioEuclid: 62,
      audioRing1Voice: 1,
      audioRing1Steps: 32,
      audioRing1Pulses: 1,
      audioRing1Pitch: -12,
      audioRing1Level: 92,
      audioRing2Pulses: 0,
      audioRing3Pulses: 0,
      audioRoom: 19,
      audioTail: 6,
      audioTempo: 60,
      tempo: 60,
    },
    // The middle leg stays, and the light comes on around it.
    {
      mode: 'Match', hold: 16, out: 1.9, in: 1.9, matchFrom: 1, matchTo: 1, matchX: 50, matchY: 36,
      matchZoom: 100, matchLimit: 40, matchPause: 45, matchBlend: 62,
    },
    ['cave', 'legs', 'black and white', 'columns'],
  ),
  act(
    'Nine Minutes of Sun',
    'Redwall canyon · Noon at the bottom',
    'The sun gets down here for nine minutes a day. The water has been standing in line since yesterday.',
    'Falls',
    {
      theme: 'Amber',
      audioField: 18,
      audioRoar: 30,
      audioSpray: 24,
      audioDrops: 12,
      audioSankyoku: 78,
      audioSankyokuCycle: 16,
      audioSankyokuKotoPulses: 0,
      audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 5,
      audioSankyokuFluteRests: 4,
      audioSankyokuFluteMix: 92,
      audioSankyokuSeed: 311,
      audioSankyokuRange: 8,
      audioSankyokuYuri: 58,
      audioMixSankyokuTapeB: -4,
      audioTempo: 66,
      tempo: 66,
    },
    // The sun is gone, and the water stays where it is and freezes.
    {
      mode: 'Match', hold: 16, out: 2.4, in: 2.4, matchFrom: 1, matchTo: 1, matchX: 50, matchY: 33,
      matchZoom: 100, matchLimit: 40, matchPause: 45, matchBlend: 62,
    },
    ['canyon', 'noon', 'red rock', 'sunbeam'],
  ),
  act(
    'Make a Wish',
    'Lake cliff · Ice, snow and one flame',
    'The falls froze overnight and burn surprisingly well. The wish is the same every year: spring.',
    'Ambient drift',
    {
      theme: 'Amber',
      audioField: 8,
      audioRoar: 3,
      audioSpray: 4,
      audioDrops: 26,
      audioEmbers: 16,
      audioFlame: 10,
      audioChoir: 22,
      audioBells: 46,
      audioGrains: 14,
      audioRoot: 131,
    },
    // Blown out.
    { mode: 'Fade', hold: 15, out: 0.45, in: 2.6 },
    ['lake cliff', 'ice', 'candlelight', 'snow'],
  ),
]

const move = (change: Partial<ShotMove>): ShotMove => ({
  target: 'View', strength: 0, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...change,
})
// What a scene does not use still has a color: blue. On its way from gold to that
// blue the water would turn green or violet. So in the tour a crayon, a lamp or an
// ink that is off already wears the color of the scene next door.
const wearing = (scene: keyof typeof bank13, keys: readonly (keyof Settings)[]) => {
  const worn: Partial<Settings> = bank13[scene]
  return Object.fromEntries(keys.map((key) => [key, worn[key]])) as Partial<Settings>
}
const crayon = (zone: Zone) =>
  [`zone${zone}CrayonHue`, `zone${zone}CrayonSaturation`, `zone${zone}CrayonLightness`] as const
const lamp = ['rimHue', 'rimColor'] as const
const inks = [
  'dyeAHue', 'dyeASaturation', 'dyeALightness', 'dyeBHue', 'dyeBSaturation', 'dyeBLightness',
  'dyeCHue', 'dyeCSaturation', 'dyeCLightness',
] as const

// A likeness needs a camera that stands still. Three of them are better found
// than shown, so there the camera travels, and it ends on the scene's own frame.
const stops: Readonly<Record<string, Pick<ReelCue, 'patch' | 'shot'>>> = {
  // From the gold in the pool, up the thread, to the moon it leaks from.
  'The Moon Has a Leak': {
    patch: { frameY: 0.6, framePitch: 15 },
    shot: move({ target: 'Lip', strength: 100, tilt: -36, start: 8, finish: 88 }),
  },
  'The River Practices Its Loops': { patch: wearing('The Leopard Is Asleep', lamp) },
  'The Leopard Is Asleep': { patch: wearing('The River Practices Its Loops', inks) },
  // Its strips would fold on the way into a sheet that flutters.
  'Please Do Not Pull the Thread': {
    patch: wearing('The Leopard Is Asleep', [...crayon('Sheet'), ...crayon('Stone'), ...lamp, 'fallShear', 'fallFlutter']),
  },
  // Down toward the pupil.
  'The Pool Opens One Eye': { shot: move({ push: 46, start: 6 }) },
  'Cream, No Sugar': { patch: wearing('Zebra, Very Close', crayon('Sky')) },
  'One Wing, Folded': { patch: wearing('Something Is Standing in the Cave', crayon('Sky')) },
  // First its feet in the water, then the dark it comes out of. No nearer than this:
  // on a phone one leg would fill the picture and flicker.
  'Something Is Standing in the Cave': {
    patch: { ...wearing('One Wing, Folded', crayon('Stone')), frameY: 2.4, framePitch: -16, frameRadius: 4.6 },
    shot: move({ target: 'Lip', strength: 53, push: -30, tilt: -13, start: 6, finish: 92 }),
  },
}

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit, ...stops[name] }))
