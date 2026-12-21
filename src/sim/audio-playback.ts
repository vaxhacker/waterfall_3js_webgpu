// Leave more room for a graphics spike on machines with few logical CPUs.
// Keep interactive latency on larger machines and when the hint is absent.
// The browser chooses the actual latency. Input has a separate audio clock.
export function playbackLatency(processors?: number): number {
  return processors !== undefined && Number.isInteger(processors) && processors > 0 && processors <= 4
    ? 0.048
    : 0.024
}

export function playbackContext() {
  try {
    return new AudioContext({ latencyHint: playbackLatency(globalThis.navigator?.hardwareConcurrency) })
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

// The timer refills the queue every 40 ms. Leave enough material for
// another 180 ms of main-thread work, including a scene switch. This
// schedules notes only. Mixer controls and live keys stay immediate.
export const scheduleAhead = 0.22
