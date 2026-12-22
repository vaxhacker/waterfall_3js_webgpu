import { defineDials } from './dials'

// Original figures, in semitones above the root. A weight is the share of
// the phrase a note keeps to itself, so each figure has its own gait. A
// phrase with more notes than the figure starts it again.
export const figures = [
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
] as const satisfies readonly { name: string; notes: readonly (readonly [semitone: number, weight: number])[] }[]

export const tails = ['Space', 'Spring'] as const

export const panFord = defineDials({
  audioPanFord: [
    0, 'PAN•FORD level', 0, 100, 1, '%',
    'Bring the bass generator into the mix. It writes its own phrases during playback. At zero its last notes still ring out in the tail.',
  ],
  audioPanFordRoot: [
    0, 'PAN•FORD root', -7, 12, 1, 'st',
    'Move the whole figure and the hum by semitones. The shared Root pitch sets the starting note, folded into the low octave above 41 Hz.',
  ],
  audioPanFordInterval: [
    3, 'PAN•FORD interval figure', 0, figures.length - 1, 1, '',
    'Choose the steps the phrase walks through. Every repeat plays the same figure, so the loop stays recognizable.',
  ],
  audioPanFordBars: [
    4, 'PAN•FORD phrase length', 1, 16, 1, 'bars',
    'Set how many bars pass before the phrase begins again at Audio tempo. Sixteen bars leave room for a single event.',
  ],
  audioPanFordNotes: [
    3, 'PAN•FORD pace', 0, 12, 1, 'notes',
    'Set how many notes share one phrase. One plays a lone boom. Zero stops the generator, and Boom or a mapped strike can still play.',
  ],
  audioPanFordEntry: [
    0, 'PAN•FORD entry', 0, 95, 1, '%',
    'Wait this far into the phrase before the first note. A late entry with one note places a boom near the end.',
  ],
  audioPanFordRest: [
    22, 'PAN•FORD silence', 0, 95, 1, '%',
    'Keep this share of the time after Entry free of new notes. Hold and Decay decide how far the last note reaches into it.',
  ],
  audioPanFordHold: [
    64, 'PAN•FORD hold', 0, 120, 1, '%',
    'Sustain each note for this share of the time until the next one. Above 100% neighbours overlap. Near zero leaves a short hit.',
  ],
  audioPanFordAttack: [
    0.05, 'PAN•FORD attack', 0.005, 4, 0.005, 's',
    'Set the time a note takes to swell. Under a tenth of a second the pitch also drops into the note, like a struck skin.',
  ],
  audioPanFordDecay: [
    1.8, 'PAN•FORD decay', 0.1, 12, 0.05, 's',
    'Set how long the source fades after Hold. This is separate from the tail, so a short boom can excite a long reverb.',
  ],
  audioPanFordDepth: [
    72, 'PAN•FORD depth', 0, 100, 1, '%',
    'Raise the pure low fundamental under the figure. Small speakers may only show it in the harmonics above.',
  ],
  audioPanFordHarmonics: [
    34, 'PAN•FORD harmonics', 0, 100, 1, '%',
    'Add the reedy upper partials and a little soft saturation. Filter decides how many of them pass.',
  ],
  audioPanFordFilter: [
    420, 'PAN•FORD filter', 60, 4000, 1, 'Hz',
    'Roll off the harmonics above this frequency. Each note opens the filter a little further and lets it fall back.',
  ],
  audioPanFordGlide: [
    0.12, 'PAN•FORD glide', 0, 3, 0.01, 's',
    'Slide from the previous note into the next. Zero moves straight to the new pitch.',
  ],
  audioPanFordHum: [
    0, 'PAN•FORD hum', 0, 100, 1, '%',
    'Hold the root as a continuous low hum beneath the phrase. Raise it for a sustained layer. Zero keeps the silences empty.',
  ],
  audioPanFordDrift: [
    26, 'PAN•FORD drift', 0, 100, 1, '%',
    'Let pitch and tone wander slowly over about half a minute. The notes and their timing stay the same.',
  ],
  audioPanFordRate: [
    8, 'PAN•FORD rate', 0.25, 64, 0.25, 'beats',
    'Set the length of one Pulse cycle at Audio tempo. One beat throbs. Thirty-two breathes across eight bars.',
  ],
  audioPanFordPulse: [
    18, 'PAN•FORD pulse', 0, 100, 1, '%',
    'Deepen the rise and fall of level and brightness at Rate. Zero holds both steady.',
  ],
  audioPanFordSpace: [
    46, 'PAN•FORD space', 0, 100, 1, '%',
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
    46, 'PAN•FORD damping', 0, 100, 1, '%',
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
  program('Slow ford', 'Three deep notes in four bars, then room for them to fade. A good place to start.', 'Motifs', {}),
  program('Standing water', 'A restrained drone. The root hums while two long notes lean against it over sixteen bars.', 'Motifs', {
    audioPanFordInterval: 2, audioPanFordBars: 16, audioPanFordNotes: 2, audioPanFordRest: 12, audioPanFordHold: 92,
    audioPanFordAttack: 2.6, audioPanFordDecay: 7, audioPanFordDepth: 58, audioPanFordHarmonics: 26,
    audioPanFordFilter: 300, audioPanFordGlide: 1.4, audioPanFordHum: 44, audioPanFordDrift: 52,
    audioPanFordRate: 32, audioPanFordPulse: 30, audioPanFordSpace: 40, audioPanFordTailDecay: 14, audioPanFordDamp: 58,
  }),
  program('Low water dub', 'Five clipped notes in two bars. The spring answers on the dotted beat.', 'Motifs', {
    audioPanFordInterval: 4, audioPanFordBars: 2, audioPanFordNotes: 5, audioPanFordRest: 18, audioPanFordHold: 34,
    audioPanFordAttack: 0.01, audioPanFordDecay: 0.45, audioPanFordDepth: 82, audioPanFordHarmonics: 44,
    audioPanFordFilter: 560, audioPanFordGlide: 0.04, audioPanFordDrift: 12, audioPanFordRate: 1, audioPanFordPulse: 10,
    audioPanFordTail: 1, audioPanFordSpace: 44, audioPanFordBeats: 1.5, audioPanFordTailDecay: 5.5, audioPanFordDamp: 62,
  }),
  program('Dry dock', 'The four-note descent with no tail at all. Add Space from here.', 'Motifs', {
    audioPanFordInterval: 8, audioPanFordBars: 4, audioPanFordNotes: 4, audioPanFordRest: 10, audioPanFordHold: 78,
    audioPanFordAttack: 0.03, audioPanFordDecay: 0.9, audioPanFordHarmonics: 40, audioPanFordFilter: 640,
    audioPanFordGlide: 0.22, audioPanFordSpace: 0,
  }),
  program('One boom', 'A single hit every sixteen bars. Its reverb is the music.', 'Booms', {
    audioPanFordInterval: 0, audioPanFordBars: 16, audioPanFordNotes: 1, audioPanFordRest: 0, audioPanFordHold: 1,
    audioPanFordAttack: 0.01, audioPanFordDecay: 1.5, audioPanFordDepth: 92, audioPanFordHarmonics: 30,
    audioPanFordFilter: 520, audioPanFordDrift: 10, audioPanFordPulse: 0,
    audioPanFordSpace: 72, audioPanFordTailDecay: 17, audioPanFordDamp: 40,
  }),
  program('Caught in the coil', 'One hit in eight bars circles the spring once a bar, darker each time.', 'Booms', {
    audioPanFordInterval: 1, audioPanFordBars: 8, audioPanFordNotes: 1, audioPanFordRest: 0, audioPanFordHold: 1,
    audioPanFordAttack: 0.008, audioPanFordDecay: 0.7, audioPanFordDepth: 80, audioPanFordHarmonics: 52,
    audioPanFordFilter: 900, audioPanFordDrift: 8, audioPanFordPulse: 0,
    audioPanFordTail: 1, audioPanFordSpace: 70, audioPanFordBeats: 4, audioPanFordTailDecay: 18, audioPanFordDamp: 52,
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
