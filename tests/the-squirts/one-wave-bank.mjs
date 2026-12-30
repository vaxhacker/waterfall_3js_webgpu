// Only the lab build substitutes this module for the local asset service.
// PCM here is always in the source clock, even for a 96 kHz output test.
export const bank = { rows: [], audio: new Map(), delayed: new Map() }
export const getWave = id => bank.audio.get(id)
export const loadCatalog = async () => bank.rows
export const holdWave = () => {} // The lab holds every source for the duration of a run.
export async function loadWave(id) {
  if (bank.delayed.has(id)) await bank.delayed.get(id)
  const audio = getWave(id)
  if (!audio) throw Error('Missing test signal ' + id)
  return audio
}

// The installed instrument takes its programs from the selected recordings.
// Exercise the engine without adding lab programs to that catalog.
export const wavePrograms = [
  { name: 'Gated sample', patch: { mode: 0, gate: 1, attack: 4, decay: 48, sustain: 46, release: 90 } },
  { name: 'Reverse trim', patch: { mode: 0, start: 4, end: 91, reverse: 1, snap: 1, octave: -1, fine: 14 } },
  { name: 'Forward loop', patch: { mode: 1, loopStart: 21, loopEnd: 59, seam: 31, playTail: 1, glide: 29 } },
  { name: 'Reflect', patch: { mode: 1, pingPong: 1, reverse: 1, linkStart: 1, loopEnd: 82, voices: 2 } },
  { name: 'Scan', patch: { mode: 2, handoff: 0, position: 51, motion: 70, unison: 5, detune: 21, width: 82 } },
  { name: 'Fixed FM', patch: {
    mode: 2, fm: 1, fmFixed: 1, fmHz: 616, fmAmount: 46, fmEnv: 1, fmShape: 1,
    filter: 1, filterType: 1, cutoff: 380, slope: 1, drive: 9, pitchEnv: 1, pitchAmount: -7,
  } },
  { name: 'Six routes', patch: {
    mode: 2, bendRange: 12, fm: 1, fmRatio: 1.5, filter: 1, filterEnv: 1, cutoff: 2200,
    lfo1Sync: 1, lfo1Division: 3, lfo2Shape: 4, lfo2Rate: 11, modAmount: 84,
    route1Source: 1, route1Target: 2, route1Depth: 47,
    route2Source: 2, route2Target: 0, route2Depth: -31,
    route3Source: 8, route3Target: 3, route3Depth: 20,
    route4Source: 6, route4Target: 1, route4Depth: 5,
    route5Source: 9, route5Target: 5, route5Depth: -50,
    route6Source: 10, route6Target: 7, route6Depth: 7,
  } },
]
