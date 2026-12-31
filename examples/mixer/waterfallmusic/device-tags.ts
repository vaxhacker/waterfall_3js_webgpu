/** Where each device stands in the picker, and the words that find it.
 * Folder first, then one line of tags per device id. A tag says what a device
 * sounds like or does. `generator`, for a device that makes its own pattern,
 * is not written here: the catalog adds it from what the device can do.
 * Effects have one plain folder per type. The picker also finds a folder by
 * other names for it, such as chorus for Modulation. */
export type Shelves = Readonly<Record<string, Readonly<Record<string, string>>>>

/** The devices a MIDI chain can hold. */
export const chainShelves: Shelves = {
  'Pattern makers': {
    orbitloom: 'melody chords rhythm',
    orbitrain: 'melody arpeggio scale',
    springbox: 'melody random scale',
    contourbay: 'melody drawing scale',
    pillarchord: 'chords harmony',
    millwheel: 'rhythm drums euclidean',
    jetsteps: 'rhythm euclidean accent',
  },
  'Note tools': {
    pitch: 'transpose pitch',
    range: 'filter split keys',
    velocity: 'dynamics curve',
    length: 'gate staccato legato',
    timing: 'groove early late',
    skyladder: 'arpeggio scale',
    stairwell: 'arpeggio scale',
    canyonchoir: 'chords strum harmony',
    fingerpier: 'strum chords',
    rockecho: 'delay echo',
    cleave: 'ratchet slice rhythm',
    irisdrop: 'grace flam ornament',
    stitchpool: 'fill legato scale',
    tidegate: 'legato gate length',
    reedgate: 'gate release length',
    plumbline: 'quantize timing',
    sandclock: 'timing warp groove',
    cliffshift: 'transpose scale',
    basinmap: 'scale transpose',
    dicefall: 'random chance pitch',
    rucksack: 'random shuffle',
    airbrush: 'dynamics accent',
    hammerfelt: 'dynamics velocity',
    driftwood: 'glide bend expression',
    ribbonbend: 'expression bend pressure',
    baylight: 'expression envelope',
    foamcurve: 'controllers envelope',
    tideglass: 'controllers envelope',
    windsock: 'controllers expression',
    conduit: 'controllers steps',
  },
  Monitors: {
    lightlog: 'notes controllers log',
  },
  Drums: {
    legowelt: 'drums pads sampler legowelt',
    pulseforge: 'drums rhythm techno',
    etchbox: 'drums bass acid',
    rushcut: 'drums breaks',
    ionbath: 'drums samples',
    cellarium: 'drums evolving echo',
    cracklebank: 'drums strings glitch',
    strataforge: 'drums layers',
    sluicebeat: 'drums bass',
    rivetroll: 'drums rolls fills',
    stonejar: 'drums percussion',
    chalkline: 'drums slices',
    rainweir: 'drums bells',
    mossgrid: 'drums percussion evolving',
    talus: 'drums percussion layers',
    inkreef: 'drums percussion layers',
    crossferry: 'drums fills',
  },
  Synths: {
    spectraveil: 'wavetable strings pad',
    phasewell: 'drone oscillators',
    abyssal: 'drone texture ambient',
  },
  'Bells, strings and winds': {
    glassfin: 'bells keys fm',
    overtonemill: 'keys resonator',
    brackish: 'winds tubes drone',
  },
  'Loops and grains': {
    breakdeck: 'loops breaks drums',
    octaslice: 'loops slices',
    vitreous: 'loops slices',
    soundings: 'loops slices drums',
    shardpad: 'grains glitch',
    driftbank: 'grains pad drone',
    cirrusbay: 'grains pad',
    onewave: 'samples keys wavetable',
  },
  Distortion: {
    pedal: 'guitar fuzz distortion',
    amp: 'guitar tube distortion',
    cabinet: 'guitar speaker microphones',
  },
  'Grains and slices': {
    stillroom: 'grains freeze',
    frostmill: 'grains freeze',
    slipgate: 'stutter slices repeat',
    bufferbend: 'stutter glitch',
    turnstile: 'glitch slices glide',
  },
}

/** Each one can take the place of a track's PX-24XXL steps. */
export const generatorTags: Readonly<Record<string, string>> = {
  catchwater: 'melody chance delay',
  oxbow: 'melody loop random',
  foamreader: 'rhythm noise random',
  sunbreak: 'melody scale random',
  splitcurrent: 'phrases rhythm',
  forklight: 'melody rhythm',
  floodgate: 'steps rhythm',
  springheads: 'drums rhythm polyrhythm',
  onedrop: 'steps chance',
  patchcreek: 'modular triggers',
  lockstep: 'steps bass',
  pebblegrid: 'drums grid',
  negspace: 'melody scale random',
  braided: 'chords polyrhythm',
  fishladder: 'melody polyrhythm scale',
  millrace: 'chords parts',
  rill: 'melody waves scale',
  ricochet: 'melody physics scale',
  fourfalls: 'melody canon',
  ebb: 'arpeggio chords',
  mistcell: 'polyrhythm layers',
  acidrain: 'bass acid',
  tributary: 'drums chance fills',
  meander: 'melody paths',
  pitchpool: 'melody scale chance',
  roadbook: 'melody phrases scale',
  spinrack: 'steps melody',
  luckycrate: 'drums random',
  hexaflow: 'arpeggio riffs',
  rainradar: 'drums rolls',
  junglegym: 'drums breaks fills',
  notemotel: 'polyrhythm variation',
}

/** The effects of an audio strip. The catalog adds the circuits they hold. */
export const stripShelves: Shelves = {
  EQ: {
    EQ: 'eq equalizer mastering',
    'EQ+': 'eq equalizer vintage',
  },
  Dynamics: {
    Avenue: 'mastering stereo tape equalizer limiter compressor filter mid-side',
    Glue: 'compressor sidechain mastering',
    Gate: 'gate noise drums',
    Peak: 'limiter mastering',
  },
  Reverb: {
    Reverb: 'reverb hall room plate spring gated reverse canyon',
    BLKH0LE: 'reverb hall freeze shimmer reverse',
    MISTBANK: 'reverb room diffusion',
  },
  Delay: {
    SPACEDUB: 'delay echo tape dub spring drone chorus modulation',
    Dotted: 'delay echo',
    Trails: 'delay echo stereo',
    Spectrum: 'delay spectral',
  },
  Distortion: {
    Tape: 'tape saturation flutter flanger modulation cassette',
    AUDIOWARMER: 'saturation compressor preamp console',
    Drive: 'distortion saturation',
    Wavefolder: 'distortion wavefolder',
    RIPTIDE: 'distortion filter multiband limiter',
    UNDERTOW: 'distortion multiband gate ohmicide',
    Converter: 'distortion bitcrusher sampler lofi converter',
  },
  Modulation: {
    ROT0R: 'modulation rotary speaker organ tremolo',
    TURBULENCE: 'modulation filter flanger gate echo steps',
  },
  Filter: {
    FUMAR0LE: 'filter sweep resonance',
    Comb: 'filter metallic resonator chords',
  },
}

export const constellationShelves: Shelves = {
  Drums: {
    stackshack: 'drums layers',
    slatequarry: 'drums industrial',
    rainradarbox: 'drums rolls',
    junglegymbox: 'drums breaks fills',
  },
  Synths: {
    darwin: 'evolving random',
    foreverfalls: 'drone glissando',
    glasslake: 'additive sine',
    eightings: 'organ additive',
    foldwater: 'bass drone wavefolder',
    beaconrock: 'morse rhythm',
    facets: 'keys filter',
    windover: 'lead glide',
    ripplewell: 'fm evolving',
    watershed: 'fm oscillators echo',
    fogparlor: 'drone noise ambient',
  },
  'Bells, strings and winds': {
    tinharp: 'strings plucked echo',
    floodbell: 'bells fm',
  },
  Voices: {
    mouthriver: 'voice vowels',
  },
  'Loops and grains': {
    trailglass: 'spectrum slices',
    gritmill: 'grains samples',
    glaciermill: 'grains freeze',
    confluence: 'slices clouds',
    undertide: 'tape slices',
    cinderpool: 'grains samples',
    sluicebox: 'loops glitch',
    looptavern: 'tape loops dub',
    chopmarina: 'loops slices breaks',
    notemotelbox: 'samples keys',
  },
  Nature: {
    murmur: 'birds flock',
  },
  Reverb: {
    highmist: 'reverb shimmer',
  },
  Delay: {
    cavern: 'echo room feedback',
    opalfall: 'delay pitch',
    spillway: 'delay gate',
    prismist: 'delay spectral',
    bloomtap: 'delay pitch',
  },
  Dynamics: {
    icesieve: 'gate spectral',
  },
  Distortion: {
    bentreed: 'distortion waveshaper',
  },
  Modulation: {
    chophouse: 'modulation gate rhythm pan',
    ferry: 'modulation tremolo',
  },
  Filter: {
    shoal: 'filter spectral',
    millwheel: 'filter steps',
  },
  'Grains and slices': {
    mangrove: 'grains delay',
    fourotters: 'grains fm',
    wildrice: 'grains freeze',
    sprayglass: 'grains delay',
    threeweirs: 'tape loops',
    sluice: 'slices glitch',
    frosthold: 'freeze spectral',
  },
  'Cycles and shapes': {
    cascade8: 'curves notes lfo',
    headwater: 'lfo steps',
    spincycle: 'lfo orbit',
    gyre: 'lfo oscillators',
    eddyfield: 'flow chaos evolving',
    compassrose: 'path rotation lfo',
    wavebuoys: 'wave steps',
    manymouths: 'steps drawing',
    longrapids: 'steps drawing',
    bendbank: 'sweep crossfade',
    knobcreek: 'gestures chance',
    wetheaven: 'gestures blend steps',
  },
  Chance: {
    loadeddice: 'random curve',
    spawning: 'random evolving',
  },
  Snapshots: {
    fourshores: 'snapshots morph',
    cairn: 'snapshots morph',
  },
  Followers: {
    sounding: 'sample-and-hold noise',
    tracefossil: 'waveform capture lfo',
  },
}

/** Tags of Studio windows come from Studio itself. Only the folder is ours. */
export const studioFolders: Readonly<Record<string, readonly string[]>> = {
  Drums: ['drums', 'infinity', 'agate', 'tekher'],
  Synths: ['synth', 'drone', 'brin', 'carrier', 'wf2080', 'panford', 'wf33', 'metal'],
  'Bells, strings and winds': ['bells', 'steel', 'sankyoku', 'didgeridoo', 'rainmaker'],
  Voices: ['chant', 'choir', 'scripture'],
  'Loops and grains': ['grains'],
  Nature: ['falls', 'fire', 'birds', 'crickets', 'field', 'leakypipe', 'noisemachine'],
  'Places and radio': ['city', 'apollo', 'spirit'],
  'Cycles and shapes': ['lfo'],
  Macros: ['octopus'],
  Followers: ['sensor'],
}

/** One row per device id: its folder and its tags. */
export function byDevice(shelves: Shelves) {
  return new Map(
    Object.entries(shelves).flatMap(([folder, rows]) =>
      Object.entries(rows).map(([id, tags]) => [id, { folder, tags: tags.split(' ') }] as const),
    ),
  )
}
