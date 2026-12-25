import { logger } from '../sim/event-log'
import { deerLimit } from '../sim/placed-deer'
import { rackKey } from './deer-antler-limbs'
import { deerLevels, makeSkin, type Skin, type SkinJob } from './deer-mesh'
import { startWorker } from './landscape-worker'

export interface Drawn {
  vertices: GPUBuffer; indices: GPUBuffer; count: number; hairs: GPUBuffer | undefined; strands: number
}

const placeOf = ({ part, animal, level, seed = 0 }: SkinJob) => [part, animal.kind, animal.role, level, seed].join()
const keyOf = (job: SkinJob) => job.rack ? placeOf(job) + ',' + rackKey(job.rack) : placeOf(job)
const nearby = Array.from({ length: deerLevels }, (_, level) =>
  Array.from({ length: deerLevels }, (_, i) => i).sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || b - a))
/** A slider or an LFO brings a new shape of antlers with every picture. Two
 * full herds can crossfade with separate shadows, reflections and main views. */
const shapesKept = 2 * deerLimit * 3, shapesAsked = 2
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
  /** From least to most recently used, including shapes built synchronously for photos. */
  private readonly antlers = new Map<Drawn, { key: string, place: string }>()
  private readonly asked = new Map<string, { job: SkinJob; done: () => void; promise: Promise<void> }>()
  private constructor(private readonly device: GPUDevice) {}

  /** This piece. Until it is ready, the nearest level of it. While a slider or
   * an LFO moves, every shape is late, and the last one that was built will do. */
  get(job: SkinJob, wait: boolean) {
    const key = keyOf(job), wear = (drawn: Drawn) => {
      const shape = this.antlers.get(drawn)
      if (shape) {
        this.antlers.delete(drawn)
        this.antlers.set(drawn, shape)
      }
      return drawn
    }
    const made = this.made.get(key) ?? (wait ? this.keep(key, placeOf(job), makeSkin(job)) : undefined)
    if (made) return wear(made)
    const levels = nearby[job.level]!
    const last = levels.map(level => this.newest.get(placeOf({ ...job, level }))).find(Boolean)
    // An idle worker must see the coarse request first too.
    if (!last && job.rack && job.level < 2 && typeof Worker !== 'undefined') void this.ask({ ...job, level: 2 })
    void this.ask(job)
    // A new shape already visible in a shadow or reflection is a better
    // match than the previous slider position at full resolution.
    for (const level of levels) {
      const near = this.made.get(keyOf({ ...job, level }))
      if (near) return wear(near)
    }
    return last && wear(last)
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
  private rememberAntlers(drawn: Drawn, key: string, place: string) {
    this.antlers.set(drawn, { key, place })
    if (this.antlers.size <= shapesKept) return
    const [old, shape] = this.antlers.entries().next().value!
    this.antlers.delete(old)
    this.made.delete(shape.key)
    if (this.newest.get(shape.place) === old) this.newest.delete(shape.place)
    // Let the renderer submit any pass already using this pair.
    queueMicrotask(() => {
      old.vertices.destroy()
      old.indices.destroy()
    })
  }
  private keep(label: string, place: string, { vertices, indices, hairs }: Skin): Drawn {
    const buffer = (data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) => {
      const made = this.device.createBuffer({ label: 'Deer ' + label, size: Math.max(4, data.byteLength), usage: usage | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(made, 0, data)
      return made
    }
    const drawn: Drawn = {
      vertices: buffer(vertices, GPUBufferUsage.VERTEX), indices: buffer(indices as Uint32Array<ArrayBuffer>, GPUBufferUsage.INDEX), count: indices.length,
      hairs: hairs?.byteLength ? buffer(hairs, GPUBufferUsage.VERTEX) : undefined, strands: (hairs?.byteLength ?? 0) / 32,
    }
    this.made.set(label, drawn)
    this.newest.set(place, drawn)
    if (label.startsWith('antlers')) this.rememberAntlers(drawn, label, place)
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
    this.antlers.clear()
    this.newest.clear()
    for (const { done } of this.asked.values()) done()
    this.asked.clear()
    this.worker?.terminate()
    this.worker = this.sent = undefined
  }
}
