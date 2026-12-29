import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const brinParts = ['Bows', 'Felt', 'Glass'] as const
export type BrinPart = (typeof brinParts)[number]
export const brinScales = [
  { name: 'Minor pentatonic', notes: [0, 3, 5, 7, 10] },
  { name: 'Major pentatonic', notes: [0, 2, 4, 7, 9] },
  { name: 'Suspended', notes: [0, 2, 5, 7, 10] },
  { name: 'Open fifths', notes: [0, 7, 12, 14, 19] },
] as const

export const brin = defineDials({
  audioBrin: [0, 'Brïn Éo level', 0, 100, 1, '%',
    'Blend all three phrases into the Brïn Éo strip. Presets keep this level.'],
  audioBrinEnter: [0, 'Brïn Éo entry', 0, 1, 1, '',
    'Fade in as soon as you raise Level from zero or on the next downbeat. Return to zero to cancel. The phrases keep their own timing after entry.'],
  audioBrinBows: [72, 'Bows level', 0, 100, 1, '%',
    'Balance the low, sustained notes. The phrase keeps its place even at zero.'],
  audioBrinBowsCycle: [59, 'Bows cycle', 16, 180, 1, 's',
    'Spread three low notes across this many seconds. The next bow stroke sets the new spacing.'],
  audioBrinBowsAttack: [4.8, 'Bows attack', 0.1, 12, 0.1, 's',
    'Set the time a new bow stroke takes to reach full volume.'],
  audioBrinFelt: [80, 'Felt level', 0, 100, 1, '%',
    'Balance the seven soft keys in the middle register. Zero leaves the phrase running silently.'],
  audioBrinFeltCycle: [43, 'Felt cycle', 17, 180, 1, 's',
    'Spread seven keys across this many seconds. The next key sets the new spacing.'],
  audioBrinFeltAttack: [0.22, 'Felt attack', 0.02, 4, 0.01, 's',
    'Shorten the strike of the next key or let its note rise like a slow breath.'],
  audioBrinGlass: [59, 'Glass level', 0, 100, 1, '%',
    'Balance five clear upper notes. They stay in time even when turned down to zero.'],
  audioBrinGlassCycle: [37, 'Glass cycle', 15, 180, 1, 's',
    'Spread five high tones across this many seconds. The next tone sets the new spacing.'],
  audioBrinGlassAttack: [2.6, 'Glass attack', 0.1, 12, 0.1, 's',
    'Set how gently each new glass tone swells into the air.'],
  audioBrinScale: [0, 'Brïn Éo scale', 0, brinScales.length - 1, 1, '',
    'Choose the five pitches above Root pitch. Keep the same root, scale and seed across scenes to carry ringing notes and timing.'],
  audioBrinSeed: [17, 'Brïn Éo seed', 1, 999, 1, '',
    'Choose a repeatable melody for all three parts. A new seed changes future notes without cutting off held notes.'],
  audioBrinDrift: [36, 'Brïn Éo drift', 0, 100, 1, '%',
    'Let later phrases find neighboring notes in the scale. The first note stays home. Zero repeats the original melody.'],
  audioBrinTail: [32, 'Brïn Éo tail', 5, 48, 1, 's',
    'Set the time after each bow reaches its peak. Glass rings for about two thirds as long and Felt for about half.'],
  audioBrinLight: [52, 'Brïn Éo brightness', 0, 100, 1, '%',
    'Open the low-pass filter on these three voices, including their ringing notes.'],
  audioBrinWidth: [74, 'Brïn Éo width', 0, 100, 1, '%',
    'Move Felt left and Glass right around the centered bass. Zero brings the phrases together.'],
})
export type Brin = typeof brin.defaults
const { audioBrin: _level, audioBrinEnter: _enter, ...score } = brin.defaults

function program(name: string, description: string, patch: Partial<typeof score>) {
  return { name, description, patch: { ...score, ...patch } }
}

// The first three share a score. Fade the colours without relaunching
// a phrase, even when the surrounding scene has a different pulse.
export const signal = program('A Slower Signal', 'Bows lead through dusk. The keys enter quietly on the left.', {
  audioBrinBows: 83, audioBrinFelt: 51, audioBrinGlass: 33, audioBrinLight: 34, audioBrinWidth: 52,
})
export const threads = program('Blue threads', 'Three independent phrases move over a long bass note.', {})
export const dawn = program('Perihelion', 'Glass takes the high line as the lower notes recede.', {
  audioBrinBows: 56, audioBrinFelt: 65, audioBrinGlass: 81, audioBrinLight: 71, audioBrinWidth: 85,
})

export const brinPresets = [
  signal, threads, dawn,
  program('Low tide', 'Long, widely spaced fifths and a faint shimmer of glass.', {
    audioBrinScale: 3, audioBrinSeed: 83, audioBrinDrift: 14, audioBrinTail: 46,
    audioBrinBowsCycle: 83, audioBrinFeltCycle: 73, audioBrinGlassCycle: 61, audioBrinBowsAttack: 8.2,
    audioBrinFeltAttack: 2.4, audioBrinGlassAttack: 5.1, audioBrinGlass: 36, audioBrinLight: 28,
  }),
  program('Orchard', 'A bright major melody above short, still bass notes.', {
    audioBrinScale: 1, audioBrinSeed: 21, audioBrinDrift: 42, audioBrinTail: 18,
    audioBrinBowsCycle: 34, audioBrinFeltCycle: 23, audioBrinGlassCycle: 29, audioBrinBowsAttack: 3.1,
    audioBrinFeltAttack: 0.08, audioBrinGlassAttack: 1.2, audioBrinLight: 78,
  }),
  program('In the reeds', 'Suspended fourths. The two upper parts turn almost together, then separate.', {
    audioBrinScale: 2, audioBrinSeed: 52, audioBrinDrift: 78, audioBrinTail: 39,
    audioBrinBowsCycle: 71, audioBrinFeltCycle: 47, audioBrinGlassCycle: 49, audioBrinFeltAttack: 1.8,
    audioBrinGlassAttack: 6.3, audioBrinWidth: 91,
  }),
]
