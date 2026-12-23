import { toneKey, toneNumbers, type Wf2080Settings } from './wf2080-design'
import type { LoopZone } from './wf2080-waves'

const octaves = 8.4

/** Resolve the panel off the rendering thread and send one snapshot. */
export function wfFrame(s: Wf2080Settings) {
  return {
    tones: toneNumbers.map(n => ({
      wave: Math.round(s[toneKey('Wave', n)]),
      part: Math.round(s[toneKey('Part', n)]),
      level: (s[toneKey('Level', n)] / 127) ** 2,
      tune: s[toneKey('Tune', n)],
      pan: s[toneKey('Pan', n)] / 64,
      cutoff: (s[toneKey('Cutoff', n)] + s.audioWf2080Bright) / 127 * octaves,
      damping: 1.5 * (1 - s[toneKey('Resonance', n)] / 127) ** 1.6 + 0.11,
      attack: s[toneKey('Attack', n)],
      release: s[toneKey('Release', n)],
      drift: s[toneKey('Drift', n)] / 127,
    })),
    bloom: s.audioWf2080Bloom / 127 * 3.4,
    sweep: s.audioWf2080Sweep / 127 * 1.9,
    sweepTime: s.audioWf2080SweepTime,
    ring: s.audioWf2080Ring / 127,
    ensemble: s.audioWf2080Ensemble / 127,
    rate: s.audioWf2080Rate,
    width: s.audioWf2080Width / 100,
  }
}
export type WfFrame = ReturnType<typeof wfFrame>

/** Four tones, each with its own looped wave, filter, envelope and slow
 * modulation for every note. One ensemble follows the sum. Nothing here
 * allocates while it plays, except when a chord starts new notes.
 *
 * Self-contained: this function is serialized into the audio thread. */
export function wfKernel(rate: number, sourceRate: number, initial: WfFrame) {
  const chunk = 32
  const step = chunk / rate
  const limit = 48
  const waves: (LoopZone[] | undefined)[] = []
  let frame = initial
  let notes: number[][] = frame.tones.map(() => [])
  let seed = 2081
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function reader(wave: LoopZone[], pitch: number) {
    const zone = wave[Math.max(0, Math.min(wave.length - 1, Math.round(Math.log2(pitch / 32.703))))]!
    const length = zone.data.length - 4
    return { data: zone.data, pitch: zone.pitch, length, at: random() * length }
  }
  function voice(tone: number, pitch: number, wave: LoopZone[], partner: LoopZone[] | undefined, order: number, attack: number) {
    const t = frame.tones[tone]!
    return {
      tone, pitch, attack, tune: t.tune, order,
      main: reader(wave, pitch * 2 ** (t.tune / 12)),
      side: partner && reader(partner, pitch * 2 ** (frame.tones[1]!.tune / 12)),
      held: true, release: 0, rise: 0, open: 0, fade: 1,
      left: 0, right: 0, ringing: frame.ring,
      a1: -1, a2: 0, a3: 0, b1: 0, b2: 0, b3: 0, u: 0, v: 0, x: 0, y: 0,
      phases: [random(), random(), random()], rates: [0.05 + 0.1 * random(), 0.17 + 0.2 * random(), 0.07 + 0.09 * random()],
    }
  }
  let voices: ReturnType<typeof voice>[] = []
  let quiet = Infinity

  // The loops below read numbers from here, never from a message. Each
  // message is a new object, and a dial passing through a whole number
  // changes its shape, which would throw away the compiled loop.
  const row = (read: (t: WfFrame['tones'][number]) => number) => Float64Array.from(frame.tones, read)
  const goal = {
    level: row(t => t.level), tune: row(t => t.tune), pan: row(t => t.pan), cutoff: row(t => t.cutoff),
    damping: row(t => t.damping), attack: row(t => t.attack), release: row(t => t.release), drift: row(t => t.drift),
  }
  const shared = new Float64Array(7)
  const [bloom, sweeping, sweepTime, ringing, blend, speed, spread] = [0, 1, 2, 3, 4, 5, 6] as const
  function store() {
    frame.tones.forEach((t, i) => {
      for (const key of Object.keys(goal) as (keyof typeof goal)[]) goal[key][i] = t[key]
    })
    shared.set([frame.bloom, frame.sweep, frame.sweepTime, frame.ring, frame.ensemble, frame.rate, frame.width])
  }
  store()
  const share = new Float64Array(4)

  /** Compare what sounds with what should sound. A note shared by both
   * chords keeps ringing. `quick` shortens the fades after a panel edit. */
  function arrange(quick: boolean, changed = -1) {
    for (let tone = 0; tone < 4; tone++) {
      const t = frame.tones[tone]!, wanted = t.level > 0 ? notes[tone]! : []
      const wave = waves[t.wave], again = tone === changed
      for (const v of voices) {
        if (v.tone !== tone || !v.held || (!again && wanted.includes(v.pitch))) continue
        v.held = false
        v.release = quick ? Math.min(0.7, t.release) : 0
      }
      if (!wave) continue
      wanted.forEach((pitch, order) => {
        if (voices.some(v => v.tone === tone && v.held && v.pitch === pitch)) return
        voices.push(voice(tone, pitch, wave, tone ? undefined : waves[frame.tones[1]!.wave], order, quick ? Math.min(0.7, t.attack) : 0))
      })
    }
    // Long releases under short chords pile up. Hurry the oldest along so
    // the cost of a frame stays bounded.
    let extra = voices.length - limit
    for (const v of voices) {
      if (extra <= 0) break
      if (v.held) continue
      v.release = Math.min(v.release || 0.25, 0.25)
      extra--
    }
  }

  // Six reading heads in one stereo line. Their cycles are spread evenly
  // round the circle, so the sum never leans to one side or one pitch.
  const size = 4096, mask = size - 1
  const lineL = new Float32Array(size), lineR = new Float32Array(size)
  const heads = [8.3, 12.1, 16.7, 10.4, 14.6, 19.3].map((ms, i) => ({ ms, phase: i / 6, delay: ms * rate / 1000 }))
  let write = 0, slow = 0, shimmer = 0, clock = 0
  let bassL = 0, bassR = 0, sideLow = 0, dcL = 0, dcR = 0
  let ensemble = frame.ensemble, width = frame.width
  const levels = goal.level.slice()
  const pans = goal.pan.slice()
  const cutoffs = goal.cutoff.slice()
  const smooth = -Math.expm1(-step / 0.03)
  const low = -Math.expm1(-2 * Math.PI * 130 / rate)
  const dc = -Math.expm1(-2 * Math.PI * 9 / rate)
  const dryL = new Float32Array(chunk), dryR = new Float32Array(chunk)
  const top = Math.log2(rate * 0.42)

  function sound(v: ReturnType<typeof voice>) {
    const n = v.tone, attack = v.attack || goal.attack[n]!, drift = goal.drift[n]!, damping = goal.damping[n]!
    v.rise = Math.min(1, v.rise + step / attack)
    v.open = Math.min(1, v.open + step / (0.8 + 2.6 * attack))
    if (!v.held) v.fade *= Math.exp(-6.9 * step / (v.release || goal.release[n]!))
    const [p0 = 0, p1 = 0, p2 = 0] = v.phases, [r0 = 0, r1 = 0, r2 = 0] = v.rates
    v.phases[0] = (p0 + r0 * step) % 1
    v.phases[1] = (p1 + r1 * step) % 1
    v.phases[2] = (p2 + r2 * step) % 1
    const turn = 2 * Math.PI
    v.tune += (goal.tune[n]! - v.tune) * smooth
    const wander = drift * 0.13 * (0.62 * Math.sin(turn * p0) + 0.38 * Math.sin(turn * p1))
    const pitch = v.pitch * 2 ** ((v.tune + wander) / 12)
    const amplitude = levels[v.tone]! * v.rise * (2 - v.rise) * v.fade * (1 + 0.28 * drift * Math.sin(turn * p2)) * share[n]!
    const pan = Math.max(-1, Math.min(1, pans[v.tone]! + (v.order % 2 ? 0.22 : -0.22) * (v.order + 1) / 3))
    const goalL = amplitude * Math.cos((pan + 1) * Math.PI / 4), goalR = amplitude * Math.sin((pan + 1) * Math.PI / 4)

    // Two state-variable sections. Coefficients move in a straight line
    // across the chunk, so a sweep has no steps in it.
    const sweep = shared[sweeping]! * Math.sin(turn * (clock * (1 - 0.137 * v.tone) + v.tone * 0.29))
    const open = 5.9 + cutoffs[v.tone]! + sweep - shared[bloom]! * (1 - v.open * (2 - v.open)) + 0.3 * Math.log2(v.pitch / 130)
    const g = Math.tan(Math.PI * 2 ** Math.max(4.8, Math.min(top, open)) / rate)
    const a1 = 1 / (1 + g * (g + 1.25)), a2 = g * a1, a3 = g * a2
    const b1 = 1 / (1 + g * (g + damping)), b2 = g * b1, b3 = g * b2
    if (v.a1 < 0) {
      v.a1 = a1; v.a2 = a2; v.a3 = a3; v.b1 = b1; v.b2 = b2; v.b3 = b3
    }
    const k = 1 / chunk
    const da1 = (a1 - v.a1) * k, da2 = (a2 - v.a2) * k, da3 = (a3 - v.a3) * k
    const db1 = (b1 - v.b1) * k, db2 = (b2 - v.b2) * k, db3 = (b3 - v.b3) * k
    const dl = (goalL - v.left) * k, dr = (goalR - v.right) * k
    // A tall resonance would otherwise raise the level of the whole tone.
    const trim = Math.min(1, 0.55 + 0.4 * damping) / 32768
    const { main, side } = v
    const move = pitch / main.pitch * sourceRate / rate
    const data = main.data
    let at = main.at
    const ring = v.tone || !side ? 0 : shared[ringing]!
    const dring = (ring - v.ringing) * k
    const useRing = side && (ring > 0 || v.ringing > 1e-5)
    const moveSide = side ? v.pitch * 2 ** ((goal.tune[1]! - wander) / 12) / side.pitch * sourceRate / rate : 0
    let { u, v: w, x, y, a1: c1, a2: c2, a3: c3, b1: e1, b2: e2, b3: e3, left, right } = v
    for (let i = 0; i < chunk; i++) {
      const j = at | 0, f = at - j
      const p = data[j]!, q = data[j + 1]!, r = data[j + 2]!, s = data[j + 3]!
      const c = (r - p) * 0.5, d = p - 2.5 * q + 2 * r - 0.5 * s, e = (s - p) * 0.5 + 1.5 * (q - r)
      let input = (((e * f + d) * f + c) * f + q) * trim
      at += move
      if (at >= main.length) at -= main.length
      if (useRing) {
        const j2 = side.at | 0, f2 = side.at - j2
        const other = side.data[j2 + 1]! + (side.data[j2 + 2]! - side.data[j2 + 1]!) * f2
        side.at += moveSide
        if (side.at >= side.length) side.at -= side.length
        v.ringing += dring
        input *= 1 - v.ringing + v.ringing * other / 5200
      }
      c1 += da1; c2 += da2; c3 += da3
      e1 += db1; e2 += db2; e3 += db3
      const m = input - w, n1 = c1 * u + c2 * m, n2 = w + c2 * u + c3 * m
      u = 2 * n1 - u
      w = 2 * n2 - w
      const o = n2 - y, n3 = e1 * x + e2 * o, n4 = y + e2 * x + e3 * o
      x = 2 * n3 - x
      y = 2 * n4 - y
      left += dl
      right += dr
      dryL[i] = dryL[i]! + n4 * left
      dryR[i] = dryR[i]! + n4 * right
    }
    main.at = at
    v.u = u; v.v = w; v.x = x; v.y = y
    v.a1 = a1; v.a2 = a2; v.a3 = a3; v.b1 = b1; v.b2 = b2; v.b3 = b3
    v.left = goalL; v.right = goalR
  }

  function render(outL: Float32Array, outR: Float32Array, start: number) {
    dryL.fill(0)
    dryR.fill(0)
    clock += step / shared[sweepTime]!
    for (let i = 0; i < 4; i++) {
      share[i] = 1 / Math.sqrt(Math.max(1, notes[i]!.length))
      levels[i] = levels[i]! + (goal.level[i]! - levels[i]!) * smooth
      pans[i] = pans[i]! + (goal.pan[i]! - pans[i]!) * smooth
      cutoffs[i] = cutoffs[i]! + (goal.cutoff[i]! - cutoffs[i]!) * smooth
    }
    let finished = false
    for (const v of voices) {
      sound(v)
      if (v.fade < 0.00012) finished = true
    }
    if (finished) voices = voices.filter(v => v.fade >= 0.00012)
    ensemble += (shared[blend]! - ensemble) * smooth
    width += (shared[spread]! - width) * smooth

    for (let i = 0; i < chunk; i++) {
      const l = dryL[i]!, r = dryR[i]!
      bassL += (l - bassL) * low
      bassR += (r - bassR) * low
      lineL[(write + i) & mask] = l - bassL
      lineR[(write + i) & mask] = r - bassR
      outL[start + i] = l
      outR[start + i] = r
    }
    // A fast ensemble has a shallower swing, so its pitch never sours.
    slow = (slow + shared[speed]! * step) % 1
    shimmer = (shimmer + 5.7 * step) % 1
    const depth = Math.min(2.4, 0.95 / shared[speed]!) * rate / 1000
    const wet = 0.52 * ensemble, dry = 1 - 0.38 * ensemble
    for (let i = 0; i < chunk; i++) {
      outL[start + i] = outL[start + i]! * dry
      outR[start + i] = outR[start + i]! * dry
    }
    for (let h = 0; h < 6; h++) {
      const head = heads[h]!
      const target = head.ms * rate / 1000 + depth * Math.sin(2 * Math.PI * (slow + head.phase)) +
        0.00011 * rate * Math.sin(2 * Math.PI * (shimmer + head.phase * 2))
      const move = (target - head.delay) / chunk
      const line = h % 2 ? lineR : lineL, near = h < 3 ? outL : outR, far = h < 3 ? outR : outL
      let delay = head.delay
      for (let i = 0; i < chunk; i++) {
        delay += move
        const at = write + i - delay + size, j = at | 0, f = at - j
        const p = line[(j - 1) & mask]!, q = line[j & mask]!, r = line[(j + 1) & mask]!, s = line[(j + 2) & mask]!
        const c = (r - p) * 0.5, d = p - 2.5 * q + 2 * r - 0.5 * s, e = (s - p) * 0.5 + 1.5 * (q - r)
        const value = wet * (((e * f + d) * f + c) * f + q)
        near[start + i] = near[start + i]! + value
        far[start + i] = far[start + i]! + 0.22 * value
      }
      head.delay = target
    }
    write = (write + chunk) & mask

    // Keep the bass in the middle and shape only the difference above it.
    for (let i = start; i < start + chunk; i++) {
      const mid = (outL[i]! + outR[i]!) * 0.5
      const side = (outL[i]! - outR[i]!) * 0.5
      sideLow += (side - sideLow) * low
      const wide = (side - sideLow) * width
      let l = mid + wide, r = mid - wide
      dcL += (l - dcL) * dc
      dcR += (r - dcR) * dc
      l = (l - dcL) * 0.56
      r = (r - dcR) * 0.56
      // A rounded ceiling that touches nothing below -3 dB.
      if (l > 0.7 || l < -0.7) l = Math.sign(l) * (0.7 + 0.28 * Math.tanh((Math.abs(l) - 0.7) / 0.28))
      if (r > 0.7 || r < -0.7) r = Math.sign(r) * (0.7 + 0.28 * Math.tanh((Math.abs(r) - 0.7) / 0.28))
      outL[i] = l
      outR[i] = r
    }
  }

  return {
    chunk,
    /** Output length must be a multiple of `chunk`. */
    process(outL: Float32Array, outR: Float32Array) {
      // Let the ensemble empty itself, then rest without any work.
      quiet = voices.length ? 0 : quiet + outL.length / rate
      if (quiet > 1) {
        outL.fill(0)
        outR.fill(0)
        return
      }
      for (let start = 0; start < outL.length; start += chunk) render(outL, outR, start)
    },
    load(wave: number, zones: LoopZone[]) {
      waves[wave] = zones
      arrange(true)
    },
    chord(next: number[][]) {
      notes = next
      arrange(false)
    },
    /** A new wave or part re-voices its tone. Everything else glides. */
    update(next: WfFrame, chord: number[][]) {
      const before = frame
      frame = next
      notes = chord
      store()
      next.tones.forEach((t, i) => {
        const old = before.tones[i]!
        const far = voices.some(v => v.tone === i && v.held && Math.abs(t.tune - v.tune) > 7)
        const pair = i === 0 && next.ring > 0 && (!before.ring || next.tones[1]!.wave !== before.tones[1]!.wave)
        if (t.wave !== old.wave || t.part !== old.part || far || pair) arrange(true, i)
      })
      arrange(true)
    },
    /** Fade every note within a tenth of a second, for a pause. */
    rest() {
      notes = notes.map(() => [])
      for (const v of voices) {
        v.held = false
        v.release = 0.1
      }
    },
    get voices() { return voices.length },
    levels,
  }
}

declare const sampleRate: number, currentTime: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
export type WfMessage =
  | 'close'
  | 'rest'
  | { wave: number; zones: LoopZone[] }
  | { frame: WfFrame; notes: number[][] }
  | { when: number; notes: number[][] }
type Options = { processorOptions: { frame: WfFrame; sourceRate: number } }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(kernel: typeof wfKernel, name: string) {
  class Module extends AudioWorkletProcessor {
    private readonly dsp: ReturnType<typeof kernel>
    private active = true
    private readonly score: { when: number; notes: number[][] }[] = []
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = kernel(sampleRate, processorOptions.sourceRate, processorOptions.frame)
      this.port.onmessage = ({ data }: MessageEvent<WfMessage>) => {
        if (data === 'close') this.active = false
        else if (data === 'rest') {
          this.score.length = 0
          this.dsp.rest()
        } else if ('zones' in data) this.dsp.load(data.wave, data.zones)
        else if ('frame' in data) this.dsp.update(data.frame, data.notes)
        else this.score.push(data)
      }
    }
    process(_: Float32Array[][], output: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      while (this.score[0] && this.score[0].when <= currentTime) this.dsp.chord(this.score.shift()!.notes)
      this.dsp.process(output[0][0], output[0][1])
      return true
    }
  }
  registerProcessor(name, Module)
}
export const wfProcessor = 'cascade-wf2080'
export const wfSource = () => `(${register.toString()})(${wfKernel.toString()}, '${wfProcessor}')`
