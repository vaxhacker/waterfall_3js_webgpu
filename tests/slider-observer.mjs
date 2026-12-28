// Playwright runs each of these functions in the page. Only the active
// camera writes the observations shared between gestures.
export function observe(app, { renderScale, burstKeys }) {
  const { lab } = app
  const { device } = lab
  // The same path as choosing a device profile. Otherwise Auto fit can
  // change the requested scale partway through a long run.
  if (renderScale !== undefined) lab.setLimits({ ...lab.budget.limits, renderScale })
  const state = { frame: 0, reconstructed: 0, scales: {}, errors: [] }
  if (burstKeys) {
    state.batch = { keys: burstKeys, drags: [], seen: {}, gaps: [], settled: 0, pendingAtNextPress: 0 }
  }
  const { batch } = state
  window.dragStudy = state
  device.addEventListener('uncapturederror', event => state.errors.push(event.error.message))
  device.lost.then(info => state.errors.push(`Device lost ${info.message}`))
  app.addEventListener(
    'tune',
    event => {
      const gesture = state.drag
      if (gesture?.pressed && !gesture.released && Object.hasOwn(event.detail, gesture.key))
        gesture.tunes.push(event.detail[gesture.key])
    },
    true,
  )

  // Copy two small patches after release, outside the timed gesture. A
  // changing clock or command count alone cannot detect a frozen picture.
  async function sample(output) {
    if (!(output.usage & GPUTextureUsage.COPY_SRC)) throw Error('The presentation texture cannot be read')
    const size = 64 * 32 * (output.format === 'rgba16float' ? 8 : 4)
    const buffer = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    try {
      const cmd = device.createCommandEncoder()
      const origin = [Math.floor(output.width / 2) - 32, Math.floor(output.height / 2) - 16]
      cmd.copyTextureToBuffer({ texture: output, origin }, { buffer, bytesPerRow: size / 32 }, [64, 32])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      return new Uint32Array(buffer.getMappedRange()).slice()
    } finally {
      buffer.destroy()
    }
  }
  let first
  const failed = error => state.errors.push(error.message)

  function matched(report, output, now, count) {
    report.settled++
    if (report.settled === 1) {
      report.first = now
      device.queue.onSubmittedWorkDone().then(() => {
        report.done = performance.now()
      }, failed)
      first = sample(output).catch(failed)
    }
    if (report.settled === count)
      Promise.all([first, sample(output)]).then(([a, b]) => {
        if (a) report.moved = a.length === b.length && a.some((word, i) => word !== b[i])
      }, failed)
  }

  function followBurst(output, now) {
    if (batch.settled === 12) return
    batch.gaps.push(now - (batch.last ?? batch.pressed))
    batch.last = now
    if (!batch.released) return
    if (batch.keys.every(key => batch.seen[key] === batch.expected[key])) matched(batch, output, now, 12)
    else if (batch.settled) state.errors.push('A slider reverted after catching up')
  }

  // Watch the active camera. Exclude the small renderers drawing previews.
  const prototype = Object.getPrototypeOf(lab.stage.renderer)
  const terrain = prototype.syncTerrain
  prototype.syncTerrain = function (...args) {
    const gesture = state.drag
    if (batch || !gesture?.pressed || gesture.settled || this !== lab.stage.renderer)
      return terrain.apply(this, args)
    const before = performance.now()
    const result = terrain.apply(this, args)
    gesture.maxTerrainMs = Math.max(gesture.maxTerrainMs, performance.now() - before)
    return result
  }
  const render = prototype.render
  prototype.render = function (...args) {
    const before = performance.now()
    const result = render.apply(this, args)
    if (this === lab.stage.renderer) {
      state.frame++
      const gesture = state.drag
      if (batch) {
        for (const key of batch.keys) batch.seen[key] = args[3][key]
      } else if (gesture) {
        gesture.seen = args[3][gesture.key]
        if (gesture.pressed && !gesture.settled)
          gesture.maxRenderMs = Math.max(gesture.maxRenderMs, performance.now() - before)
      }
    }
    return result
  }
  // At reduced scale the renderer draws into a private texture. Only
  // Stage.draw receives the final, copyable image at presentation size.
  const draw = lab.stage.draw
  lab.stage.draw = function (output, ...args) {
    const frame = state.frame
    const result = draw.call(this, output, ...args)
    const gesture = state.drag
    if (state.frame === frame || !(batch ?? gesture)?.pressed) return result
    const scale = lab.budget.limits.renderScale
    state.scales[scale] = (state.scales[scale] ?? 0) + 1
    if (args[5]?.image) state.reconstructed++
    const now = performance.now()
    if (batch) {
      followBurst(output, now)
    } else {
      if (!gesture.settled) {
        // Count old meshes drawn while SlideDrag waits to accept the edit.
        gesture.times.push(now)
        if (!gesture.released) gesture.values.push(gesture.seen)
      }
      if (gesture.released && gesture.seen === gesture.tunes.at(-1)) matched(gesture, output, now, 5)
    }
    return result
  }
  return {
    adapter: device.adapterInfo?.vendor,
    architecture: device.adapterInfo?.architecture,
    fallback: device.adapterInfo?.isFallbackAdapter,
    scene: lab.index,
    limits: renderScale === undefined ? undefined : lab.budget.limits,
    time: lab.sim.time,
  }
}

export async function track(explorer, { key, round, last }) {
  if (!(await explorer.reveal(key))) throw Error(`Explorer could not reveal ${key}`)
  await new Promise(requestAnimationFrame)
  let input = document.activeElement
  while (input?.shadowRoot?.activeElement) input = input.shadowRoot.activeElement
  if (!input?.matches('input[type=range]:enabled') || input.getRootNode().host.param !== key)
    throw Error(`Expected the active range for ${key}, got ${input?.outerHTML.slice(0, 120)}`)
  input.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
  await new Promise(requestAnimationFrame)
  const { batch } = window.dragStudy
  const gesture = {
    key,
    round,
    times: [],
    values: [],
    tunes: [],
    inputs: [],
    settled: 0,
    maxRenderMs: 0,
    maxTerrainMs: 0,
    start: window.dragStudy.frame,
    min: +input.min,
    max: +input.max,
  }
  window.dragStudy.drag = gesture
  const tracking = new AbortController()
  input.addEventListener(
    'pointerdown',
    () => {
      gesture.pressed = performance.now()
      if (!batch) return
      batch.pressed ??= gesture.pressed
      const previous = batch.drags.at(-1)
      if (previous && batch.seen[previous.key] !== previous.tunes.at(-1)) batch.pendingAtNextPress++
      batch.drags.push(gesture)
    },
    { once: true },
  )
  input.addEventListener(
    'input',
    e => {
      if (e.isTrusted) gesture.inputs.push(input.valueAsNumber)
    },
    { signal: tracking.signal },
  )
  window.addEventListener(
    'pointerup',
    () => {
      gesture.released = performance.now()
      tracking.abort()
      if (!gesture.tunes.length) window.dragStudy.errors.push(`No setting change for ${key}`)
      if (batch && last) {
        batch.released = gesture.released
        batch.expected = Object.fromEntries(batch.drags.map(drag => [drag.key, drag.tunes.at(-1)]))
      }
    },
    { capture: true, once: true },
  )
  const { x, y, width, height } = input.getBoundingClientRect()
  return { x, y: y + height / 2, width }
}

export async function readResult(app) {
  const state = window.dragStudy
  if (!state.errors.length) await app.lab.device.queue.onSubmittedWorkDone()
  const report = state.batch ?? state.drag
  const actual = state.batch
    ? Object.fromEntries(state.batch.keys.map(key => [key, app.lab.settings[key]]))
    : app.lab.settings[report.key]
  state.drag = undefined
  return { report, actual, errors: state.errors }
}
