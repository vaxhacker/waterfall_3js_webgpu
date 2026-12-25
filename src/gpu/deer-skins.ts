import { logger } from '../sim/event-log'
import { deerLevels, makeSkin, type Skin, type SkinJob } from './deer-mesh'
import { startWorker } from './landscape-worker'

export interface Drawn {
  vertices: GPUBuffer; indices: GPUBuffer; count: number; hairs: GPUBuffer | undefined; strands: number
  /** When somebody last wore it. */
  worn: number
}

const placeOf = ({ part, animal, level, seed = 0 }: SkinJob) => [part, animal.kind, animal.role, level, seed].join()
const keyOf = (job: SkinJob) => [placeOf(job), ...job.rack ? Object.values(job.rack) : []].join()
/** A slider or an LFO brings a new shape of antlers with every picture. This
 * many stay, and no more than two for the same place wait to be built. */
const shapesKept = 24, shapesAsked = 2
const shared = new WeakMap<GPUDevice, DeerSkins>()

/** The skins of all herds on a device. A fine one takes up to a second to
 * build, so another thread does it, and the picture never waits. */
export class DeerSkins {
  static of(device: GPUDevice) {
    const skins = shared.get(device) ?? new DeerSkins(device)
    shared.set(device, skins)
    clearTimeout(skins.idle)
    skins.users++
    return skins
  }
  private users = 0
  private worker: Worker | undefined
  /** What the worker is building, and for which place. */
  private sent: string | undefined
  private place = ''
  private readonly made = new Map<string, Drawn>()
  /** The last shape that was built for each place. */
  private readonly newest = new Map<string, Drawn>()
  private readonly asked = new Map<string, { job: SkinJob; done: () => void; promise: Promise<void> }>()
  private constructor(private readonly device: GPUDevice) {}

  /** This piece. Until it is ready, the nearest level of it. While a slider or
   * an LFO moves, every shape is late, and the last one that was built will do. */
  get(job: SkinJob, wait: boolean) {
    const key = keyOf(job), now = performance.now(), wear = (drawn: Drawn) => {
      drawn.worn = now
      return drawn
    }
    const made = this.made.get(key) ?? (wait ? this.keep(key, placeOf(job), makeSkin(job)) : undefined)
    if (made) return wear(made)
    void this.ask(job)
    const last = (level: number) => this.newest.get(placeOf({ ...job, level })), old = last(job.level)
    if (old && now - old.worn < 500) return wear(old)
    const levels = Array.from({ length: deerLevels }, (_, step) => [job.level + step, job.level - step]).flat()
    for (const level of levels) {
      const near = this.made.get(keyOf({ ...job, level }))
      if (near) return wear(near)
    }
    const near = levels.map(last).find(Boolean)
    if (near) return wear(near)
    // A coarse pair is built first and in a moment, so that no stag waits without his antlers.
    if (job.rack && job.level < 2) void this.ask({ ...job, level: 2 })
    return
  }
  /** Settles when all of these are there. Nothing if they are already. */
  ready(jobs: readonly SkinJob[]) {
    const missing = jobs.filter((job) => !this.made.has(keyOf(job)))
    return missing.length ? Promise.all(missing.map((job) => this.ask(job))) : undefined
  }
  /** Settles when nothing is being built any more. */
  get building() {
    return this.asked.size ? Promise.all([...this.asked.values()].map(({ promise }) => promise)) : undefined
  }
  private ask(job: SkinJob) {
    const key = keyOf(job), asked = this.asked.get(key)
    if (this.made.has(key)) return Promise.resolve()
    if (asked) {
      // The shape that somebody still asks for is not the one to forget.
      if (job.rack && this.asked.delete(key)) this.asked.set(key, asked)
      return asked.promise
    }
    let done = () => {}
    const promise = new Promise<void>((resolve) => { done = resolve })
    this.asked.set(key, { job, done, promise })
    if (job.rack) this.forget(job)
    if (!this.worker) this.start()
    if (this.worker) this.send()
    else this.finish(key, placeOf(job), makeSkin(job))
    return promise
  }
  /** Nobody waits for the shape that antlers had a few pictures ago. */
  private forget({ animal, level, seed }: SkinJob) {
    const same = [...this.asked].filter(([key, { job }]) => job.rack && key !== this.sent && job.level === level && job.seed === seed && job.animal.kind === animal.kind)
    for (const [key, { done }] of same.slice(0, -shapesAsked)) {
      this.asked.delete(key)
      done()
    }
  }
  /** One piece at a time and the coarsest first, so that a deer is there soon
   * and then becomes finer. */
  private send() {
    if (this.sent || !this.worker) return
    let next: [string, SkinJob] | undefined
    for (const [key, { job }] of this.asked) if (!next || job.level > next[1].level) next = [key, job]
    if (!next) return
    const [key, deer] = next
    this.sent = key
    this.place = placeOf(deer)
    this.worker.postMessage({ key, deer })
  }
  private start() {
    try {
      this.worker = startWorker()
    } catch (error) {
      this.fail(error)
    }
    if (!this.worker) return
    this.worker.onmessage = ({ data }: MessageEvent<{ key: string; skin: Skin }>) => this.finish(data.key, this.place, data.skin)
    this.worker.onerror = ({ message }) => this.fail(message)
  }
  private finish(key: string, place: string, skin: Skin) {
    if (!this.made.has(key)) this.keep(key, place, skin)
    this.tidy()
    this.asked.get(key)?.done()
    this.asked.delete(key)
    this.sent = undefined
    if (this.asked.size) return this.send()
    this.worker?.terminate()
    this.worker = undefined
  }
  /** Without the helper the pieces are built here. */
  private fail(cause: unknown) {
    logger('Performance').warn('The deer are built without the helper, so bringing them can stutter', cause)
    this.worker?.terminate()
    this.worker = undefined
    for (const [key, { job }] of this.asked) this.finish(key, placeOf(job), makeSkin(job))
  }
  /** Throws away the antlers that nobody has worn for the longest time. */
  private tidy() {
    const antlers = [...this.made].filter(([key]) => key.startsWith('antlers')).sort(([, a], [, b]) => a.worn - b.worn), now = performance.now()
    for (const [key, drawn] of antlers.slice(0, -shapesKept)) {
      if (now - drawn.worn < 5000) return
      this.made.delete(key)
      for (const [place, last] of this.newest) if (last === drawn) this.newest.delete(place)
      drawn.vertices.destroy()
      drawn.indices.destroy()
    }
  }
  private keep(label: string, place: string, { vertices, indices, hairs }: Skin): Drawn {
    const buffer = (data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) => {
      const made = this.device.createBuffer({ label: 'Deer ' + label, size: Math.max(4, data.byteLength), usage: usage | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(made, 0, data)
      return made
    }
    const drawn: Drawn = {
      vertices: buffer(vertices, GPUBufferUsage.VERTEX), indices: buffer(indices as Uint32Array<ArrayBuffer>, GPUBufferUsage.INDEX), count: indices.length,
      hairs: hairs?.byteLength ? buffer(hairs, GPUBufferUsage.VERTEX) : undefined, strands: (hairs?.byteLength ?? 0) / 32, worn: performance.now(),
    }
    this.made.set(label, drawn)
    this.newest.set(place, drawn)
    return drawn
  }
  private idle: ReturnType<typeof setTimeout> | undefined
  /** A herd goes. After the last one the skins wait a moment: HUSH opens right
   * after its picture in the Apps menu closes, with the same animal. */
  leave() {
    if (!--this.users) this.idle = setTimeout(() => this.release(), 3500)
  }
  private release() {
    shared.delete(this.device)
    for (const { vertices, indices, hairs } of this.made.values()) for (const buffer of [vertices, indices, hairs]) buffer?.destroy()
    this.made.clear()
    this.newest.clear()
    for (const { done } of this.asked.values()) done()
    this.asked.clear()
    this.worker?.terminate()
    this.worker = this.sent = undefined
  }
}
