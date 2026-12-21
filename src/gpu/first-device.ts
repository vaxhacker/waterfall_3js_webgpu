// The hosted build can acquire its single GPU device while the script is in
// flight. Offline, dev, and restrictive CSP pages take the same path in Lab.
interface Graphics {
  adapter: GPUAdapter
  device: GPUDevice
}
interface Pending {
  graphics?: Promise<Graphics>
  terrain?: Worker
}
type Page = typeof globalThis & { waterfallOpening?: Pending }

export async function requestGraphics(): Promise<Graphics> {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter)
    throw new Error(
      'WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.',
    )
  const device = await adapter.requestDevice({
    requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : [],
    requiredLimits: { maxTextureDimension2D: Math.min(16384, adapter.limits.maxTextureDimension2D) },
  })
  return { adapter, device }
}

export function startOpening() {
  if (!navigator.gpu?.requestAdapter || location.protocol === 'file:') return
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
