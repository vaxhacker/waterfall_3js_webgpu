import { logger } from '@waterfallsim/studio/scene/event-log'
import { deerLevels, makeSkin, type Skin, type SkinJob } from '@waterfallsim/studio/graphics/deer-mesh'
import { startWorker } from '@waterfallsim/studio/graphics/landscape-worker'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

export interface Drawn {
  vertices: GPUBuffer
  indices: GPUBuffer
  count: number
  hairs: GPUBuffer | undefined
  strands: number
}

const keyOf = ({ part, animal, level, age = 0, seed = 0 }: SkinJob) =>
  [part, animal.kind, animal.role, level, age, seed].join()
const log = logger('Performance')
const fallback = 'The deer are built without the helper, so bringing them can stutter'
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
  private idle: ReturnType<typeof setTimeout> | undefined
  private worker: Worker | undefined
  /** What the worker is building. */
  private sent: string | undefined
  private readonly made = new Map<string, Drawn>()
  private readonly asked = new Map<string, { job: SkinJob; done: () => void; promise: Promise<void> }>()
  private constructor(private readonly device: GPUDevice) {}

  /** This piece, or the nearest level of it that is ready. */
  get(job: SkinJob, wait: boolean) {
    const key = keyOf(job),
      made = this.made.get(key)
    if (made) return made
    if (wait) return this.keep(key, makeSkin(job))
    void this.ask(job)
    for (let step = 0; step < deerLevels; step++)
      for (const level of [job.level + step, job.level - step]) {
        const near = this.made.get(keyOf({ ...job, level }))
        if (near) return near
      }
    return
  }
  /** Settles after each attempt. A failed upload can be requested again. */
  ready(jobs: readonly SkinJob[]) {
    const missing = jobs.filter(job => !this.made.has(keyOf(job)))
    return missing.length ? Promise.all(missing.map(job => this.ask(job))) : undefined
  }
  /** Settles when nothing is being built any more. */
  get building() {
    return this.asked.size ? Promise.all([...this.asked.values()].map(({ promise }) => promise)) : undefined
  }
  private ask(job: SkinJob) {
    const key = keyOf(job),
      asked = this.asked.get(key)
    if (this.made.has(key)) return Promise.resolve()
    if (asked) return asked.promise
    let done = () => {}
    const promise = new Promise<void>(resolve => {
      done = resolve
    })
    this.asked.set(key, { job, done, promise })
    if (!this.worker) this.start()
    if (this.worker) this.send()
    else this.finish(key)
    return promise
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
    try {
      this.worker.postMessage({ key, deer })
    } catch (error) {
      this.fail(error)
    }
  }
  private start() {
    try {
      this.worker = startWorker()
    } catch (error) {
      log.warn(fallback, error)
    }
    const worker = this.worker
    if (!worker) return
    worker.onmessage = ({ data }: MessageEvent<{ key: string; skin: Skin }>) => {
      if (this.worker === worker && this.sent === data.key) this.deliver(data.key, data.skin)
    }
    worker.onerror = ({ message }) => {
      if (this.worker === worker) this.fail(message)
    }
  }
  /** A failed background upload leaves the coarser skin available for the next frame. */
  private deliver(key: string, skin?: Skin) {
    try {
      this.finish(key, skin)
    } catch (error) {
      log.warn('Could not prepare a deer mesh', error)
    }
  }
  private finish(key: string, skin?: Skin) {
    const request = this.asked.get(key)
    if (!request) return
    try {
      if (!this.made.has(key)) this.keep(key, skin ?? makeSkin(request.job))
    } finally {
      request.done()
      this.asked.delete(key)
      this.sent = undefined
      if (this.asked.size) this.send()
      else {
        this.worker?.terminate()
        this.worker = undefined
      }
    }
  }
  /** Without the helper the pieces are built here. */
  private fail(cause: unknown) {
    log.warn(fallback, cause)
    this.worker?.terminate()
    this.worker = undefined
    for (const key of this.asked.keys()) this.deliver(key)
  }
  private keep(label: string, { vertices, indices, hairs }: Skin): Drawn {
    const name = `Deer ${label}`
    const drawn = allocateTogether(group => ({
      vertices: group.upload(this.device, name, vertices, GPUBufferUsage.VERTEX),
      indices: group.upload(this.device, name, indices as Uint32Array<ArrayBuffer>, GPUBufferUsage.INDEX),
      count: indices.length,
      hairs: hairs?.byteLength ? group.upload(this.device, name, hairs, GPUBufferUsage.VERTEX) : undefined,
      strands: (hairs?.byteLength ?? 0) / 32,
    }))
    this.made.set(label, drawn)
    return drawn
  }
  /** A herd goes. After the last one the skins wait a moment: HUSH opens right
   * after its picture in the Apps menu closes, with the same animal. */
  leave() {
    if (!--this.users) this.idle = setTimeout(() => this.release(), 3500)
  }
  private release() {
    shared.delete(this.device)
    for (const { vertices, indices, hairs } of this.made.values())
      for (const buffer of [vertices, indices, hairs]) buffer?.destroy()
    this.made.clear()
    for (const { done } of this.asked.values()) done()
    this.asked.clear()
    this.worker?.terminate()
    this.worker = this.sent = undefined
  }
}
