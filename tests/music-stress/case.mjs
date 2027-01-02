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

// Test-only transport diagnostics. keepRender publishes playingVersion at
// booking time. Audio starts later, then crossfades for at most 6 ms.
// The case deadline also bounds this phase. A worker stall must fail the row.
export async function finishEdit(liveRack, editAtEnd, timing, initial) {
  const { transport, sequence, project: { audio } } = window.waterfallMusic
  const { context } = audio
  const start = performance.now()
  const { target } = editAtEnd
  const commit = { target }
  try {
    for (;;) {
      if (transport.error || !transport.playing || !context || audio.context !== context ||
          audio.state !== 'running' || audio.lost || window.__stressErrors.length)
        throw Error(transport.error || window.__stressErrors[0] || 'Playback interrupted during final edit')
      const change = transport.stopVoice?.change
      const now = context.currentTime
      const playing = transport.playingVersion
      if (!Number.isSafeInteger(target) || !Number.isSafeInteger(playing) || !Number.isFinite(change) ||
          !Number.isFinite(now) || typeof transport.renderingEdit !== 'boolean' || !('pending' in transport))
        throw Error('Missing transport edit diagnostics')
      if (sequence.performanceVersion !== target) throw Error('Score changed during final edit check')
      const scheduledUntil = liveRack ? transport.buffering?.scheduledUntil : null
      if (transport.pending === undefined && !transport.renderingEdit && playing === target &&
          now > change + .006) {
        // A delayed page can first see the new player seconds after the
        // handover. Keep its initial deficit even if a later tick catches up.
        if (liveRack && !Number.isFinite(scheduledUntil)) throw Error('Missing live rack coverage')
        if (liveRack && !commit.firstCoverage)
          commit.firstCoverage = { now, scheduledUntil, waitMs: performance.now() - start }
        if (!liveRack || scheduledUntil > now) {
          if (timing) {
            const observed = performance.now()
            commit.fromDeadlineMs = observed - timing.due
            commit.fromLastWriteMs = observed - timing.last
          }
          Object.assign(commit, { playing, change, now, scheduledUntil })
          break
        }
      }
      await new Promise(resolve => setTimeout(resolve, 16))
    }
  } catch (e) {
    commit.error = String(e)
  }
  commit.waitMs = performance.now() - start
  if (liveRack && initial) {
    const last = transport.buffering
    // A seek or device reset starts new counters. Never subtract across it.
    commit.refills = !commit.error && last?.run === initial.run && Number.isSafeInteger(initial.run) ? {
      late: last.lateRefills - initial.lateRefills,
      uncoveredMs: (last.uncoveredSeconds - initial.uncoveredSeconds) * 1000,
      unreservedMs: (last.unreservedSeconds - initial.unreservedSeconds) * 1000,
    } : null
  }
  transport.stop()
  await new Promise(resolve => setTimeout(resolve, 0))
  return { commit, pageErrors: window.__stressErrors }
}

async function measure(config, rack, start, edit, finish) {
  performance.mark('music-stress-start')
  const initial = config.liveRack ? window.waterfallMusic.transport.buffering : undefined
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
  const { transport, sequence } = window.waterfallMusic
  // Capture after timing ends. Stop clears the live schedule.
  if (config.liveRack) metrics.buffering = transport.buffering
  const position = transport.position
  let editAtEnd
  if (!error && config.mode !== 'windows' && config.mode !== 'baseline') {
    // Return the original observations even if a late worker hangs. Keep the
    // wait on the page so profiling and protocol delays don't inflate waitMs.
    editAtEnd = { target: sequence.performanceVersion, playing: transport.playingVersion,
      pending: transport.pending !== undefined, rendering: transport.renderingEdit,
      now: window.waterfallMusic.project.audio.context?.currentTime, change: transport.stopVoice?.change }
    window.__stressCommit = finish(config.liveRack, editAtEnd, gestures.timing, initial).catch(e => ({ error: String(e) }))
  } else {
    transport.stop()
    await new Promise(resolve => setTimeout(resolve, 0))
  }
  metrics.resizeDeferrals = window.__stressDeferred
  return { gestures, metrics, position, editAtEnd, error, pageErrors: window.__stressErrors }
}

export function validate({ config, metrics, gestures, position, error, pageErrors, rack, editAtEnd, commit }) {
  if (error) throw Error(error)
  if (pageErrors.length) throw Error(pageErrors.join('\n'))
  if (gestures.actions !== (config.mode === 'baseline' ? 0 : config.rounds * config.burst))
    throw Error('Incomplete gesture sequence')
  const { audio, frames } = metrics
  if (!audio.playing || audio.error || audio.state !== 'running' || !(audio.clockMs > 0) || !Number.isFinite(position))
    throw Error('Playback interrupted · ' + JSON.stringify(audio))
  if (config.mode !== 'baseline' && config.mode !== 'windows') {
    if (commit?.error) throw Error(commit.error)
    if (!Number.isSafeInteger(commit?.target) || commit.target !== editAtEnd?.target || commit.playing !== commit.target ||
        !Number.isFinite(commit.now) || !Number.isFinite(commit.change) || !(commit.now > commit.change + .006) ||
        (config.liveRack && (!Number.isFinite(commit.scheduledUntil) || !(commit.scheduledUntil > commit.now))))
      throw Error('Final edit did not reach playback')
  }
  if (config.liveRack) {
    const plan = metrics.buffering
    if (!rack?.inventory?.['constellation:trailglass'] || !rack.inventory['constellation:facets'])
      throw Error('Missing live rack voices')
    if (plan?.backend !== 'wasm' ||
        ![plan.workspaceBytes, plan.rackSeconds, plan.reversibleSeconds, plan.scheduledUntil].every(Number.isFinite) ||
        !(plan.workspaceBytes >= 65536) ||
        !(plan.rackSeconds > 0) || !(plan.reversibleSeconds >= plan.rackSeconds) || !(plan.scheduledUntil > 0))
      throw Error('No active Wasm rack schedule · ' + JSON.stringify(plan))
  }
  if (config.minClockPercent) {
    if (!Number.isFinite(audio.clockPercent)) throw Error('Audio clock percentage unavailable')
    if (audio.clockPercent < config.minClockPercent)
      throw Error('Audio clock at ' + audio.clockPercent.toFixed(1) + '% of wall time, below ' + config.minClockPercent + '%')
  }
  if (config.maxUnderruns !== null) {
    if (!Number.isSafeInteger(audio.underruns) || audio.underruns < 0) throw Error('Audio underrun count unavailable')
    if (audio.underruns > config.maxUnderruns)
      throw Error(audio.underruns + ' underruns exceed limit of ' + config.maxUnderruns)
    // An underrun may start before the sample and continue into it. Its
    // event counter stays still while the measured loss keeps growing.
    if (config.maxUnderruns === 0) {
      if (!Number.isFinite(audio.lossMs) || audio.lossMs < 0) throw Error('Audio loss duration unavailable')
      if (audio.lossMs > 0) throw Error(audio.lossMs + ' ms of lost audio exceeds the zero-underrun limit')
    }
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
    const expression = `(${measure})(${params},${JSON.stringify(result.rack)},${startTelemetry},${churn},${finishEdit})`
    Object.assign(result, await time('measure', () => tab.evaluate(expression)))
    if (!result.error && config.mode !== 'windows' && config.mode !== 'baseline') {
      // Chromium records unfiltered CPU samples. Gecko filters by marks and
      // closes the browser on stopProfile, so it must be flushed in finally.
      if (profiling && browser !== 'firefox') {
        profiling = false
        result.profile = await time('stopProfile', () => tab.stopProfile())
      }
      Object.assign(result, await time('commit', () => tab.evaluate('window.__stressCommit')))
    }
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
