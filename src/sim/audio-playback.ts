// Leave a few more milliseconds for the whole mix when both cues run.
// This is a request. Keep the device's own sample rate and report what
// the browser actually provides. Input monitoring has its own clock.
export function playbackContext() {
  try {
    return new AudioContext({ latencyHint: 0.024 })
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
