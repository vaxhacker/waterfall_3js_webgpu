import { Buildings, builtSpace } from '@waterfallsim/studio/scene/built-space'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { takeTerrainWorker } from '@waterfallsim/studio/graphics/first-device'
import { materializeFrame } from '@waterfallsim/studio/scene/frames'
import { landscapeBank } from '@waterfallsim/studio/scene/macros'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { Terrain } from '@waterfallsim/studio/scene/terrain'
import { fieldKey, fieldScans, hasScans, loadScans } from '@waterfallsim/studio/graphics/field'
import { landSettings } from '@waterfallsim/studio/graphics/lake-cliff'
import { buildingsAgain, type LandscapeData } from '@waterfallsim/studio/graphics/preparation'

interface Result extends Omit<LandscapeData, 'terrain'> {
  heights: Float32Array
  face: Terrain['face']
  footing: Terrain['footing']
  solid: Terrain['solid']
  channelSolid: Terrain['channelSolid']
  channelRocks: Terrain['channelRocks']
  /** What `buildings` take up, where that is known already. */
  built: { cells: ReturnType<typeof builtSpace> } | undefined
  plants: Terrain['plants']
  branches: Terrain['branches']
  vines: Terrain['vines']
  id: number
}

const patience = 10_000
/** On its own, so that only this holds on to the vertices. */
const buildingsOf = (terrain: Terrain, vertices: Float32Array, buildings: LandscapeData['buildings']) =>
  new Buildings(buildings, () => builtSpace(terrain, vertices, buildings))

/** A scene picked while the page loads can ask before the scans are here.
 * False if they fail or take too long. */
function scansLoaded() {
  return new Promise<boolean>(resolve => {
    const late = setTimeout(() => resolve(false), patience)
    void loadScans()
      .then(
        () => true,
        () => false,
      )
      .then(loaded => {
        clearTimeout(late)
        resolve(loaded)
      })
  })
}

/** Another thread that runs prepare-worker.ts, where the page allows one. */
export function startWorker() {
  if (typeof Worker === 'undefined') return
  const text = document.getElementById('terrain-code')?.textContent
  const own = text ? URL.createObjectURL(new Blob([text], { type: 'text/javascript' })) : ''
  const url = own || document.querySelector<HTMLMetaElement>('meta[name=terrain-worker]')?.content
  try {
    return url ? new Worker(url) : undefined
  } finally {
    if (own) URL.revokeObjectURL(own)
  }
}

/** A sequential worker keeps the vertex scratch buffer hot. Requests from
 * a thumbnail sweep never replace the next destination of a playing tour. */
export class LandscapeWorker {
  private worker: Worker | undefined
  private failed = false
  private sequence = 0
  private released = 0
  private pending: ((result?: LandscapeData) => void) | undefined
  async build(settings: Settings, miniature: boolean, compact = false): Promise<LandscapeData | undefined> {
    if (this.pending || this.failed || typeof Worker === 'undefined') return
    if (!hasScans()) {
      // Missing scans are no fault of the worker. The next landscape tries again.
      // Of several that waited, the first has the worker, as always.
      const { released } = this
      if (!(await scansLoaded()) || released !== this.released || this.pending || this.failed) return
    }
    try {
      if (!this.worker) {
        this.worker = takeTerrainWorker() ?? startWorker()
        if (!this.worker) return
        this.worker.onerror = ({ message }) => this.fail(message)
        this.worker.onmessageerror = () => this.fail()
        this.worker.postMessage({ scans: fieldScans() })
      }
      const worker = this.worker
      const id = ++this.sequence,
        land = landSettings(materializeFrame(settings))
      const reply = new Promise<LandscapeData | undefined>(resolve => {
        this.pending = resolve
        worker.onmessage = ({ data }: MessageEvent<Result>) => {
          if (id !== data.id || worker !== this.worker) return
          const terrain = new Terrain(new Float32Array(), 0, settings.basin, settings.depth)
          terrain.heights.set(data.heights)
          terrain.face = data.face
          terrain.footing = data.footing
          terrain.solid = data.solid
          terrain.channelSolid = data.channelSolid
          terrain.channelRocks = data.channelRocks
          const { built, vertices, buildings } = data
          terrain.buildings = built
            ? new Buildings(buildings, built)
            : compact
              ? buildingsAgain(land, miniature, terrain, buildings)
              : buildingsOf(terrain, vertices, buildings)
          terrain.plants = data.plants
          terrain.branches = data.branches
          terrain.vines = data.vines
          this.pending = undefined
          resolve({
            terrain,
            vertices,
            architecture: data.architecture,
            buildings,
            solidCount: data.solidCount,
            withoutHemp: data.withoutHemp,
            hemp: data.hemp,
            field: data.field,
          })
        }
      })
      // Resolve an implicit bank on the page, without baking it into the
      // original scene. The terrain key and worker then see the same arms.
      const macroMap = landscapeBank(settings)
      worker.postMessage({
        id,
        settings: macroMap === land.macroMap ? land : { ...land, macroMap },
        miniature,
        compact,
      })
      // Failed workers report an error. A hung job must also yield to the
      // normal CPU fallback, including in the single-file edition. One slow
      // job ends only this worker. The next landscape starts another.
      const expire = () => {
        if (!this.pending || this.worker !== worker || this.sequence !== id) return
        logger('Performance').warn('A landscape took more than 10 seconds, so it is built without the helper')
        this.release()
      }
      // After a driver stall, the overdue timer can run before a reply
      // already queued by the worker. Give the page one short opportunity
      // to deliver it. A genuinely hung worker still has a bounded exit.
      const deadline = performance.now() + patience
      let timeout = setTimeout(() => {
        if (performance.now() > deadline + 250) timeout = setTimeout(expire, 100)
        else expire()
      }, patience)
      return reply.finally(() => clearTimeout(timeout))
    } catch (error) {
      this.fail(error)
      return
    }
  }
  private fail(cause?: unknown) {
    logger('Performance').warn(
      'Landscapes are built without the helper, so opening a scene can stutter',
      cause,
    )
    this.failed = true
    this.release()
  }
  release() {
    this.released++
    this.worker?.terminate()
    this.worker = undefined
    this.pending?.()
    this.pending = undefined
  }
}

// A still and a hover may ask for geometry at the same time. Serialize them
// on one worker, skip canceled jobs, and retain only its last packed result.
export class Miniatures {
  private readonly worker = new LandscapeWorker()
  private active: Promise<LandscapeData | undefined> | undefined
  private last: { key: string; data: LandscapeData } | undefined
  private idle = 0
  private stopped = false

  cached(key: string) {
    return this.last?.key === key ? this.last.data : undefined
  }

  async build(settings: Settings, signal: AbortSignal) {
    while (this.active) await this.active
    if (this.stopped || signal.aborted) return
    clearTimeout(this.idle)
    try {
      const key = fieldKey(settings)
      const cached = this.cached(key)
      if (cached) return cached
      this.active = this.worker.build(settings, true)
      const data = await this.active
      if (this.stopped || !data) return
      this.last = { key, data }
      if (!signal.aborted) return data
    } finally {
      this.active = undefined
      if (!this.stopped) this.idle = window.setTimeout(() => this.release(), 3500)
    }
  }

  private release() {
    clearTimeout(this.idle)
    this.worker.release()
    this.last = undefined
  }

  dispose() {
    this.stopped = true
    this.release()
  }
}
