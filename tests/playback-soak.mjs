// A first scheduled note can precede the first audible sample by several
// blocks. Report the frame of each ear once, even if one never starts.
export const onsetSource = `
  class Onset extends AudioWorkletProcessor {
    left = -1
    right = -1
    remaining = Math.ceil(sampleRate * .25)
    process(inputs, outputs) {
      if (this.remaining <= 0) return false
      const channels = inputs[0]
      const frames = outputs[0][0].length
      for (let i = 0; i < frames; i++) {
        if (this.left < 0 && Math.abs(channels[0]?.[i]) > 1e-6) this.left = currentFrame + i
        if (this.right < 0 && Math.abs(channels[1]?.[i]) > 1e-6) this.right = currentFrame + i
      }
      this.remaining -= frames
      if ((this.left < 0 || this.right < 0) && this.remaining > 0) return true
      this.remaining = 0
      this.port.postMessage([this.left, this.right])
      return false
    }
  }
  registerProcessor('onset-probe', Onset)
`

export function estimatedOutputMs(frame, rate, stamp) {
  if (!Number.isFinite(frame) || frame < 0 || !Number.isFinite(rate) || rate <= 0) return null
  if (!Number.isFinite(stamp?.contextTime) || !Number.isFinite(stamp.performanceTime) ||
    stamp.contextTime <= 0 || stamp.performanceTime <= 0) return null
  // The paired timestamp already describes output. Adding either browser
  // latency estimate to it again would count part of the trip twice.
  return stamp.performanceTime + 1000 * (frame / rate - stamp.contextTime)
}

// Install after the user gesture. Keep setup time separate from startup
// and from the first play call. A silent monitor never feeds the recording.
export async function prepareOnset(output) {
  const ctx = output.context
  const url = URL.createObjectURL(new Blob([onsetSource], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
  return () => {
    const node = new AudioWorkletNode(ctx, 'onset-probe')
    const started = performance.now()
    const origin = ctx.currentTime
    const result = new Promise(resolve => {
      const finish = (frames, timedOut = false) => {
        clearTimeout(timer)
        node.port.onmessage = null
        output.disconnect(node)
        node.disconnect()
        node.port.close()
        const stamp = ctx.getOutputTimestamp?.()
        const usable = stamp && Math.abs(performance.now() - stamp.performanceTime) < 500 &&
          estimatedOutputMs(0, ctx.sampleRate, stamp) !== null
        const timestamp = usable ? stamp : null
        const ears = frames.map(frame => {
          const time = estimatedOutputMs(frame, ctx.sampleRate, timestamp)
          return { frame, graphMs: frame < 0 ? null : 1000 * (frame / ctx.sampleRate - origin),
            estimatedMs: time === null ? null : time - started }
        })
        resolve({ startMs: started, startSeconds: origin, timedOut, timestamp, ears })
      }
      const timer = setTimeout(() => finish([-1, -1], true), 1000)
      node.port.onmessage = event => finish(event.data)
    })
    output.connect(node).connect(ctx.destination)
    return result
  }
}

// Optional long run of the same browser patch as the interruption regression.
// The tap is silent. A UI analyser cannot see gaps between successive reads.
const tap = `
  class ContinuityProbe extends AudioWorkletProcessor {
    silent = 0
    worst = 0
    frames = 0
    peak = 0
    next = 0

    process(inputs, outputs) {
      const block = outputs[0][0].length
      for (let i = 0; i < block; i++) {
        let level = 0
        for (const channel of inputs[0]) level = Math.max(level, Math.abs(channel[i]))
        this.peak = Math.max(level, this.peak)
        this.silent = level < 1e-6 ? this.silent + 1 : 0
        this.worst = Math.max(this.silent, this.worst)
      }
      this.frames += block
      if (this.frames >= this.next) {
        this.port.postMessage({
          seconds: this.frames / sampleRate,
          longestSilenceMs: 1000 * this.worst / sampleRate,
          peak: this.peak,
        })
        this.next += sampleRate / 4
      }
      return true
    }
  }
  registerProcessor('continuity-probe', ContinuityProbe)
`

// Bundled into the page by audio-lifecycle.mjs. The host reads node counts
// after the outgoing deck has closed, always at the same point in the cycle.
export async function soakPlayback(seconds, { audio, play, patch, next, hide, wake, wait, steady, pulses }) {
  const output = audio.output
  const ctx = output.context
  const url = URL.createObjectURL(new Blob([tap], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
  const monitor = new AudioWorkletNode(ctx, 'continuity-probe')
  let levels
  monitor.port.onmessage = (e) => {
    levels = e.data
  }
  // Count device loss during this interval separately from warmup and
  // the four deliberate interruptions before the probe was attached.
  const baseline = audio.timing
  const change = (initial, current) =>
    initial === undefined || current === undefined || current < initial ? null : current - initial
  const origin = ctx.currentTime
  output.connect(monitor).connect(ctx.destination)
  const check = () => {
    if (output !== audio.output || audio.state !== 'running') throw Error('Lost the playback context')
    if (!levels || !Number.isFinite(levels.peak)) throw Error('Missing or non-finite PCM')
    if (ctx.currentTime - origin > levels.seconds + 1) throw Error('Stalled audio probe')
  }
  let cycle = 0
  const start = performance.now()
  const readings = []
  try {
    while (performance.now() - start < seconds * 1000) {
      // Prioritise ordinary continuous listening, including a long steady
      // section without any camera or user input. Alternate hidden intervals.
      const duration = Math.min(50, seconds / 4)
      const end = steady ? Math.min(start + seconds * 1000, performance.now() + 30000) :
        performance.now() + duration * 1000
      while (performance.now() < end) {
        play(patch)
        await wait(steady ? 1000 / 30 : 80)
      }
      check()
      if (!steady) {
        hide(true)
        await wait(Math.min(6000, duration * 500))
        check()
        wake()
        const previous = ctx.currentTime
        await ctx.suspend()
        await wait(700)
        check()
        if (ctx.currentTime <= previous) throw Error('The recovered audio clock stalled')
        for (let n = 0; n <= 20; n++) {
          const progress = n / 20
          const incoming = progress >= 0.5
          audio.transition(patch, { target: next, mode: 'Bitshift', progress, incoming, complete: n === 20 })
          play(incoming ? next : patch)
          await wait(50)
        }
        await wait(500)
        audio.jump(next, patch)
        play()
        await wait(1200)
        check()
      }
      const timing = audio.timing
      const lost = change(baseline?.underrunDuration, timing?.underrunDuration)
      const detail = {
        ...levels,
        ...pulses(),
        cycle: ++cycle,
        underruns: change(baseline?.underruns, timing?.underruns),
        lossMs: lost === null ? null : 1000 * lost,
        cpus: navigator.hardwareConcurrency,
        baseMs: ctx.baseLatency * 1000,
        sampleRate: ctx.sampleRate,
      }
      readings.push(steady ? detail : { ...detail, ...(await window.samplePlayback(detail)) })
      // Report the same completed sample without blocking the playback loop.
      if (steady) void window.reportPlayback(detail)
    }
  } finally {
    output.disconnect(monitor)
    monitor.port.close()
    monitor.disconnect()
  }
  return readings
}

export async function trackGraph(page) {
  const cdp = await page.context().newCDPSession(page)
  const nodes = new Map()
  cdp.on('WebAudio.audioNodeCreated', ({ node }) => nodes.set(node.nodeId, node.nodeType))
  cdp.on('WebAudio.audioNodeWillBeDestroyed', ({ nodeId }) => nodes.delete(nodeId))
  await cdp.send('WebAudio.enable')
  await page.exposeFunction('samplePlayback', async (detail) => {
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage')
    const sources = [...nodes.values()].filter((type) => /BufferSource|Oscillator/.test(type)).length
    const sample = { nodes: nodes.size, sources, heapMiB: Math.round((heap.usedSize / 1048576) * 10) / 10 }
    console.log('Playback sample', { ...detail, ...sample })
    return sample
  })
}

// Only steady playback uses this page. The page and its binding are discarded
// with the browser. Do not extend the deadline on a repeated audio timestamp.
export async function followSteadyPlayback(page, duration, run, { timeoutMs = 90000, log = console.log } = {}) {
  let timer
  let last = 0
  const report = ({ seconds, scheduled, skipped, underruns, lossMs }) => {
    if (!timer || !Number.isFinite(seconds) || seconds <= last) return
    last = seconds
    timer.refresh()
    const delivery = !Number.isFinite(underruns) || !Number.isFinite(lossMs)
      ? 'device counters unavailable'
      : `${underruns} underruns, ${lossMs.toFixed(1)} ms lost`
    log(`Playback progress ${last.toFixed(1)} / ${duration} s · ${scheduled} scheduled, ${skipped} skipped · ${delivery}`)
  }
  const measure = async () => {
    await page.exposeFunction('reportPlayback', report)
    if (timer) return run()
  }
  const stalled = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(
      `No new playback samples in ${timeoutMs / 1000} s. Last audio position ${last.toFixed(1)} / ${duration} s`,
    )), timeoutMs)
  })
  try {
    return await Promise.race([measure(), stalled])
  } finally {
    clearTimeout(timer)
    timer = undefined
  }
}
