import { defineDials } from './dials'

/** Original figures. A note is its semitone above the root, the share of the
 * phrase it keeps to itself, how hard it is played and how long it rings.
 * A phrase with more notes than the figure starts it again. */
export const figures = [
  { name: 'Low answer', notes: [[0, 18], [0, 46, 0.6, 0.5]] },
  { name: 'One note', notes: [[0, 1]] },
  { name: 'Small note', notes: [[0, 1, 0.6, 0.5]] },
  { name: 'Answer twice', notes: [[0, 18], [0, 78, 0.6, 0.5], [0, 96, 0.5, 0.5]] },
  { name: 'Step down', notes: [[0, 34], [-3, 40], [0, 54, 0.6, 0.5]] },
  { name: 'Fourth above', notes: [[0, 26], [5, 38, 0.6, 0.5], [0, 64]] },
  // In twelve bars each share is a count of sixteenths. The longest gap is
  // 35 of them, or 5.5 seconds at 96 BPM.
  { name: 'Ones and twos', notes: [
    [0, 17, 0.9, 1], [-5, 34, 0.6, 1.1], [0, 16, 0.8, 1], [-2, 12, 0.5, 0.8],
    [-5, 35, 0.65, 1.3], [0, 17, 0.85, 1], [-5, 33, 0.55, 1.2], [-7, 28, 0.75, 1.6],
  ] },
] as const satisfies readonly {
  name: string; notes: readonly (readonly [semitone: number, weight: number, velocity?: number, length?: number])[]
}[]

export const tails = ['Space', 'Spring'] as const

export const panFord = defineDials({
  audioPanFord: [
    0, 'PAN•FORD level', 0, 100, 1, '%',
    'Bring the bass into the mix. It writes its own phrases during playback. At zero its last echo still rings out.',
  ],
  audioPanFordRoot: [
    2, 'PAN•FORD root', -12, 12, 1, 'st',
    'Move the notes by semitones from the shared Root pitch. A sounding note moves with it. The hum stays on the shared pitch.',
  ],
  audioPanFordInterval: [
    6, 'PAN•FORD figure', 0, figures.length - 1, 1, '',
    'Choose which notes answer each other. Every repeat plays the same figure.',
  ],
  audioPanFordBars: [
    12, 'PAN•FORD phrase length', 1, 32, 1, 'bars',
    'Set how many bars pass before the phrase begins again at Audio tempo. Long phrases leave room between the notes.',
  ],
  audioPanFordNotes: [
    8, 'PAN•FORD pace', 0, 8, 1, 'notes',
    'Set how many notes share one phrase. Zero stops the player, and the hand key or a mapped strike can still play.',
  ],
  audioPanFordEntry: [
    0, 'PAN•FORD entry', 0, 95, 1, '%',
    'Wait this far into the phrase before the first note. Switching the instrument on always plays that note at once.',
  ],
  audioPanFordRest: [
    0, 'PAN•FORD silence', 0, 95, 1, '%',
    'Keep this share of the time after the first note free of new ones.',
  ],
  audioPanFordLate: [
    16, 'PAN•FORD behind the beat', 0, 80, 1, 'ms',
    'Play each note this long after the beat.',
  ],
  audioPanFordLength: [
    100, 'PAN•FORD note length', 5, 200, 1, '%',
    'Let each note fade sooner or later. At 100% a note is down by half after a second and a half.',
  ],
  audioPanFordTouch: [
    50, 'PAN•FORD touch', 0, 100, 1, '%',
    'Make the start of a note softer or harder. The body of the note stays as it is.',
  ],
  audioPanFordDepth: [
    50, 'PAN•FORD depth', 0, 100, 1, '%',
    'Turn the fundamental of each note down or up. Small speakers may only play the harmonics above it.',
  ],
  audioPanFordHarmonics: [
    50, 'PAN•FORD harmonics', 0, 100, 1, '%',
    'Set the level of the second and third harmonic. Zero leaves a pure sine. Raise them for small speakers.',
  ],
  audioPanFordHum: [
    10, 'PAN•FORD hum', 0, 100, 1, '%',
    'Hold a quiet chord of sines beneath the phrase. Its root, fifth and octave swell and sink on their own. Zero keeps the silences empty.',
  ],
  audioPanFordDrift: [
    20, 'PAN•FORD drift', 0, 100, 1, '%',
    'Let each repeat wander a little in time and strength. The first pass is played as written.',
  ],
  audioPanFordPulse: [
    28, 'PAN•FORD pulse', 0, 100, 1, '%',
    'Move the level of each note up and down. Zero holds it steady.',
  ],
  audioPanFordRate: [
    3.6, 'PAN•FORD rate', 0.05, 12, 0.05, 'Hz',
    'Set the speed of Pulse. Three or four cycles a second make a tremolo. A tenth of a cycle breathes.',
  ],
  audioPanFordEcho: [
    100, 'PAN•FORD echoes', 0, 100, 1, '%',
    'Choose how many notes go into the tail. A quarter sends every fourth note and leaves the others dry. At 100% the hum goes in too.',
  ],
  audioPanFordSpace: [
    180, 'PAN•FORD space', 0, 200, 1, '%',
    'Set the level of the tail beside the dry sound. It keeps ringing through a scene change. Zero removes it.',
  ],
  audioPanFordTail: [
    0, 'PAN•FORD tail character', 0, tails.length - 1, 1, '',
    'Space blooms into a wide hall. Spring sends the note round and round as soft repeats that smear and darken.',
  ],
  audioPanFordTailDecay: [
    9, 'PAN•FORD tail decay', 0.5, 30, 0.1, 's',
    'Set the time for the tail to fall by 60 dB. In Spring this also sets the feedback, which always stays below unity.',
  ],
  audioPanFordDamp: [
    60, 'PAN•FORD damping', 0, 100, 1, '%',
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
  program('Slow ford', 'Soft round notes in ones and twos over a very faint hum. No two gaps are the same. A good place to start.', 'Motifs', {}),
  program('Long wait', 'A low note and its answer, much later the small note by itself, then half a minute of nothing.', 'Motifs', {
    audioPanFordInterval: 3, audioPanFordBars: 32, audioPanFordNotes: 3, audioPanFordRest: 50, audioPanFordHum: 0,
  }),
  program('Step down', 'Two full notes, the second three semitones lower. A small one closes the phrase and half a minute stays empty.', 'Motifs', {
    audioPanFordInterval: 4, audioPanFordBars: 24, audioPanFordNotes: 3, audioPanFordRest: 50, audioPanFordHum: 0,
  }),
  program('Standing water', 'A restrained drone. One note leans against the hum in twenty-four bars.', 'Drones', {
    audioPanFordInterval: 1, audioPanFordBars: 24, audioPanFordNotes: 1,
    audioPanFordHum: 45, audioPanFordPulse: 14, audioPanFordRate: 0.1, audioPanFordEcho: 0,
  }),
  program('Far bank', 'One note in twenty-four bars with a long dark hall behind it that carries into the next scene.', 'Tails', {
    audioPanFordInterval: 1, audioPanFordBars: 24, audioPanFordNotes: 1, audioPanFordHum: 0,
    audioPanFordTailDecay: 16,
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
