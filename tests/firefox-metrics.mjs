import { observeStartupFrames, startupOutcome } from './startup-requests.mjs'

// Run in the document before the hosted loader requests its adapter and worker.
// Use the same preview and queue fences as the Chrome transfer test.
function instrument(frames, outcome) {
  const now = () => Math.round(performance.now())
  const gpu = { devices: 0, pipelines: 0, pending: 0, longestMs: 0, slowest: [] }
  const boot = { frames: [], previews: [], workers: [], steps: [], gpu, outcome }
  window.boot = boot
  const fail = message => {
    if (boot.error) return
    boot.error = String(message)
    boot.errorAt = now()
  }
  window.addEventListener('error', event => fail(event.message))
  window.addEventListener('unhandledrejection', event => fail(event.reason))
  customElements.whenDefined('cascade-lab').then(() => { boot.app = now() })
  document.addEventListener('DOMContentLoaded', () => {
    const cover = document.querySelector('launch-status')
    if (!cover) return fail('Missing launch status')
    const changed = () => {
      if (cover.label && cover.label !== boot.steps.at(-1)?.label)
        boot.steps.push({ label: cover.label, at: now() })
      if (cover.hidden) {
        boot.reveal = now()
        observer.disconnect()
      }
    }
    const observer = new MutationObserver(changed)
    observer.observe(cover, { attributes: true, attributeFilter: ['hidden'] })
    if (cover.shadowRoot)
      observer.observe(cover.shadowRoot, { childList: true, characterData: true, subtree: true })
    changed()
  })

  window.Worker = class extends window.Worker {
    constructor(...args) {
      super(...args)
      const worker = { opened: now() }
      boot.workers.push(worker)
      this.addEventListener('message', event => {
        worker.reply = now()
        worker.reusedOpening = event.data?.reusedOpening
        if (event.data?.terrainTiming) {
          // Translate worker marks onto the navigation clock. Delivery
          // includes transfer, deserialization and the main-thread queue.
          const { origin, ...marks } = event.data.terrainTiming
          const offset = origin - performance.timeOrigin
          worker.terrain = Object.fromEntries(Object.entries(marks).map(([key, at]) => [key, Math.round(offset + at)]))
          worker.terrain.requestMs = Math.round(marks.post - marks.request)
          worker.terrain.deliveryMs = worker.reply - worker.terrain.post
        }
      }, { once: true })
    }
  }
  if (!navigator.gpu) return fail('WebGPU unavailable in this browser session')
  frames({ onMain(at) {
    gpu.effect?.submits.push(at)
    // Four queued frames can all precede dismissal of the cover. Require
    // a completed submission with advancing simulation time after dismissal.
    if (!boot.reveal || boot.visibleFrame || at < boot.reveal) return
    const lab = document.querySelector('cascade-lab')?.lab
    if (!lab?.device || !(lab.sim.time > boot.frames[0]?.clock)) return
    const frame = { submit: at, clock: lab.sim.time }
    boot.visibleFrame = frame
    lab.device.queue.onSubmittedWorkDone().then(() => { frame.done = now() }, fail)
  } })
  const makeShader = GPUDevice.prototype.createShaderModule
  gpu.quickModules = []
  gpu.refinements = []
  GPUDevice.prototype.createShaderModule = function (spec) {
    if (spec.label?.startsWith('Quick ')) gpu.quickModules.push({ name: spec.label, size: spec.code.length })
    if (!gpu.effect) return makeShader.call(this, spec)
    const begin = now()
    const module = makeShader.call(this, spec)
    gpu.effect.jobs.push({ op: 'module', name: spec.label, at: begin - gpu.effect.start, ms: now() - begin })
    return module
  }
  const sync = GPUDevice.prototype.createRenderPipeline
  if (sync) GPUDevice.prototype.createRenderPipeline = function (spec) {
    if (!gpu.effect) return sync.call(this, spec)
    const begin = now()
    const pipeline = sync.call(this, spec)
    gpu.effect.jobs.push({ op: 'sync', name: spec.label, at: begin - gpu.effect.start, ms: now() - begin })
    return pipeline
  }
  for (const [type, method] of [[GPU, 'requestAdapter'], [GPUAdapter, 'requestDevice']]) {
    const request = type.prototype[method]
    type.prototype[method] = function (...args) {
      gpu[method] ??= now()
      const result = request.apply(this, args)
      result.then(value => {
        gpu[`${method}Done`] = now()
        if (method === 'requestAdapter') {
          if (!value) return
          const { vendor, architecture, device, description, isFallbackAdapter } = value.info ?? {}
          boot.adapter = { vendor, architecture, device, description, isFallbackAdapter }
        } else {
          gpu.devices++
          value.addEventListener('uncapturederror', e => {
            gpu.firstError ??= { at: now(), name: e.error.constructor.name, message: e.error.message }
            fail(e.error.message || gpu.firstError.name)
          })
          value.lost.then(info => {
            if (info.reason === 'destroyed') return
            gpu.firstLoss ??= { at: now(), reason: info.reason, message: info.message }
            fail(info.message || 'WebGPU device lost')
          })
        }
      }, () => {}) // The app can retry a stale adapter.
      return result
    }
  }

  const pop = GPUDevice.prototype.popErrorScope
  GPUDevice.prototype.popErrorScope = function () {
    const result = pop.call(this)
    if (!gpu.scopeStart) {
      gpu.scopeStart = now()
      result.then(() => { gpu.scopeDone = now() }, () => {})
    }
    return result
  }
  // Firefox may spend time inside the call as well as waiting for its promise.
  // Measure wall time, never the sum of overlapping compilation jobs.
  for (const method of ['createRenderPipelineAsync', 'createComputePipelineAsync']) {
    const create = GPUDevice.prototype[method]
    if (!create) continue
    GPUDevice.prototype[method] = function (...args) {
      const start = now()
      const effect = gpu.effect
      const result = create.apply(this, args)
      gpu.firstPipeline ??= start
      if (args[0].label?.endsWith(' refined')) gpu.refinements.push({ name: args[0].label, start })
      gpu.pipelines++
      gpu.pending++
      const finish = () => {
        gpu.pending--
        gpu.lastPipelineDone = now()
        const ms = gpu.lastPipelineDone - start
        gpu.longestMs = Math.max(gpu.longestMs, ms)
        const spec = args[0]
        const name = spec.label || spec.fragment?.entryPoint || spec.compute?.entryPoint
        effect?.jobs.push({ op: 'async', name, at: start - effect.start, ms })
        gpu.slowest.push({ name, start, ms })
        gpu.slowest.sort((a, b) => b.ms - a.ms)
        gpu.slowest.length = Math.min(gpu.slowest.length, 5)
      }
      result.then(finish, finish)
      return result
    }
  }
}

// GPU completion is measurable. OS compositor presentation is not.
export function motionTime({ reveal, frames, visibleFrame }) {
  if (!reveal || !frames?.[3]?.done || !visibleFrame?.done || visibleFrame.submit < reveal ||
      !(frames[3].clock > frames[0].clock) || !(visibleFrame.clock > frames[0].clock)) return null
  return Math.max(reveal, frames[3].done, visibleFrame.done)
}

export const firefoxInit = `(${instrument})(${observeStartupFrames}, ${startupOutcome})`

// A document replacement installs a fresh probe and resets performance.now().
// Count top-level documents in this fresh, same-origin cold/repeat pair so a
// second navigation cannot silently shorten either measurement.
function observeOpening() {
  if (window !== window.top) return
  const key = 'waterfall.test.opening.documents'
  const documents = Number(sessionStorage.getItem(key)) + 1
  sessionStorage.setItem(key, String(documents))
  const frames = []
  const state = { documents, frames, first: null, motion: null, removed: null }
  window.boot.progressive = state
  let canvas
  const observer = new MutationObserver(() => {
    canvas ??= document.querySelector('canvas#opening-player')
    if (!canvas) return
    if (!canvas.isConnected) {
      state.removed = Math.round(performance.now())
      observer.disconnect()
      return
    }
    // Only the player's completed GPU frames advance these counters. Count
    // visibility changes too, as the first completion may unhide the canvas.
    if (frames.length === 4 || document.hidden || window.boot.reveal ||
        document.querySelector('launch-status')?.hidden) return
    const frame = Number(canvas.dataset.frame)
    const time = Number(canvas.dataset.time)
    const last = frames.at(-1)
    if (!(frame > 0) || !Number.isFinite(time) ||
        (last && (frame <= last.frame || time <= last.time))) return
    if (!canvas.width || !canvas.height ||
        !canvas.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return
    // Require at least half of the entry fade. A nearly transparent
    // canvas and frames behind the outgoing cover do not count.
    const cover = canvas.closest('launch-status')
    if (!cover || cover.hasAttribute('revealing') ||
        Number(getComputedStyle(canvas).opacity) * Number(getComputedStyle(cover).opacity) < .5) return
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height || box.right <= 0 || box.bottom <= 0 ||
        box.left >= innerWidth || box.top >= innerHeight) return
    const done = Math.round(performance.now())
    frames.push({ frame, time, done })
    state.first ??= done
    if (frames.length === 4) state.motion = done
  })
  observer.observe(document, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['data-frame', 'data-time', 'hidden', 'live', 'style', 'class'],
  })
}

export const progressiveInit = `${firefoxInit};(${observeOpening})()`

// This function is serialized independently by the driver. Partial reports
// also retain the last visible launch step for a timeout or failed download.
export function firefoxReport() {
  if (!window.boot) return { ready: false, error: 'Browser startup probe did not run' }
  const { outcome, ...profile } = window.boot
  const result = outcome()
  const lab = document.querySelector('cascade-lab')?.lab
  const at = name => Math.round(performance.getEntriesByName(name)[0]?.startTime ?? 0)
  const meta = name => document.querySelector(`meta[name="${name}"]`)?.content
  const assets = ['navigation', 'resource']
    .flatMap(type => performance.getEntriesByType(type))
    .filter(entry => entry.startTime <= (profile.frames[0]?.submit ?? Infinity))
  if (profile.progressive) {
    profile.progressive.present = !!document.querySelector('#opening-player')
    const ravine = assets.find(entry => entry.name.includes('/ravine-'))
    profile.progressive.ravineResponse = ravine ? Math.round(ravine.responseEnd) : null
  }
  const last = assets.reduce((a, b) => a.responseEnd > b.responseEnd ? a : b, { responseEnd: 0 })
  const page = performance.getEntriesByType('navigation')[0]
  const script = assets.find(entry => /\/app(?:-[^/]+)?\.js(?:\?|$)/.test(entry.name))
  const pack = assets.find(entry => /\/quick-[a-f0-9]{16}\.json$/.test(entry.name))
  const error = result?.error || profile.error || null
  return {
    ...profile,
    ready: !!result && !error && !!document.querySelector('launch-status')?.hidden &&
      profile.frames.every(frame => frame.done),
    error,
    version: meta('app-version'),
    build: meta('cascade-version'),
    width: innerWidth,
    height: innerHeight,
    dpr: devicePixelRatio,
    canvasWidth: lab?.canvas?.width,
    canvasHeight: lab?.canvas?.height,
    adapter: { ...profile.adapter, label: lab?.adapterLabel, software: lab?.pacer?.software },
    limits: lab?.budget?.limits,
    fitLevel: lab?.fit?.level,
    quick: !!lab?.renderer?.quick,
    handheld: lab?.handheld,
    liteStart: lab?.liteStart,
    atlasSide: lab?.maps?.width,
    active: !!lab?.ready && !lab.sim.paused,
    documentResponse: page?.responseEnd >= 0 ? Math.round(page.responseEnd) : null,
    scriptResponse: Math.round(script?.responseEnd ?? 0),
    paint: at('first-contentful-paint'),
    terrain: at('landscape-opening'),
    materials: at('cascade:materials'),
    loadingView: at('loading-view'),
    starter: Math.round(assets.find(a => a.name.includes('/assets/start-'))?.startTime ?? 0),
    meshResponse: Math.round(assets.find(a => a.name.endsWith('.bin') && !a.name.includes('/ravine-'))?.responseEnd ?? 0),
    quickPack: pack && { response: Math.round(pack.responseEnd), bytes: pack.transferSize },
    requests: assets.length,
    transferBytes: assets.reduce((sum, a) => sum + a.transferSize, 0),
    encodedBytes: assets.reduce((sum, a) => sum + a.encodedBodySize, 0),
    lastAsset: last.name && new URL(last.name).pathname.split('/').at(-1).slice(0, 120),
    lastResponse: Math.round(last.responseEnd),
  }
}

// Sample the simulation clock after reveal. A busy compositor can still
// produce animation callbacks while the water itself is stalled.
export async function watchSimulation(ms) {
  const lab = document.querySelector('cascade-lab').lab
  const start = performance.now()
  let last = start, time = lab.sim.time, longest = 0, changes = 0
  while (performance.now() - start < ms) {
    await new Promise(requestAnimationFrame)
    const now = performance.now()
    if (time !== lab.sim.time) {
      longest = Math.max(longest, now - last)
      last = now
      time = lab.sim.time
      changes++
    }
  }
  const end = performance.now()
  return {
    changes,
    refinements: window.boot.gpu.refinements,
    elapsed: Math.round(end - start),
    longestGap: Math.round(Math.max(longest, end - last)),
    error: window.boot.error || null,
  }
}

// Exercise the visible transport after measuring uninterrupted playback.
export async function checkTransport() {
  const root = document.querySelector('cascade-lab')
  const { sim } = root.lab
  const button = label => root.shadowRoot.querySelector(`button[aria-label="${label}"]`)
  const frame = () => new Promise(requestAnimationFrame)
  button('Pause').click()
  await frame()
  const held = sim.time
  await new Promise(resolve => setTimeout(resolve, 250))
  if (!sim.paused || sim.time !== held) throw Error('Water kept moving after Pause')
  const start = performance.now()
  button('Resume').click()
  while (sim.time === held && performance.now() - start < 5000) await frame()
  if (sim.paused || sim.time <= held) throw Error('Water did not advance after Resume')
  if (window.boot.error) throw Error(window.boot.error)
  return { resumeMs: Math.round(performance.now() - start) }
}

// After both timings, test either forced preparation or the ordinary edit path.
// Record actual submitted pipelines so a settings-only change cannot pass.
export async function checkQuickEffects(mode = 'quick-effects') {
  const root = document.querySelector('cascade-lab')
  const lab = root.lab
  const edit = mode === 'edit-effects'
  const original = lab.settings
  const frame = () => new Promise(requestAnimationFrame)
  const prototype = GPURenderPassEncoder.prototype
  const set = prototype.setPipeline
  const seen = new Map()
  prototype.setPipeline = function (pipeline) {
    seen.set(pipeline.label, pipeline)
    return set.call(this, pipeline)
  }
  const change = async (settings, expected) => {
    const start = performance.now()
    const jobs = [], submits = []
    window.boot.gpu.effect = { start: Math.round(start), jobs, submits }
    let previous = start, maxFrameGap = 0
    let lastChange = start, simTime = lab.sim.time, maxClockGap = 0
    if (edit) {
      // Sending the whole scene would trigger terrain and foliage preparation.
      const patch = {}
      for (const key of ['weather', 'rain', 'flare', 'jetSpray'])
        if (lab.settings[key] !== settings[key]) patch[key] = settings[key]
      root.agentHost.change(patch)
    } else {
      lab.settings = settings
      lab.prepareSwitch(settings)
      lab.invalidate()
    }
    seen.clear()
    let changes = 0, clock = lab.sim.time
    while (performance.now() - start < 30_000) {
      await frame()
      const now = performance.now()
      maxFrameGap = Math.max(maxFrameGap, now - previous)
      previous = now
      if (lab.sim.time !== simTime) {
        simTime = lab.sim.time
        maxClockGap = Math.max(maxClockGap, now - lastChange)
        lastChange = now
      }
      if (window.boot.error) throw Error(window.boot.error)
      if (lab.waitingForScene || window.boot.gpu.pending) {
        seen.clear()
        clock = lab.sim.time
        changes = 0
        continue
      }
      if (clock !== lab.sim.time) {
        changes++
        clock = lab.sim.time
      }
      if (changes >= 4 && expected.every(name => seen.has(name))) {
        await lab.device.queue.onSubmittedWorkDone()
        if (window.boot.error) throw Error(window.boot.error)
        const end = performance.now()
        const marks = [Math.round(start), ...submits, Math.round(end)]
        const maxSubmitGap = marks.slice(1).reduce((gap, at, i) => Math.max(gap, at - marks[i]), 0)
        return {
          ms: Math.round(end - start), maxFrameGap: Math.round(maxFrameGap),
          maxClockGap: Math.round(Math.max(maxClockGap, end - lastChange)), maxSubmitGap, mainFrames: submits.length,
          passes: [...seen.keys()], jobs,
        }
      }
    }
    throw Error('Expected ' + expected.join(', ') + ', drew ' + [...seen.keys()].join(', '))
  }
  try {
    // Use a separate profile for this sequence. Running it after the
    // combined change would populate the very pipelines being measured.
    if (mode !== 'quick-effects') {
      const rain = await change({ ...original, weather: 'Rain', rain: 35 },
        ['atmosphere rain', 'captureSky rain', 'weatherFS', 'rainContactFS'])
      const weather = seen.get('weatherFS')
      const clear = await change(original, ['atmosphere', 'captureSky', 'particleFS', 'weatherFS', 'finish'])
      if (weather === seen.get('weatherFS')) throw Error('Unchanged Quick weather pipeline')
      const finish = seen.get('finish')
      const flare = await change({ ...original, flare: .4 }, ['finish', 'atmosphere', 'particleFS'])
      if (finish === seen.get('finish')) throw Error('Unchanged Quick finish pipeline')
      const unflare = edit ? await change(original, ['finish', 'particleFS', 'atmosphere']) : undefined
      const spray = await change({ ...original, jetSpray: .1 }, ['particleFS complete', 'atmosphere'])
      const reset = await change(original, ['particleFS', 'atmosphere', 'finish'])
      if (finish !== seen.get('finish')) throw Error('Quick finish did not return after flare')
      return { rain, clear, flare, ...(edit ? { unflare } : {}), spray, reset }
    }
    const rain = await change({ ...original, weather: 'Rain', rain: 35, flare: .4, jetSpray: .1 },
      ['atmosphere rain', 'captureSky rain', 'particleFS complete', 'weatherFS', 'rainContactFS', 'finish'])
    const storm = new Map(seen)
    const clear = await change(original, ['atmosphere', 'captureSky', 'particleFS', 'weatherFS', 'finish'])
    // Both variants share an entry point name. Check the bound pipeline
    // itself to catch a skipped upgrade or failure to switch back.
    for (const name of ['weatherFS', 'finish'])
      if (storm.get(name) === seen.get(name)) throw Error('Unchanged Quick pipeline ' + name)
    return { rain, clear }
  } finally {
    delete window.boot.gpu.effect
    prototype.setPipeline = set
  }
}
