import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'

export type SpaceProgram = 'wander' | 'silk' | 'chamber' | 'prism' | 'dusk' | 'steel'
export type RoomFrame = Pick<ReverbSettings, 'audioSize' | 'audioDamping' | 'audioEarly' | 'audioDiffusion' |
  'audioWander' | 'audioWanderRate'> & { program: SpaceProgram; seconds: number; denseRoomDiffusion?: boolean }

// A live stereo reverb. The factory travels as source to the audio thread.
// No assets, host clock, frame allocations or random seed from the scene.
export function roomNetwork(rate: number, first: RoomFrame) {
  const music = !!first.denseRoomDiffusion
  const meter = new Float32Array(0)
  const pi = Math.PI
  const slow = -Math.expm1(-1 / (.035 * rate))
  const glide = -Math.expm1(-1 / (.22 * rate))
  let seed = 1432937
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 | 0
    return seed / 2147483648
  }
  // A normalized lattice has no change in instantaneous energy as its
  // diffusion coefficient moves. The delay is always an integer here.
  function scatter(ms: number) {
    const line = new Float32Array(Math.round(ms * rate / 1000) | 1)
    let pos = 0
    return (x: number, k: number, c: number) => {
      const last = line[pos]!
      line[pos] = c * x - k * last
      if (++pos === line.length) pos = 0
      return k * x + c * last
    }
  }
  const inputL = [4.81, 3.63, 9.43, 14.71].map(scatter)
  const inputR = [5.93, 3.13, 11.17, 13.57].map(scatter)
  // Short, unequal output allpasses pack the gaps between early echoes
  // without adding taps to the feedback path or changing the decay law.
  const finishL = music ? [.31, .73, 1.27].map(scatter) : []
  const finishR = music ? [.37, .61, 1.13].map(scatter) : []
  const inner = [6.43, 8.17, 7.13, 10.33, 9.79, 11.21, 13.13, 14.33]
  const turns = inner.map(scatter)
  const buffers = Array.from({ length: 8 }, () => new Float32Array(Math.ceil(.205 * rate) + 3))
  const length = buffers[0]!.length
  // Three returns per side. Their offsets scale with the current room,
  // overlapping the first passes through the tank as the room opens out.
  const nearL = new Float32Array(length), nearR = new Float32Array(length)
  function reflection(buf: Float32Array, samples: number) {
    const pos = head - samples
    const base = Math.floor(pos), frac = pos - base
    const b = base < 0 ? length + base : base
    return buf[b]! + frac * (buf[b + 1 === length ? 0 : b + 1]! - buf[b]!)
  }
  const vector = () => new Float64Array(8)
  const a = vector(), previous = vector(), next = vector(), phases = vector()
  const delay = vector(), target = vector(), losses = vector(), targetLoss = vector()
  const dark = vector(), body = vector(), bass = vector(), targetBass = vector()
  const phaseStep = vector()
  const xover = -Math.expm1(-2 * pi * 320 / rate)
  const layouts = {
    wander: [32.71, 43.19, 51.89, 57.61, 64.37, 71.39, 79.67, 89.11],
    silk: [17.29, 21.13, 26.09, 29.83, 33.71, 37.91, 41.27, 48.47],
    chamber: [11.09, 13.03, 19.27, 22.91, 26.57, 29.81, 33.71, 35.87],
    prism: [22.47, 33.71, 41.41, 47.03, 51.07, 61.87, 65.17, 73.21],
    dusk: [19.73, 24.37, 29.39, 35.77, 39.89, 46.31, 51.23, 59.17],
    steel: [14.03, 18.29, 23.47, 27.61, 30.79, 33.59, 40.87, 44.11],
  }
  let head = 0, k = 0, tone = 0, depth = 0, early = 0, level = 0
  let targetK = 0, targetTone = 0, targetDepth = 0, targetEarly = 0, targetLevel = 0
  let walk = false, reflect = false, grid = 0, bloom = 0, targetBloom = 0
  // Keep the coarse attack of the vintage converters. In Music taper
  // their rounding error below 16 steps so quiet sends survive the grid.
  function grain(x: number) {
    const steps = x * grid
    const coarse = Math.round(steps) / grid
    if (!music || Math.abs(steps) >= 16) return coarse
    return x + (coarse - x) * (Math.abs(steps) / 16)
  }
  const gains = [1, -1, -1, 1, -1, 1, 1, -1]
  for (let j = 0; j < 8; j++) {
    phases[j] = j * .125
    previous[j] = random()
    next[j] = random()
  }
  function update(s: RoomFrame) {
    const p = s.program, layout = layouts[p]
    walk = p === 'wander' || p === 'prism'
    targetBloom = p === 'wander' ? .78 : p === 'prism' ? .53 : 0
    reflect = p === 'steel' || p === 'chamber' || p === 'dusk'
    grid = p === 'chamber' ? 8192 : p === 'dusk' ? 4096 : 0
    const limit = p === 'dusk' ? 3900 : p === 'chamber' ? 6200 : p === 'prism' ? 8300 : 16000
    targetTone = -Math.expm1(-2 * pi * Math.min(s.audioDamping, limit) / rate)
    targetK = (p === 'silk' || p === 'steel' ? .46 : .24) + .0035 * s.audioDiffusion
    targetEarly = s.audioEarly * .004
    const seconds = Math.min(60, Math.max(.15, s.seconds))
    const lowRatio = p === 'wander' ? 1.32 : p === 'silk' ? .65 : p === 'dusk' ? 1.2 : 1
    // Modulate individual delay reads inside the recirculating field.
    // Limit the maximum excursion for small plates and high rates.
    targetDepth = Math.min(.001 * s.audioWander * (walk ? .43 : .17), .0038 * s.audioSize / 100,
      .0017 / s.audioWanderRate) * rate
    let retained = 0
    for (let j = 0; j < 8; j++) {
      const time = layout[j]! * s.audioSize / 100000
      target[j] = time * rate
      phaseStep[j] = s.audioWanderRate * (.69 + .078 * j) / rate
      // Group delay averaged over the passband of a lossless allpass.
      const transit = time + inner[j]! * .001
      targetLoss[j] = 10 ** (-3 * transit / seconds)
      targetBass[j] = 10 ** (-3 * transit / Math.min(60, seconds * lowRatio)) - targetLoss[j]!
      retained += targetLoss[j]! ** 2
    }
    targetLevel = .65 * Math.sqrt(1 - retained / 8)
  }
  update(first)
  delay.set(target)
  losses.set(targetLoss)
  bass.set(targetBass)
  k = targetK
  tone = targetTone
  depth = targetDepth
  level = targetLevel
  early = targetEarly
  bloom = targetBloom
  // Two different orthogonal feedback matrices. Alternating signs on the
  // inputs and the stereo readout keep the two ears off the same paths.
  function scatterTank() {
    if (reflect) {
      let sum = 0
      for (let j = 0; j < 8; j++) sum += a[j]!
      for (let j = 0; j < 8; j++) a[j] = a[j]! - sum * .25
    } else {
      for (let offset = 1; offset < 8; offset *= 2) {
        for (let j = 0; j < 8; j++) if (!(j & offset)) {
          const v = a[j]!, w = a[j + offset]!
          a[j] = v + w
          a[j + offset] = v - w
        }
      }
      for (let j = 0; j < 8; j++) a[j] = a[j]! * .3535533905932738
    }
  }
  function process(_time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    for (let i = 0; i < outL.length; i++) {
      let l = left?.[i] ?? 0, r = right?.[i] ?? l
      if (!Number.isFinite(l)) l = 0
      if (!Number.isFinite(r)) r = 0
      k += (targetK - k) * slow
      tone += (targetTone - tone) * slow
      depth += (targetDepth - depth) * slow
      level += (targetLevel - level) * slow
      early += (targetEarly - early) * slow
      const c = Math.sqrt(1 - k * k)
      for (let n = 0; n < 4; n++) {
        const sign = n & 1 ? -k : k
        l = inputL[n]!(l, sign, c)
        r = inputR[n]!(r, -sign, c)
      }
      if (grid) {
        l = grain(l)
        r = grain(r)
      }
      nearL[head] = l
      nearR[head] = r
      const spread = delay[0]!
      const nearLeft = .75 * reflection(nearL, .32 * spread) - .49 * reflection(nearR, .87 * spread)
        + .32 * reflection(nearL, 1.41 * spread)
      const nearRight = .74 * reflection(nearR, .41 * spread) + .51 * reflection(nearL, .73 * spread)
        - .34 * reflection(nearR, 1.53 * spread)
      // Stagger the hall injection across the side walls and back wall.
      // This spreads each attack over time even with the early return muted.
      bloom += (targetBloom - bloom) * slow
      if (bloom > .00001) {
        l += bloom * (.56 * nearLeft + .84 * reflection(nearR, 2.31 * spread) - .79 * l)
        r += bloom * (.56 * nearRight - .84 * reflection(nearL, 2.67 * spread) - .79 * r)
      }
      let x = 0, y = 0
      for (let j = 0; j < 8; j++) {
        let phase = phases[j]! + phaseStep[j]!
        if (phase >= 1) {
          phase--
          previous[j] = next[j]!
          next[j] = random()
        }
        phases[j] = phase
        const bend = walk ? previous[j]! + (next[j]! - previous[j]!) * phase * phase * (3 - 2 * phase)
          : Math.sin(2 * pi * phase)
        const time = delay[j]! + (target[j]! - delay[j]!) * glide
        delay[j] = time
        const tap = reflection(buffers[j]!, time + bend * Math.min(depth, .6 * time))
        const v = turns[j]!(tap, j & 1 ? k : -k, c)
        x += j & 2 ? v : -v
        y += j & 4 ? v : -v
        const lp = dark[j]! + tone * (v - dark[j]!)
        const low = body[j]! + xover * (lp - body[j]!)
        dark[j] = lp
        body[j] = low
        const g = losses[j]! + slow * (targetLoss[j]! - losses[j]!)
        const delta = bass[j]! + slow * (targetBass[j]! - bass[j]!)
        losses[j] = g
        bass[j] = delta
        a[j] = g * lp + delta * low
      }
      scatterTank()
      for (let j = 0; j < 8; j++) {
        const v = a[(j + 3) & 7]! + gains[j]! * .5 * (j & 1 ? r : l)
        buffers[j]![head] = Math.max(-3, Math.min(3, v))
      }
      l = early * nearLeft + .5 * level * x
      r = early * nearRight + .5 * level * y
      for (let n = 0; n < finishL.length; n++) {
        const sign = n & 1 ? k : -k
        l = finishL[n]!(l, sign, c)
        r = finishR[n]!(r, -sign, c)
      }
      outL[i] = l
      outR[i] = r
      if (++head === length) head = 0
    }
  }
  return { meter, update, process }
}
