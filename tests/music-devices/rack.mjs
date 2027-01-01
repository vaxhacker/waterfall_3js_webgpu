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

// Pin the saved control names independently of the DSP's own lookup table.
export const guitarStages = new Map([
  ['pedal', { prefix: 'audioPedal', programs: 4 }],
  ['amp', { prefix: 'audioAmp', programs: 8 }],
  ['cabinet', { prefix: 'audioCab', programs: 11 }],
])

// Reuse the stereo probe after its wet pass. Both dry modes must pass the
// original samples exactly, even with nonzero trim or a mono wet circuit.
export function checkDry(d, patch, frame, input, guitarBypassed) {
  const { prefix } = guitarStages.get(d.id)
  const mix = prefix + 'Mix', bypass = prefix + 'Bypass'
  assert.equal(guitarBypassed(d.id, patch), false)
  for (const [dry, label] of [[{ [bypass]: 1 }, 'bypass'], [{ [mix]: 0 }, 'zero mix']]) {
    const values = { ...patch, ...dry, [prefix + 'Trim']: 9 }
    if (d.id !== 'pedal') values[prefix + 'Mono'] = 1
    assert.equal(guitarBypassed(d.id, values), true, label)
    const left = input.l.slice(), right = input.r.slice()
    d.render(Object.freeze(values), { ...frame, left, right })
    assert.deepEqual(left, input.l, label + ' left')
    assert.deepEqual(right, input.r, label + ' right')
  }
}

// Exercise two copies of the same stage. Loading any program on the first
// strip must preserve its own mix and bypass without altering the other copy.
function checkGuitar(d, StepSequence) {
  const { prefix } = guitarStages.get(d.id)
  const score = new StepSequence()
  const controls = { [prefix + 'Mix']: 37, [prefix + 'Bypass']: 1 }
  if (d.id !== 'pedal') controls[prefix + 'Mono'] = 1
  if (d.id === 'amp') Object.assign(controls, { audioAmpInput: 1, audioAmpOutputModel: 1 })
  if (d.id !== 'cabinet') {
    controls[`${prefix}Quality`] = 2
    controls[`${prefix}Recovery`] = 63
  }
  for (const channel of [4, 5]) score.editChain(channel, { add: d.id })
  score.editChain(4, { configure: d.id, patch: controls })
  const neighbor = score.chain(5)
  for (const { name, patch } of d.presets) {
    score.editChain(4, { configure: d.id, patch })
    const current = score.chain(4)
    assert.deepEqual(current.patches[d.id], { ...patch, ...controls }, name)
    const copy = new StepSequence()
    copy.setChain(4, JSON.parse(JSON.stringify(current)))
    assert.deepEqual(copy.chain(4), current, name)
    assert.deepEqual(score.chain(5), neighbor, name)
  }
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
  riffle: () => import('./riffle.mjs'),
  soundings: () => import('./soundings.mjs'),
  mossgrid: () => import('./mossgrid.mjs'),
  rainweir: () => import('./rainweir.mjs'),
  glassfin: () => import('./glassfin.mjs'),
  legowelt(d, StepSequence) {
    const kits = d.dials.find(f => f.key === 'preset').choices
    assert.deepEqual(d.presets.map(p => p.name), kits)
    for (const [i, { name, patch }] of d.presets.entries()) {
      const score = new StepSequence()
      score.editChain(4, { add: d.id })
      score.editChain(4, { configure: d.id, patch })
      const copy = new StepSequence()
      copy.setChain(4, JSON.parse(JSON.stringify(score.chain(4))))
      const restored = copy.chain(4).patches[d.id]
      assert.equal(restored.preset, i, name)
      for (const [key, value] of Object.entries(patch)) assert.equal(restored[key], value, name + ' ' + key)
    }
  },
  onewave(d, StepSequence) {
    const score = new StepSequence()
    score.clock(137, 8)
    score.setStep(4, 1, { note: 53, velocity: 84, gate: 81 })
    score.editChain(4, { add: d.id })
    assert.deepEqual(d.presets.map(p => p.patch.mode).sort(), [0, 1, 2])
    for (const { name, patch } of d.presets) {
      score.editChain(4, { configure: d.id, patch })
      const chain = score.chain(4)
      assert.deepEqual(chain.patches[d.id], patch, name)
      const copy = new StepSequence()
      copy.setChain(4, JSON.parse(JSON.stringify(chain)))
      assert.deepEqual(copy.chain(4), chain, name)
    }
  },
  pedal: checkGuitar,
  amp: checkGuitar,
  cabinet: checkGuitar,
}
