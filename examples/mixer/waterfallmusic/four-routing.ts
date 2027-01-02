import { onOutputClose } from '@waterfallsim/studio/scene/audio-lifecycle'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { appendPeaks, BLOCK, peakStep, RATE, tapePeaks } from '@waterfallmusic/sdk/four-model'
import { audioModule } from '@waterfallsim/sdk/audio/module'

export type FourInput = Bus | 'Master'

interface TapePatch {
  taps: Map<FourInput, { track: string; lane: number }>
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
      if (fourStripDeleted(project, bus) || project.trackId(bus) !== tap.track) state.taps.delete(bus)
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

/** The strip has left the song. Another choice in its Tape To menu leaves it there. */
export function fourStripDeleted(project: MusicProject, bus: FourInput) {
  return bus !== 'Master' && !project.tracks.audio.includes(bus)
}

/** Snapshot in mixer order. Main is an explicit stereo patch starting at input 1. */
export function fourRoutes(project: MusicProject): ReadonlyMap<FourInput, number> {
  const { taps } = patch(project)
  const routes = new Map<FourInput, number>()
  for (const bus of project.tracks.audio) {
    const tap = taps.get(bus)
    if (tap && tap.track === project.trackId(bus)) routes.set(bus, tap.lane)
  }
  const main = taps.get('Master')
  if (main && main.track === project.trackId('Master')) routes.set('Master', 1)
  return routes
}

/** The menu and the final assignment must agree, even if a list stayed open. */
export function fourOccupant(routes: ReadonlyMap<FourInput, number>, bus: FourInput, lane: number) {
  for (const [source, input] of routes) {
    if (source === bus) continue
    if (source === 'Master' ? lane <= 2 : bus === 'Master' ? input <= 2 : lane === input) return source
  }
  return undefined
}

/** Zero disconnects. A busy input leaves both assignments untouched. */
export function routeFour(project: MusicProject, bus: FourInput, lane: number) {
  if (bus !== 'Master' && !project.tracks.audio.includes(bus)) throw RangeError('Unknown audio strip')
  if (!Number.isInteger(lane) || lane < 0 || lane > (bus === 'Master' ? 1 : 4))
    throw RangeError('Unknown cassette track')
  const state = patch(project)
  const routes = fourRoutes(project)
  if ((routes.get(bus) ?? 0) === lane) return true
  if (lane && fourOccupant(routes, bus, lane)) return false
  if (lane) state.taps.set(bus, { track: project.trackId(bus), lane })
  else state.taps.delete(bus)
  notify(state)
  return true
}

// A single audio clock for all armed lanes. One-way connections only: the
// tap cannot put the monitor or the tape back into the recording.
const recorder = 'waterfall-four-input'
const install = audioModule(
  () => `
registerProcessor('${recorder}', class extends AudioWorkletProcessor {
  constructor({processorOptions}) {
    super()
    this.remaining = processorOptions.frames
    this.channels = processorOptions.channels
    this.quantum = processorOptions.quantum
    this.cue = processorOptions.cue
    this.startPage()
    this.port.onmessage = ({data}) => {
      if (data === 'stop' && this.remaining) this.send(true)
      if (data === 'close') this.remaining = 0
    }
  }
  startPage() {
    this.used = 0
    this.page = Array.from({length: this.channels}, () => new Float32Array(1024))
  }
  send(done) {
    const {page, used} = this
    this.port.postMessage({page, used, done}, page.map(track => track.buffer))
    if (done) this.remaining = 0
    else this.startPage()
  }
  process([input]) {
    if (!this.remaining) return false
    // A disconnected quantum is a rest. Leave those frames zeroed on the page.
    const length = input[0]?.length || this.quantum
    // Do not spend a short punch on the silent lead before mixer Play.
    // The first audible sample can fall anywhere inside a device quantum.
    let at = this.cue ? Math.max(0, this.cue - currentFrame) : 0
    if (at >= length) return true
    this.cue = 0
    while (at < length && this.remaining) {
      const count = Math.min(length - at, 1024 - this.used, this.remaining)
      for (let i = 0; i < this.channels; i++) {
        const channel = input[i]
        if (channel) this.page[i].set(count === length ? channel : channel.subarray(at, at + count), this.used)
      }
      this.remaining -= count
      this.used += count
      at += count
      if (this.used === 1024 || !this.remaining) this.send(!this.remaining)
    }
    return this.remaining > 0
  }
})`,
)

const empty = new Float32Array(0)

interface Page {
  page: Float32Array[]
  used: number
  done: boolean
}

// Four runs at 48 kHz. For another device rate let the browser convert
// the recorded PCM off the UI thread, one lane at a time. No song graph.
async function take(
  pages: Page[],
  peaks: Float32Array[] | undefined,
  lanes: number[],
  frames: number,
  rate: number,
  limit: number,
  signal: AbortSignal,
) {
  const size = Math.min(limit, Math.round((frames * RATE) / rate))
  const data: Float32Array[] = []
  for (let lane = 1; lane <= 4; lane++) {
    signal.throwIfAborted()
    const i = lanes.indexOf(lane)
    if (i < 0 || !size) {
      const blank = new Float32Array(size)
      tapePeaks(blank, new Float32Array(Math.ceil(size / peakStep)))
      data.push(blank)
      continue
    }
    const convert = rate !== RATE ? new OfflineAudioContext(1, size, RATE) : undefined
    const input = convert?.createBuffer(1, frames, rate)
    const track = input?.getChannelData(0) ?? new Float32Array(size)
    let pos = 0
    for (const { page, used } of pages) {
      track.set(page[i]!.subarray(0, used), pos)
      // Drop each transferred page as soon as its lane has been assembled.
      page[i] = empty
      pos += used
    }
    if (convert && input) {
      const source = convert.createBufferSource()
      source.buffer = input
      source.connect(convert.destination)
      source.start()
      data.push((await convert.startRendering()).getChannelData(0))
    } else {
      if (peaks) tapePeaks(track, peaks[i])
      data.push(track)
    }
  }
  signal.throwIfAborted()
  return data
}

/** A waiting take loads the same per-context recorder before the mixer
 * chooses its start time. A take started during playback loads it here too. */
export async function prepareFour(ctx: AudioContext, signal: AbortSignal) {
  signal.throwIfAborted()
  if (!ctx.audioWorklet || typeof AudioWorkletNode !== 'function')
    throw Error('Four requires AudioWorklet. Open Music in a supported browser.')
  await new Promise<void>((resolve, reject) => {
    const finish = (error?: unknown) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      if (error !== undefined) reject(error)
      else resolve()
    }
    const abort = () => finish(signal.reason)
    const timer = setTimeout(
      () => finish(Error('Four input took too long to load. Try Record again.')),
      10000,
    )
    signal.addEventListener('abort', abort, { once: true })
    install(ctx).then(
      () => finish(),
      error => finish(Error('Four input failed to load · ' + String(error))),
    )
  })
}

/** Record the armed subset of the live mixer. Stop commits the partial
 * take, abort discards it. An empty assignment never implies Main. `captured` runs
 * at once when the last sample is here, before a slow conversion to the tape's rate. */
export async function startFour(
  project: MusicProject,
  routes: ReadonlyMap<FourInput, number>,
  seconds: number,
  signal: AbortSignal,
  progress: (seconds: number, traces: readonly (Float32Array | undefined)[]) => void,
  startTime = 0,
  captured = () => {},
) {
  signal.throwIfAborted()
  if (!Number.isFinite(seconds) || seconds < 1 / RATE || seconds > 120)
    throw RangeError('Record up to 120 seconds per cassette')
  const inputs = [...routes]
  const lanes = inputs.flatMap(([bus, lane]) => (bus === 'Master' ? [1, 2] : [lane]))
  const valid = () => {
    const patch = fourRoutes(project)
    return inputs.length > 0 && inputs.every(([bus, lane]) => patch.get(bus) === lane)
  }
  if (!valid()) throw Error('Arm a connected Tape To input')
  const { audio } = project
  const ctx = audio.context
  if (!ctx || ctx.state !== 'running') throw Error('Start the mixer to record')
  const rate = ctx.sampleRate
  // A complete punch needs enough device frames to reach the last tape frame.
  const limit = Math.round(seconds * RATE)
  const frames = Math.ceil((limit * rate) / RATE)
  const quantum =
    'renderQuantumSize' in ctx && typeof ctx.renderQuantumSize === 'number' ? ctx.renderQuantumSize : BLOCK
  await prepareFour(ctx, signal)
  signal.throwIfAborted()
  if (ctx !== audio.context || ctx.state !== 'running' || !valid()) throw Error('Mixer input changed')
  const merger = ctx.createChannelMerger(lanes.length)
  let stop: (() => void) | undefined
  let finishing = false
  let incomplete = false
  const done = new Promise<Float32Array[]>((resolve, reject) => {
    const release: (() => void)[] = []
    const pages: Page[] = []
    // At native speed, spread the scan over incoming pages instead of
    // visiting 23 million samples in one UI task when the user presses Stop.
    // Resampled lanes need their peaks measured after conversion.
    const peaks = lanes.map(() => new Float32Array(Math.ceil(frames / (rate / 100))))
    // Map once, in tape order. The UI borrows these bins until the take
    // finishes. It never receives a copy of a sample page or a partial WAV.
    const traces = [1, 2, 3, 4].map(lane => peaks[lanes.indexOf(lane)])
    let written = 0
    let closed = false
    const finish = (error?: unknown) => {
      if (closed) return
      closed = true
      finishing = true
      ctx.removeEventListener('statechange', state)
      signal.removeEventListener('abort', abort)
      merger.disconnect()
      for (const close of release) close()
      // Async, so that an error of the caller's `captured` rejects the take.
      const deliver = async () => {
        captured()
        return take(pages, peaks, lanes, written, rate, limit, signal)
      }
      if (error) reject(error)
      else resolve(deliver())
    }
    const abort = () => finish(signal.reason)
    // If the device itself goes away or never answers Stop, keep the
    // complete pages. Tell the deck the ending could not be confirmed.
    const interrupted = () => {
      if (closed) return
      incomplete = true
      if (!written) finish(Error('Four input stopped before any audio arrived. Tape unchanged.'))
      else finish()
    }
    const state = () => {
      if (ctx.state !== 'running') interrupted()
    }
    const receive = (packet: Page) => {
      if (closed) return
      if (packet.used) {
        for (let i = 0; i < peaks.length; i++)
          appendPeaks(peaks[i]!, packet.page[i]!, written, packet.used, rate / 100)
        pages.push(packet)
      }
      written += packet.used
      progress(written / rate, traces)
      if (packet.done) finish()
    }
    try {
      let channel = 0
      for (const [bus] of inputs) {
        const tap = bus === 'Master' ? audio.masterTap() : audio.tap(bus, 'mixer')
        if (!tap) throw Error('Mixer input unavailable')
        release.push(tap.close)
        if (bus === 'Master') {
          const ears = ctx.createChannelSplitter(2)
          tap.node.connect(ears)
          release.push(() => ears.disconnect())
          for (const ear of [0, 1]) ears.connect(merger, ear, channel++)
        } else {
          // Each ChannelMerger input is a mono downmix of one strip.
          tap.node.connect(merger, 0, channel++)
        }
      }
      const node = new AudioWorkletNode(ctx, recorder, {
        numberOfOutputs: 0,
        channelCount: lanes.length,
        channelCountMode: 'explicit',
        channelInterpretation: 'discrete',
        processorOptions: { frames, channels: lanes.length, quantum, cue: Math.round(startTime * rate) },
      })
      release.push(() => {
        node.onprocessorerror = null
        node.port.onmessage = null
        node.port.onmessageerror = null
        node.port.postMessage('close')
        node.port.close()
      })
      node.port.onmessage = ({ data }: MessageEvent<Page>) => receive(data)
      node.port.onmessageerror = () =>
        finish(Error('Four could not read the recorded audio. Try Record again.'))
      node.onprocessorerror = () => finish(Error('Four input processor stopped. Try Record again.'))
      // Wait only for the worklet, not sample-rate conversion or tape edits.
      // A local Stop may already be in flight when the mixer shuts down.
      const drained = new Promise<void>(resolve => release.push(resolve))
      stop = () => {
        if (finishing) return
        finishing = true
        const deadline = setTimeout(interrupted, 1000)
        release.push(() => clearTimeout(deadline))
        try {
          node.port.postMessage('stop')
        } catch {
          interrupted()
        }
      }
      release.push(
        onOutputClose(ctx, () => {
          stop?.()
          return drained
        }),
      )
      merger.connect(node)
      release.push(
        onFourRoutes(project, () => {
          if (finishing || valid()) return
          // Every input was sound until its strip was deleted, so the take ends as
          // at Stop. Only a new patch on a recorded input gives up the take.
          if (inputs.some(([bus]) => fourStripDeleted(project, bus))) stop?.()
          else finish(Error('Four input disconnected'))
        }),
      )
      signal.addEventListener('abort', abort, { once: true })
      ctx.addEventListener('statechange', state)
    } catch (error) {
      finish(error)
    }
  })
  return {
    stop: () => stop?.(),
    done,
    get incomplete() {
      return incomplete
    },
    get finishing() {
      return finishing
    },
  }
}
