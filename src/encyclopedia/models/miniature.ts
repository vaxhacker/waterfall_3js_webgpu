import { discharge, froude, reach } from '@waterfallsim/studio/encyclopedia/models/channel'
import { freeTime } from '@waterfallsim/studio/encyclopedia/models/falling'

/** A level jet from a rectangular channel. Lengths in m, speed in m/s.
 * For a 1:n model, matching v / √(g d) divides speed by √n. */
export function miniature(n: number, riverSpeed: number) {
  const run = (ratio: number) => {
    const height = 10 / ratio
    const width = 5 / ratio
    const depth = 1 / ratio
    const shelf = 6 / ratio
    const speed = riverSpeed / Math.sqrt(ratio)
    return {
      height, width, depth, shelf, speed,
      flow: discharge(width, depth, speed),
      waveRatio: froude(speed, depth),
      time: freeTime(height),
      landing: reach(speed, height),
    }
  }
  return { n, river: run(1), model: run(n) }
}

export type Miniature = ReturnType<typeof miniature>
