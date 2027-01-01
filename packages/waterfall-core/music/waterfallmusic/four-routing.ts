import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { RATE } from '@waterfallmusic/sdk/four-model'
import { renderSong, renderStrips } from '@waterfallmusic/sdk/transport'

interface TapePatch {
  taps: Map<Bus, { track: string; lane: number }>
  listeners: Set<() => void>
}

// Tape is a session-only copy after the strip fader. The live graph, project
// file and song history keep their original output and send assignments.
const patches = new WeakMap<MusicProject, TapePatch>()
function patch(project: MusicProject) {
  const found = patches.get(project)
  if (found) return found
  const state: TapePatch = { taps: new Map(), listeners: new Set() }
  patches.set(project, state)
  // A different song or a newly created strip can reuse the same bus number.
  const prune = () => {
    const before = state.taps.size
    for (const [bus, tap] of state.taps)
      if (!project.tracks.audio.includes(bus) || project.trackId(bus) !== tap.track) state.taps.delete(bus)
    if (state.taps.size !== before) notify(state)
  }
  project.addEventListener('tracks', prune)
  project.addEventListener('audio-name', prune)
  return state
}

function notify(state: TapePatch) {
  for (const listener of state.listeners) listener()
}

export function onFourRoutes(project: MusicProject, listener: () => void): () => void {
  const { listeners } = patch(project)
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Snapshot in mixer order. Edits during a render apply to the next take. */
export function fourRoutes(project: MusicProject): ReadonlyMap<Bus, number> {
  const { taps } = patch(project)
  const routes = new Map<Bus, number>()
  for (const bus of project.tracks.audio) {
    const tap = taps.get(bus)
    if (tap && tap.track === project.trackId(bus)) routes.set(bus, tap.lane)
  }
  return routes
}

/** Lane numbers are printed on the deck. Zero disconnects this tap. */
export function routeFour(project: MusicProject, bus: Bus, lane: number) {
  if (!project.tracks.audio.includes(bus)) throw RangeError('Unknown audio strip')
  if (!Number.isInteger(lane) || lane < 0 || lane > 4) throw RangeError('Unknown cassette track')
  const state = patch(project)
  if ((state.taps.get(bus)?.lane ?? 0) === lane) return
  if (lane) state.taps.set(bus, { track: project.trackId(bus), lane })
  else state.taps.delete(bus)
  notify(state)
}

/** Record selected post-mixer taps, or the finished L/R mix on tracks 1 and 2. */
export async function captureFour(
  project: MusicProject,
  seconds: number,
  signal: AbortSignal,
  progress: (done: number) => void,
): Promise<Float32Array[]> {
  signal.throwIfAborted()
  if (!Number.isFinite(seconds) || seconds < 1 / RATE || seconds > 120)
    throw RangeError('Record up to 120 seconds per cassette')
  const routes = fourRoutes(project)
  const options = { signal, progress }
  if (!routes.size) {
    const master = await renderSong(project, seconds, undefined, options)
    signal.throwIfAborted()
    return [
      master.getChannelData(0).slice(),
      master.getChannelData(1).slice(),
      new Float32Array(master.length),
      new Float32Array(master.length),
    ]
  }
  const tracks: Float32Array[] = []
  await renderStrips(project, [...routes.keys()], seconds, options, (bus, audio) => {
    if (!tracks.length) for (let n = 0; n < 4; n++) tracks.push(new Float32Array(audio.length))
    const lane = routes.get(bus)
    const target = lane && tracks[lane - 1]
    if (!target || target.length !== audio.length) throw Error('Unexpected cassette track')
    const left = audio.getChannelData(0)
    const right = audio.getChannelData(1)
    // Preserve fader ratios and headroom in floating point. A silent strip
    // added to this lane must never change the level of its other sources.
    for (let i = 0; i < target.length; i++) target[i] = target[i]! + (left[i]! + right[i]!) * 0.5
  })
  signal.throwIfAborted()
  return tracks
}
