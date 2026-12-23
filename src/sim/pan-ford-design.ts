import { defineDials } from './dials'
import type { Stroke } from './pan-ford-takes'

// Original figures, in semitones above the root. A weight is the share of the
// phrase a note keeps to itself. A phrase with more notes than the figure
// starts it again. A stopped note is a small one, cut short by the hand.
export const figures = [
  // In twelve bars with an entry of 50% the note falls on the first beat of
  // bar 7 and its answer 27 sixteenths later: 15 and 19.2 seconds at 96 BPM.
  { name: 'Low answer', notes: [[0, 18], [0, 46, 'stopped']] },
  { name: 'One note', notes: [[0, 1]] },
  { name: 'Small note', notes: [[0, 1, 'stopped']] },
  { name: 'Answer twice', notes: [[0, 18], [0, 78, 'stopped'], [0, 96, 'stopped', 0.8]] },
  { name: 'Step down', notes: [[0, 34], [-3, 40], [0, 54, 'stopped']] },
  { name: 'Fourth above', notes: [[0, 26], [5, 38, 'stopped'], [0, 64]] },
] as const satisfies readonly {
  name: string; notes: readonly (readonly [semitone: number, weight: number, stroke?: Stroke, velocity?: number])[]
}[]

export const tails = ['Space', 'Spring'] as const

export const panFord = defineDials({
  audioPanFord: [
    0, 'PAN•FORD level', 0, 100, 1, '%',
    'Bring the bass into the mix. It writes its own phrases during playback. At zero its last echo still rings out.',
  ],
  audioPanFordRoot: [
    5, 'PAN•FORD root', 0, 11, 1, 'st',
    'Set the note of the phrase and the hum, counted up from the shared Root pitch. Every note stays on the lowest strings, between B at 31 Hz and B flat at 58 Hz.',
  ],
  audioPanFordInterval: [
    0, 'PAN•FORD figure', 0, figures.length - 1, 1, '',
    'Choose which notes answer each other. Every repeat plays the same figure with other plucks of the string.',
  ],
  audioPanFordBars: [
    12, 'PAN•FORD phrase length', 1, 32, 1, 'bars',
    'Set how many bars pass before the phrase begins again at Audio tempo. Long phrases leave room between the notes.',
  ],
  audioPanFordNotes: [
    2, 'PAN•FORD pace', 0, 8, 1, 'notes',
    'Set how many notes share one phrase. Zero stops the player, and Note or a mapped strike can still play.',
  ],
  audioPanFordEntry: [
    50, 'PAN•FORD entry', 0, 95, 1, '%',
    'Wait this far into the phrase before the first note. At half of twelve bars it lands on bar 7.',
  ],
  audioPanFordRest: [
    0, 'PAN•FORD silence', 0, 95, 1, '%',
    'Keep this share of the time after the first note free of new ones.',
  ],
  audioPanFordLate: [
    16, 'PAN•FORD behind the beat', 0, 80, 1, 'ms',
    'Play a full note this long after the beat. A stopped one leans back less than half as far.',
  ],
  audioPanFordLength: [
    100, 'PAN•FORD note length', 5, 100, 1, '%',
    'Stop the string sooner. At 100% a full note rings for two seconds, as recorded.',
  ],
  audioPanFordTouch: [
    50, 'PAN•FORD touch', 0, 100, 1, '%',
    'Make the finger on the string softer or harder. 50% is the recording. The body of the note stays as it is.',
  ],
  audioPanFordDepth: [
    50, 'PAN•FORD depth', 0, 100, 1, '%',
    'Take away or add weight below 60 Hz. 50% is the recording. Small speakers may only show it in the harmonics above.',
  ],
  audioPanFordHarmonics: [
    50, 'PAN•FORD harmonics', 0, 100, 1, '%',
    'Turn the string itself down or up, above the fundamental. 50% is the recording.',
  ],
  audioPanFordHum: [
    0, 'PAN•FORD hum', 0, 100, 1, '%',
    'Hold a quiet drone beneath the phrase. Its root, fifth and octave swell and sink on their own. Zero keeps the silences empty.',
  ],
  audioPanFordDrift: [
    20, 'PAN•FORD drift', 0, 100, 1, '%',
    'Let each repeat wander a little in time and strength. The first pass is played as written.',
  ],
  audioPanFordPulse: [
    0, 'PAN•FORD pulse', 0, 100, 1, '%',
    'Move the level of the notes and the hum up and down. Zero holds them steady.',
  ],
  audioPanFordRate: [
    0.3, 'PAN•FORD rate', 0.05, 12, 0.05, 'Hz',
    'Set the speed of Pulse. Three or four cycles a second make a tremolo. A tenth of a cycle breathes.',
  ],
  audioPanFordEcho: [
    25, 'PAN•FORD echoes', 0, 100, 1, '%',
    'Choose how many notes escape into the tail. A quarter sends every fourth note. The others stay dry.',
  ],
  audioPanFordSpace: [
    22, 'PAN•FORD space', 0, 200, 1, '%',
    'Set the level of the tail beside the dry sound. It keeps ringing through a scene change. Zero removes it.',
  ],
  audioPanFordTail: [
    1, 'PAN•FORD tail character', 0, tails.length - 1, 1, '',
    'Space blooms into a wide hall. Spring sends the note round and round as soft repeats that smear and darken.',
  ],
  audioPanFordTailDecay: [
    7, 'PAN•FORD tail decay', 0.5, 30, 0.1, 's',
    'Set the time for the tail to fall by 60 dB. In Spring this also sets the feedback, which always stays below unity.',
  ],
  audioPanFordDamp: [
    72, 'PAN•FORD damping', 0, 100, 1, '%',
    'Darken the tail as it decays. Higher values lose the harmonics first and leave the fundamental.',
  ],
  audioPanFordSync: [
    1, 'PAN•FORD synced return', 0, 1, 1, '',
    'Tie the Spring return to Audio tempo with Return beats. Switch off to set Return time in seconds.',
  ],
  audioPanFordBeats: [
    1.5, 'PAN•FORD return beats', 0.25, 16, 0.25, 'beats',
    'Set the time between Spring repeats while Synced return is on. Four beats are one bar. The longest return is eight seconds.',
  ],
  audioPanFordTime: [
    0.75, 'PAN•FORD return time', 0.08, 4, 0.01, 's',
    'Set the time between Spring repeats while Synced return is off. Short times ring like a coil.',
  ],
})

export type PanFordDesign = typeof panFord.defaults
export type PanFordKey = keyof PanFordDesign

const { audioPanFord: _level, ...first } = panFord.defaults
type Patch = Partial<typeof first>
function program(name: string, description: string, group: string, patch: Patch) {
  return { name, description, group, patch: { ...first, ...patch } }
}

export const panFordPresets = [
  program('Slow ford', 'Six bars of nothing, one deep note a little late, then a small stopped answer. A good place to start.', 'Motifs', {}),
  program('Long wait', 'Sixteen bars of silence, a low note and its answer, and much later the small note by itself.', 'Motifs', {
    audioPanFordInterval: 3, audioPanFordBars: 32, audioPanFordNotes: 3,
  }),
  program('Step down', 'Two full notes in twenty-four bars, the second three semitones lower. A stopped one closes the phrase.', 'Motifs', {
    audioPanFordInterval: 4, audioPanFordBars: 24, audioPanFordNotes: 3, audioPanFordEntry: 25, audioPanFordRest: 33,
  }),
  program('Standing water', 'A restrained drone. One note leans against the hum in twenty-four bars.', 'Drones', {
    audioPanFordInterval: 1, audioPanFordBars: 24, audioPanFordNotes: 1, audioPanFordEntry: 50,
    audioPanFordHum: 45, audioPanFordPulse: 14, audioPanFordRate: 0.1, audioPanFordEcho: 0,
  }),
  program('Far bank', 'One note in twenty-four bars, always with a long dark hall behind it that carries into the next scene.', 'Tails', {
    audioPanFordInterval: 1, audioPanFordBars: 24, audioPanFordNotes: 1, audioPanFordEntry: 25,
    audioPanFordEcho: 100, audioPanFordSpace: 60, audioPanFordTail: 0, audioPanFordTailDecay: 16, audioPanFordDamp: 60,
  }),
]

/** Seconds between Spring repeats. A delay line has to have an end. */
export const longestReturn = 8
export function returnSeconds(
  s: Pick<PanFordDesign, 'audioPanFordSync' | 'audioPanFordBeats' | 'audioPanFordTime'>, tempo: number,
) {
  const seconds = s.audioPanFordSync >= 0.5 ? s.audioPanFordBeats * 60 / tempo : s.audioPanFordTime
  return Math.min(longestReturn, Math.max(0.08, seconds))
}
