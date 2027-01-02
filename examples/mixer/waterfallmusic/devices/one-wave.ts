import { renderWave, type WavePosition } from '@waterfallmusic/sdk/devices/one-engine'
import { initialWave, waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { toneAudio, waveTones } from '@waterfallmusic/sdk/devices/one-tones'
import {
  endLoop,
  inputNotes,
  playerNotes,
  slotKey,
  type AudioFrame,
  type Device,
  type Face,
  type Hit,
  type Patch,
  type Score,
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
}>('onewave')

function record(patch: Patch, frame: AudioFrame) {
  const { player, tempo, root, length, rate } = frame
  if (!player || !frame.scheduled || frame.part) return
  const trace = {
    patch,
    tempo,
    root,
    // A continuous render contains several laps. The panel clock still
    // covers one, including when the channel tiles inside a longer song.
    length: frame.starts?.[1] ? Math.round((frame.starts[1] * tempo) / (rate * 15)) : length,
    notes: inputNotes(frame),
    framesPerStep: (rate * 15) / tempo,
    stride: Math.max(1, Math.round(rate / 50)),
    frames: [],
    points: [],
  }
  traces(player).set(slotKey(frame), trace)
  return trace
}

function sameCurve(a?: number[], b?: number[]) {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

// The displayed score and the rendered pass are independent snapshots.
// Property order can change between them. Compare the musical values on
// each pulse without allocating two strings or hiding an edited curve.
function sameHit(a: Hit, b: Hit) {
  return (
    a.at === b.at &&
    a.length === b.length &&
    a.note === b.note &&
    a.velocity === b.velocity &&
    a.lane === b.lane &&
    a.articulation === b.articulation &&
    a.channelSlide === b.channelSlide &&
    a.releaseVelocity === b.releaseVelocity &&
    a.bend === b.bend &&
    a.pressure === b.pressure &&
    a.timbre === b.timbre &&
    sameCurve(a.curves?.bend, b.curves?.bend) &&
    sameCurve(a.curves?.pressure, b.curves?.pressure) &&
    sameCurve(a.curves?.timbre, b.curves?.timbre)
  )
}

function playhead(face: Face) {
  const { player, audition, patch, tempo, now } = face
  if (!player || audition?.events !== player || !now) return
  const tick = now()
  if (tick < 0) return
  const run = traces(player).get(slotKey(face))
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
  const rendered = run.notes[at.index]
  if (!hit || !rendered || !sameHit(hit, rendered)) return
  return at
}

function program(name: string, tone: number, patch: Patch) {
  return { name, patch: { ...initialWave, tone, root: waveTones[tone]!.root, ...patch } }
}

/** Seconds of the first lap still sounding after its downbeat comes around.
 * Let the same reader handle note-offs, voice stealing and the next attacks. */
function tail(patch: Patch, score: Score) {
  const step = 15 / score.tempo
  const pass = score.length * step
  let end = 0
  for (const hit of inputNotes(score)) {
    if (!hit.velocity || hit.length <= 0) continue
    // Ungated samples ignore key-up. Even at the lowest pitch the repeated
    // strikes fill the voice pool. Keep the last stolen voice's 4 ms fade.
    if (!patch.mode && !patch.gate) return Math.min(8, pass * patch.voices! + 0.004)
    end = Math.max(end, (hit.at + hit.length) * step)
  }
  return end ? Math.max(0, end + patch.release! / 1000 - pass) : 0
}

export const oneWave: Device = {
  id: 'onewave',
  panelOnly: true,
  title: 'One Wave',
  kind: 'instrument',
  carries: (patch, score) => (!score || tail(patch, score) > 0 ? 0.008 : 0),
  // A loop file can span many copies of the song. Warm up the reader
  // inside the bar selection, without allocating extra copies of the file.
  due: (patch, score) => (score.part ? 0 : tail(patch, score)),
  settles: (patch, score) =>
    score.part ? (!patch.mode && !patch.gate ? 8 : patch.release! / 1000) : tail(patch, score),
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
    endLoop(frame)
  },
  face: face =>
    face.html`<music-one-wave .patch=${face.patch} .readPatch=${face.readPatch} .change=${face.change}
      .tempo=${face.tempo} .playhead=${playhead(face)}></music-one-wave>`,
}
