import assert from 'node:assert/strict'

// Exercise a channel with two tracks and an independent neighbour. The
// first attack has the longest gate, so release order reverses the chord.
export function checkRack(StepSequence) {
  const score = new StepSequence()
  score.clock(137, 8)
  score.setTrack(6, { channel: 4 })
  score.setStep(4, 1, { note: 53, velocity: 84, gate: 81 })
  score.setStep(6, 1, { note: 54, velocity: 97, gate: 21 })
  score.setStep(5, 1, { note: 53, velocity: 70, gate: 96 })
  const edit = event => score.editChain(4, event)
  const pitches = n => score.score(n).notes.map(note => note.note)
  edit({ add: 'pitch' })
  edit({ add: 'range' })
  edit({ set: { semitones: 7, lowNote: 60, highNote: 60 } })
  assert.deepEqual(pitches(4), [60])
  assert.deepEqual(pitches(5), [53])
  edit({ move: 'range', to: 0 })
  assert.deepEqual(pitches(4), [])
  edit({ bypass: 'range', off: true })
  assert.deepEqual(pitches(4), [60, 61])
  assert.deepEqual(score.messages().filter(e => e.bytes[0] === 0x83).map(e => e.bytes[1]), [61, 60])
}

// Each installed device supplies a focused run with its own assertions.
export const deviceChecks = {
  pulseforge: () => import('./pulseforge.mjs'),
  etchbox: () => import('./etchbox.mjs'),
  rushcut: () => import('./rushcut.mjs'),
  spectraveil: () => import('./spectraveil.mjs'),
  breakdeck: () => import('./breakdeck.mjs'),
  ionbath: () => import('./ionbath.mjs'),
  shardpad: () => import('./shardpad.mjs'),
  cellarium: () => import('./cellarium.mjs'),
  stillroom: () => import('./stillroom.mjs'),
  driftbank: () => import('./driftbank.mjs'),
  phasewell: () => import('./phasewell.mjs'),
  orbitloom: () => import('./orbitloom.mjs'),
  octaslice: () => import('./octaslice.mjs'),
  bufferbend: () => import('./bufferbend.mjs'),
  strataforge: () => import('./strataforge.mjs'),
  vitreous: () => import('./vitreous.mjs'),
  cracklebank: () => import('./cracklebank.mjs'),
  sluicebeat: () => import('./sluicebeat.mjs'),
  rivetroll: () => import('./rivetroll.mjs'),
  slipgate: () => import('./slipgate.mjs'),
  stonejar: () => import('./stonejar.mjs'),
  chalkline: () => import('./chalkline.mjs'),
  cirrusbay: () => import('./cirrusbay.mjs'),
  brackish: () => import('./brackish.mjs'),
  orbitrain: () => import('./orbitrain.mjs'),
  turnstile: () => import('./turnstile.mjs'),
  talus: () => import('./talus.mjs'),
  inkreef: () => import('./inkreef.mjs'),
  crossferry: () => import('./crossferry.mjs'),
  stitchpool: () => import('./stitchpool.mjs'),
  driftwood: () => import('./driftwood.mjs'),
  baylight: () => import('./baylight.mjs'),
  irisdrop: () => import('./irisdrop.mjs'),
  plumbline: () => import('./plumbline.mjs'),
  rucksack: () => import('./rucksack.mjs'),
  tidegate: () => import('./tidegate.mjs'),
  fingerpier: () => import('./fingerpier.mjs'),
  sandclock: () => import('./sandclock.mjs'),
  airbrush: () => import('./airbrush.mjs'),
  springbox: () => import('./springbox.mjs'),
  contourbay: () => import('./contourbay.mjs'),
  pillarchord: () => import('./pillarchord.mjs'),
  millwheel: () => import('./millwheel.mjs'),
  skyladder: () => import('./skyladder.mjs'),
  conduit: () => import('./conduit.mjs'),
  reedgate: () => import('./reedgate.mjs'),
  cliffshift: () => import('./cliffshift.mjs'),
  dicefall: () => import('./dicefall.mjs'),
  basinmap: () => import('./basinmap.mjs'),
  hammerfelt: () => import('./hammerfelt.mjs'),
  windsock: () => import('./windsock.mjs'),
  ribbonbend: () => import('./ribbonbend.mjs'),
  foamcurve: () => import('./foamcurve.mjs'),
  abyssal: () => import('./abyssal.mjs'),
  overtonemill: () => import('./overtonemill.mjs'),
  lightlog: () => import('./lightlog.mjs'),
  tideglass: () => import('./tideglass.mjs'),
  rockecho: () => import('./rockecho.mjs'),
  canyonchoir: () => import('./canyonchoir.mjs'),
  jetsteps: () => import('./jetsteps.mjs'),
  cleave: () => import('./cleave.mjs'),
  stairwell: () => import('./stairwell.mjs'),
  frostmill: () => import('./frostmill.mjs'),
  soundings: () => import('./soundings.mjs'),
  mossgrid: () => import('./mossgrid.mjs'),
  rainweir: () => import('./rainweir.mjs'),
  glassfin: () => import('./glassfin.mjs'),
}
