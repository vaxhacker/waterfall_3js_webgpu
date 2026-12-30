// A moving control and a serialized value can still be wired to dead DSP.
// Surround each parameter with a patch where that parameter should be audible.
// Re-render the baseline before changing only the named parameter.
import assert from 'node:assert/strict'

const common = {
  root: 57,
  start: 3.7,
  end: 96,
  mode: 1,
  loopStart: 11,
  loopEnd: 36,
  gate: 1,
  seam: 5,
  attack: 6,
  decay: 23,
  sustain: 65,
  release: 77,
  level: 55,
  filter: 1,
  cutoff: 1200,
  filterEnv: 1,
  filterAttack: 8,
  filterDecay: 24,
  filterSustain: 55,
  filterRelease: 44,
  filterAmount: 12,
  pitchEnv: 1,
  pitchAttack: 11,
  pitchDecay: 22,
  pitchSustain: 30,
  pitchRelease: 48,
  pitchAmount: 2,
  fm: 1,
  fmAmount: 23,
  fmEnv: 1,
  fmAttack: 7,
  fmDecay: 21,
  fmSustain: 60,
  fmRelease: 39,
  route1Source: 1,
  route1Target: 5,
  route1Depth: 20,
  route2Source: 2,
  route2Target: 1,
  route2Depth: 14,
}
function scene(key) {
  if (key === 'gate') return { mode: 0 }
  if (/^(position|handoff|motion|unison|width|detune)$/.test(key))
    return { mode: 2, handoff: 0, unison: 3, detune: 19, width: 55 }
  if (key === 'warpRatio') return { mode: 0, warp: 4 }
  if (key === 'warpProtect') return { mode: 0, warp: 2, warpBeats: 0.5, warpStyle: 2, warpTarget: 72 }
  if (/^warp(Repeats|Gate)$/.test(key)) return { mode: 0, warp: 4, warpStyle: 3 }
  if (/^warp(Spray|Drift|Density)$/.test(key)) return { mode: 0, warp: 4, warpStyle: 4 }
  if (key === 'warpReverse') return { mode: 0, warp: 4, warpStyle: 5 }
  if (/^(warp|grainMs)/.test(key)) return { mode: 0, warp: 2, warpBeats: 0.5, warpAnchor: 35, warpTarget: 55 }
  if (key === 'fmHz') return { fmFixed: 1 }
  if (/Division$/.test(key)) return { [key.slice(0, 4) + 'Sync']: 1 }
  if (key.startsWith('route')) {
    const row = key.slice(0, 6)
    return { [row + 'Target']: 5, [row + 'Source']: 6, [row + 'Depth']: 35 }
  }
  return {}
}
const alternate = {
  mode: 2,
  start: 11,
  end: 68,
  loopStart: 27,
  loopEnd: 59,
  root: 52,
  octave: 1,
  fine: 17,
  transpose: 4,
  tune: 28,
  bendRange: 12,
  voices: 1,
  snap: 1,
  width: 0,
  glide: 72,
  warp: 0,
  attack: 32,
  release: 23,
  pitchEnd: 100,
  pitchPeak: 47,
  pitchInitial: 63,
  pitchLoop: 1,
  filterType: 2,
  cutoff: 550,
  fmShape: 1,
  fmHz: 735,
  fmRatio: 3,
  warpStyle: 1,
  lfo1Shape: 2,
  lfo2Shape: 2,
  lfo1Division: 0,
  lfo2Division: 0,
  position: 59,
  handoff: 100,
}

export function effectTests(kit, device, audio) {
  const rate = 48000
  const make = n => new Float32Array(n)
  function render(patch, live) {
    const left = make(20000),
      right = make(left.length)
    if (live) {
      // Bend range acts on performance wheels. Saved note curves already
      // specify semitones and are deliberately independent of this setting.
      const reader = new kit.Reader(rate)
      reader.receive({
        type: 'load',
        s: kit.settingsFor(patch),
        bank: { table: make(0), usable: false },
        audio,
      })
      reader.receive({ type: 'expression', bend: 65, wheel: 0, pressure: 0 })
      reader.receive({ type: 'down', key: 'one', midi: 59, velocity: 90 })
      reader.render(left, right)
    } else {
      const notes = [
        [0, 1.45, 54, 97],
        [0.38, 0.8, 62, 71],
        [0.72, 1.07, 62, 87],
      ].map(([at, length, note, velocity]) => ({ at, length, note, velocity }))
      device.render(patch, {
        channel: 1,
        tempo: 121,
        length: 4,
        rate,
        left,
        right,
        root: 440,
        scheduled: true,
        notes,
        controls: [{ at: 0, cc: 1, value: 97 }],
        sources: [],
      })
    }
    return [left, right]
  }
  const result = {}
  const inert = []
  for (const { key, min, max } of device.dials) {
    if (key === 'assetHi' || key === 'assetLo') continue
    const before = kit.patchFor(device, { ...common, ...scene(key) })
    const after = kit.patchFor(device, {
      ...before,
      [key]: alternate[key] ?? (before[key] === min ? max : min),
    })
    assert.notEqual(before[key], after[key], key)
    const a = render(before, key === 'bendRange')
    assert.deepEqual(render(before, key === 'bendRange'), a, key + ' unstable baseline')
    const b = render(after, key === 'bendRange')
    let energy = 0,
      peak = 0
    for (let ch = 0; ch < 2; ch++)
      for (let i = 0; i < a[ch].length; i++) {
        const delta = Math.abs(a[ch][i] - b[ch][i])
        peak = Math.max(peak, delta)
        energy += delta * delta
      }
    const rms = Math.sqrt(energy / (2 * a[0].length))
    if (!(Number.isFinite(rms) && rms > 1e-7)) inert.push(key)
    result[key] = { from: before[key], to: after[key], peak, rms }
  }
  assert.deepEqual(inert, [], 'No measurable output change for ' + inert.join(', '))
  return result
}
