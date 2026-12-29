import { EffluentClock } from '@waterfallsim/studio/scene/effluent-clock'
import { freeMetal, type MetalTrail } from '@waterfallsim/studio/scene/calm-metal'
import { LayerClocks, waterLayers, type FallClocks } from '@waterfallsim/studio/scene/layer-clocks'
import { advanceSlab, stillSlab } from '@waterfallsim/studio/scene/monolith'
import { advanceInks, stillInks } from '@waterfallsim/studio/scene/paint-cycle'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const opticsDefaults = {
  rayFocus: 0,
  rayDepth: 1,
  raySpread: 0.7,
  rayPrism: 0.8,
  rayContrast: 1.6,
  shutter: 0,
  trailMix: 0.8,
  trailThreshold: 0.54,
  trailGain: 1.1,
  trailTint: 205,
  trailColor: 0.27,
  bubbleRadius: 0,
  bubbleX: 50,
  bubbleY: 53,
  bubbleSpeed: 0,
  bubbleEdge: 12,
  bubbleScale: 1,
  bubbleRim: 0.16,
}
export const opticsControls = {
  rayFocus: ['Focused sunlight', 0, 4, 0.01, '×'],
  rayDepth: ['Receiver depth', 0.1, 2, 0.01, '×'],
  raySpread: ['Sun blur', 0, 5, 0.05, 'px'],
  rayPrism: ['Prism dispersion', 0, 6, 0.05, '×'],
  rayContrast: ['Focus contrast', 0.1, 4, 0.01, '×'],
  shutter: ['Shutter half-life', 0, 5, 0.01, 's'],
  trailMix: ['Trail opacity', 0, 1, 0.01, ''],
  trailThreshold: ['Light threshold', 0, 5, 0.01, ''],
  trailGain: ['Trail gain', 0.2, 4, 0.01, '×'],
  trailTint: ['Trail hue', 0, 360, 1, '°'],
  trailColor: ['Tint strength', 0, 1, 0.01, ''],
  bubbleRadius: ['Lens radius', 0, 100, 1, '%'],
  bubbleX: ['Lens horizontal', 0, 100, 0.1, '%'],
  bubbleY: ['Lens vertical', 0, 100, 0.1, '%'],
  bubbleSpeed: ['Spray time', -2, 2, 0.01, '×'],
  bubbleEdge: ['Soft edge', 1, 100, 1, '%'],
  bubbleScale: ['Magnification', 1, 4, 0.01, '×'],
  bubbleRim: ['Lens rim', 0, 1, 0.01, ''],
} as const
export const opticsAdvice: Record<keyof typeof opticsDefaults, string> = {
  rayFocus: 'Project sunlight through waves onto the bed. High and Ultra also light nearby rocks and cliffs. Zero skips the extra GPU pass.',
  rayDepth: 'Scale the distance a refracted ray travels to the terrain before depositing light.',
  raySpread: 'Spread the refracted sunlight across neighboring pixels to soften narrow bright lines.',
  rayPrism:
    'Trace three refracted solar rays per surface point. Depth and slope separate the colors. Zero or minimum quality uses a single ray.',
  rayContrast: 'Raise the concentration of light needed to form a bright caustic.',
  shutter: 'Time before a previous bright sample fades to half intensity. Zero frees the history texture.',
  trailMix: 'Blend the accumulated light into the current image before bloom and film.',
  trailThreshold: 'Minimum scene brightness that leaves a trail. Raise this to isolate glints.',
  trailGain: 'Amplify retained highlights once before the film pass.',
  trailTint: 'Color of the long exposure streaks.',
  trailColor: 'Mix the trail tint with the natural highlights.',
  bubbleRadius: 'Radius of the local spray clock as a fraction of image height. Shift-click to center it.',
  bubbleX: 'Position from the left edge of the picture.',
  bubbleY: 'Position from the top edge of the picture.',
  bubbleSpeed: 'Run the waterfall spray inside the lens backward, frozen, or up to twice as fast.',
  bubbleEdge: 'Feather between the two spray clocks.',
  bubbleScale: 'Enlarge the water and scenery under the lens.',
  bubbleRim: 'Brightness of the thin edge of the lens.',
}

export const opticsRecipes = {
  'Sun pool': { rayFocus: 1.72, rayContrast: 1.4, rayPrism: 1.25, raySpread: 0.8 },
  'Silver trails': {
    shutter: 0.37,
    trailMix: 0.9,
    trailTint: 205,
    trailColor: 0.44,
    trailGain: 1.26,
    trailThreshold: 0.55,
  },
  'Stopped spray': { bubbleRadius: 21, bubbleSpeed: 0, bubbleScale: 1.54, bubbleEdge: 15, bubbleRim: 0.3 },
  Rewind: { bubbleRadius: 27, bubbleSpeed: -0.32, bubbleScale: 1.15, bubbleRim: 0.26 },
  Afterglow: {
    shutter: 0.64,
    trailThreshold: 0.68,
    trailGain: 1.34,
    trailColor: 0.64,
    trailTint: 178,
    rayFocus: 1.85,
    bubbleRadius: 22,
    bubbleSpeed: 0.085,
    bubbleScale: 1.26,
  },
  Off: opticsDefaults,
} satisfies Record<string, Partial<Settings>>

// Keep the two time domains independent of frame rate. Zero local speed
// captures the instant of activation even when simulation time is hours old.
export class OpticalClock {
  private previous = -1
  // Integrate velocity so automation and tempo changes cannot teleport
  // a sail by time × delta speed. The print clock inherits this angle.
  inkTurns = stillInks
  slabTurns = stillSlab
  sailTurns = 0
  ballastTurns = 0
  restartTurns = 0
  private local = 0
  private active = false
  private recording = false
  private step = 0
  private streaks?: number
  private flights?: number
  private seconds?: number
  private metal = freeMetal
  /** How far the layers of the water have come whose pace a setting changes. */
  private layers = new LayerClocks()
  /** The pulse of toxic waste and the way of its scum. */
  effluent = new EffluentClock()
  fork() {
    return Object.assign(new OpticalClock(), this, { layers: this.layers.fork(), effluent: this.effluent.fork() })
  }
  reset() {
    this.previous = -1
    this.recording = this.active = false
    delete this.streaks
    delete this.flights
    delete this.seconds
    this.metal = freeMetal
    this.layers = new LayerClocks()
    this.effluent = new EffluentClock()
  }
  /** What is left of the streaks in the falling water, see calm-streaks.ts.
   * It follows its aim over about a second, so that they never pump with the
   * light, the flow or the camera. A new scene starts on it, a pause goes to it. */
  keepStreaks(aim: number, paused: boolean) {
    const behind = paused || this.streaks === undefined ? 0 : (this.streaks - aim) * Math.exp(-this.step / .4)
    this.streaks = Math.abs(behind) < .002 ? aim : aim + behind
    return this.streaks
  }
  /** Let the beads in liquid metal fall behind the water, see calm-metal.ts.
   * `cycles` and `seconds` are the flights and the time of the water up to this
   * picture. They stand in a pause and run back in reverse, and the beads with
   * them. A photo gives no pace and keeps that of the view, whatever its own shape. */
  trailMetal(cycles: number, seconds: number, pace = 1 - this.metal.held): MetalTrail {
    const held = 1 - pace, { behind, late } = this.metal
    this.metal = {
      behind: behind + (cycles - (this.flights ?? cycles)) * held,
      late: late + (seconds - (this.seconds ?? seconds)) * held,
      held,
    }
    this.flights = cycles
    this.seconds = seconds
    return this.metal
  }
  /** What the shader adds to those layers for this picture, see layer-clocks.ts. */
  followLayers(s: Settings, photoreal: boolean, clocks: FallClocks, coils: number) {
    return this.layers.follow(waterLayers(s, photoreal), clocks, { coils })
  }
  tick(time: number, s: Settings) {
    const dt = this.previous < 0 || time < this.previous ? 0 : time - this.previous
    // Seconds on screen, so that slow motion does not keep the streaks waiting.
    this.step = dt / s.timeScale
    const turns =
      this.previous < 0 || time < this.previous ? time * s.vrSails : this.sailTurns + dt * s.vrSails
    this.sailTurns = turns - Math.floor(turns)
    const reset = this.previous < 0 || time < this.previous
    this.slabTurns = advanceSlab(s, reset ? time : dt, reset ? stillSlab : this.slabTurns)
    this.inkTurns = advanceInks(s, reset ? time : dt, reset ? stillInks : this.inkTurns)
    const ballast = reset ? time * s.tubeRate : this.ballastTurns + dt * s.tubeRate
    const restart = reset ? time / s.tubeFaultTime : this.restartTurns + dt / s.tubeFaultTime
    this.ballastTurns = ballast - Math.floor(ballast)
    this.restartTurns = restart - Math.floor(restart)
    const running = s.bubbleRadius > 0
    this.local = running && this.active && this.previous <= time ? this.local + dt * s.bubbleSpeed : time
    // Shutter measures scene seconds. Over .4 screen seconds at quarter speed, a
    // .4 s shutter keeps 2^(−.1/.4) ≈ .841 while keepStreaks leaves exp(−1) ≈ .368
    // of its gap. Multiplying frame retentions adds the intervals in the exponent.
    // An identical timestamp keeps all history with the shutter open. Even one
    // step back counts as a rewind. In JS, .4 * 6 / 6 followed by .4 does just
    // that.
    const retention =
      this.recording && s.shutter > 0 && time >= this.previous ? Math.pow(0.5, dt / s.shutter) : 0
    this.recording = s.shutter > 0
    this.previous = time
    this.active = running
    return [
      s.rayFocus,
      s.rayDepth,
      s.raySpread,
      s.rayPrism,
      s.rayContrast,
      retention,
      s.trailMix,
      s.trailThreshold,
      s.trailGain,
      (s.trailTint * Math.PI) / 180,
      s.trailColor,
      this.local,
      s.bubbleX * 0.01,
      s.bubbleY * 0.01,
      s.bubbleRadius * 0.01,
      s.bubbleEdge * 0.01,
      s.bubbleScale,
      s.bubbleRim,
      0,
      0,
    ]
  }
}

// Keep the GPU texture and CPU air refraction on the same repeatable grain.
export function filmGrain() {
  const values = new Uint8Array(512 * 512 * 4)
  let seed = 31
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  return values
}

let red: Uint8Array | undefined
export function airNoise(x: number, y: number) {
  // Only a pick through hot air needs a CPU copy. Keep the red plane.
  if (!red) {
    const rgba = filmGrain()
    red = new Uint8Array(512 * 512)
    for (let i = 0; i < red.length; i++) red[i] = rgba[4 * i]!
  }
  // Repeating linear sampler with texel centres at half-integers.
  const u = Math.floor(x - .5), v = Math.floor(y - .5)
  const a = x - .5 - u, b = y - .5 - v
  // The half-texel offset puts integer coordinates halfway between samples. At x =
  // 0 the two neighbours are 511 and 0, each with weight ½. Masking wraps negative
  // indices too.
  const left = u & 511, right = (u + 1) & 511
  const top = (v & 511) * 512, bottom = ((v + 1) & 511) * 512
  const row0 = red[top + left]! * (1 - a) + red[top + right]! * a
  const row1 = red[bottom + left]! * (1 - a) + red[bottom + right]! * a
  return (row0 * (1 - b) + row1 * b) / 255 - .5
}

/** Match post.wgsl between the time lens and the photographic objective. */
export function airSource(p: { x:number; y:number }, aspect: number, s: Settings, time: number) {
  if (!s.shimmerAir || p.y <= s.shimmerLine - .32) return p
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  const h = clamp((p.y - s.shimmerLine + .32) / .36)
  const strength = h * h * (3 - 2 * h) * s.shimmerAir * 1.7 / 1080
  const x = p.x * aspect * 39 / s.shimmerSize, y = p.y * 17 / s.shimmerSize
  // Match the f32 multiply in post.wgsl when picking through heat shimmer. At
  // 604800.02 s and speed .77 the shader sees 465696. Leaving the phase at
  // 465696.0154 moved some picks by half a pixel at 1080p with 8 px shimmer.
  const t = Math.fround(Math.fround(time) * Math.fround(s.shimmerRate))
  const drift = .17 * Math.sin(1.5 * t + y)
  const flow = airNoise(x + drift, y + t)
  const fine = airNoise(x * 1.91 + drift * 2.43 + flow, y * 1.91 + t * 2.43 + flow)
  return {
    x: clamp(p.x + (flow + .41 * fine) * strength / aspect),
    y: clamp(p.y + (.42 * flow - fine) * strength),
  }
}
