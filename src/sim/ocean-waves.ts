import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'

// A short control buffer runs at 128 points per wave. Only the envelopes
// repeat together. The two stereo noise streams run at their own speeds.
const points = 128
const count = 37
const rate = 8000

function rise(t: number) {
  const x = Math.max(0, Math.min(t, 1))
  return x * x * (3 - 2 * x)
}

function pulse(t: number, start: number, crest: number, end: number) {
  return rise((t - start) / (crest - start)) * rise((end - t) / (end - crest))
}

function envelopes(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(3, points * count, rate)
  const swell = buffer.getChannelData(0)
  const breaker = buffer.getChannelData(1)
  const foam = buffer.getChannelData(2)
  // Move the boundaries, keeping the mean period exact. A set of larger
  // waves arrives every few crests, with smaller breaks between them.
  const boundary = (n: number) => Math.round(points * (n + .09 * Math.sin(2.7 * n)))
  for (let n = 0; n < count; n++) {
    const first = boundary(n)
    const last = n === count - 1 ? buffer.length : boundary(n + 1)
    const size = .81 + .16 * Math.cos(1.19 * n) + .08 * Math.sin(4.3 * n)
    const lip = .24 + .035 * Math.sin(1.7 * n)
    for (let i = first; i < last; i++) {
      const t = (i - first) / (last - first)
      // The low water comes in first. The lip folds quickly, then a thin
      // sheet of foam runs up the beach and hisses again on the way out.
      swell[i] = .15 + .55 * size * pulse(t, 0, lip - .04, .59)
      breaker[i] = .07 + .73 * size * pulse(t, lip - .1, lip + .025, .71)
      foam[i] = .04 + size * (.54 * pulse(t, lip - .025, lip + .11, .7)
        + .18 * pulse(t, .56, .73, .98))
    }
  }
  return buffer
}

export function oceanWaves(nodes: ReturnType<typeof audioNodes>, deep: AudioNode, wind: AudioNode, water: AudioNode) {
  const { ctx, filter, gain, layer, set, track } = nodes
  const waves = track(ctx.createBufferSource())
  waves.buffer = envelopes(ctx)
  waves.loop = true
  const bands = ctx.createChannelSplitter(3)
  waves.connect(bands)
  const level = gain(0)
  const audible = layer([level, water])
  function band(index: number, source: AudioNode, low: number, high: number) {
    const bottom = filter('highpass', low)
    const top = filter('lowpass', high)
    bottom.Q.value = top.Q.value = -3
    const volume = gain(0)
    bands.connect(volume.gain, index)
    source.connect(bottom).connect(top).connect(volume).connect(level)
  }
  band(0, deep, 55, 365)
  band(1, wind, 245, 2050)
  band(2, deep, 1500, 6200)

  let started = false
  return (amount: number, period: number) => {
    const speed = points / (rate * period)
    if (!started) {
      nodes.initialize(waves.playbackRate, speed)
      waves.start()
      started = true
    } else set(waves.playbackRate, speed, .12)
    audible(amount > 0)
    set(level.gain, amount / 100, .06)
  }
}
