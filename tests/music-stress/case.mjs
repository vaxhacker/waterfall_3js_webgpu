import { loadRack } from './racks.mjs'
import { churn } from './churn.mjs'
import { startTelemetry } from './telemetry.mjs'

// Wait for a real signal inside the graph, before the browser's muted output.
// Remove the analyser before profiling. A ticking silent desk isn't a load test.
async function play() {
  const { project: { audio }, transport } = window.waterfallMusic
  transport.loop = true
  await transport.play()
  if (!transport.playing || !audio.context || !audio.output) throw Error(transport.error || 'Playback failed')
  const output = audio.output
  const analyser = audio.context.createAnalyser()
  const data = new Float32Array(analyser.fftSize)
  output.connect(analyser)
  try {
    const start = performance.now()
    while (performance.now() - start < 8000) {
      await new Promise(resolve => setTimeout(resolve, 40))
      analyser.getFloatTimeDomainData(data)
      let peak = 0
      for (const sample of data) peak = Math.max(peak, Math.abs(sample))
      if (!Number.isFinite(peak)) throw Error('Invalid output sample')
      if (peak > 1e-6 && transport.position > 0) return { peak, position: transport.position }
    }
    throw Error('No signal at the master output within 8 seconds')
  } finally {
    output.disconnect(analyser)
  }
}

async function measure(config, rack, start, edit) {
  performance.mark('music-stress-start')
  start(config)
  let gestures, error
  try {
    await new Promise(requestAnimationFrame)
    gestures = await edit(config, rack)
    await new Promise(requestAnimationFrame)
  } catch (e) {
    error = [String(e), e.stack].filter(Boolean).join('\n')
  }
  if (config.debug) console.debug('music-stress finishing')
  const metrics = window.__stressFinish()
  performance.mark('music-stress-end')
  const { transport } = window.waterfallMusic
  // Capture after timing ends. Stop clears the live schedule.
  if (config.liveRack) metrics.buffering = transport.buffering
  const position = transport.position
  transport.stop()
  await new Promise(resolve => setTimeout(resolve, 0))
  metrics.resizeDeferrals = window.__stressDeferred
  return { gestures, metrics, position, error, pageErrors: window.__stressErrors }
}

export function validate({ config, metrics, gestures, position, error, pageErrors, rack }) {
  if (error) throw Error(error)
  if (pageErrors.length) throw Error(pageErrors.join('\n'))
  if (gestures.actions !== (config.mode === 'baseline' ? 0 : config.rounds * config.burst))
    throw Error('Incomplete gesture sequence')
  const { audio, frames } = metrics
  if (!audio.playing || audio.error || audio.state !== 'running' || !(audio.clockMs > 0) || !Number.isFinite(position))
    throw Error('Playback interrupted · ' + JSON.stringify(audio))
  if (config.liveRack) {
    const plan = metrics.buffering
    if (!rack?.inventory?.['constellation:trailglass'] || !rack.inventory['constellation:facets'])
      throw Error('Missing live rack voices')
    if (plan?.backend !== 'wasm' || !(plan.workspaceBytes >= 65536) ||
        !(plan.rackSeconds > 0) || !(plan.reversibleSeconds >= plan.rackSeconds) || !(plan.scheduledUntil > 0))
      throw Error('No active Wasm rack schedule · ' + JSON.stringify(plan))
  }
  if (config.minClockPercent) {
    if (!Number.isFinite(audio.clockPercent)) throw Error('Audio clock percentage unavailable')
    if (audio.clockPercent < config.minClockPercent)
      throw Error('Audio clock at ' + audio.clockPercent.toFixed(1) + '% of wall time, below ' + config.minClockPercent + '%')
  }
  if (config.maxUnderruns !== null) {
    if (!Number.isFinite(audio.underruns)) throw Error('Audio underrun count unavailable')
    if (audio.underruns > config.maxUnderruns)
      throw Error(audio.underruns + ' underruns exceed limit of ' + config.maxUnderruns)
  }
  if (!frames.count || !Number.isFinite(frames.p95)) throw Error('No frame intervals measured')
  if (config.maxGapMs && (!Number.isFinite(frames.max) || frames.max > config.maxGapMs))
    throw Error('Maximum frame gap ' + frames.max + ' ms outside limit of ' + config.maxGapMs + ' ms')
  if (config.maxP95 && frames.p95 > config.maxP95)
    throw Error('Frame gap p95 ' + frames.p95.toFixed(1) + ' ms exceeds ' + config.maxP95 + ' ms')
}

// Both BiDi and Playwright evaluate the same expressions on a new desk per case.
export async function runCase(item, url, dir, launch, signal) {
  const { browser, config } = item
  const result = { ...item, ok: false, timings: {} }
  const params = JSON.stringify(config)
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(config.timeout * 1000)])
  let tab, phase, profiling = false
  async function time(label, job) {
    phase = label
    const start = performance.now()
    try {
      if (config.debug) console.log(item.id + ' · ' + phase)
      deadline.throwIfAborted()
      return await job()
    } finally {
      result.timings[label] = performance.now() - start
    }
  }
  let closing
  function close() {
    if (tab) closing ??= tab.close()
    return closing
  }
  function abort() {
    close()?.catch(() => {})
  }
  deadline.addEventListener('abort', abort, { once: true })
  try {
    // The final evaluate can be lost to an engine hang. Keep a bounded trail
    // outside the page, including the last burst the browser started.
    function onConsole(text) {
      if (!text?.startsWith('music-stress ')) return
      result.progress ??= []
      result.progress.push(text.slice(13, 200))
      if (result.progress.length > 20) result.progress.shift()
    }
    tab = await time('launch', () => launch({ ...config, browser, dir, onConsole: config.debug ? onConsole : undefined }))
    result.version = tab.version
    await time('open', () => tab.goto(url))
    result.rack = await time('rack', () => tab.evaluate(`(${loadRack})(${params})`))
    result.signal = await time('play', () => tab.evaluate(`(${play})()`))
    if (config.profile) {
      await time('startProfile', () => tab.startProfile())
      profiling = true
    }
    const expression = `(${measure})(${params},${JSON.stringify(result.rack)},${startTelemetry},${churn})`
    Object.assign(result, await time('measure', () => tab.evaluate(expression)))
    validate(result)
    result.ok = true
  } catch (error) {
    result.error = phase + ' · ' + (deadline.aborted ? deadline.reason.message : error.message)
  } finally {
    if (profiling && !deadline.aborted) {
      try {
        result.profile = await time('stopProfile', () => tab.stopProfile())
      } catch (error) {
        result.error ??= 'CPU profile · ' + error.message
      }
    }
    deadline.removeEventListener('abort', abort)
    try {
      await close()
    } catch (error) {
      result.error ??= 'Browser cleanup · ' + error.message
    }
    if (deadline.aborted) result.error ??= phase + ' · ' + deadline.reason.message
    if (result.error) result.ok = false
  }
  return result
}
