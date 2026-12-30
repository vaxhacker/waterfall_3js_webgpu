import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import { splitBands } from '@waterfallsim/studio/scene/music-bands'
import { SceneSensor } from '@waterfallsim/studio/scene/scene-sensors'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const bands = ['bass', 'mid', 'high'] as const
export const triggers = ['bassHit', 'midHit', 'highHit'] as const
const derived = { wheel: 0, glide: 0, step: 0, turn: 0, recede: 0, first: 0, answer: 0, force: 0 }
type Levels = Record<(typeof bands)[number] | (typeof triggers)[number], number> & typeof derived
export type Signal = Levels & { trace?: Float32Array }
export const silence = (): Signal => ({
  bass: 0,
  mid: 0,
  high: 0,
  bassHit: 0,
  midHit: 0,
  highHit: 0,
  ...derived,
})

// The sensor already knows the age of the last edge. Never retrigger
// from the fading envelope or infer hits from the display frame rate.
export class Phrases {
  private force = 0
  private phase = 0
  private speed = 0
  private strikes = 0
  private step = 0
  private direction = 0
  private turn = 0
  reset() {
    this.force = this.phase = this.speed = this.strikes = this.step = this.turn = this.direction = 0
  }
  advance(dt: number, bass: Pick<SceneSensor, 'age' | 'level' | 'hit'>, mid: number) {
    if (bass.age === 0) {
      this.force = 0.32 + 0.68 * bass.hit
      this.strikes = (this.strikes + 1) % 32
      this.speed += 1.8
    }
    this.speed *= Math.exp(-dt / 0.26)
    this.phase = (this.phase + dt * (this.speed + 1.8 * bass.level ** 2 + 0.7 * mid)) % (Math.PI * 2)
    const target = Number.isFinite(bass.age)
      ? (this.strikes % 2 ? 1 : -1) * (this.strikes % 4 < 2 ? 1 : 0.58)
      : 0
    this.step += (target - this.step) * -Math.expm1(-dt / 0.075)
    // Every eighth bass crossing steers the return through a quarter turn.
    this.direction = (Math.floor(this.strikes / 8) * Math.PI) / 2
    const delta = this.direction - this.turn
    this.turn += Math.atan2(Math.sin(delta), Math.cos(delta)) * -Math.expm1(-dt / 0.24)
    this.turn %= Math.PI * 2
  }
  apply(frame: Signal, age: number) {
    frame.wheel = Math.sin(this.phase) * frame.bass
    frame.glide = Math.cos(this.phase) * frame.bass
    frame.step = Number.isFinite(age) ? this.step * frame.bass : 0
    const intensity = Math.min(1, (frame.mid + frame.bass) * 4)
    frame.turn = Math.sin(this.turn) * intensity
    frame.recede = (Math.cos(this.turn) - 1) * intensity
    const arc = (start: number, length: number) =>
      age >= start && age < start + length ? Math.sin((Math.PI * (age - start)) / length) : 0
    frame.first = arc(0, 0.17)
    frame.force = this.force * frame.first
    frame.answer = arc(0.185, 0.245) * (0.48 + 0.52 * frame.mid)
  }
}

// Model output is always an offset from the authored picture.
const dry = {
  size: 0,
  ripple: 0,
  sparks: 0,
  twist: 0,
  fold: 0,
  hue: 0,
  trail: 0,
  orbit: 0,
  zoom: 0,
  angle: 0,
  lens: 0,
  light: 0,
  tint: 0,
  damage: 0,
  bend: 0,
  split: 0,
  return: 0,
  spin: 0,
  swivel: 0,
  reverse: 0,
  trace: 0,
  panX: 0,
  panY: 0,
  kick: 0,
}
export type Motion = typeof dry
type Mapping = readonly [keyof Levels, keyof Motion, number]
export type Model = {
  name: string
  tip: string
  moves: Mapping[]
}

// A model is just a bank of connections. 'bass' follows a sustained note.
// 'bassHit' fires only on the rising edge and decays even if the note holds.
// Persisted indices are append-only, including the legacy custom model.
export const classicIndex = 6
export const models: Model[] = [
  {
    name: 'Julia glass',
    tip: 'Kick drums push the view forward. Bass steers the orbit, mids turn it and highs light the trail.',
    moves: [
      ['bass', 'trace', 0.84],
      ['mid', 'trace', 0.73],
      ['highHit', 'trace', 0.85],
      ['bass', 'orbit', 0.56],
      ['bass', 'zoom', 0.32],
      ['bassHit', 'zoom', 0.44],
      ['answer', 'zoom', -0.19],
      ['bassHit', 'kick', 1],
      ['wheel', 'panX', 0.42],
      ['glide', 'panY', 0.32],
      ['step', 'panX', 0.16],
      ['midHit', 'panY', 0.14],
      ['wheel', 'angle', 0.65],
      ['first', 'angle', 0.24],
      ['midHit', 'fold', 29],
      ['highHit', 'tint', 0.87],
      ['mid', 'trail', 35],
      ['mid', 'return', 0.44],
      ['bass', 'size', 0.9],
      ['mid', 'angle', 0.2],
      ['mid', 'lens', 0.55],
      ['high', 'tint', 0.94],
      ['high', 'light', 0.48],
      ['mid', 'twist', 32],
      ['high', 'sparks', 0.8],
      ['bassHit', 'spin', 1.6],
      ['step', 'spin', 0.98],
      ['mid', 'ripple', 0.76],
    ],
  },
  {
    name: 'Kick test',
    tip: 'Drums punch the outline. Snare hits cut the video into strips.',
    moves: [
      ['bassHit', 'size', 1.75],
      ['bass', 'fold', 30],
      ['mid', 'ripple', 1.1],
      ['midHit', 'damage', 1.85],
      ['highHit', 'sparks', 1.3],
      ['high', 'split', 0.94],
      ['bassHit', 'zoom', 0.19],
      ['bass', 'bend', 0.85],
      ['high', 'light', 0.6],
    ],
  },
  {
    name: 'Colour organ',
    tip: 'A rising chord turns the whole palette. Cymbals scatter points of light.',
    moves: [
      ['bass', 'size', 0.86],
      ['bass', 'zoom', 0.17],
      ['mid', 'hue', 114],
      ['mid', 'twist', 30],
      ['highHit', 'sparks', 1.52],
      ['high', 'light', 0.84],
      ['mid', 'tint', 1.5],
      ['high', 'split', 0.8],
      ['bass', 'fold', 18],
    ],
  },
  {
    name: 'Afterimage',
    tip: 'Bass bends the lens. Midrange stretches the trails and treble lights the return.',
    moves: [
      ['bass', 'orbit', 0.41],
      ['bass', 'lens', 1.33],
      ['bass', 'size', 1.32],
      ['mid', 'angle', -0.38],
      ['mid', 'tint', 1.26],
      ['mid', 'trail', 41],
      ['high', 'return', 0.76],
      ['high', 'hue', 51],
      ['high', 'sparks', 0.84],
      ['mid', 'spin', 1.5],
      ['bass', 'bend', 1],
      ['highHit', 'light', 0.69],
    ],
  },
  {
    name: 'Signal break',
    tip: 'Each attack tears the image. Bass pulls horizontal sync and hats split the colour.',
    moves: [
      ['midHit', 'damage', 2.3],
      ['mid', 'damage', 0.85],
      ['bass', 'bend', 2.2],
      ['high', 'split', 2.2],
      ['highHit', 'twist', -41],
      ['bass', 'size', 1.55],
      ['mid', 'ripple', 1.4],
      ['high', 'sparks', 1.1],
      ['bassHit', 'angle', 0.22],
      ['bass', 'zoom', -0.23],
      ['mid', 'spin', -1.2],
    ],
  },
  {
    name: 'Undertow',
    tip: 'Bass draws the lens inward. Sustained mids unwind the shape and reverse the echo.',
    moves: [
      ['bass', 'size', 1.5],
      ['bass', 'zoom', 0.62],
      ['mid', 'angle', -0.58],
      ['mid', 'fold', -48],
      ['mid', 'twist', -62],
      ['high', 'hue', -115],
      ['high', 'tint', -1.4],
      ['high', 'sparks', 0.84],
      ['bass', 'return', 0.82],
      ['mid', 'spin', -1.4],
      ['high', 'lens', 1.7],
    ],
  },
  {
    name: 'Classic',
    tip: 'The original three-band response. Low notes swell the shape and high notes make sparks.',
    moves: [
      ['bass', 'size', 0.8],
      ['mid', 'ripple', 0.65],
      ['high', 'sparks', 0.75],
    ],
  },
  {
    name: 'Flywheel',
    tip: 'Held bass keeps turning the sculpture. A fresh attack accelerates it, then coasts.',
    moves: [
      ['wheel', 'twist', 49],
      ['wheel', 'angle', 0.47],
      ['glide', 'fold', 24],
      ['glide', 'zoom', 0.26],
      ['wheel', 'spin', 1.5],
      ['mid', 'size', 0.6],
      ['high', 'tint', 1.1],
      ['highHit', 'sparks', 1.3],
    ],
  },
  {
    name: 'Switchback',
    tip: 'Bass hits alternate the current. Every eight crossings steer the return a quarter turn.',
    moves: [
      ['step', 'twist', 69],
      ['step', 'spin', -1.5],
      ['step', 'angle', 0.26],
      ['turn', 'angle', 0.41],
      ['turn', 'swivel', 1],
      ['recede', 'reverse', 1],
      ['turn', 'hue', 90],
      ['midHit', 'damage', 0.72],
      ['bass', 'size', 0.97],
      ['high', 'split', 1.1],
      ['high', 'sparks', 1.18],
    ],
  },
  {
    name: 'Echo line',
    tip: 'A bass hit opens the shape. A second, softer movement folds it back. Highs scatter spray.',
    moves: [
      ['first', 'size', 1.7],
      ['first', 'zoom', 0.28],
      ['answer', 'zoom', -0.23],
      ['answer', 'fold', -43],
      ['answer', 'trail', 43],
      ['answer', 'return', 0.72],
      ['mid', 'twist', 26],
      ['highHit', 'sparks', 1.65],
      ['high', 'light', 0.45],
    ],
  },
  {
    name: 'Stereo glass',
    tip: 'Left and right samples bend a double loop. Bass opens it and high notes light the edge.',
    moves: [
      ['bass', 'trace', 0.9],
      ['mid', 'trace', 0.92],
      ['highHit', 'trace', 1.2],
      ['bass', 'size', 0.75],
      ['wheel', 'twist', 37],
      ['mid', 'angle', 0.21],
      ['high', 'light', 0.5],
      ['mid', 'split', 1.25],
      ['bassHit', 'return', 0.62],
    ],
  },
  {
    name: 'Ricochet',
    tip: 'Bass strikes alternate sides. Hard hits open wider, then a softer echo pulls the edges back.',
    moves: [
      ['force', 'kick', 1.35],
      ['force', 'zoom', 0.42],
      ['force', 'size', 1.38],
      ['step', 'panX', 0.5],
      ['step', 'spin', 1.6],
      ['wheel', 'angle', 0.4],
      ['answer', 'fold', -42],
      ['answer', 'zoom', -0.18],
      ['mid', 'twist', 45],
      ['mid', 'trace', 1.18],
      ['bass', 'trace', 0.55],
      ['highHit', 'sparks', 1.32],
      ['high', 'tint', 0.85],
      ['midHit', 'ripple', 0.7],
    ],
  },
]

export function respond(model: Model, input: Signal, strength: number): Motion {
  const frame = { ...dry }
  if (strength)
    for (const [band, key, depth] of model.moves) frame[key] += (input[band] * depth * strength) / 100
  return frame
}

// Fixed calibration. The three stereo RMS measurements feed the same
// independent level and trigger objects as Sens0R's scene sources.
const trim = [6, 12, 32] as const
const threshold = 0.5
const times = { sceneAttack: 10, sceneRelease: 138, sceneCooldown: 96, sceneDecay: 260 } satisfies Pick<
  Settings,
  'sceneAttack' | 'sceneRelease' | 'sceneCooldown' | 'sceneDecay'
>

export class MusicSensors {
  private readonly tap: ReturnType<typeof stereoAnalysers>
  private readonly phrases = new Phrases()
  private readonly sensors = bands.map(() => new SceneSensor())
  private readonly right: Float32Array<ArrayBuffer>
  private readonly stride: number
  private filters: ReturnType<typeof splitBands>
  peak = 0
  // Compare two adjacent 24 ms windows. Feed positive attacks through
  // Sens0R's own strike threshold, cooldown and decay, even over held notes.
  private readonly history = bands.map(() => new Float32Array(8))
  private cursor = 0
  private last = 0
  private count = 0
  private fresh = 0
  constructor(
    private context: AudioContext,
    gain: AudioNode,
  ) {
    this.tap = stereoAnalysers(context, gain, 0.16)
    this.right = new Float32Array(this.tap.samples.length)
    this.stride = Math.max(1, Math.round(context.sampleRate * 0.003))
    this.filters = splitBands(context.sampleRate)
    this.last = this.clock()
  }
  private clock() {
    return Math.round(this.context.currentTime * this.context.sampleRate)
  }
  reset() {
    this.filters = splitBands(this.context.sampleRate)
    this.peak = this.cursor = 0
    for (const row of this.history) row.fill(0)
    this.count = this.fresh = 0
    this.last = this.clock()
    this.phrases.reset()
    for (const sensor of this.sensors) sensor.silence()
  }
  read(trace = false, sensitivity = 1): Signal {
    const { meters, samples: left } = this.tap
    const now = this.clock()
    const elapsed = now - this.last
    // The analyser is a finite rolling buffer. A long gap starts a new
    // observation. Never let an old trigger survive a seek or suspension.
    const overrun = elapsed > left.length
    if (overrun) this.reset()
    this.last = now
    if (elapsed > 0) {
      this.fresh = Math.min(left.length, this.fresh + elapsed)
      let peak = 0
      meters[0]!.getFloatTimeDomainData(left)
      meters[1]!.getFloatTimeDomainData(this.right)
      for (let i = Math.max(0, left.length - elapsed); i < left.length; i++) {
        peak = Math.max(peak, Math.abs(left[i]!), Math.abs(this.right[i]!))
        for (const filter of this.filters) filter.push(left[i]!, this.right[i]!)
        if (++this.count !== this.stride) continue
        this.count = 0
        const dt = this.stride / this.context.sampleRate
        for (let k = 0; k < this.sensors.length; k++) {
          const band = this.filters[k]!
          band.measure(8, this.stride)
          const row = this.history[k]!
          const prior = row[this.cursor]!
          row[this.cursor] = band.rms
          const attack = Math.min(band.rms, Math.max(0, 2 * (band.rms - 1.35 * prior)))
          // The SDK signature takes a simulator scene. SceneSensor.sample
          // reads only the four settings checked above.
          const sensor = this.sensors[k]!
          const gain = trim[k]! * sensitivity
          // Leave the threshold region linear. Roll off loud levels so a
          // boosted note can still grow, without touching strike strength.
          const x = gain * band.rms
          const level = x <= 0.65 ? band.rms : (1 - 0.35 ** 2 / (x - 0.3)) / gain
          // A gap can make a sustained chord look like a new onset.
          // Let both 24 ms windows fill before accepting edges again.
          const warming = overrun && i - Math.max(0, left.length - elapsed) < 16 * this.stride
          if (warming) sensor.prime(x, threshold, false)
          sensor.sample(times as Settings, dt, gain, threshold, level, warming ? 0 : attack, !warming)
        }
        this.cursor = (this.cursor + 1) % 8
        this.phrases.advance(dt, this.sensors[0]!, this.sensors[1]!.level)
      }
      // Raw stereo peak for the input meter. The decay is display-only.
      this.peak = Math.max(peak, this.peak * Math.exp(-elapsed / (0.22 * this.context.sampleRate)))
    }
    const frame = silence()
    this.sensors.forEach((sensor, i) => {
      frame[bands[i]!] = sensor.level
      frame[triggers[i]!] = sensor.trigger
    })
    this.phrases.apply(frame, this.sensors[0]!.age)
    if (trace && this.fresh >= 576) {
      // One shared offset preserves inter-channel timing. Pick the steepest
      // rising zero crossing in the spare 96 samples to steady the trace.
      const start = left.length - 576
      let first = start + 96,
        slope = 0
      for (let i = start + 1; i <= start + 96; i++) {
        const a = left[i - 1]!,
          b = left[i]!
        if (a <= 0 && b > 0 && b - a > slope) {
          first = i
          slope = b - a
        }
      }
      // Hold owns this small snapshot while the analysers keep advancing.
      const xy = new Float32Array(480 * 2)
      frame.trace = xy
      for (let i = 0; i < 480; i++) {
        xy[2 * i] = left[first + i]! * sensitivity
        xy[2 * i + 1] = this.right[first + i]! * sensitivity
      }
    }
    return frame
  }
  close() {
    this.tap.disconnect()
  }
}
