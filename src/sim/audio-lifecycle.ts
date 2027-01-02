import { openOutput, outputFailed } from '@waterfallsim/studio/scene/audio-output'
import { watchDropouts } from '@waterfallsim/studio/scene/audio-playback'
import { atAudioTime } from '@waterfallsim/studio/scene/audio-timing'
import { logger } from '@waterfallsim/studio/scene/event-log'
import type { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'

const log = logger('Sound')

// A recorder with a partially filled worklet page needs one final message.
// Scope the wait to the retiring device, never a replacement opened by Play.
type Drain = () => Promise<void>
const captures = new WeakMap<AudioContext, Set<Drain>>()
export function onOutputClose(ctx: AudioContext, drain: Drain) {
  let active = captures.get(ctx)
  if (!active) {
    active = new Set()
    captures.set(ctx, active)
  }
  active.add(drain)
  return () => active.delete(drain)
}

/** Ask for the last pages before detaching the mixer taps. Each recorder
 * owns its stop deadline and reports failures to its own UI. */
export function drainCaptures(ctx: AudioContext) {
  const active = captures.get(ctx)
  if (!active?.size || ctx.state !== 'running') return
  captures.delete(ctx)
  // A synchronous reply can unregister its own callback.
  return Promise.allSettled([...active].map(drain => drain()))
}

// New decks have new inputs, and the sound has a hole. A player or a recorder on
// the old ones, and a mixer that no frame updates, hear of it here.
const breaks = new WeakMap<AudioContext, Set<() => void>>()
/** Runs once for each broken sound, when its decks are gone. */
export function onSoundBreak(ctx: AudioContext, listener: () => void) {
  let active = breaks.get(ctx)
  if (!active) {
    active = new Set()
    breaks.set(ctx, active)
  }
  active.add(listener)
  return () => active.delete(listener)
}

// Chrome never frees an analyser that has had an input, so each start uses the same one.
const probes = new WeakMap<BaseAudioContext, AnalyserNode>()

/** Only an already enabled, playing output owns this listener. Never call
 * FallsAudio.resume here. It can create a graph and change the mute switch. */
export function watchPlayback(
  studio: Pick<SoundMixer<AudioContext>, 'ctx' | 'output' | 'schedule' | 'settleBlend' | 'retire'>,
  unpausing = false,
) {
  const { ctx } = studio
  const listeners = new AbortController()
  const { signal } = listeners
  let away = false
  let pending = false
  let latest = 0
  let attempted = -1
  let cycled = -1
  const speaker = () => ('sinkId' in ctx && typeof ctx.sinkId === 'string' ? ctx.sinkId : undefined)
  let sink = speaker()
  let lastClock = ctx.currentTime
  let unchanged = 0
  let opening: { checks: number } | undefined
  let cancelRefill: (() => void) | undefined
  let countDropouts: ReturnType<typeof watchDropouts> | undefined
  const probe = probes.get(ctx) ?? ctx.createAnalyser()
  probes.set(ctx, probe)
  probe.fftSize = 2048
  studio.output.connect(probe)
  const recent = new Float32Array(probe.fftSize)
  let confirm: number | undefined

  const visible = () => !signal.aborted && !away && !document.hidden
  async function recover(stalled: boolean) {
    if (pending || outputFailed(ctx) || !visible()) return
    // A successful resume can report "running" without advancing the
    // clock. Allow one suspend/resume cycle at that same frozen time.
    const now = ctx.currentTime
    if ((stalled ? cycled : attempted) === now) return
    attempted = now
    if (stalled) cycled = now
    const request = ++latest
    pending = true
    try {
      // A running context ignores resume(). Cycle it only after repeated
      // evidence of a stopped audio clock, never from a silent signal.
      if (stalled) {
        await ctx.suspend()
        // The state change can arrive first. A wake may have requested
        // playback again while this suspend was still settling.
        if (request !== latest || ctx.state === 'running' || outputFailed(ctx)) return
      }
      if (visible() && ctx.state !== 'closed') await ctx.resume()
    } catch {
      // The browser can require another user gesture. Leave the ordinary
      // Resume control available instead of retrying every display frame.
    } finally {
      if (request === latest) pending = false
    }
  }
  // The device failed. Try again on each check, hidden or not, once the last
  // try has been refused. A slow device gets ten seconds to open.
  function reopen() {
    if (opening && ++opening.checks < 5) return
    const request = { checks: 0 }
    opening = request
    const active = () => !signal.aborted && opening === request
    openOutput(ctx, active).catch(() => {
      if (active()) opening = undefined
    })
  }
  // A value that is not a number stays in a filter or a delay line for good and
  // silences everything behind it. Only new decks clear it. The next frame opens
  // them, so a hidden page waits. A value that has gone again needs no cure.
  function broken() {
    if (!visible() || ctx.state !== 'running') return false
    probe.getFloatTimeDomainData(recent)
    // Firefox's wave shapers turn such a value into a constant.
    const first = recent[0] ?? 0
    return !recent.every(Number.isFinite) || Math.abs(first) > 0.01 && recent.every(value => value === first)
  }
  function renew() {
    if (!broken()) return
    log.warn('The sound broke down and was started again')
    studio.retire()
    // A listener can unregister itself, or close the whole device.
    for (const listener of [...breaks.get(ctx) ?? []]) listener()
  }
  // A silent buffer of zeros can have a healthy clock. Two unchanged readings on
  // the 2 s timer trigger clock recovery. A nonfinite buffer or a flat signal
  // above .01 in magnitude has to fail a second sample check 100 ms later before
  // the decks are retired.
  function checkClock() {
    if (!away && ctx.state === 'suspended' && outputFailed(ctx)) return reopen()
    if (!visible() || ctx.state !== 'running') return
    countDropouts ??= watchDropouts(ctx)
    countDropouts()
    if (broken()) confirm = window.setTimeout(renew, 100)
    const now = ctx.currentTime
    if (now !== lastClock) {
      lastClock = now
      unchanged = 0
    } else if (++unchanged === 2) void recover(true)
  }
  const check = window.setInterval(checkClock, 2000)
  function stop() {
    if (signal.aborted) return
    listeners.abort()
    clearInterval(check)
    clearTimeout(confirm)
    studio.output.disconnect(probe)
    cancelRefill?.()
    cancelRefill = undefined
  }

  function sync() {
    cancelRefill?.()
    cancelRefill = undefined
    unchanged = 0
    if (signal.aborted) return
    if (ctx.state === 'closed') {
      stop()
      studio.retire()
      return
    }
    // Even a trip away shorter than one polling interval can lose sound.
    if (!visible() || ctx.state !== 'running') countDropouts = undefined
    else if (!countDropouts) {
      // A first reading at the timer's first tick loses the entire startup.
      countDropouts = watchDropouts(ctx)
      countDropouts()
    }
    if (away || ctx.state === 'running') opening = undefined
    if (away) return
    if (ctx.state !== 'running') {
      void recover(false)
      return
    }
    studio.schedule(ctx.currentTime)
    // Hidden pages can have their 40 ms timers clamped to a second.
    // A single silent marker on the audio clock refills both decks inside
    // the 220 ms horizon. It cannot tick while audio itself is suspended.
    if (!document.hidden) return
    studio.settleBlend()
    cancelRefill = atAudioTime(ctx, ctx.currentTime + 0.1, sync)
  }
  function leave() {
    away = true
    // A request from before a freeze can stay unanswered even after the
    // page returns. Let restore make one fresh attempt at the same clock.
    pending = false
    sync()
  }
  // After a call or an alarm, iOS can leave resume() unanswered. A new state ends
  // that attempt, so that coming back to the page can ask again.
  function changed() {
    pending = false
    sync()
  }
  function wake() {
    if (!pending && visible() && ctx.state !== 'running') {
      attempted = -1
      // The speaker may already be back. Only the two-second watchdog
      // advances the timeout for a device that is still opening.
      if (!opening && ctx.state === 'suspended' && outputFailed(ctx)) reopen()
    }
    sync()
  }
  function speakerChanged() {
    // setSinkId keeps the context, including its clock and cumulative
    // underrun counters. Give a different output its own two clock checks
    // and loss window. A duplicate notification must not rearm a stall.
    const next = speaker()
    if (next !== sink) {
      sink = next
      cycled = -1
      lastClock = ctx.currentTime
      countDropouts = undefined
    }
    wake()
  }
  function restore() {
    away = false
    wake()
  }
  ctx.addEventListener('statechange', changed, { signal })
  ctx.addEventListener('error', () => { opening = undefined }, { signal })
  ctx.addEventListener('sinkchange', speakerChanged, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
  document.addEventListener('freeze', leave, { signal })
  document.addEventListener('resume', restore, { signal })
  window.addEventListener('pagehide', leave, { signal })
  window.addEventListener('pageshow', restore, { signal })
  window.addEventListener('focus', wake, { signal })
  // A speaker can return while paused. A fresh start already tried the device.
  if (unpausing) wake()
  else sync()
  return stop
}
