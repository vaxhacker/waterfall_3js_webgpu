import { defineDials } from './dials'

// Original figures, in semitones above the root. A weight is the share of
// the phrase a note keeps to itself, so each figure has its own gait. A
// phrase with more notes than the figure starts it again. The third number is
// how hard a note is played, the fourth how long it rings beside its fellows.
export const figures = [
  // At 22 bars and an entry of 7% each weight is a count of sixteenths. Notes
  // come in twos and threes and then alone, and no two gaps are the same.
  { name: 'Ones and twos', notes: [
    [0, 17, 0.9, 1], [-5, 67, 0.6, 1.1], [0, 16, 0.8, 1], [-2, 12, 0.5, 0.8],
    [-5, 74, 0.65, 1.3], [0, 17, 0.85, 1], [-5, 66, 0.55, 1.2], [-7, 58, 0.75, 1.6],
  ] },
  { name: 'Pedal', notes: [[0, 1]] },
  { name: 'Octave', notes: [[0, 3], [12, 1], [0, 2], [12, 2]] },
  { name: 'Fifth', notes: [[0, 4], [7, 2], [0, 1], [7, 3]] },
  { name: 'Fourth below', notes: [[0, 4], [-5, 2], [0, 1], [-5, 3]] },
  { name: 'Minor third', notes: [[0, 3], [3, 2], [0, 2], [-2, 3]] },
  { name: 'Second', notes: [[0, 5], [2, 3], [0, 2], [-3, 4]] },
  { name: 'Minor sixth', notes: [[0, 4], [8, 3], [7, 3], [3, 2]] },
  { name: 'Suspended', notes: [[0, 3], [5, 3], [7, 2], [5, 4]] },
  { name: 'Descent', notes: [[7, 3], [5, 2], [3, 3], [0, 6]] },
  { name: 'Undertow', notes: [[0, 6], [-2, 1], [-5, 3], [3, 2], [0, 4]] },
] as const satisfies readonly { name: string; notes: readonly (readonly [semitone: number, weight: number, velocity?: number, length?: number])[] }[]

export const tails = ['Space', 'Spring'] as const

export const panFord = defineDials({
  audioPanFord: [
    0, 'PAN•FORD level', 0, 100, 1, '%',
    'Bring the bass generator into the mix. It writes its own phrases during playback. At zero its last notes still ring out in the tail.',
  ],
  audioPanFordRoot: [
    0, 'PAN•FORD root', -12, 12, 1, 'st',
    'Move the whole figure and the hum by semitones. The shared Root pitch sets the starting note, folded into the octave above 73 Hz.',
  ],
  audioPanFordInterval: [
    0, 'PAN•FORD interval figure', 0, figures.length - 1, 1, '',
    'Choose the steps the phrase walks through. Every repeat plays the same figure, so the loop stays recognizable.',
  ],
  audioPanFordBars: [
    22, 'PAN•FORD phrase length', 1, 32, 1, 'bars',
    'Set how many bars pass before the phrase begins again at Audio tempo. Long phrases leave room between the notes.',
  ],
  audioPanFordNotes: [
    8, 'PAN•FORD pace', 0, 12, 1, 'notes',
    'Set how many notes share one phrase. One plays a lone boom. Zero stops the generator, and Boom or a mapped strike can still play.',
  ],
  audioPanFordEntry: [
    7, 'PAN•FORD entry', 0, 95, 1, '%',
    'Wait this far into the phrase before the first note. A late entry with one note places a boom near the end.',
  ],
  audioPanFordRest: [
    0, 'PAN•FORD silence', 0, 95, 1, '%',
    'Keep this share of the time after Entry free of new notes. Hold and Decay decide how far the last note reaches into it.',
  ],
  audioPanFordHold: [
    0, 'PAN•FORD hold', 0, 120, 1, '%',
    'Sustain each note for this share of the time until the next one. Above 100% neighbours overlap. Zero lets it fade as soon as it has sounded.',
  ],
  audioPanFordAttack: [
    0.065, 'PAN•FORD attack', 0.005, 4, 0.005, 's',
    'Set the time a note takes to swell. Under a tenth of a second a struck note also drops into its pitch, like a skin.',
  ],
  audioPanFordDecay: [
    7.8, 'PAN•FORD decay', 0.1, 12, 0.05, 's',
    'Set how long the source fades after Hold. This is separate from the tail, so a short boom can excite a long reverb.',
  ],
  audioPanFordRound: [
    100, 'PAN•FORD round', 0, 100, 1, '%',
    'Move from a struck, reedy bass to a soft round one. The round note is two slightly detuned tones that swell as they drift apart, and its hum is a slow chord.',
  ],
  audioPanFordDepth: [
    60, 'PAN•FORD depth', 0, 100, 1, '%',
    'Raise the pure low fundamental under the figure. Small speakers may only show it in the harmonics above. A round note takes the change when it starts.',
  ],
  audioPanFordHarmonics: [
    40, 'PAN•FORD harmonics', 0, 100, 1, '%',
    'Add upper partials. A struck note gains a reedy edge and a little soft saturation. Filter decides how many pass.',
  ],
  audioPanFordFilter: [
    230, 'PAN•FORD filter', 60, 4000, 1, 'Hz',
    'Roll off the harmonics above this frequency. Each note opens the filter a little further and lets it fall back.',
  ],
  audioPanFordGlide: [
    0, 'PAN•FORD glide', 0, 3, 0.01, 's',
    'Slide from the previous note into the next. Zero moves straight to the new pitch.',
  ],
  audioPanFordHum: [
    20, 'PAN•FORD hum', 0, 100, 1, '%',
    'Hold a continuous low hum beneath the phrase. Its parts swell and sink on their own when Round is up. Zero keeps the silences empty.',
  ],
  audioPanFordDrift: [
    0, 'PAN•FORD drift', 0, 100, 1, '%',
    'Let pitch and tone wander slowly over about half a minute. The notes and their timing stay the same.',
  ],
  audioPanFordRate: [
    3.6, 'PAN•FORD rate', 0.05, 12, 0.05, 'Hz',
    'Set the speed of Pulse. Three or four cycles a second make a gentle tremolo. A tenth of a cycle breathes.',
  ],
  audioPanFordPulse: [
    28, 'PAN•FORD pulse', 0, 100, 1, '%',
    'Deepen the tremolo on the notes. A struck note also gets brighter and darker with it. Zero holds the notes steady.',
  ],
  audioPanFordSpace: [
    146, 'PAN•FORD space', 0, 200, 1, '%',
    'Set the level of the long tail beside the dry sound. The tail keeps ringing through a scene change. Zero removes it.',
  ],
  audioPanFordTail: [
    0, 'PAN•FORD tail character', 0, tails.length - 1, 1, '',
    'Space blooms into a wide resonant hall. Spring sends the hit round and round as soft repeats that smear and darken.',
  ],
  audioPanFordTailDecay: [
    9, 'PAN•FORD tail decay', 0.5, 30, 0.1, 's',
    'Set the time for the tail to fall by 60 dB. In Spring this also sets the feedback, which always stays below unity.',
  ],
  audioPanFordDamp: [
    45, 'PAN•FORD damping', 0, 100, 1, '%',
    'Darken the tail as it decays. Higher values lose the harmonics first and leave the fundamental.',
  ],
  audioPanFordSync: [
    1, 'PAN•FORD synced return', 0, 1, 1, '',
    'Tie the Spring return to Audio tempo with Return beats. Switch off to set Return time in seconds.',
  ],
  audioPanFordBeats: [
    2, 'PAN•FORD return beats', 0.25, 16, 0.25, 'beats',
    'Set the time between Spring repeats while Synced return is on. Four beats are one bar. The longest return is eight seconds.',
  ],
  audioPanFordTime: [
    0.75, 'PAN•FORD return time', 0.08, 4, 0.01, 's',
    'Set the time between Spring repeats while Synced return is off. Short times ring like a coil.',
  ],
})

export type PanFordDesign = typeof panFord.defaults
export type PanFordKey = keyof PanFordDesign

const { audioPanFord: _level, ...undertow } = panFord.defaults
type Patch = Partial<typeof undertow>
function program(name: string, description: string, group: string, patch: Patch) {
  return { name, description, group, patch: { ...undertow, ...patch } }
}

export const panFordPresets = [
  program('Slow ford', 'Soft round notes in ones, twos and threes, with long quiet gaps and a very faint hum. A good place to start.', 'Motifs', {}),
  program('Small and rare', 'Two short bass notes every eight bars over a steady low hum. The second one lands a fourth lower.', 'Motifs', {
    audioPanFordRound: 0, audioPanFordInterval: 4, audioPanFordBars: 8, audioPanFordNotes: 2, audioPanFordEntry: 0,
    audioPanFordRest: 62, audioPanFordHold: 6, audioPanFordAttack: 0.03, audioPanFordDecay: 3.4, audioPanFordDepth: 62,
    audioPanFordHarmonics: 38, audioPanFordFilter: 420, audioPanFordHum: 7, audioPanFordDrift: 30, audioPanFordPulse: 0,
    audioPanFordSpace: 46, audioPanFordTailDecay: 9, audioPanFordDamp: 62,
  }),
  program('Standing water', 'A restrained drone. The hum leads, and two long notes lean against it over sixteen bars.', 'Motifs', {
    audioPanFordInterval: 3, audioPanFordBars: 16, audioPanFordNotes: 2, audioPanFordEntry: 12, audioPanFordRest: 20,
    audioPanFordHold: 40, audioPanFordAttack: 1.8, audioPanFordDecay: 9, audioPanFordHarmonics: 26, audioPanFordGlide: 0.6,
    audioPanFordHum: 62, audioPanFordDrift: 24, audioPanFordPulse: 14, audioPanFordRate: 0.3,
  }),
  program('Low water dub', 'Three short soft notes in eight bars. The spring answers each one on the dotted beat.', 'Motifs', {
    audioPanFordInterval: 5, audioPanFordBars: 8, audioPanFordNotes: 3, audioPanFordEntry: 0, audioPanFordRest: 55,
    audioPanFordDecay: 2, audioPanFordHum: 8, audioPanFordPulse: 0,
    audioPanFordTail: 1, audioPanFordSpace: 34, audioPanFordBeats: 1.5, audioPanFordTailDecay: 6, audioPanFordDamp: 66,
  }),
  program('One boom', 'A single soft low hit every sixteen bars. Its tail carries into the next scene.', 'Booms', {
    audioPanFordRound: 0, audioPanFordRoot: -12, audioPanFordInterval: 1, audioPanFordBars: 16, audioPanFordNotes: 1,
    audioPanFordEntry: 0, audioPanFordAttack: 0.04, audioPanFordDecay: 1.8, audioPanFordDepth: 72, audioPanFordHarmonics: 22,
    audioPanFordFilter: 340, audioPanFordHum: 0, audioPanFordPulse: 0,
    audioPanFordSpace: 58, audioPanFordTailDecay: 16, audioPanFordDamp: 48,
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
