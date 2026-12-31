import { renderWave, type WavePosition } from '@waterfallmusic/sdk/devices/one-engine'
import { initialWave, waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { toneAudio, waveTones } from '@waterfallmusic/sdk/devices/one-tones'
import {
  inputNotes,
  playerNotes,
  type AudioFrame,
  type Device,
  type Face,
  type Hit,
  type Patch,
} from '@waterfallmusic/sdk/devices/types'

// Keep a small position trace with the scheduled pass. A project, its export
// and a browser preview never share a player. Do not retain any PCM buffers.
const traces = playerNotes<{
  patch: Patch
  tempo: number
  root: number
  length: number
  notes: readonly Hit[]
  stride: number
  frames: number[]
  framesPerStep: number
  points: (WavePosition | undefined)[]
}>()

function record(patch: Patch, frame: AudioFrame) {
  const { player, channel, tempo, root, length, rate } = frame
  if (!player || !frame.scheduled || frame.part) return
  const trace = {
    patch,
    tempo,
    root,
    length,
    notes: inputNotes(frame),
    framesPerStep: (rate * 15) / tempo,
    stride: Math.max(1, Math.round(rate / 50)),
    frames: [],
    points: [],
  }
  traces(player).set(channel, trace)
  return trace
}

function playhead(face: Face) {
  const { player, audition, channel, patch, tempo, now } = face
  if (!player || audition?.events !== player || !now) return
  const tick = now()
  if (tick < 0) return
  const run = traces(player).get(channel)
  if (!run || run.tempo !== tempo || run.root !== audition.root || face.length % run.length) return
  // The track can repeat sooner than the song. Seek directly in its own pass.
  const frame = Math.round((tick % run.length) * run.framesPerStep)
  // In addition to the regular samples, the trace contains note edges.
  // A seek can go backwards or cross the end of the pass.
  let lo = 0,
    hi = run.frames.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (run.frames[mid]! <= frame) lo = mid + 1
    else hi = mid
  }
  const at = run.points[lo - 1]
  if (!at || waveDials.some(({ key, value }) => (patch[key] ?? value) !== (run.patch[key] ?? value))) return
  const hit = inputNotes(face)[at.index]
  if (!hit || JSON.stringify(hit) !== JSON.stringify(run.notes[at.index])) return
  return at
}

function program(name: string, tone: number, patch: Patch) {
  return { name, patch: { ...initialWave, tone, root: waveTones[tone]!.root, ...patch } }
}

export const oneWave: Device = {
  id: 'onewave',
  panelOnly: true,
  title: 'One Wave',
  kind: 'instrument',
  help: 'Play a built-in tone once, loop part of it or sustain its attack with a moving wavetable.',
  accent: '#97f4cd',
  surface: '#0c2429',
  dials: waveDials,
  presets: [
    program('Round horizon', 0, { mode: 2 }),
    program('Tine drop', 6, {
      mode: 0,
      attack: 1,
      decay: 530,
      sustain: 18,
      filter: 1,
      cutoff: 2100,
      filterEnv: 1,
      filterAmount: 24,
      filterDecay: 190,
      filterSustain: 0,
    }),
    program('Reed current', 3, {
      mode: 1,
      loopStart: 5,
      loopEnd: 17,
      seam: 24,
      attack: 35,
      release: 440,
      route1Source: 1,
      route1Target: 1,
      route1Depth: 1,
      lfo1Fade: 350,
      lfo1Rate: 5.2,
    }),
  ],
  render(patch, frame) {
    renderWave(patch, frame, toneAudio(patch.tone!), record(patch, frame))
    // The pass can loop while notes still sound. Close it over two milliseconds.
    const { left, right, rate } = frame
    const edge = Math.min(left.length, Math.round(rate * 0.002))
    for (let i = 0; i < edge; i++) {
      const at = left.length - 1 - i
      left[at] = (left[at]! * i) / edge
      right[at] = (right[at]! * i) / edge
    }
  },
  face: face =>
    face.html`<music-one-wave .patch=${face.patch} .change=${face.change} .tempo=${face.tempo} .playhead=${playhead(face)}></music-one-wave>`,
}
