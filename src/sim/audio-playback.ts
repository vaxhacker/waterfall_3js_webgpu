import { chooseSpeaker, noticeFailure } from '@waterfallsim/studio/scene/audio-output'
import { type AudioChoice, sampleRates } from '@waterfallsim/studio/scene/audio-preferences'
import { logger } from '@waterfallsim/studio/scene/event-log'

const log = logger('Sound')

// Leave more room for a graphics spike on machines with few logical CPUs.
// Keep interactive latency on larger machines and when the hint is absent.
// The browser chooses the actual latency. Input has a separate audio clock.
// A computer that recently dropped sound gets a longer buffer from the start.
// It can't grow while sound plays. Live keys answer 56 ms later there.
export function playbackLatency(processors?: number, dropouts = false): number {
  if (dropouts) return 0.08
  return processors !== undefined && Number.isInteger(processors) && processors > 0 && processors <= 4
    ? 0.048
    : 0.024
}

/** Highest automatic mixer rate, in Hz. */
const topRate = 48000
// Manual buffers and high-rate overrides don't train Auto. Keep the requested
// frame count in case the browser exposes no usable base latency.
const picked = new WeakMap<BaseAudioContext, number>()

// A requested latency is a fallback for scheduling, independent of whether
// the context can teach Auto. Discard it when a host refuses numeric hints.
const hints = new WeakMap<BaseAudioContext, number>()
function hinted(options: AudioContextOptions) {
  const ctx = new AudioContext(options)
  if (typeof options.latencyHint === 'number') hints.set(ctx, options.latencyHint)
  return ctx
}

/** Reserve for one advance of a live output clock, in seconds. The browser
 * can round a buffer up. Speaker travel time does not affect scheduling. */
export function playbackBatch(ctx: BaseAudioContext) {
  if ('startRendering' in ctx) return 0
  const latency = 'baseLatency' in ctx ? ctx.baseLatency : undefined
  const frames = picked.get(ctx)
  const batch = typeof latency === 'number' && Number.isFinite(latency) && latency > 0
    ? latency
    : frames ? frames / ctx.sampleRate : hints.get(ctx) ?? 0
  return Number.isFinite(batch) && batch > 0 ? Math.min(0.2, batch) : 0
}

/** Open the output of a mixer. A host with audio settings passes what the
 * listener chose. Anything they left on Auto is decided here. */
export function playbackContext(choice: AudioChoice = {}) {
  const auto = { latencyHint: playbackLatency(globalThis.navigator?.hardwareConcurrency, hadDropouts()) }
  return noticeFailure(openChosen(choice, auto, () => openCapped({}, auto, tolerant)))
}

/** Open a short preview outside the mixer. `own` is what it opens with when
 * nothing was chosen. */
export function previewContext(choice: AudioChoice, own: AudioContextOptions = {}) {
  return openChosen(choice, own, () => new AudioContext(own))
}

function openChosen(choice: AudioChoice, own: AudioContextOptions, auto: () => AudioContext) {
  let ctx: AudioContext | undefined
  if (choice.buffer || choice.rate) {
    try {
      ctx = openCapped(choice, own, choice.buffer ? hinted : tolerant)
      if (choice.buffer || ctx.sampleRate > topRate) picked.set(ctx, choice.buffer ?? 0)
    } catch {
      // A saved setting must never be the reason that nothing plays.
      log.info('The browser refused the chosen buffer size or sample rate. Playing with automatic settings')
    }
  }
  ctx ??= auto()
  if (choice.speaker) chooseSpeaker(ctx, choice.speaker.id)
  return ctx
}

/** Auto follows the device up to 48 kHz to leave time for long rooms.
 * Keep a working native output if the browser refuses the ceiling. */
function openCapped({ buffer, rate }: AudioChoice, own: AudioContextOptions, make: (options: AudioContextOptions) => AudioContext) {
  const options = (hz: number, sampleRate?: number) => ({
    ...own,
    // A buffer is chosen in samples but requested in seconds. Zero gets Chrome's
    // smallest buffer of 128. Its Linux version turns any other request for less
    // than 512 into 512.
    ...buffer && { latencyHint: buffer <= 128 ? 0 : buffer / hz },
    ...sampleRate && { sampleRate },
  })
  const asked = rate ?? own.sampleRate
  let guess = asked ?? topRate
  let ctx: AudioContext
  try {
    ctx = make(options(guess, asked))
  } catch (error) {
    // A rejected rate need not cost the listener their chosen buffer.
    if (!rate || !buffer) throw error
    guess = own.sampleRate ?? topRate
    ctx = make(options(guess))
  }
  if (rate === guess && ctx.sampleRate === rate && sampleRates.includes(rate)) return ctx
  // Only an open output tells the rate of the device. Keep it until its
  // replacement opens, even on hosts with no support for resampling.
  if (ctx.sampleRate > topRate) {
    try {
      const capped = make(options(topRate, topRate))
      void ctx.close()
      ctx = capped
      guess = topRate
    } catch {
      log.info('The browser needs its own sample rate. Playing at ' + ctx.sampleRate + ' Hz')
    }
  }
  // A browser can silently ignore even the cap. Rebase seconds once at
  // the actual rate. A request for the smallest buffer is always zero.
  if (buffer && buffer > 128 && ctx.sampleRate !== guess) {
    void ctx.close()
    return make(options(ctx.sampleRate))
  }
  return ctx
}

/** An older browser can refuse a latency in seconds. */
function tolerant({ latencyHint, ...rest }: AudioContextOptions) {
  try {
    return hinted({ ...latencyHint !== undefined && { latencyHint }, ...rest })
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    return new AudioContext(rest)
  }
}

// Some browsers do not expose AudioPlaybackStats. Others can withhold
// readings until playback starts. Never infer underruns from UI stalls.
interface PlaybackStats {
  readonly totalDuration: number
  readonly underrunEvents: number
  readonly underrunDuration: number
}
type PlaybackDevice = AudioContext & { readonly playbackStats?: PlaybackStats }

function readStats(ctx: PlaybackDevice, opening = false) {
  try {
    const stats = ctx.playbackStats
    if (!stats) return
    const { totalDuration } = stats
    if (!Number.isFinite(totalDuration) || totalDuration < 0) return
    const { underrunEvents, underrunDuration } = stats
    if (!Number.isSafeInteger(underrunEvents) || underrunEvents < 0 ||
      !Number.isFinite(underrunDuration) || underrunDuration < 0) return
    // Only an initial, completely fresh device can supply a zero baseline.
    if (!totalDuration && (!opening || underrunEvents || underrunDuration)) return
    return { totalDuration, underrunEvents, underrunDuration }
  } catch {
    // Optional device statistics must never interrupt a mix or its watchdog.
    return undefined
  }
}

export function playbackStats(ctx: PlaybackDevice) {
  const stats = readStats(ctx)
  if (stats) return { underrunEvents: stats.underrunEvents, underrunDuration: stats.underrunDuration }
}

// A replacement output can already have lost more time than the old one.
// Compare all three cumulative counters before subtracting readings.
function countersReset(last: PlaybackStats, next: PlaybackStats) {
  return next.totalDuration < last.totalDuration || next.underrunEvents < last.underrunEvents ||
    next.underrunDuration < last.underrunDuration
}

const hintKey = 'cascade.sound-dropouts.v1'
const hintLife = 30 * 86400_000

export function hadDropouts(now = Date.now()): boolean {
  try {
    const at = Number(localStorage.getItem(hintKey) || NaN)
    return now >= at && now - at < hintLife
  } catch {
    return false // Storage is optional.
  }
}

/** Call this every two seconds while sound plays. A tenth of a second lost
 * within a minute marks this computer, by the date alone. What a hidden tab or
 * a sleeping computer lost does not count. */
export function watchDropouts(ctx: PlaybackDevice) {
  // Keep one minute of two-second readings. A fixed reset every minute
  // can split a short burst of losses across two otherwise quiet windows.
  const readings: { at: number, stats: PlaybackStats }[] = []
  return (now = Date.now()) => {
    const stats = readStats(ctx, !readings.length)
    if (!stats) return
    const last = readings.at(-1)
    if (last && (now < last.at || now - last.at >= 5000 || countersReset(last.stats, stats))) readings.length = 0
    while (readings[0] && now - readings[0].at > 60_000) readings.shift()
    const start = readings[0]?.stats.underrunDuration ?? stats.underrunDuration
    const warn = stats.underrunDuration >= start + 0.1
    if (warn) readings.length = 0
    readings.push({ at: now, stats })
    if (!warn) return
    // A small buffer or a high sample rate says little about what Auto needs, and
    // every app on this site reads the same mark.
    if (picked.has(ctx)) return log.warn('The computer was too busy and lost some sound')
    log.warn('The computer was too busy and lost some sound. The next visit starts with a longer sound buffer')
    try {
      localStorage.setItem(hintKey, String(now))
    } catch {
      // Storage is optional.
    }
  }
}

/** Says when two scenes at once are too much for this computer. Call it with
 * every frame, and with `both` while a blend plays two. A fifth of a second
 * lost in one blend is enough, which is three of the longest buffers. It is
 * tried again after five minutes, then after twenty, and so on. Every full
 * blend that plays well halves that wait again, for a computer that was only
 * busy for a while. */
export function watchBlends(ctx: PlaybackDevice) {
  let previous: PlaybackStats | undefined
  let before: number | undefined, wall: number | undefined, clock = 0, behind = 0
  let until = -Infinity, rest = 300_000, from = 0
  return (both: boolean, now = performance.now()) => {
    if (now < until) return true
    // Only the first frame after a blend needs its final loss reading.
    if (!both && wall === undefined) return false
    const stats = readStats(ctx), lost = stats?.underrunDuration, time = ctx.currentTime
    if (previous && stats && countersReset(previous, stats)) wall = undefined
    if (!both) {
      // One gap can register twice. A 150 ms underrun and 150 ms of clock lag still
      // count as 150 ms when judging a finished blend.
      const gone = Math.max((lost ?? 0) - (before ?? lost ?? 0), behind)
      if (wall !== undefined && wall - from > 1000 && gone < 0.05) rest = Math.max(300_000, rest / 2)
      wall = undefined
      previous = undefined
      return false
    }
    // Losses from before the blend, or while the page was away, don't count.
    if (wall === undefined || now - wall > 5000) {
      before = lost
      behind = 0
      from = now
      previous = undefined
    } else {
      const elapsed = (now - wall) / 1000
      const lag = elapsed - (time - clock)
      // Slow frames cannot add to the estimate. They can still let a
      // batched audio clock catch up with the preceding short frames.
      if (elapsed < 0.25) behind += lag
      else behind = Math.max(0, behind + Math.min(0, lag))
    }
    if (stats) previous = stats
    before ??= lost
    wall = now
    clock = time
    // A reported 205 ms loss triggers a rest. The same lag inferred from the
    // clocks alone gets another 45 ms of slack.
    if ((lost ?? 0) - (before ?? 0) < 0.2 && behind < 0.25) return false
    until = now + rest
    rest *= 4
    wall = undefined
    log.warn('Two scenes at once were too much. The sound changes over quickly between scenes for a while')
    return true
  }
}

// The timer refills the queue every 40 ms. Leave enough material for
// another 180 ms of main-thread work, including a scene switch. This
// schedules notes only. Mixer controls and live keys stay immediate.
export const scheduleAhead = 0.22

/** The decks sharing a sound library also share one wakeup and one clock
 * reading. The lifecycle watch can still refill them directly while hidden. */
export function refillClock(ctx: BaseAudioContext) {
  const decks = new Set<(time: number) => void>()
  let interval: number | undefined
  let last = -1
  function tick() {
    const now = ctx.currentTime
    if (ctx.state !== 'running' || now === last) return
    last = now
    for (const refill of decks) {
      try {
        refill(now)
      } catch (error) {
        // A failed cue must not prevent the other cue from playing.
        log.warn('A scene could not schedule its next notes', error)
      }
    }
  }
  function sync() {
    if (decks.size && ctx.state === 'running') {
      interval ??= window.setInterval(tick, 40)
    } else {
      clearInterval(interval)
      interval = undefined
    }
  }
  return (refill: (time: number) => void) => {
    decks.add(refill)
    if (decks.size === 1) {
      ctx.addEventListener('statechange', sync)
      sync()
    }
    return () => {
      decks.delete(refill)
      if (!decks.size) {
        ctx.removeEventListener('statechange', sync)
        sync()
      }
    }
  }
}
