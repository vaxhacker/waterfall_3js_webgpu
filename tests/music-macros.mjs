import assert from 'node:assert/strict'
import { test } from 'node:test'

// Check automatically selected Music parts and the original Return B
// gesture. User-authored assignments have their own contract.
export function musicMacroChecks(m) {
  function scene(name) {
    const i = m.presets.findIndex(p => p.name === name)
    assert.notEqual(i, -1, name)
    return m.preset(i)
  }
  const keys = s => new Set(m.macros(s).slice(m.primaryMacroCount)
    .flatMap(slot => slot.targets.map(t => t.key)))

  test('Music follows a sounding strip through dry, mute, solo and return-only monitoring', () => {
    const s = scene('Jade Monsoon')
    const hasGrains = patch => keys({ ...s, ...patch }).has('audioGrainSize')
    assert.ok(hasGrains({}))
    assert.ok(!hasGrains({ audioMixGrainsMute: 1 }))
    assert.ok(!hasGrains({ audioMixFallsSolo: 1 }))
    const quiet = { audioMixGrainsDry: -60, audioMixGrainsTapeA: -60, audioMixGrainsTapeB: -60 }
    assert.ok(!hasGrains(quiet))
    const wet = { ...quiet, audioMixGrainsTapeB: -6, audioTapeBLevel: -12, audioTapeBSolo: 1 }
    assert.ok(hasGrains(wet))
    assert.ok(!hasGrains({ ...wet, audioTapeBLevel: -60 }))
    assert.ok(!hasGrains({ ...wet, audioTapeBMute: 1 }))
    assert.ok(!hasGrains({ ...wet, audioMixGrainsMute: 1 }))
    assert.ok(!hasGrains({ ...wet, audioTapeBSolo: 0, audioTapeASolo: 1 }))
    assert.ok(!hasGrains({ audioTapeBSolo: 1, audioMixGrainsTapeB: -60 }))
  })

  test('Room colour requires a real send into the active Return B generator', () => {
    const s = { ...scene('Golden Hour'), audioMixBirdsSolo: 1, audioMixBirdsTapeB: -8 }
    const room = patch => keys({ ...s, ...patch }).has('audioDamping')
    assert.ok(room({}))
    assert.ok(!room({ audioMixBirdsTapeB: -60 }))
    assert.ok(!room({ audioMixBirdsMute: 1 }))
    assert.ok(!room({ audioBirdsong: 0, audioCalls: 0, audioMacaw: 0 }))
    assert.ok(!room({ audioReturnReverbBypass: 1 }))
    assert.ok(!room({ audioTapeBMute: 1 }))
    assert.ok(!room({ audioTapeASolo: 1 }))
  })

  test('A recorded field loop follows the shared water tide, while APOLLO has its own signal path', () => {
    const base = { ...scene('Ice Cathedral'), audioRoar: 0, audioSpray: 0, audioDrops: 0,
      audioField: 30, audioMixFallsMute: 1 }
    assert.ok(keys(base).has('audioCycle'))
    assert.ok(!keys({ ...base, audioMixFieldMute: 1 }).has('audioCycle'))
    assert.ok(!keys({ ...base, audioField: 0, audioApollo: 40 }).has('audioCycle'))
    assert.ok(!keys({ ...base, audioSwell: 0 }).has('audioCycle'))
    assert.ok(keys({ ...base, audioField: 0, audioMixFallsMute: 0, audioDrops: 20 }).has('audioCycle'))
  })

  test('Music avoids inactive resonance, bass-only key spread and global swing on straight Rings', () => {
    const grains = scene('Jade Monsoon')
    assert.ok(keys(grains).has('audioGrainQ'))
    assert.ok(!keys({ ...grains, audioResonance: 0 }).has('audioGrainQ'))
    const synth = scene('Terminal Velocity')
    assert.ok(keys(synth).has('audioSynthWidth'))
    assert.ok(!keys({ ...synth, audioSynthKeys: 0 }).has('audioSynthWidth'))
    const bell = keys(scene('The Bell in the Leaf'))
    assert.ok(bell.has('audioSynthSweep'))
    assert.ok(!bell.has('audioSynthWidth'))
    // Every strike here lands on a quarter note or a lane's first pulse.
    // Accent leaves all of them unchanged and swing moves a different bus.
    for (const name of ['Gravity Rose', 'Four Stacks', 'Three Lanterns']) {
      const part = keys(scene(name))
      assert.ok(part.has('audioRhythmDecay'), name)
      assert.ok(!part.has('audioAccent') && !part.has('audioSwing'), name)
    }
  })

  test('An empty auxiliary cannot carry a wet-only gesture, while parallel processors can', () => {
    const base = { ...scene('Jade Monsoon'), audioMixGrainsDry: -60,
      audioMixGrainsTapeA: -60, audioMixGrainsTapeB: -6, audioTapeBLevel: -12,
      audioTapeBSolo: 1, audioReturnReverbBypass: 1, audioTapeBHeadBypass: 1 }
    const passes = (rack, patch = {}) =>
      keys({ ...base, effectChains: { TapeB: rack }, ...patch }).has('audioGrainSize')
    assert.ok(!passes([]))
    assert.ok(!passes(['Tape', 'EQ', 'Glue']))
    assert.ok(passes(['Tape'], { audioTapeBHeadBypass: 0 }))
    assert.ok(passes([], { audioToneTapeBHigh: 2 }))
    assert.ok(!passes([], { audioToneTapeBHigh: 2, audioToneTapeBBypass: 1 }))
    assert.ok(passes(['EQ'], { audioTapeBBass: 2 }))
    assert.ok(!passes(['EQ'], { audioTapeBBass: 2, audioTapeBBypass: 1 }))
    assert.ok(passes(['Reverb'], { audioFxTapeBReverbMix: 40, audioFxTapeBReverbBypass: 0 }))
    assert.ok(!passes(['Reverb'], { audioFxTapeBReverbMix: 0, audioFxTapeBReverbBypass: 0 }))
    assert.ok(passes(['Glue'], { audioFxTapeBGlueMix: 25, audioFxTapeBGlueBypass: 0 }))
    assert.ok(!passes(['Glue'], { audioFxTapeBGlueMix: 25, audioFxTapeBGlueBypass: 1 }))
    assert.ok(passes(['BLKH0LE'], { audioFxTapeBHoleMix: 30, audioFxTapeBHoleBypass: 0 }))
    assert.ok(!passes(['BLKH0LE'], { audioFxTapeBHoleMix: 30, audioFxTapeBHoleBypass: 1 }))
  })

  test('An active but empty multitap pattern keeps a wet-only Return A silent', () => {
    const wet = { ...scene('Jade Monsoon'), audioMixGrainsDry: -60,
      audioMixGrainsTapeA: -6, audioMixGrainsTapeB: -60, audioTapeALevel: -9,
      audioTapeASolo: 1, audioReturnEchoBypass: 0, audioReturnEchoMode: 1,
      effectChains: { TapeA: ['Tape'] }, audioTapeAHeadBypass: 0 }
    for (let n = 1; n <= 16; n++) wet[`audioReturnEchoTap${n}Level`] = 0
    assert.ok(!keys(wet).has('audioGrainSize'))
    assert.ok(keys({ ...wet, audioReturnEchoTap16Level: 25 }).has('audioGrainSize'))
    assert.ok(keys({ ...wet, audioReturnEchoMode: 0 }).has('audioGrainSize'))
    assert.ok(keys({ ...wet, audioReturnEchoBypass: 1 }).has('audioGrainSize'))
  })

  test('Rings need pulses on an open lane and Drums need a sounding kit', () => {
    const rings = scene('Infinite Fold')
    const rhythm = patch => keys({ ...rings, ...patch }).has('audioRhythmDecay')
    assert.ok(rhythm({}))
    assert.ok(!rhythm({ audioRing1Level: 0, audioRing2Level: 0, audioRing3Level: 0 }))
    assert.ok(!rhythm({ audioRing1Pulses: 0, audioRing2Pulses: 0, audioRing3Pulses: 0 }))
    assert.ok(!rhythm({ audioRing1Level: 0, audioRing2Pulses: 0, audioRing3Pulses: 0 }))
    assert.ok(rhythm({ audioRing1Level: 0, audioRing2Pulses: 1 }))
    const kit = scene('A Thousand Green Tomorrows')
    const drum = patch => keys({ ...kit, ...patch }).has('audioBreakDecay')
    assert.ok(drum({}))
    assert.ok(!drum({ audioBreakKick: 0, audioBreakSnare: 0, audioBreakHats: 0, audioPulse: 20 }))
    assert.ok(drum({ audioBreakKick: 0, audioBreakSnare: 5, audioBreakHats: 0 }))
    const silent = {}
    for (let n = 1; n <= 8; n++) silent[`audioBreakVelocity${n}`] = 0
    assert.ok(!drum(silent))
  })

  test('An otherwise silent synth needs a live detector or an independent score lane', () => {
    const synth = scene('The Bell in the Leaf')
    const sweep = patch => keys({ ...synth, ...patch }).has('audioSynthSweep')
    assert.ok(sweep({}))
    assert.ok(!sweep({ sceneDepth: 0 }))
    assert.ok(!sweep({ routeAmounts: { audioSynth: { 16: 0 } } }))
    assert.ok(!sweep({ routeAmounts: { audioSynth: { 16: -0.5 } } }))
    assert.ok(sweep({ audioSynth: 20, sceneDepth: 0 }))
    assert.ok(sweep({ sceneDepth: 0, chainDepth: 0, chainLanes: { audioSynth: 30 } }))
    assert.ok(!sweep({ chainLanes: {}, chainDepth: 0 }))
    assert.ok(sweep({ chainLanes: {}, chainDepth: 15 }))
    const range = min => ({ audioSynth: { 16: { min, max: 40, scale: 1, curve: 1 } } })
    assert.ok(!sweep({ sceneDepth: 0, routeRanges: range(0) }))
    assert.ok(sweep({ sceneDepth: 0, routeRanges: range(10) }))
  })

  test('A Return B parked before the first gesture stays off through every preset', () => {
    const open = scene('Golden Hour')
    const base = { ...open, audioTapeBLevel: -60 }
    const last = m.macros(base)[7].targets.map(t => t.key)
    assert.ok(last.includes('audioCutoff'))
    assert.ok(!last.includes('audioTapeBLevel'))
    assert.ok(m.macros(open)[7].targets.some(t => t.key === 'audioTapeBLevel'))
    for (const { positions } of m.macroPresets(base)) {
      const next = m.applyPatch(base, m.macroPresetPatch(positions, positions.length))
      assert.equal(next.audioTapeBLevel, -60)
    }
  })
}
