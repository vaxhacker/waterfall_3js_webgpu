import { defineDials } from '@waterfallsim/sdk/parameters/dials'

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

export const tails = ['Room', 'Spring'] as const

export const panFord = defineDials({
  audioPanFord: [
    0, 'PAN•FORD volume', 0, 100, 1, '%',
    'Turn the bass up or down. At zero it stops, and its last echo rings out.',
  ],
  audioPanFordRoot: [
    2, 'PAN•FORD pitch', -12, 12, 1, 'st',
    'Move every note up or down. A sounding note bends. During a gap the new pitch waits for the next note.',
  ],
  audioPanFordInterval: [
    6, 'PAN•FORD pattern', 0, figures.length - 1, 1, '',
    'Choose the tune: which notes follow each other in the loop.',
  ],
  audioPanFordBars: [
    12, 'PAN•FORD length of loop', 1, 32, 1, 'bars',
    'Set how many bars pass before the pattern starts again. Longer loops leave longer gaps.',
  ],
  audioPanFordNotes: [
    8, 'PAN•FORD notes per loop', 0, 8, 1, 'notes',
    'Set how many notes you hear in each loop. At zero it plays none by itself.',
  ],
  audioPanFordEntry: [
    0, 'PAN•FORD first note', 0, 95, 1, '%',
    'Set how far into the loop the first note comes. Zero plays it right at the start.',
  ],
  audioPanFordRest: [
    0, 'PAN•FORD silence at end', 0, 95, 1, '%',
    'Keep the end of the loop empty. The notes move closer together to make room.',
  ],
  audioPanFordLate: [
    16, 'PAN•FORD behind the beat', 0, 80, 1, 'ms',
    'Play every note a little after the beat, for a lazier feel.',
  ],
  audioPanFordLength: [
    100, 'PAN•FORD note length', 5, 200, 1, '%',
    'Let each note ring for a shorter or longer time.',
  ],
  audioPanFordTouch: [
    50, 'PAN•FORD attack', 0, 100, 1, '%',
    'Make each note start softly or with a firm push.',
  ],
  audioPanFordDepth: [
    50, 'PAN•FORD depth', 0, 100, 1, '%',
    'Turn the deepest part of each note up or down.',
  ],
  audioPanFordHarmonics: [
    50, 'PAN•FORD overtones', 0, 100, 1, '%',
    'Add brighter tones above each note, so small speakers can play it. Zero is a pure, round tone.',
  ],
  audioPanFordHum: [
    10, 'PAN•FORD background hum', 0, 100, 1, '%',
    'Turn up a quiet, steady hum under the notes. At zero the gaps are silent.',
  ],
  audioPanFordDrift: [
    20, 'PAN•FORD drift', 0, 100, 1, '%',
    'Let each loop vary a little in timing and strength. At zero every loop is the same.',
  ],
  audioPanFordPulse: [
    28, 'PAN•FORD pulse', 0, 100, 1, '%',
    'Make each note throb louder and softer. Zero holds it steady.',
  ],
  audioPanFordRate: [
    3.6, 'PAN•FORD pulse speed', 0.05, 12, 0.05, 'Hz',
    'Make the throb slower or faster.',
  ],
  audioPanFordEcho: [
    100, 'PAN•FORD notes with echo', 0, 100, 1, '%',
    'Choose how many notes get an echo. At 25% every fourth one does. At 100% they all do, and the hum too.',
  ],
  audioPanFordSpace: [
    180, 'PAN•FORD echo amount', 0, 200, 1, '%',
    'Make the echo quieter or louder beside the notes. Zero removes it.',
  ],
  audioPanFordTail: [
    0, 'PAN•FORD echo type', 0, tails.length - 1, 1, '',
    'Room is one smooth, wide echo. Spring repeats each note again and again.',
  ],
  audioPanFordTailDecay: [
    9, 'PAN•FORD echo fade time', 0.5, 30, 0.1, 's',
    'Set how long the echo takes to die away.',
  ],
  audioPanFordDamp: [
    60, 'PAN•FORD echo darkness', 0, 100, 1, '%',
    'Make the echo duller as it fades. Lower values keep it bright.',
  ],
  audioPanFordSync: [
    1, 'PAN•FORD echo repeat timing', 0, 1, 1, '',
    'Choose whether Spring repeats follow the tempo in beats or a time in seconds.',
  ],
  audioPanFordBeats: [
    1.5, 'PAN•FORD echo repeat in beats', 0.25, 16, 0.25, 'beats',
    'Set the beats between Spring repeats. Four beats are one bar, and a repeat never waits over eight seconds.',
  ],
  audioPanFordTime: [
    0.75, 'PAN•FORD echo repeat in seconds', 0.08, 4, 0.01, 's',
    'Set the seconds between Spring repeats.',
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
  program('Far bank', 'One note in twenty-four bars with a long dark hall behind it.', 'Tails', {
    audioPanFordInterval: 1, audioPanFordBars: 24, audioPanFordNotes: 1, audioPanFordHum: 0,
    audioPanFordTailDecay: 16,
  }),
]

/** Seconds between Spring repeats. A delay line has to have an end. */
export const longestReturn = 8
export function returnSeconds(
  s: Pick<PanFordDesign, 'audioPanFordSync' | 'audioPanFordBeats' | 'audioPanFordTime'>, tempo: number,
) {
  // The shortest sync setting is a quarter of a beat, or 15 / tempo seconds. It
  // reaches the 80 ms floor at 187.5 BPM, so 188 through 200 BPM all give the same
  // spacing there.
  const seconds = s.audioPanFordSync >= 0.5 ? s.audioPanFordBeats * 60 / tempo : s.audioPanFordTime
  return Math.min(longestReturn, Math.max(0.08, seconds))
}
