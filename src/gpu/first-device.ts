import { appleMobile, handheldScreen, softwareAdapter } from '@waterfallsim/studio/scene/texture-budget'
export { handheldScreen, softwareAdapter } from '@waterfallsim/studio/scene/texture-budget'
import type { startPlan } from '@waterfallsim/studio/graphics/pipelines'

// Acquire one device while the hosted script downloads or the standalone
// page parses its archives. Lab can also start without the early loader.
type Plan = ReturnType<typeof startPlan>
interface Graphics {
  adapter: GPUAdapter
  device: GPUDevice
}
interface Pending {
  graphics?: Promise<Graphics>
  terrain?: Worker
  starter?: { url: string; file: Promise<Blob>; controller: AbortController }
  pipelines?: Promise<Plan | undefined>
}
type Page = typeof globalThis & { waterfallOpening?: Pending }

// The early loader and the app can be separate bundles. Use a stable name
// so the launch screen recognizes either copy without parsing a message.
function unavailable(message: string) {
  return Object.assign(new Error(message), { name: 'WebGPUUnavailable' })
}

export async function requestGraphics(mobile = appleMobile()): Promise<Graphics> {
  const gpu = navigator.gpu
  if (mobile) {
    if (!gpu?.requestAdapter)
      throw unavailable('WebGPU is unavailable. Open the HTTPS site in Safari on iOS or iPadOS 26 or later.')
    // The phone path has no need for a 16K canvas, a discrete GPU or
    // optional timestamp queries. Request only the WebGPU baseline.
    const adapter = await gpu.requestAdapter()
    if (!adapter)
      throw unavailable('WebGPU did not provide a graphics device. Close other graphics tabs and try again.')
    return { adapter, device: await adapter.requestDevice() }
  }
  // Chrome that has only just started can answer the first request with nothing
  // and the next one with the graphics card. A link often opens such a Chrome.
  const ask = () => gpu?.requestAdapter({ powerPreference: 'high-performance' })
  const adapter = (await ask()) ?? (await ask())
  if (!adapter)
    throw unavailable(
      'WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.',
    )
  try {
    return await openAdapter(adapter)
  } catch (error) {
    // Chrome can retire the graphics process between the two requests.
    // Retry only a stale instance, once, with the new adapter's own limits.
    if (!(error instanceof Error) || !/external instance reference no longer exists/i.test(error.message))
      throw error
    const fresh = await ask()
    if (!fresh || fresh === adapter) throw error
    return openAdapter(fresh)
  }
}

async function openAdapter(adapter: GPUAdapter) {
  const device = await adapter.requestDevice({
    requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : [],
    requiredLimits: { maxTextureDimension2D: Math.min(16384, adapter.limits.maxTextureDimension2D) },
  })
  return { adapter, device }
}

/** Run prepare-worker.ts from the site or the embedded standalone copy. */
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

export function startOpening(starter?: string) {
  // On mobile, establish the recovery marker and budget before GPU or
  // worker creation. The normal Lab path acquires the same single device.
  if (!navigator.gpu?.requestAdapter || appleMobile()) return
  if (location.protocol === 'file:' && !document.getElementById('terrain-code')) return
  const page = globalThis as Page
  const pending: Pending = { graphics: requestGraphics() }
  page.waterfallOpening = pending
  // The app reports the actual error when it claims this same promise.
  void pending.graphics?.catch(() => {
    pending.terrain?.terminate()
    pending.starter?.controller.abort()
    delete pending.starter
  })
  try {
    const worker = startWorker()
    if (worker) {
      pending.terrain = worker
      worker.onerror = () => {
        worker.terminate()
        delete pending.terrain
      }
    }
  } catch {
    // LandscapeWorker also supports a local CPU fallback.
  }
  if (starter) {
    const url = new URL(starter, document.baseURI).href
    const controller = new AbortController()
    const file = fetch(url, { priority: 'low', signal: controller.signal }).then(response => response.blob())
    pending.starter = { url, file, controller }
    // Keep the original rejection for the loading screen, even if the
    // download fails before the app has finished evaluating.
    void file.catch(() => {})
  }
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      if (globalThis.customElements?.get('cascade-lab')) return
      pending.terrain?.terminate()
      pending.starter?.controller.abort()
      void pending.graphics?.then(
        ({ device }) => device.destroy(),
        () => {},
      )
      delete page.waterfallOpening
    },
    { once: true },
  )
}

/** Only the first matching material stream owns this download. As with a
 * normal fetch, start the timeout when the renderer asks for the atlas. */
export function takeStarter(src: string) {
  const early = (globalThis as Page).waterfallOpening
  if (!early?.starter || early.starter.url !== new URL(src, document.baseURI).href) return
  const { file, controller } = early.starter
  delete early.starter
  const timer = setTimeout(() => controller.abort(), 15_000)
  return file.finally(() => clearTimeout(timer))
}

export function takeGraphics() {
  const early = (globalThis as Page).waterfallOpening
  if (!early?.graphics) return requestGraphics()
  const result = early.graphics
  delete early.graphics
  return result
}

export function takeTerrainWorker() {
  const early = (globalThis as Page).waterfallOpening
  const worker = early?.terrain
  if (worker) delete early.terrain
  return worker
}

/** Compiling shaders is most of a first visit, and needs only the graphics
 * device. Begin before the app has arrived, unless it already took over.
 * Phones and tablets compile later and one at a time, within their memory. */
export function startPipelines(start: (device: GPUDevice) => Plan) {
  const early = (globalThis as Page).waterfallOpening
  if (!early?.graphics || handheldScreen()) return
  early.pipelines = early.graphics.then(
    ({ adapter, device }) => (softwareAdapter(adapter) ? undefined : start(device)),
    () => undefined,
  )
}

export function takePipelines() {
  const early = (globalThis as Page).waterfallOpening
  const plan = early?.pipelines
  if (plan) delete early.pipelines
  return plan
}
