import { RenderPool } from '@waterfallmusic/sdk/render-pool'
import {
  pendingChannel,
  matchesChannel,
  type ChannelJob,
  type ChannelResult,
  type RenderedPart,
} from '@waterfallmusic/sdk/devices/audio'
import { rackTakes } from '@waterfallmusic/sdk/devices/recordings'
import { padTakes, heldTakes, breakTakes, loopTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { RenderWorker } from '@waterfallmusic/sdk/edit-renderer'
import type { Strike, Struck } from '@waterfallmusic/sdk/live-strike'

type Request = { jobs: ChannelJob[]; width: number }
type Reply = { parts?: ChannelResult[] }
const sendTakes = (worker: Worker) =>
  worker.postMessage({ padTakes, heldTakes, breakTakes, loopTakes, rackTakes })

/** Dry voices and their inserts stay together. The sample bank is sent
 * once, by copy, so playback and export can still use the host's takes. */
export class BackgroundChannels extends RenderWorker<Request, Reply, RenderedPart[]> {
  // A worker owns its copy until eviction. Missing entries are safe:
  // mixChannel re-creates them from the plan and validates every key.
  private seeded = new WeakSet<object>()
  constructor(private readonly width = 1) {
    // 30 seconds, as the WAV writer waits. The time includes unpacking the program and the
    // first long part on a busy computer. Nothing else renders this song when it runs out,
    // and each new Play starts a cold worker, so a short limit could refuse Play for good.
    super('music-channel-worker', 'WaterfallMusic instruments', 30_000, worker => {
      this.seeded = new WeakSet()
      sendTakes(worker)
    })
  }
  protected override accept({ jobs }: Request, { parts }: Reply) {
    if (
      !Array.isArray(parts) ||
      parts.length !== jobs.length ||
      !jobs.every((job, index) => matchesChannel(job, parts[index]))
    )
      throw RangeError('Invalid channel render')
    for (const job of jobs) for (const [, dry] of job.dry ?? []) this.seeded.add(dry)
    return parts.map(pendingChannel)
  }
  render(jobs: ChannelJob[], finish: (parts: RenderedPart[]) => void, cancelled?: () => void) {
    if (!jobs.length) return false
    // One busy drum rack can take longer than the watchdog to render. Let
    // the worker prove progress at most three times, keeping the final
    // stereo transfer and signature checks atomic.
    const batch = jobs.map(job => {
      if (!job.dry) return job
      return { ...job, dry: job.dry.filter(([, dry]) => !this.seeded.has(dry)) }
    })
    return this.send({ jobs: batch, width: this.width }, finish, cancelled, Math.min(3, jobs.length - 1))
  }
}

type Keys = { strikes: Strike[] }
type Sounds = (Struck | undefined)[]
class StrikeWorker extends RenderWorker<Keys, { sounds?: Sounds }, Sounds> {
  constructor() {
    super('music-channel-worker', 'WaterfallMusic live keys', 30_000, sendTakes)
  }
  protected override accept({ strikes }: Keys, { sounds }: { sounds?: Sounds }) {
    const valid = (sound: Struck | undefined, i: number) => {
      const size = Math.ceil(strikes[i]!.seconds * 48000)
      return !sound || (sound.left.length === size && sound.right.length === size)
    }
    if (!Array.isArray(sounds) || sounds.length !== strikes.length || !sounds.every(valid))
      throw RangeError('Invalid live key')
    return sounds
  }
  render(strikes: Strike[], finish: (sounds: Sounds) => void) {
    return this.send({ strikes }, finish)
  }
}

interface KeyRequest {
  strikes: Strike[]
  /** A key that was taken back in the meantime is not rendered, and not answered. */
  wanted(): boolean
  finish(sounds: Struck[]): void
  failed(error: Error): void
}
/** Live keys for one worker. While it renders, the keys that come up wait together, and
 * then go in one batch. It stays open, as a cold one would hold up the next key. */
export class LiveKeys {
  private readonly worker = new StrikeWorker()
  private waiting: KeyRequest[] = []
  private running: KeyRequest[] = []
  private warmed = false
  constructor() {
    this.worker.onFailure = error => {
      this.warmed = false
      const lost = [...this.running.splice(0), ...this.waiting.splice(0)]
      for (const key of lost) if (key.wanted()) key.failed(error)
    }
  }
  get available() {
    return this.worker.available
  }
  /** Load the program and the recordings before the first key needs them. */
  warm() {
    if (!this.warmed) this.render({ strikes: [], wanted: () => true, finish() {}, failed() {} })
    this.warmed = true
  }
  render(key: KeyRequest) {
    this.waiting.push(key)
    // The notes of a chord come one by one, but in one turn of the page. They go together.
    queueMicrotask(() => this.next())
  }
  private next() {
    if (this.worker.busy) return
    const batch = this.waiting.splice(0).filter(key => key.wanted())
    if (!batch.length) return
    this.running = batch
    const finish = (sounds: Sounds) => {
      this.running = []
      // The next batch is under way before anything is built from this one.
      this.next()
      let from = 0
      for (const { strikes, wanted, finish } of batch) {
        const own = sounds.slice(from, from + strikes.length)
        from += strikes.length
        if (wanted()) finish(own.filter(sound => sound !== undefined))
      }
    }
    this.worker.render(
      batch.flatMap(key => key.strikes),
      finish,
    )
  }
}

/** Reserve one logical processor on small devices. Only add a fourth
 * renderer when at least four others remain for the graph and UI. */
export function channelWidth(cores = 1) {
  return cores >= 8 ? 4 : Math.min(3, Math.max(1, cores - 1))
}

export function channelPool(width: number) {
  return new RenderPool<ChannelJob, RenderedPart, number>(
    width,
    () => new BackgroundChannels(width),
    job => job.channel,
  )
}
