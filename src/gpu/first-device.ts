import {
  appleMobile,
  handheldScreen,
  quickOpening,
  softwareAdapter,
} from '@waterfallsim/studio/scene/texture-budget'
export { handheldScreen, softwareAdapter } from '@waterfallsim/studio/scene/texture-budget'
import { loadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { firstAdapter } from '@waterfallsim/studio/graphics/first-adapter'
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
  priority?: Promise<void>
  terrain?: Worker
  pack?: QuickPack
  scans?: { url: string; body: Promise<ArrayBuffer> }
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
  const options = { powerPreference: 'high-performance' } as const
  const adapter = await firstAdapter(options)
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
    const fresh = await gpu?.requestAdapter(options)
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

// Only the lightweight hosted paths request these descriptors.
// A late response must never duplicate work already started by the renderer.
interface QuickRecord {
  key: string
  module: GPUShaderModuleDescriptor
  groups: GPUBindGroupLayoutDescriptor[]
  state: Omit<GPURenderPipelineDescriptor, 'layout' | 'vertex' | 'fragment'>
  vertex: Omit<GPUVertexState, 'module'>
  fragment: Omit<GPUFragmentState, 'module'>
}
interface QuickPack {
  device?: GPUDevice
  jobs: Map<string, { code: string; shader: GPUShaderModule; pipeline: Promise<GPURenderPipeline> }>
}

async function startPack(early: Pending, graphics: Promise<Graphics>, url: string) {
  const pack: QuickPack = { jobs: new Map() }
  early.pack = pack
  const [{ device, adapter }, records] = await Promise.all([
    graphics,
    fetch(url, { priority: 'high' }).then(async response => {
      if (!response.ok) return []
      return (await response.json()) as QuickRecord[]
    }),
  ])
  if (early.priority) await early.priority
  if (early.pack !== pack || softwareAdapter(adapter) || !device.createRenderPipelineAsync) return
  pack.device = device
  for (const { key, groups, module, state, vertex, fragment } of records) {
    const shader = device.createShaderModule(module)
    const bindGroupLayouts = groups.map(group => device.createBindGroupLayout(group))
    const job = device.createRenderPipelineAsync({
      ...state,
      layout: device.createPipelineLayout({ bindGroupLayouts }),
      vertex: { ...vertex, module: shader },
      fragment: { ...fragment, module: shader },
    })
    void job.catch(() => {})
    pack.jobs.set(key, { code: module.code, shader, pipeline: job })
  }
}

// Reuse a module only when the live shader generator agrees with the
// early file. ShaderSource still owns the cache and its full-detail twins.
export function quickModule(device: GPUDevice, code: string) {
  const pack = (globalThis as Page).waterfallOpening?.pack
  if (pack?.device !== device) return
  for (const job of pack.jobs.values()) if (job.code === code) return job.shader
}

export function takeQuickPack(device: GPUDevice) {
  const early = (globalThis as Page).waterfallOpening
  const pack = early?.pack
  if (!early || !pack) return
  delete early.pack
  return pack.device === device ? pack.jobs : undefined
}

// The full editor has no Quick pack, but its fresh desktop visit uses
// the same opening bank. A later change still has to match the worker's
// field key. Do not read or consume a saved scene here.
function plainOpeningBank() {
  if (location.hash || location.search || handheldScreen() || loadingChoice() !== 'Auto') return false
  try {
    return ['cascade:retry', 'cascade:resume', 'waterfallsim.recovery'].every(
      key => sessionStorage.getItem(key) === null,
    )
  } catch {
    // Without access to this tab's storage leave preparation to the editor.
    return false
  }
}

export function startOpening() {
  // On mobile, establish the recovery marker and budget before GPU or
  // worker creation. The normal Lab path acquires the same single device.
  if (!navigator.gpu?.requestAdapter || location.protocol === 'file:' || appleMobile()) return
  const page = globalThis as Page
  if (page.waterfallOpening) return
  const graphics = requestGraphics()
  const pending: Pending = { graphics }
  page.waterfallOpening = pending
  const pack = document.currentScript?.dataset.quick
  if (pack && quickOpening(location) && !handheldScreen())
    void startPack(pending, graphics, pack).catch(() => {})
  // The app reports the actual error when it claims this same promise.
  void graphics.catch(() => {
    pending.terrain?.terminate()
    delete pending.terrain
  })
  const url = document.querySelector<HTMLMetaElement>('meta[name=terrain-worker]')?.content
  if (url && typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(url)
      pending.terrain = worker
      const field = document.currentScript?.dataset.field
      worker.onerror = () => {
        worker.terminate()
        delete pending.terrain
      }
      if (field && (pending.pack || plainOpeningBank())) {
        startScanDownload(field, worker)
        // The first part of the bank needs no bytes from this download.
        worker.postMessage({ beginOpening: true })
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

// A short-lived opening can borrow the same device. Only the editor
// consumes the pending promise or creates a replacement after a failure.
export function openingGraphics() {
  const early = (globalThis as Page).waterfallOpening
  return early?.pack && early.graphics
}

// The driver may serialize even async pipeline creation. Give the small
// opening a bounded head start while transfers and terrain continue. Never
// leave the app queued behind a hidden tab, broken fetch or missing GPU.
export function prioritizeOpening() {
  const early = (globalThis as Page).waterfallOpening
  if (!early?.graphics) return () => {}
  let release = () => {}
  early.priority = new Promise<void>(resolve => {
    // A cold driver can spend the whole first second acquiring a device.
    // Start the short allowance only when both consumers could submit.
    let timeout: ReturnType<typeof setTimeout> | undefined
    let ended = false
    void early.graphics?.then(
      () => {
        if (!ended) timeout = setTimeout(resolve, 800)
      },
      () => resolve(),
    )
    release = () => {
      ended = true
      clearTimeout(timeout)
      resolve()
    }
  })
  return release
}

export function takeGraphics() {
  const early = (globalThis as Page).waterfallOpening
  if (!early?.graphics) {
    // The first canvas can close before it takes its device's pipelines.
    if (early) delete early.pipelines
    return requestGraphics()
  }
  const result = early.graphics
  delete early.graphics
  return result
}

// Claim the preloaded bytes before compilation holds up fetch callbacks.
// The app keeps the bytes for upload. While the worker is unclaimed,
// pass it the same stream for an optional head start on the first bank.
export function startScanDownload(url: string, worker?: Worker) {
  const early = (globalThis as Page).waterfallOpening
  if (!early || early.scans) return
  const body = fetch(url).then(async response => {
    if (!response.ok) throw Error('Unable to load landscape scans.')
    if (!response.body || !worker || early.terrain !== worker) return response.arrayBuffer()
    // tee() works with chunked responses and compressed delivery. A failed
    // speculative transfer must never consume the only copy of the mesh.
    const [upload, landscape] = response.body.tee()
    try {
      worker.postMessage({ landscape }, [landscape])
    } catch {
      // Browsers without transferable streams use the ordinary scans message.
      void landscape.cancel().catch(() => {})
    }
    return new Response(upload).arrayBuffer()
  })
  void body.catch(() => {})
  early.scans = { url, body }
}

export function takeScanDownload(url: string) {
  const early = (globalThis as Page).waterfallOpening
  const scans = early?.scans
  if (!early || !scans) return
  delete early.scans
  if (scans.url === url || new URL(scans.url, location.href).href === new URL(url, location.href).href)
    return scans.body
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
  if (!early?.graphics || early.pipelines || handheldScreen()) return
  early.pipelines = early.graphics.then(
    async ({ adapter, device }) => {
      if (early.priority) await early.priority
      return softwareAdapter(adapter) ? undefined : start(device)
    },
    () => undefined,
  )
}

export function takePipelines() {
  const early = (globalThis as Page).waterfallOpening
  const plan = early?.pipelines
  if (plan) delete early.pipelines
  return plan ?? early?.priority?.then(() => undefined)
}
