// Original vowel contours. Every pair traces a call and an answer, with
// breathing space measured in quarter notes. These are invented melodies.
type Note = readonly [pitch: number, beats: number, vowel: number]
type Line = readonly [rest: number, ...notes: Note[]]
type Style = {
  name: string
  note: string
  companion: number
  lines: readonly [Line, Line]
}

export const chantStyles = [
  {
    name: 'Gregorian-inspired monody',
    note: 'A single free-flowing line climbs to a reciting tone, then settles in small steps.',
    companion: -5,
    lines: [
      [0.94, [0, 1.46, 13], [3, 0.62, 21], [5, 1.15, 53], [5, 0.8, 68], [7, 0.69, 64], [5, 1.74, 28]],
      [1.48, [5, 1.25, 31], [3, 0.71, 61], [5, 0.5, 56], [2, 0.94, 46], [0, 2.22, 15]],
    ],
  },
  {
    name: 'Thai-inspired response',
    note: 'A gently inflected call crosses the water. A second group answers from the opposite bank.',
    companion: -7,
    lines: [
      [0.7, [2, 1, 37], [2, 0.5, 55], [4, 0.75, 66], [2, 0.5, 51], [0, 1.5, 23]],
      [1, [0, 0.75, 26], [2, 0.5, 56], [2, 1, 50], [5, 0.5, 73], [4, 0.5, 58], [2, 1.5, 28]],
    ],
  },
  {
    name: 'Parallel fifths',
    note: 'A lower part shadows the long vowels at a fifth. The two lines rise and fall together.',
    companion: -7,
    lines: [
      [0.7, [0, 1.5, 21], [5, 2, 58], [7, 1, 87], [8, 0.5, 81], [7, 1.75, 67]],
      [1.65, [3, 1.25, 55], [5, 1, 76], [2, 1.5, 46], [0, 2.75, 18]],
    ],
  },
  {
    name: 'Overtone drone',
    note: 'Two singers hold a common pitch. Shifting vowels bring different harmonics to the surface.',
    companion: 12,
    lines: [
      [0.35, [0, 2, 3], [0, 2, 26], [0, 1.5, 53], [0, 1.75, 84]],
      [1.2, [0, 1.75, 97], [0, 1, 71], [0, 1, 61], [-2, 0.75, 36], [0, 2.5, 7]],
    ],
  },
  {
    name: 'Round dance',
    note: 'Short, bouncing phrases move in groups of three, with a bright harmony above.',
    companion: 7,
    lines: [
      [0.5, [0, 0.76, 47], [3, 0.5, 31], [7, 0.5, 82], [5, 0.74, 52], [3, 0.5, 48]],
      [0.5, [7, 0.5, 65], [9, 0.5, 78], [7, 0.5, 88], [3, 0.75, 53], [0, 0.75, 19]],
    ],
  },
  {
    name: 'Night crossing',
    note: 'A low descent hangs in the air. A high answering voice takes its time returning home.',
    companion: -12,
    lines: [
      [1, [0, 1.5, 33], [-2, 1, 42], [-5, 1.5, 23], [-7, 2.5, 7]],
      [1.75, [7, 1.5, 87], [5, 0.75, 66], [2, 1.5, 49], [0, 2.5, 25]],
    ],
  },
] as const satisfies readonly Style[]

export const chantDefaults = {
  audioChant: 0,
  audioChantStyle: 0,
  audioChantRegister: 0,
  audioChantPace: 1,
  audioChantLegato: 80,
  audioChantTurn: 21,
  audioChantVibrato: 8,
  audioChantMouth: 40,
  audioChantMotion: 74,
  audioChantBreath: 26,
  audioChantHarmonics: 47,
  audioChantGroup: 2,
  audioChantHarmony: 0,
  audioChantReply: 88,
  audioChantPause: 1,
  audioChantWidth: 32,
}
export type Chant = typeof chantDefaults
export type ChantSettings = Chant & { audioTempo: number; audioRoot: number; audioMood: number }
export const chantControls = {
  audioChant: ['Chant level', 0, 100, 1, '%'],
  audioChantStyle: ['Chant phrase', 0, chantStyles.length - 1, 1, ''],
  audioChantRegister: ['Chant register', -12, 12, 1, 'st'],
  audioChantPace: ['Phrase speed', 0.5, 2, 0.05, '×'],
  audioChantLegato: ['Legato', 0, 100, 1, '%'],
  audioChantTurn: ['Pitch inflection', 0, 100, 1, '%'],
  audioChantVibrato: ['Vibrato depth', 0, 40, 1, 'ct'],
  audioChantMouth: ['Vowel centre', 0, 100, 1, '%'],
  audioChantMotion: ['Vowel movement', 0, 100, 1, '%'],
  audioChantBreath: ['Breath', 0, 100, 1, '%'],
  audioChantHarmonics: ['Harmonics', 0, 100, 1, '%'],
  audioChantGroup: ['Singers per side', 1, 4, 1, ''],
  audioChantHarmony: ['Harmony level', 0, 100, 1, '%'],
  audioChantReply: ['Answer level', 0, 100, 1, '%'],
  audioChantPause: ['Pause before the answer', 0.25, 8, 0.25, '×'],
  audioChantWidth: ['Choir separation', 0, 100, 1, '%'],
} as const
export const chantAdvice: Record<keyof Chant, string> = {
  audioChant: 'Blend the wordless voices. They follow the audio tempo and the common root pitch.',
  audioChantStyle: 'Choose a pair of original melodic phrases. The next cycle varies their inner notes.',
  audioChantRegister: 'Transpose the chant around the shared root pitch without moving its vocal resonances.',
  audioChantPace: 'Multiply the tempo for the next syllables and rests. Higher values shorten them.',
  audioChantLegato: 'Connect the next notes with a pitch glide and reduce the gaps between vowels.',
  audioChantTurn: 'Bend up to each new pitch and add a small turn before the next note.',
  audioChantVibrato: 'Let each voice quiver independently by up to this many cents.',
  audioChantMouth: 'Reshape a sounding vowel through oo, oh, ah, eh and ee. Set Vowel movement to zero to hold it steady.',
  audioChantMotion: 'Let the melody reshape the vowels around the centre. Zero holds the same vowel.',
  audioChantBreath: 'Blend aspirated vowels and quiet inhalations during the gaps between phrases.',
  audioChantHarmonics:
    'Reveal the upper formants above the fundamental for a brighter, more penetrating sound.',
  audioChantGroup: 'Layer up to four slightly detuned voices on each side of the exchange.',
  audioChantHarmony: 'Bring in a companion at the interval set by the selected phrase.',
  audioChantReply: 'Balance the second phrase against the first. Zero leaves silence where the answer was.',
  audioChantPause: 'Stretch the silence between the question and its answer. 1× keeps the rest written in the phrase.',
  audioChantWidth: 'Place the call to the left and the answer to the right. Zero keeps both centred.',
}

function voice(audioChantStyle: number, changes: Partial<Chant>): Chant {
  return { ...chantDefaults, audioChantStyle, audioChant: 72, ...changes }
}
export const chantPresets = {
  'Gregorian line': voice(0, {
    audioChantGroup: 1,
    audioChantReply: 97,
    audioChantLegato: 93,
    audioChantVibrato: 6,
    audioChantHarmonics: 41,
    audioChantWidth: 5,
  }),
  'Thai response': voice(1, {
    audioChantGroup: 4,
    audioChantWidth: 78,
    audioChantTurn: 81,
    audioChantMouth: 56,
    audioChantLegato: 53,
    audioChantVibrato: 11,
    audioChantReply: 94,
  }),
  'Open fifth': voice(2, {
    audioChantGroup: 3,
    audioChantHarmony: 84,
    audioChantWidth: 24,
    audioChantHarmonics: 69,
    audioChantMotion: 87,
    audioChantRegister: 5,
  }),
  'Glass throat': voice(3, {
    audioChantHarmony: 34,
    audioChantWidth: 37,
    audioChantGroup: 1,
    audioChantMotion: 100,
    audioChantHarmonics: 93,
    audioChantLegato: 99,
    audioChantVibrato: 3,
  }),
  'Round dance': voice(4, {
    audioChantHarmony: 44,
    audioChantWidth: 63,
    audioChantLegato: 22,
    audioChantPace: 1.25,
    audioChantTurn: 63,
    audioChantBreath: 42,
  }),
  'Deep answer': voice(5, {
    audioChantHarmony: 61,
    audioChantWidth: 91,
    audioChantPace: 0.75,
    audioChantTurn: 29,
    audioChantVibrato: 16,
    audioChantLegato: 87,
    audioChantGroup: 3,
  }),
}

// Preserve the unscaled shape, even at either end of the vowel range.
// A live edit can then recover the contour of a held or queued syllable.
export function chantVowel(s: ChantSettings, shape: number) {
  return Math.min(100, Math.max(0, s.audioChantMouth + shape * (s.audioChantMotion / 100)))
}

export function chantStyle(s: ChantSettings): Style {
  return chantStyles[Math.round(s.audioChantStyle)] ?? chantStyles[0]
}

// Keep the body of each line recognisable. On alternate passes the middle
// turns approach different notes, while every opening and cadence stays put.
export function chantLine(s: ChantSettings, index: number) {
  const style = chantStyle(s)
  const reply = index % 2 === 1
  const [rest, ...notes] = style.lines[reply ? 1 : 0]
  const beat = 60 / (s.audioTempo * s.audioChantPace)
  // Both halves use the same pair index with opposite signs. Four pairs make an
  // eight-line cycle. The octave companion skips the variation.
  const shift = [0, 2, 0, -2][Math.floor(index / 2) % 4] ?? 0
  const offset = reply ? -shift : shift
  const events = notes.map(([step, beats, mouth], i) => {
    const middle = i === Math.floor(notes.length / 2) && style.companion !== 12
    const pitch = step + (middle ? offset : 0)
    // Mouth 46 and motion 100 reproduce the written contour. Halving motion halves
    // the distance from the dial setting before the vowel hits either limit.
    const shape = mouth - 46
    return { pitch, shape, vowel: chantVowel(s, shape), duration: beats * beat }
  })
  const wait = reply ? 1 : s.audioChantPause
  return { reply, events, pause: rest * wait * beat, harmony: style.companion }
}
