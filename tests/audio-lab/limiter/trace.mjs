// Print model predictions only. The numeric fixtures in check.mjs are observations.
import { burst, recovery } from './recovery.mjs'

const [duration = 50, release = 200, peak = -6] = process.argv.slice(2).map(Number)
if (process.argv.length > 5 || !(duration >= 0.25 && duration <= 1000) ||
    !(release >= 1 && release <= 1000) || !(peak >= -36 && peak <= 0)) {
  throw new Error('Expected burst ms (0.25–1000), release ms (1–1000), peak dBFS (−36–0)')
}

// Include enough quiet carrier after the drop for even the slowest branch to clear.
const { samples, drop } = burst(duration, peak, 2 * release + 10)
const { gain, winner } = recovery(samples, samples, { releaseMs: release })
console.log('frames_after_drop,ms_after_drop,dominant_follower,reduction_dB')
for (let i = drop + 48; i < gain.length - 128; i++) {
  if (i > drop + 48 && winner[i] === winner[i - 1]) continue
  const frame = i - drop
  const cut = -20 * Math.log10(gain[i])
  console.log([frame, (frame / 48).toFixed(5), winner[i] < 0 ? 'clear' : winner[i], cut.toFixed(6)].join(','))
}
