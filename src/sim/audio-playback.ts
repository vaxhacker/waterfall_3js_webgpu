import { noticeFailure } from '@waterfallsim/studio/scene/audio-output'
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

/** Take the device's own rate up to 48 kHz. Above that, long rooms can't be
 * played in time, and scenes sound brighter than they were made. The browser
 * converts 48 kHz to the rate of the device. */
export function playbackContext() {
  const own = openContext()
  if (own.sampleRate <= 48000) return noticeFailure(own)
  void own.close()
  return noticeFailure(openContext(48000))
}

function openContext(sampleRate?: number) {
  const rate = sampleRate ? { sampleRate } : {}
  try {
    return new AudioContext({
      latencyHint: playbackLatency(globalThis.navigator?.hardwareConcurrency, hadDropouts()), ...rate,
    })
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    return new AudioContext(rate)
  }
}

// Some browsers do not expose AudioPlaybackStats. Others can withhold
// readings until playback starts. Never infer underruns from UI stalls.
interface PlaybackStats {
  readonly totalDuration: number
  readonly underrunEvents: number
  readonly underrunDuration: number
}
export function playbackStats(ctx: AudioContext & { readonly playbackStats?: PlaybackStats }) {
  try {
    const stats = ctx.playbackStats
    if (!stats || !(stats.totalDuration > 0)) return
    const { underrunEvents, underrunDuration } = stats
    if (!Number.isSafeInteger(underrunEvents) || underrunEvents < 0 ||
      !Number.isFinite(underrunDuration) || underrunDuration < 0) return
    return { underrunEvents, underrunDuration }
  } catch {
    // Optional device statistics must never interrupt a mix or its watchdog.
    return undefined
  }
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
export function watchDropouts(ctx: Parameters<typeof playbackStats>[0]) {
  // Keep one minute of two-second readings. A fixed reset every minute
  // can split a short burst of losses across two otherwise quiet windows.
  const readings: { at: number, lost: number }[] = []
  return (now = Date.now()) => {
    const lost = playbackStats(ctx)?.underrunDuration
    if (lost === undefined) return
    const last = readings.at(-1)
    if (last && (now < last.at || now - last.at >= 5000 || lost < last.lost)) readings.length = 0
    while (readings[0] && now - readings[0].at > 60_000) readings.shift()
    const start = readings[0]?.lost ?? lost
    const warn = lost >= start + 0.1
    if (warn) readings.length = 0
    readings.push({ at: now, lost })
    if (!warn) return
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
export function watchBlends(ctx: Parameters<typeof playbackStats>[0]) {
  let before: number | undefined, wall: number | undefined, clock = 0, behind = 0
  let until = -Infinity, rest = 300_000, from = 0
  return (both: boolean, now = performance.now()) => {
    if (now < until) return true
    // Only the first frame after a blend needs its final loss reading.
    if (!both && wall === undefined) return false
    const lost = playbackStats(ctx)?.underrunDuration, time = ctx.currentTime
    // One gap can register twice. A 150 ms underrun and 150 ms of clock lag still
    // count as 150 ms when judging a finished blend.
    const gone = Math.max((lost ?? 0) - (before ?? lost ?? 0), behind)
    if (!both) {
      if (wall !== undefined && wall - from > 1000 && gone < 0.05) rest = Math.max(300_000, rest / 2)
      wall = undefined
      return false
    }
    // Losses from before the blend, or while the page was away, don't count.
    if (wall === undefined || now - wall > 5000) {
      before = lost
      behind = 0
      from = now
    } else if (now - wall < 250) {
      // Where the browser doesn't count, its audio clock falls behind.
      behind += (now - wall) / 1000 - (time - clock)
    }
    before ??= lost
    wall = now
    clock = time
    // A reported 205 ms loss triggers a rest. The same lag inferred from the
    // clocks alone gets another 45 ms of slack. Only wall intervals shorter than
    // 250 ms contribute to that estimate.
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
