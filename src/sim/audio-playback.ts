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

export function playbackContext() {
  try {
    return new AudioContext({ latencyHint: playbackLatency(globalThis.navigator?.hardwareConcurrency, hadDropouts()) })
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    return new AudioContext()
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
  const stats = ctx.playbackStats
  if (!stats || !(stats.totalDuration > 0)) return
  const { underrunEvents, underrunDuration } = stats
  if (!Number.isSafeInteger(underrunEvents) || underrunEvents < 0 ||
    !Number.isFinite(underrunDuration) || underrunDuration < 0) return
  return { underrunEvents, underrunDuration }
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
 * within a minute marks this computer, by the date alone. */
export function watchDropouts(ctx: Parameters<typeof playbackStats>[0]) {
  let start: number | undefined, checks = 0
  return () => {
    const lost = playbackStats(ctx)?.underrunDuration
    if (lost === undefined) return
    if (start === undefined || ++checks > 30) {
      start = lost
      checks = 0
    } else if (lost - start >= 0.1) {
      start = lost
      checks = 0
      try {
        localStorage.setItem(hintKey, String(Date.now()))
      } catch {
        // Storage is optional.
      }
    }
  }
}

// The timer refills the queue every 40 ms. Leave enough material for
// another 180 ms of main-thread work, including a scene switch. This
// schedules notes only. Mixer controls and live keys stay immediate.
export const scheduleAhead = 0.22
