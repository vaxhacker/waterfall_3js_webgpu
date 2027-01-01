import type { SpaceProgram } from '@waterfallsim/studio/scene/room-network'
import { vintageRoom } from '@waterfallsim/studio/scene/vintage-room-design'
import { brand } from '@waterfallsim/studio/app/brand'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { areaReverb } from '@waterfallsim/studio/scene/environmental-design'

// Indices are stored in scene files. Keep the original gorge and measured
// responses in their original order, then append synthetic designs.
export interface Space {
  name: string
  file: string
  group: 'Original' | 'Measured' | 'Outdoors' | 'Plates' | '1980s digital' | 'Strange spaces' | 'Vintage networks'
  description: string
  program?: SpaceProgram
  model?:
    | 'forest'
    | 'cliffs'
    | 'cirque'
    | 'lake'
    | 'plate'
    | 'gate'
    | 'reverse'
    | 'bloom'
    | 'hall'
    | 'ice'
    | 'orbit'
    | 'stairs'
    | 'well'
    | 'cloud'
  seconds?: number
  /** Length of the original recording, when the file holds only its start. */
  recorded?: number
  damping?: number
  taps?: readonly number[]
}
function recorded(name: string, file: string, description: string): Space {
  return { group: 'Measured', name, file, description }
}
function synth(
  group: Space['group'],
  model: NonNullable<Space['model']>,
  name: string,
  description: string,
  seconds: number,
  damping: number,
  taps: readonly number[] = [],
): Space {
  return { group, name, model, file: '', description, seconds, damping, taps }
}
export const rooms: Space[] = [
  {
    group: 'Original',
    name: `${brand.name} gorge (synth)`,
    file: '',
    description: 'Four wall reflections over a soft two-second wash.',
  },
  recorded('Wheldrake Wood', 'audio/forest.wav', 'Outdoor reflections measured in a stand of grand firs.'),
  recorded('Central Hall, York', 'audio/hall.wav', 'Centre stalls in the University of York auditorium.'),
  // Seven of 20.28 seconds. The rest lay about 60 dB under the music, and
  // two such halls in one blend took more time than there was to play them.
  { ...recorded('R1 Reactor Hall', 'audio/reactor.wav', 'A large industrial hall with a very long, dark tail.'),
    recorded: 20.28 },
  recorded('First Baptist, Nashville', 'audio/church.wav', 'The view from the balcony, heard in stereo.'),
  synth(
    'Outdoors',
    'forest',
    'Pine clearing',
    'Soft clusters of short, scattered returns between trunks.',
    1.18,
    0.63,
    [16, 21, 39, 55, 74, 120],
  ),
  synth(
    'Outdoors',
    'cliffs',
    'Sea cliffs',
    'A hard rock face answers the water from one side, then the other.',
    2.1,
    0.24,
    [25, 112, 142, 265, 390],
  ),
  synth(
    'Outdoors',
    'cirque',
    'Alpine cirque',
    'Wide gaps separate echoes from a half-circle of peaks.',
    3.95,
    0.45,
    [93, 186, 318, 497, 729, 928],
  ),
  synth(
    'Outdoors',
    'lake',
    'Far shore',
    'A still lake with a distant, almost isolated slap from across the water.',
    2.55,
    0.36,
    [41, 434, 482, 864],
  ),
  synth(
    'Plates',
    'plate',
    'Bright steel plate',
    'Fast diffusion and a bright, dense tail in a two-tank plate model.',
    3.9,
    0.17,
  ),
  synth(
    'Plates',
    'plate',
    'Damped plate',
    'A shorter, darker plate with more absorption on every pass.',
    2.35,
    0.65,
  ),
  synth(
    '1980s digital',
    'gate',
    'Gated snare',
    'A dense burst with a sudden cutoff. Shorten the room for tighter drums.',
    0.47,
    0.28,
  ),
  synth(
    '1980s digital',
    'reverse',
    'Reverse gate',
    'Each hit swells towards an abrupt stop, like a backwards reverb tail.',
    0.92,
    0.4,
  ),
  synth(
    '1980s digital',
    'bloom',
    'Nonlinear bloom',
    'A stepped attack expands into a wide, rounded burst.',
    1.22,
    0.38,
  ),
  synth(
    '1980s digital',
    'hall',
    'Digital concert hall',
    'A glassy, diffuse hall with a slow onset. Try a little tail modulation.',
    4.2,
    0.22,
  ),
  synth(
    'Strange spaces',
    'ice',
    'Ice tunnel',
    'Bright chirps sweep down the walls and spread into a thin hush.',
    2.72,
    0.18,
  ),
  synth(
    'Strange spaces',
    'orbit',
    'Orbiting mirrors',
    'An expanding series of reflections trades sides across the pool.',
    3.8,
    0.2,
  ),
  synth(
    'Strange spaces',
    'stairs',
    'Endless stair',
    'Reflections grow closer and closer until they fuse into a metallic buzz.',
    2.65,
    0.42,
  ),
  synth(
    'Strange spaces',
    'well',
    'Gravity well',
    'Deep resonant drops return through a dark, narrow shaft.',
    4.3,
    0.81,
  ),
  synth(
    'Strange spaces',
    'cloud',
    'Cloud chamber',
    'Two soft late blooms rise behind a nearly silent foreground.',
    5.2,
    0.56,
  ),
  { group: 'Vintage networks', name: 'Wandering hall', program: 'wander', file: '', seconds: 4.8,
    description: 'Smooth random movement inside eight crossing paths. A longer bass decay under a soft treble wash.' },
  { group: 'Vintage networks', name: 'Silk plate', program: 'silk', file: '', seconds: 2.3,
    description: 'Dense diffusion with a fast onset and optional pitch sweeps. Bass falls away before the body.' },
  { group: 'Vintage networks', name: 'Glass chamber', program: 'chamber', file: '', seconds: .8,
    description: 'Short rotating reflections with a grainy input and limited bandwidth.' },
  { group: 'Vintage networks', name: 'Prism cloud', program: 'prism', file: '', seconds: 3.7,
    description: 'Wide, uneven reflection spacing and slow random drift for pads.' },
  { group: 'Vintage networks', name: 'Dusk room', program: 'dusk', file: '', seconds: 2.9,
    description: 'A dark narrow-band return with coarse input steps and a warmer bass tail.' },
  { group: 'Vintage networks', name: 'Steel room', program: 'steel', file: '', seconds: 1.6,
    description: 'Closely spaced, bright reflections and a dense, fast buildup.' },
]
export const irModes = ['Off', 'Second space', 'Live capture'] as const
export const irDials = defineDials({
  audioIRMode: [0, 'Evolving IR', 0, 2, 1, '',
    'Morph the selected room toward another impulse or a rolling capture of the audio entering this Reverb.'],
  audioIRTarget: [9, 'Second impulse', 0, 19, 1, '',
    'Choose a measured or synthesized impulse for the other end of the morph.'],
  audioIRMorph: [50, 'IR morph', 0, 100, .1, '%',
    'Blend from the selected space at zero to the second response at 100%. Map a slow LFO to move between them.'],
  audioIRPosition: [0, 'IR position', 0, 100, .1, '%',
    'Start deeper in the second impulse. At the end, keep a short window of the final reflections.'],
  audioIRGrain: [0, 'IR granulation', 0, 100, .1, '%',
    'Rearrange overlapping fragments of the second impulse. Raise this to use shorter, more scattered grains.'],
  audioIRHold: [0, 'Hold capture', 0, 1, 1, '',
    'Keep the most recent half second of input as the second impulse. Release to refresh it automatically. Audio stays in this instance.'],
  audioIRFreeze: [0, 'Spectral freeze', 0, 1, 1, '',
    'Sustain the current wet spectrum while the dry signal continues. Release to hear the changing room again.'],
})
export const reverbDefaults = {
  ...irDials.defaults,
  ...areaReverb.defaults,
  audioRoom: 0,
  audioPredelay: 18,
  audioDelayBeats: 0,
  audioStereoOffset: 0,
  audioEarly: 0,
  audioSize: 100,
  audioDiffusion: 0,
  audioTail: 0,
  audioWidth: 100,
  audioLowCut: 0,
  audioDamping: 5500,
  audioWander: 0,
  audioWanderRate: 0.31,
  ...vintageRoom.defaults,
}
export type ReverbSettings = typeof reverbDefaults
// A stored room must have no effect on pre-delay when either the scene
// or the auxiliary vintage tank completely replaces that room.
export function liveProgram(s: ReverbSettings) {
  if (s.audioArea >= 100 || (s.audioTankModel >= .5 && s.audioTankBlend >= 100)) return
  return rooms[Math.round(s.audioRoom)]?.program
}
// The two responses meet at a common bus. Move its routing by the
// network's power share, avoiding a step at the end of the tank dial.
export function networkShare(s: ReverbSettings) {
  if (!liveProgram(s)) return 0
  return s.audioTankModel >= .5 ? Math.cos(Math.PI * s.audioTankBlend / 200) ** 2 : 1
}
export function reverbDelay(s: ReverbSettings & { audioTempo: number }) {
  return (s.audioPredelay + (1 - networkShare(s)) * s.audioWander) / 1000 + (7.5 * s.audioDelayBeats) / s.audioTempo
}
export const reverbControls = {
  ...irDials.controls,
  ...areaReverb.controls,
  audioRoom: ['Impulse response', 0, rooms.length - 1, 1, ''],
  audioPredelay: ['Pre-delay', 0, 1000, 1, 'ms'],
  audioDelayBeats: ['Beat pre-delay', 0, 8, 1, '×'],
  audioStereoOffset: ['Stereo offset', -120, 120, 1, 'ms'],
  audioEarly: ['Early reflections', 0, 100, 1, '%'],
  audioSize: ['Room size', 30, 200, 1, '%'],
  audioDiffusion: ['Diffusion', 0, 100, 1, '%'],
  audioTail: ['Tail extension', 0, 60, 0.1, 's'],
  audioWidth: ['Reverb width', 0, 170, 1, '%'],
  audioLowCut: ['Reverb low cut', 0, 1800, 1, 'Hz'],
  audioDamping: ['Reverb cutoff', 400, 16000, 10, 'Hz'],
  audioWander: ['Tail modulation', 0, 12, 0.1, 'ms'],
  audioWanderRate: ['Modulation rate', 0.05, 2, 0.01, 'Hz'],
  ...vintageRoom.controls,
} as const
export const reverbAdvice: Record<keyof ReverbSettings, string> = {
  ...irDials.advice,
  ...areaReverb.advice,
  ...vintageRoom.advice,
  audioRoom:
    'Choose a recorded space, a synthesized impulse or a live vintage network. If a recording is missing, the simulated gorge plays.',
  audioPredelay: 'Wait up to one second before the reflections start. Adds to the beat pre-delay.',
  audioDelayBeats:
    'Add time before the first reflections. Eight ticks make one beat. Off leaves just the millisecond pre-delay.',
  audioStereoOffset: 'Delay the right reflections by this many milliseconds. Negative values delay the left.',
  audioEarly: 'Raise the near-wall echoes of an impulse, the six early taps of a network or the modeled scene reflections.',
  audioSize:
    'Scale network delays or stretch the impulse, including gates and early reflections. Large recordings have a memory limit.',
  audioDiffusion:
    'Blend sharp echoes into a smoother wash. Lower values keep individual echoes distinct.',
  audioTail:
    'Set the decay time. At zero, vintage networks use their own natural decay. Lower Reverb cutoff to make high notes fade faster.',
  audioWidth:
    'Spread the reflections left and right. Zero gives mono and 100% keeps the original stereo width.',
  audioLowCut: 'Remove bass from the reflections to leave room for the kick and deep water sounds.',
  audioDamping: 'Lower the cutoff to soften the reflections and absorb treble on successive repeats.',
  audioWander: 'Move the delay times inside a vintage network or the stereo pre-delay of an impulse.',
  audioWanderRate: 'Set the speed of the reverb modulation. Raise Tail modulation to hear it.',
}
function patch(audioRoom: number, changes: Partial<ReverbSettings>): ReverbSettings {
  return { ...reverbDefaults, audioRoom, ...changes }
}
// These apply to the wet rack only. Instruments, tempo and master level stay put.
export const reverbPresets = {
  'Open air': patch(5, {
    audioEarly: 32,
    audioLowCut: 110,
    audioPredelay: 8,
    audioDamping: 4400,
  }),
  'Lake echo': patch(8, {
    audioWidth: 127,
    audioStereoOffset: 23,
    audioPredelay: 39,
    audioSize: 116,
  }),
  'Studio plate': patch(9, {
    audioPredelay: 49,
    audioDamping: 9300,
    audioLowCut: 170,
    audioWidth: 119,
  }),
  'Velvet plate': patch(10, {
    audioPredelay: 79,
    audioWander: 1.3,
    audioLowCut: 92,
    audioTail: 2.8,
  }),
  '’80s kit': patch(11, {
    audioDelayBeats: 1,
    audioPredelay: 0,
    audioDamping: 9600,
    audioLowCut: 160,
    audioSize: 84,
  }),
  'Reverse hit': patch(12, {
    audioPredelay: 0,
    audioDamping: 7300,
    audioStereoOffset: -17,
    audioWidth: 138,
  }),
  'Stepped bloom': patch(13, {
    audioPredelay: 25,
    audioDamping: 8200,
    audioLowCut: 120,
    audioSize: 94,
    audioWidth: 125,
  }),
  'Neon hall': patch(14, {
    audioDelayBeats: 3,
    audioLowCut: 250,
    audioWander: 4.2,
    audioWanderRate: 0.24,
    audioDiffusion: 71,
    audioTail: 4.2,
  }),
  'Zero gravity': patch(19, {
    audioDelayBeats: 4,
    audioWidth: 146,
    audioDiffusion: 78,
    audioLowCut: 125,
    audioWander: 6,
    audioWanderRate: 0.13,
    audioTail: 7.1,
  }),
  'Endless observatory': patch(19, {
    audioPredelay: 186,
    audioStereoOffset: 37,
    audioEarly: 23,
    audioWidth: 147,
    audioDiffusion: 89,
    audioSize: 165,
    audioLowCut: 135,
    audioDamping: 4270,
    audioWander: 7.3,
    audioWanderRate: 0.12,
    audioTail: 60,
  }),
  'Ice cathedral': patch(15, {
    audioPredelay: 94,
    audioStereoOffset: -19,
    audioEarly: 41,
    audioWidth: 134,
    audioDiffusion: 93,
    audioSize: 178,
    audioLowCut: 210,
    audioDamping: 9700,
    audioWander: 3.4,
    audioWanderRate: 0.19,
    audioTail: 36.8,
  }),
  'Hall at dusk': patch(14, {
    audioTankModel: 1, audioTankDecay: 5.8, audioTankDark: 52, audioTankMotion: 61,
    audioPredelay: 34, audioWidth: 119, audioDamping: 10800, audioLowCut: 83,
  }),
  'Steel mist': patch(9, {
    audioTankModel: 2, audioTankDecay: 3.2, audioTankDark: 28, audioTankMotion: 17,
    audioTankValve: 2, audioTankGrid: 12, audioPredelay: 23, audioWidth: 111, audioDamping: 13200,
  }),
  'Spring runoff': patch(10, {
    audioTankModel: 3, audioTankDecay: 2.1, audioTankDark: 16, audioTankMotion: 48,
    audioTankValve: 1, audioTankGrid: 18, audioPredelay: 4, audioDamping: 9600, audioLowCut: 124,
  }),
  'Flash flood': patch(11, {
    audioTankModel: 4, audioTankDecay: 1.2, audioTankDark: 35, audioTankMotion: 28,
    audioPredelay: 16, audioDamping: 10000, audioLowCut: 91,
  }),
  'Wandering hall': patch(20, { audioPredelay: 36, audioSize: 115, audioTail: 4.8, audioEarly: 18,
    audioDiffusion: 78, audioWander: 3.7, audioWanderRate: .29, audioDamping: 7600, audioLowCut: 160, audioWidth: 128 }),
  'Silk plate': patch(21, { audioPredelay: 18, audioSize: 84, audioTail: 2.3, audioEarly: 24,
    audioDiffusion: 87, audioWander: 0, audioWanderRate: .47, audioDamping: 9800, audioLowCut: 210, audioWidth: 114 }),
  'Glass chamber': patch(22, { audioPredelay: 9, audioSize: 71, audioTail: .8, audioEarly: 37,
    audioDiffusion: 62, audioWander: .6, audioWanderRate: .77, audioDamping: 5700, audioLowCut: 230 }),
  'Prism cloud': patch(23, { audioPredelay: 23, audioSize: 122, audioTail: 3.7, audioEarly: 12,
    audioDiffusion: 75, audioWander: 5.3, audioWanderRate: .2, audioDamping: 7200, audioLowCut: 190, audioWidth: 134 }),
  'Dusk room': patch(24, { audioPredelay: 12, audioSize: 92, audioTail: 2.9, audioEarly: 22,
    audioDiffusion: 51, audioWander: 1.6, audioWanderRate: .35, audioDamping: 3900, audioLowCut: 120 }),
  'Steel room': patch(25, { audioPredelay: 15, audioSize: 94, audioTail: 1.6, audioEarly: 27,
    audioDiffusion: 94, audioWander: 1.3, audioWanderRate: .63, audioDamping: 11400, audioLowCut: 180, audioWidth: 107 }),
  // A short, still chamber. Bring the first wall reflections forward
  // without shortening the one-second decay behind them.
  'Tiled landing': patch(22, { audioPredelay: 7, audioSize: 74, audioTail: 1, audioEarly: 84,
    audioDiffusion: 32, audioWander: 0, audioDamping: 10800, audioLowCut: 110 }),
}
