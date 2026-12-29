import { touchScreen } from '@waterfallsim/studio/scene/texture-budget'
import { appleMobile } from '@waterfallsim/studio/graphics/mobile-start'
import type { startPlan } from '@waterfallsim/studio/graphics/pipelines'

// The hosted build can acquire its single GPU device while the script is in
// flight. Offline, dev, and restrictive CSP pages take the same path in Lab.
type Plan = ReturnType<typeof startPlan>
interface Graphics {
  adapter: GPUAdapter
  device: GPUDevice
}
interface Pending {
  graphics?: Promise<Graphics>
  terrain?: Worker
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

export function startOpening() {
  // On mobile, establish the recovery marker and budget before GPU or
  // worker creation. The normal Lab path acquires the same single device.
  if (!navigator.gpu?.requestAdapter || location.protocol === 'file:' || appleMobile()) return
  const page = globalThis as Page
  const pending: Pending = { graphics: requestGraphics() }
  page.waterfallOpening = pending
  // The app reports the actual error when it claims this same promise.
  void pending.graphics?.catch(() => pending.terrain?.terminate())
  const url = document.querySelector<HTMLMetaElement>('meta[name=terrain-worker]')?.content
  if (url && typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(url)
      pending.terrain = worker
      worker.onerror = () => {
        worker.terminate()
        delete pending.terrain
      }
    } catch {
      // LandscapeWorker also supports a local CPU fallback.
    }
  }
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      if (globalThis.customElements?.get('cascade-lab')) return
      pending.terrain?.terminate()
      void pending.graphics?.then(
        ({ device }) => device.destroy(),
        () => {},
      )
      delete page.waterfallOpening
    },
    { once: true },
  )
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

/** Software adapters compile and draw on the processor, one thing at a time. */
export function softwareAdapter({ info }: GPUAdapter) {
  const label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
  return !!info?.isFallbackAdapter || /llvmpipe|swiftshader|software rasterizer/i.test(label)
}

export const handheldScreen = () =>
  appleMobile() ||
  touchScreen(
    screen.width,
    screen.height,
    matchMedia('(pointer: coarse)').matches,
    matchMedia('(hover: hover)').matches,
  )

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
