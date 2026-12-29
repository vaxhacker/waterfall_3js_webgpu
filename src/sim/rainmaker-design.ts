import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const rainmaker = defineDials({
  audioRainmaker: [
    0, 'Rainmaker level', 0, 100, 1, '%',
    'Raise the rainstick on its own mixer strip while audio is playing. Scene rain stays independent.',
  ],
  audioRainmakerTilt: [
    0, 'Rainstick tilt', -12, 12, 0.5, '°',
    'Lower the left end with a negative angle or the right end with a positive angle. Full tilt holds the stick still. Center it to let Rock take over.',
  ],
  audioRainmakerRock: [
    72, 'Rainstick rock', 0, 100, 1, '%',
    'Swing gently around Tilt. The sweep narrows near either end. At zero, tilt by hand and let the beads settle.',
  ],
  audioRainmakerCycle: [
    8, 'Rock cycle', 4, 24, 1, 'beats',
    'Set the beats per full return at Audio tempo. Raise Rock and center Tilt to hear both directions.',
  ],
  audioRainmakerBeads: [
    84, 'Rainstick beads', 8, 128, 1, '',
    'Load more beads for a dense shower or use a few to hear individual pin strikes.',
  ],
  audioRainmakerFlow: [
    58, 'Bead flow', 0, 100, 1, '%',
    'Loosen the bed of pins to let the beads run faster and hit harder. Turn down for a drawn-out trickle.',
  ],
  audioRainmakerRattle: [
    52, 'Bead rattle', 0, 100, 1, '%',
    'Change each contact from a soft seed brushing wood to a bright, hard tap with a second bounce.',
  ],
  audioRainmakerBody: [
    38, 'Rainstick body', 0, 100, 1, '%',
    'Let the hollow tube ring longer and louder with each strike. Its low note follows Root pitch.',
  ],
  audioRainmakerWidth: [
    76, 'Rainstick width', 0, 100, 1, '%',
    'Pan each contact to its position along the tube. Zero centers every bead.',
  ],
})
export type Rainstick = typeof rainmaker.defaults

// Full, editable timbres. A preset never brings a silent strip into the mix.
const { audioRainmaker: _level, ...initial } = rainmaker.defaults
export const rainmakerPresets = [
  { name: 'Fern canopy', description: 'A slow, even shower every eight beats.', patch: initial },
  { name: 'River stones', description: 'Few beads, deep hollow knocks.', patch: {
    ...initial, audioRainmakerRock: 86, audioRainmakerCycle: 6, audioRainmakerBeads: 21,
    audioRainmakerFlow: 76, audioRainmakerRattle: 16, audioRainmakerBody: 86, audioRainmakerWidth: 52,
  } },
  { name: 'Monsoon', description: 'A full tube in a brisk four-beat swing.', patch: {
    ...initial, audioRainmakerRock: 96, audioRainmakerCycle: 4, audioRainmakerBeads: 128,
    audioRainmakerFlow: 83, audioRainmakerRattle: 49, audioRainmakerBody: 36, audioRainmakerWidth: 90,
  } },
  { name: 'Tree mist', description: 'Small, soft contacts in a long arc.', patch: {
    ...initial, audioRainmakerRock: 52, audioRainmakerCycle: 16, audioRainmakerBeads: 104,
    audioRainmakerFlow: 36, audioRainmakerRattle: 26, audioRainmakerBody: 14, audioRainmakerWidth: 84,
  } },
  { name: 'Glass seeds', description: 'Bright, widely spaced pin strikes.', patch: {
    ...initial, audioRainmakerRock: 65, audioRainmakerCycle: 12, audioRainmakerBeads: 28,
    audioRainmakerFlow: 55, audioRainmakerRattle: 77, audioRainmakerBody: 31, audioRainmakerWidth: 100,
  } },
  { name: 'Hand pour', description: 'Rock off. Tilt the stick to play.', patch: {
    ...initial, audioRainmakerRock: 0, audioRainmakerBeads: 64, audioRainmakerBody: 61,
  } },
] satisfies { name: string; description: string; patch: Omit<Rainstick, 'audioRainmaker'> }[]
