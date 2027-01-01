export function watchErrors() {
  const errors = []
  window.__stressErrors = errors
  window.__stressDeferred = 0
  function record(error) {
    if (errors.length < 20) errors.push([String(error), error?.stack].filter(Boolean).join('\n').slice(0, 4000))
  }
  addEventListener('error', event => {
    // Match packages/waterfall-core/src/ui/event-capture.ts. Layout can continue on the next frame.
    // Count native deferrals even after the error sample fills up.
    if (!event.error && event.message?.startsWith('ResizeObserver loop')) window.__stressDeferred++
    else record(event.error ?? event.message)
  })
  addEventListener('unhandledrejection', event => record(event.reason))
}

// This function travels to the browser as source. All durations are in ms.
export function startTelemetry(config = {}) {
  if (window.__stressFinish) throw Error('Telemetry already running')
  const { project: { audio }, transport } = window.waterfallMusic
  const slowest = []

  // Keep an unbiased sample across the whole run, independent of the desk's RNG.
  // Counts, totals and maxima include every observation.
  function distribution(name) {
    const values = []
    let count = 0, totalMs = 0, max = 0, seed = 817
    return {
      add(ms, end) {
        if (!Number.isFinite(ms) || ms < 0) return
        count++
        totalMs += ms
        max = Math.max(max, ms)
        if (values.length < 4096) values.push(ms)
        else {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          const index = Math.floor(seed / 2 ** 32 * count)
          if (index < values.length) values[index] = ms
        }
        if (config.debug && (slowest.length < 20 || ms > slowest.at(-1).ms)) {
          slowest.push({ name, ms, endMs: (end ?? performance.now()) - start })
          slowest.sort((a, b) => b.ms - a.ms)
          if (slowest.length > 20) slowest.pop()
        }
      },
      summary() {
        values.sort((a, b) => a - b)
        const p = fraction => values[Math.ceil(values.length * fraction) - 1] ?? null
        return { count, sampled: values.length, totalMs, p50: p(.5), p95: p(.95), p99: p(.99), max: count ? max : null }
      },
    }
  }

  // FallsAudio validates the optional playback counters. A frozen device
  // counter or a replacement context cannot establish glitch-free playback.
  function snapshot() {
    const context = audio.context
    const timing = audio.timing
    let duration
    try {
      duration = context?.playbackStats?.totalDuration
    } catch {
      // Some browsers withhold device statistics.
    }
    return { context, time: context?.currentTime, timing, duration }
  }
  function playback(elapsedMs) {
    const after = snapshot()
    const { context, timing } = after
    const same = !!context && context === before.context
    const coverageMs = (after.duration - before.duration) * 1000
    const valid = same && Number.isFinite(coverageMs) && coverageMs > 0 && coverageMs >= elapsedMs * .8 &&
      timing?.underruns >= before.timing?.underruns && timing?.underrunDuration >= before.timing?.underrunDuration
    return {
      playing: transport.playing, error: transport.error || null, state: audio.state,
      sampleRate: context?.sampleRate ?? null, worklets: timing?.worklets ?? null,
      clockMs: same ? (after.time - before.time) * 1000 : null,
      coverageMs: same && Number.isFinite(coverageMs) && coverageMs >= 0 ? coverageMs : null,
      underruns: valid ? timing.underruns - before.timing.underruns : null,
      lossMs: valid ? (timing.underrunDuration - before.timing.underrunDuration) * 1000 : null,
      // The desk does not expose per-note scheduling counters.
      skipped: null,
    }
  }

  const before = snapshot()
  const heap = () => performance.memory?.usedJSHeapSize ?? null
  const startBytes = heap()
  let peakBytes = startBytes
  const start = performance.now()
  const frames = distribution('frame')
  const loopLag = distribution('loop lag')
  const longTasks = distribution('long task')
  const operations = new Map()
  window.__stressMeasure = (name, ms) => {
    name = String(name).slice(0, 80)
    if (operations.size >= 64 && !operations.has(name)) name = 'other'
    if (!operations.has(name)) operations.set(name, distribution(name))
    operations.get(name).add(ms)
  }

  let observer
  function tasks(entries) {
    for (const entry of entries)
      if (entry.startTime >= start) longTasks.add(entry.duration, entry.startTime + entry.duration)
  }
  if (window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')) {
    observer = new PerformanceObserver(list => tasks(list.getEntries()))
    observer.observe({ type: 'longtask' })
  }

  let lastFrame, firstFrameMs = null
  function frame() {
    const now = performance.now()
    if (lastFrame === undefined) firstFrameMs = now - start
    else frames.add(now - lastFrame, now)
    lastFrame = now
    request = requestAnimationFrame(frame)
  }
  let request = requestAnimationFrame(frame)
  const period = 20
  let lastTick = start, lastHeap = start
  const timer = setInterval(() => {
    const now = performance.now()
    loopLag.add(Math.max(0, now - lastTick - period), now)
    lastTick = now
    if (startBytes !== null && now - lastHeap >= 250) {
      peakBytes = Math.max(peakBytes, heap())
      lastHeap = now
    }
  }, period)

  window.__stressFinish = () => {
    const end = performance.now()
    const elapsedMs = end - start
    cancelAnimationFrame(request)
    clearInterval(timer)
    delete window.__stressMeasure
    delete window.__stressFinish
    if (observer) {
      tasks(observer.takeRecords())
      observer.disconnect()
    }
    // Count a final overdue timer even when the last burst monopolized the thread.
    if (end - lastTick > period) loopLag.add(end - lastTick - period, end)
    const endBytes = heap()
    return {
      elapsedMs, audio: playback(elapsedMs), firstFrameMs, frames: frames.summary(),
      loopLag: loopLag.summary(), longTasks: observer ? longTasks.summary() : null,
      heap: startBytes === null ? null : { startBytes, endBytes, peakBytes: Math.max(peakBytes, endBytes) },
      operations: Object.fromEntries([...operations].map(([name, stats]) => [name, stats.summary()])),
      ...(config.debug ? { slowest } : {}),
    }
  }
}
