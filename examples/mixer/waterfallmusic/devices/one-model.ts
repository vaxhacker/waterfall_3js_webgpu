import type { Dial, Patch } from '@waterfallmusic/sdk/devices/types'

export type WaveAudio = Float32Array[]
export interface WaveRow {
  id: string
  title: string
  pack: string
  family: string
  root: number
  cents: number
  seconds: number
  channels: number
  credit: string
  pick: string
  bank?: string
  program?: Patch
}
const field = (key: string, label: string, min: number, max: number, value: number, step = 1): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step,
})
// Two exact uint32s preserve the catalog identifier in the host's numeric
// patch format. Reordering the library cannot change an existing song.
const preWarpDials: Dial[] = [
  field('assetHi', 'Sound ID high', 0, 0xffffffff, 0xa9555bf9),
  field('assetLo', 'Sound ID low', 0, 0xffffffff, 0x001312ac),
  field('mode', 'Playback', 0, 2, 2),
  field('root', 'Root', 12, 108, 36),
  field('tune', 'Tune', -100, 100, -1),
  field('start', 'Start', 0, 99, 0, 0.1),
  field('end', 'End', 1, 100, 100, 0.1),
  field('reverse', 'Reverse', 0, 1, 0),
  field('gate', 'Gate', 0, 1, 0),
  field('position', 'Position', 0, 100, 22),
  field('motion', 'Motion', 0, 100, 18),
  field('handoff', 'Keep attack', 0, 800, 170, 5),
  field('loopStart', 'Loop start', 0, 98, 28),
  field('loopEnd', 'Loop end', 2, 100, 68),
  field('seam', 'Crossfade', 0, 65, 12),
  field('attack', 'Attack', 1, 5000, 3),
  field('decay', 'Decay', 1, 5000, 290),
  field('sustain', 'Sustain', 0, 100, 84),
  field('release', 'Release', 1, 10000, 220),
  field('filter', 'Filter', 0, 1, 0),
  field('cutoff', 'Cutoff', 50, 20000, 20000, 10),
  field('res', 'Resonance', 0.4, 8, 0.71, 0.01),
  field('level', 'Volume', 0, 100, 42),
  field('pan', 'Pan', -100, 100, 0),
  field('fine', 'Fine tune', -100, 100, 0),
  field('snap', 'Snap', 0, 1, 0),
  field('pingPong', 'Ping-pong', 0, 1, 0),
  field('linkStart', 'Link start', 0, 1, 0),
  field('playTail', 'Play tail', 0, 1, 0),
  field('unison', 'Unison', 1, 5, 1),
  field('detune', 'Detune', 0, 50, 9),
  field('width', 'Stereo width', 0, 100, 70),
  field('octave', 'Octave', -3, 3, 0),
  field('transpose', 'Transpose', -24, 24, 0),
  field('bendRange', 'Bend range', 1, 48, 2),
  field('voices', 'Voices', 1, 8, 8),
  field('glide', 'Glide', 0, 1500, 0),
  field('retrigger', 'Retrigger', 0, 1, 0),
  field('velocity', 'Velocity', 0, 100, 100),
  field('tracking', 'Key scale', 0, 100, 100),
  field('filterType', 'Filter type', 0, 3, 0),
  field('slope', 'Slope', 0, 1, 0),
  field('drive', 'Drive', 0, 24, 0, 0.1),
  field('keyTrack', 'Key tracking', -100, 100, 0),
  field('filterVel', 'Filter velocity', -100, 100, 0),
  field('ampCurve', 'Amp curve', -100, 100, 0),
  field('filterEnv', 'Filter envelope', 0, 1, 0),
  field('filterAmount', 'Filter amount', -96, 96, 36, 0.1),
  field('pitchEnv', 'Pitch envelope', 0, 1, 0),
  field('pitchAmount', 'Pitch amount', -48, 48, 12, 0.1),
  field('fm', 'FM', 0, 1, 0),
  field('fmAmount', 'FM amount', 0, 100, 18, 0.1),
  field('fmRatio', 'FM ratio', 0.125, 16, 2, 0.125),
  field('fmFine', 'FM fine', -100, 100, 0),
  field('fmShape', 'FM shape', 0, 3, 0),
  field('fmEnv', 'FM envelope', 0, 1, 0),
  field('fmFixed', 'Fixed frequency', 0, 1, 0),
  field('fmHz', 'FM frequency', 1, 8000, 440),
  field('modAmount', 'Mod amount', 0, 200, 100),
  field('filterAttack', 'Filter attack', 0, 5000, 5),
  field('filterDecay', 'Filter decay', 1, 5000, 460),
  field('filterSustain', 'Filter sustain', 0, 100, 20),
  field('filterRelease', 'Filter release', 1, 10000, 330),
  field('filterCurve', 'Filter curve', -100, 100, 0),
  field('pitchAttack', 'Pitch attack', 0, 5000, 0),
  field('pitchDecay', 'Pitch decay', 1, 5000, 120),
  field('pitchSustain', 'Pitch sustain', 0, 100, 0),
  field('pitchRelease', 'Pitch release', 1, 10000, 90),
  field('pitchCurve', 'Pitch curve', -100, 100, 0),
  field('fmAttack', 'FM attack', 0, 5000, 4),
  field('fmDecay', 'FM decay', 1, 5000, 300),
  field('fmSustain', 'FM sustain', 0, 100, 10),
  field('fmRelease', 'FM release', 1, 10000, 180),
  field('fmCurve', 'FM curve', -100, 100, 0),
  field('lfo1Shape', 'LFO 1 shape', 0, 4, 0, 1),
  field('lfo1Rate', 'LFO 1 rate', 0.01, 32, 4.5, 0.01),
  field('lfo1Sync', 'LFO 1 sync', 0, 1, 0, 1),
  field('lfo1Division', 'LFO 1 division', 0, 7, 3, 1),
  field('lfo1Depth', 'LFO 1 depth', 0, 100, 100, 1),
  field('lfo1Fade', 'LFO 1 fade', 0, 5000, 0, 1),
  field('lfo1Retrig', 'LFO 1 retrig', 0, 1, 1, 1),
  field('lfo2Shape', 'LFO 2 shape', 0, 4, 1, 1),
  field('lfo2Rate', 'LFO 2 rate', 0.01, 32, 0.38, 0.01),
  field('lfo2Sync', 'LFO 2 sync', 0, 1, 0, 1),
  field('lfo2Division', 'LFO 2 division', 0, 7, 5, 1),
  field('lfo2Depth', 'LFO 2 depth', 0, 100, 100, 1),
  field('lfo2Fade', 'LFO 2 fade', 0, 5000, 0, 1),
  field('lfo2Retrig', 'LFO 2 retrig', 0, 1, 1, 1),
  field('route1Source', 'Route 1 source', 0, 10, 0),
  field('route1Target', 'Route 1 target', 0, 7, 0),
  field('route1Depth', 'Route 1 depth', -100, 100, 0),
  field('route2Source', 'Route 2 source', 0, 10, 0),
  field('route2Target', 'Route 2 target', 0, 7, 0),
  field('route2Depth', 'Route 2 depth', -100, 100, 0),
  field('route3Source', 'Route 3 source', 0, 10, 0),
  field('route3Target', 'Route 3 target', 0, 7, 0),
  field('route3Depth', 'Route 3 depth', -100, 100, 0),
  field('route4Source', 'Route 4 source', 0, 10, 0),
  field('route4Target', 'Route 4 target', 0, 7, 0),
  field('route4Depth', 'Route 4 depth', -100, 100, 0),
  field('route5Source', 'Route 5 source', 0, 10, 0),
  field('route5Target', 'Route 5 target', 0, 7, 0),
  field('route5Depth', 'Route 5 depth', -100, 100, 0),
  field('route6Source', 'Route 6 source', 0, 10, 0),
  field('route6Target', 'Route 6 target', 0, 7, 0),
  field('route6Depth', 'Route 6 depth', -100, 100, 0),
]
// Saved songs include every dial available when written. Keep the pre-Warp
// set intact so incomplete current patches cannot pass as older songs.
export const preWarpWaveKeys: readonly string[] = preWarpDials.map(d => d.key)
const classicDials: Dial[] = [
  ...preWarpDials,
  field('warp', 'Warp', 0, 4, 0),
  field('warpBeats', 'Warp beats', 0.0625, 256, 4, 0.0625),
  field('warpStyle', 'Warp style', 0, 5, 0),
  field('grainMs', 'Grain size', 8, 120, 45),
  field('warpAnchor', 'Source marker', 5, 95, 50, 0.1),
  field('warpTarget', 'Output marker', 5, 95, 50, 0.1),
  field('pitchInitial', 'Pitch initial', 0, 100, 0),
  field('pitchPeak', 'Pitch peak', 0, 100, 100),
  field('pitchEnd', 'Pitch end', 0, 100, 0),
  field('pitchLoop', 'Pitch loop', 0, 1, 0),
]
export const classicWaveKeys: readonly string[] = classicDials.map(d => d.key)
export const stretchDials = [
  field('warpRatio', 'Stretch', 25, 800, 100, 0.1),
  field('warpQuality', 'Alignment quality', 0, 2, 1),
  field('warpProtect', 'Attack protection', 0, 100, 50),
  field('warpRepeats', 'Repeats', 1, 8, 3),
  field('warpGate', 'Slice gate', 10, 100, 76),
  field('warpDensity', 'Density', 2, 8, 4),
  field('warpSpray', 'Spray', 0, 200, 40),
  field('warpDrift', 'Pitch drift', 0, 100, 12),
  field('warpReverse', 'Reverse mix', 0, 100, 85),
]
export const waveDials: Dial[] = [...classicDials, ...stretchDials]
export const originalWaveKeys: readonly string[] = [
  'assetHi',
  'assetLo',
  'mode',
  'root',
  'tune',
  'start',
  'end',
  'reverse',
  'gate',
  'position',
  'motion',
  'handoff',
  'loopStart',
  'loopEnd',
  'seam',
  'attack',
  'decay',
  'sustain',
  'release',
  'filter',
  'cutoff',
  'res',
  'level',
  'pan',
]
export const initialWave: Patch = Object.fromEntries(waveDials.map(f => [f.key, f.value]))
export function idFor(p: Patch) {
  return 'lw-' + [p.assetHi!, p.assetLo!].map(n => n.toString(16).padStart(8, '0')).join('')
}
export function patchForSound(row: WaveRow): Patch {
  return {
    ...initialWave,
    mode: row.family === 'Drums' || row.pick === 'Percussion' ? 0 : 2,
    root: row.root,
    tune: row.cents,
    ...row.program,
    assetHi: parseInt(row.id.slice(3, 11), 16),
    assetLo: parseInt(row.id.slice(11), 16),
  }
}
export function normalizeWave(p: Patch): Patch {
  const next: Patch = {}
  for (const f of waveDials) {
    const value = p[f.key] ?? f.value
    if (!Number.isFinite(value)) throw new RangeError('Invalid ' + f.label)
    next[f.key] = Math.min(f.max, Math.max(f.min, Number((Math.round(value / f.step) * f.step).toFixed(4))))
  }
  next.start = Math.min(next.start!, Number((next.end! - 1).toFixed(1)))
  next.loopStart = Math.min(next.loopStart!, next.loopEnd! - 2)
  return next
}
