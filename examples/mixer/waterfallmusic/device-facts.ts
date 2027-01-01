import type { Program } from '@waterfallmusic/sdk/track-devices'

/** What a device needs and what it gives, for the picker, a titlebar or a
 * chain. The order is the order of importance. The first one stands for the
 * device where there is room for one. */
export const factInfo = {
  needsNotes: { label: 'Needs notes', not: 'Needs no notes' },
  playsItself: { label: 'Plays by itself', not: 'Does not play by itself' },
  movesControls: { label: 'Moves controls', not: 'Moves no controls' },
  processesAudio: { label: 'Processes audio', not: 'Processes no audio' },
  hearsSound: { label: 'Listens to sound', not: 'Hears no sound' },
  makesNotes: { label: 'Makes notes', not: 'Makes no notes' },
  sendsNotes: { label: 'Sends notes', not: 'Sends no notes' },
  replacesNotes: { label: 'Replaces notes', not: 'Lets notes through' },
  makesSound: { label: 'Makes sound', not: 'Makes no sound' },
  sendsCC: { label: 'Sends CC', not: 'Sends no CC' },
} as const
export type DeviceFact = keyof typeof factInfo
export type DeviceFacts = readonly DeviceFact[]

// Measured, not written by hand. tests/music-device-facts.mjs runs the chain
// devices and the generators, and reads the flags of those that need Web Audio.
// The test compares this table with a new measurement. Run that file to print it.
const table: readonly (readonly [facts: string, bank: string, ids: string])[] = [
  ['makesNotes sendsNotes', 'chain:', 'piano'],
  ['needsNotes makesSound', '', 'wf33 sampler'],
  ['needsNotes makesSound', 'chain:', 'chalkline talus overtonemill glassfin onewave legowelt'],
  [
    'needsNotes makesSound',
    'constellation:',
    'floodbell eightings foldwater mouthriver confluence ripplewell watershed trailglass gritmill stackshack tinharp rainradarbox junglegymbox notemotelbox darwin glaciermill',
  ],
  [
    'needsNotes makesSound',
    'studio:',
    'drums infinity agate tekher synth steel didgeridoo bells rainmaker sankyoku chant choir drone brin city carrier wf2080 panford leakypipe falls noisemachine fire birds crickets field apollo scripture grains metal spirit',
  ],
  [
    'needsNotes sendsNotes',
    'chain:',
    'pitch range velocity length timing stitchpool driftwood baylight irisdrop plumbline rucksack tidegate fingerpier sandclock airbrush skyladder reedgate cliffshift dicefall basinmap hammerfelt ribbonbend stairwell cleave canyonchoir rockecho lightlog',
  ],
  ['needsNotes sendsNotes sendsCC', 'chain:', 'conduit windsock foamcurve tideglass'],
  ['needsNotes movesControls', 'constellation:', 'cascade8'],
  [
    'playsItself makesNotes replacesNotes makesSound',
    'chain:',
    'pulseforge etchbox rushcut ionbath shardpad cellarium sluicebeat rivetroll stonejar rainweir mossgrid',
  ],
  ['playsItself makesNotes sendsNotes makesSound', 'chain:', 'strataforge'],
  [
    'playsItself makesSound',
    'chain:',
    'spectraveil breakdeck driftbank phasewell octaslice vitreous cracklebank cirrusbay brackish inkreef crossferry soundings abyssal',
  ],
  [
    'playsItself makesSound',
    'constellation:',
    'foreverfalls glasslake beaconrock windover murmur undertide cinderpool sluicebox looptavern fogparlor chopmarina',
  ],
  ['playsItself movesControls makesSound', 'constellation:', 'slatequarry'],
  ['needsNotes movesControls makesSound', 'constellation:', 'facets'],
  [
    'movesControls',
    'constellation:',
    'eddyfield compassrose wavebuoys loadeddice fourshores manymouths longrapids cairn bendbank gyre spawning knobcreek spincycle wetheaven',
  ],
  ['movesControls hearsSound', 'constellation:', 'headwater sounding tracefossil'],
  ['processesAudio', 'chain:', 'stillroom bufferbend slipgate turnstile pedal amp cabinet frostmill riffle'],
  [
    'processesAudio',
    'constellation:',
    'mangrove cavern threeweirs opalfall spillway shoal ferry fourotters wildrice millwheel bentreed icesieve chophouse highmist sprayglass prismist bloomtap frosthold rifflelive sluice',
  ],
  ['makesNotes', '', 'px roll'],
  ['makesNotes replacesNotes', 'chain:', 'orbitloom orbitrain pillarchord millwheel'],
  [
    'makesNotes replacesNotes',
    'generator:',
    'catchwater oxbow foamreader sunbreak splitcurrent forklight floodgate springheads onedrop patchcreek lockstep pebblegrid negspace braided fishladder millrace rill ricochet fourfalls ebb mistcell acidrain tributary meander pitchpool roadbook spinrack luckycrate hexaflow rainradar junglegym notemotel',
  ],
  ['makesNotes sendsNotes', 'chain:', 'springbox contourbay jetsteps'],
]
const read = (facts: string) => Object.freeze(facts.split(' ') as DeviceFact[])

/** The facts of every device that has some, as it is when you add it. */
export const deviceFacts: Readonly<Record<string, DeviceFacts>> = Object.freeze(
  Object.fromEntries(
    table.flatMap(([facts, bank, ids]) => ids.split(' ').map(id => [bank + id, read(facts)])),
  ),
)
const withCC = read('makesNotes replacesNotes sendsCC')
const played = read('needsNotes makesSound')
/** The factory presets that differ from their device. */
export const presetFacts: Readonly<Record<string, Readonly<Record<string, DeviceFacts>>>> = {
  'chain:driftbank': { 'Reed current': played, 'Kiln fragments': played, 'Cobalt filament': played },
  'chain:cirrusbay': {
    'Copper hail': played,
    'Night mooring': played,
    'Eight inlets': played,
    'Orchid ascent': played,
    'Glacier dust': played,
    Overcast: played,
  },
  'chain:brackish': { 'Glass skiff': played, Inlet: played },
  'chain:bufferbend': { 'Hands only': read('needsNotes processesAudio') },
  'chain:turnstile': { 'Late entry': read('needsNotes processesAudio') },
  'chain:windsock': { Thermal: read('needsNotes sendsNotes') },
  'chain:ribbonbend': { 'Touch glass': read('needsNotes sendsNotes sendsCC') },
  'chain:orbitloom': {
    'Opal Transit': withCC,
    'Cloud Atlas': withCC,
    'Resonant Pair': withCC,
    'Solar Steps': withCC,
    'Tidal Lock': withCC,
    'Copper Tide': withCC,
  },
}

type Named = Pick<Program, 'name' | 'bank'>
export type FactSource = (key: string, program?: Named) => DeviceFacts | undefined
const effect = read('processesAudio')

/** The facts of a device, or of one of its presets. Undefined when they are
 * not known, such as for a user preset of a device whose presets differ. */
export const factsOf: FactSource = (key, program) => {
  // Everything on an audio strip sits between its input and its fader.
  const facts = deviceFacts[key] ?? (key.startsWith('strip:') ? effect : undefined)
  const other = presetFacts[key]
  if (!program || !other) return facts
  return program.bank === 'Factory' ? (other[program.name] ?? facts) : undefined
}

/** What sets a preset apart from its device, most important first. What it has
 * and the device lacks comes before what it lacks. */
export function factChanges(key: string, program: Named, facts: FactSource = factsOf) {
  const [mine, its] = [facts(key), facts(key, program)]
  if (!mine || !its) return []
  return [
    ...its
      .filter(fact => !mine.includes(fact))
      .map(fact => ({ fact, has: true, label: factInfo[fact].label })),
    ...mine
      .filter(fact => !its.includes(fact))
      .map(fact => ({ fact, has: false, label: factInfo[fact].not })),
  ]
}
