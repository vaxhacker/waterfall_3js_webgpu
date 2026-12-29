import { writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { waveNames, type LoopZone } from '@waterfallsim/studio/scene/wf2080-waves'
import { wfFold } from '@waterfallsim/studio/scene/wf2080-score'
import { wfLayerKeys, type WfSound, type Wf2080Settings } from '@waterfallsim/studio/scene/wf2080-design'

const octaves = 8.4
export const waveOf = (layer: { wave: (typeof waveNames)[number] }) => waveNames.indexOf(layer.wave)
/** Filter opening of a layer in octaves above 60 Hz. */
export const wfCutoff = (cutoff: number, s: Wf2080Settings) => (cutoff + s.audioWf2080Bright) / 127 * octaves
export const wfDamping = (resonance: number) => 1.5 * (1 - resonance / 127) ** 1.6 + 0.11
export const wfLevel = (level: number, share: number) => (level / 127 * share / 100) ** 2

/** Resolve the panel off the rendering thread and send one snapshot. */
export function wfFrame(sound: WfSound, s: Wf2080Settings) {
  const drift = s.audioWf2080Drift / 100
  return {
    tones: sound.layers.map((t, i) => ({
      wave: waveOf(t),
      level: wfLevel(t.level, s[wfLayerKeys[i as 0 | 1 | 2 | 3]]),
      tune: 12 * t.octave + t.detune * drift,
      pan: t.pan / 64,
      cutoff: wfCutoff(t.cutoff, s),
      damping: wfDamping(t.resonance),
      attack: t.attack * s.audioWf2080Attack,
      release: t.release * s.audioWf2080Release,
      drift: t.drift / 127 * drift,
    })),
    root: s.audioRoot,
    fold: wfFold(writtenRoot(s)),
    // The first notes don't wait for the written swell.
    entry: 0.7 * Math.max(1, s.audioWf2080Attack),
    bloom: sound.bloom / 127 * 3.4 * s.audioWf2080Bloom / 100,
    sweep: sound.sweep / 127 * 1.9 * s.audioWf2080Sweep / 100,
    sweepTime: sound.sweepTime / s.audioWf2080Speed,
    ring: sound.ring / 127,
    ensemble: Math.min(1, sound.ensemble / 127 * s.audioWf2080Ensemble / 100),
    rate: sound.rate,
    width: sound.width / 100 * s.audioWf2080Width / 100,
  }
}
export type WfFrame = ReturnType<typeof wfFrame>

/** One sound: four layers, each with its own looped wave, filter, envelope and slow
 * modulation for every note. One ensemble follows the sum. Nothing here
 * allocates while it plays, except when a chord starts new notes.
 *
 * Self-contained: this function is serialized into the audio thread. */
export function wfKernel(rate: number, sourceRate: number, initial: WfFrame, waves: (LoopZone[] | undefined)[] = []) {
  const chunk = 64
  const step = chunk / rate
  const limit = 48
  // 64 dB below its own start, under a full chord and its reverb.
  const gone = 0.0006
  let frame = initial
  /** Semitones above the folded root, for each layer. */
  let notes: number[][] = frame.tones.map(() => [])
  let root = initial.root, fold = initial.fold
  /** Seconds since a new key or register started its own notes. */
  let settled = 0
  let seed = 2081
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function reader(wave: LoopZone[], pitch: number) {
    // wf2080-waves.ts builds one zone per octave starting near 32.7 Hz. Round in log
    // space to pick the closest zone. The fractional step in sound() covers the
    // remaining pitch difference.
    const zone = wave[Math.max(0, Math.min(wave.length - 1, Math.round(Math.log2(pitch / 32.703))))]!
    const length = zone.data.length - 4
    return { data: zone.data, pitch: zone.pitch, length, at: random() * length }
  }
  /** A note follows Root, as a tape does, so it is known by its step from it.
   * One that a new key has left behind keeps its pitch. */
  function follow(v: { step: number; pitch: number; key: number; behind: boolean }) {
    if (v.behind) return
    v.pitch = root * 2 ** (v.step / 12)
    v.key = 0.3 * Math.log2(v.pitch / 130)
  }
  function voice(tone: number, step: number, wave: LoopZone[], partner: LoopZone[] | undefined, order: number, attack: number) {
    const t = frame.tones[tone]!, pitch = root * 2 ** (step / 12)
    return {
      tone, step, pitch, attack, tune: t.tune, order,
      main: reader(wave, pitch * 2 ** (t.tune / 12)),
      side: partner && reader(partner, pitch * 2 ** (frame.tones[1]!.tune / 12)),
      held: true, behind: false, release: 0, rise: 0, open: 0, fade: 1,
      left: 0, right: 0, ringing: frame.ring,
      a1: -1, a2: 0, a3: 0, b1: 0, b2: 0, b3: 0, u: 0, v: 0, x: 0, y: 0,
      p0: random(), p1: random(), p2: random(),
      r0: 0.05 + 0.1 * random(), r1: 0.17 + 0.2 * random(), r2: 0.07 + 0.09 * random(),
      key: 0.3 * Math.log2(pitch / 130), place: NaN, toLeft: 0, toRight: 0,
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
  const shared = new Float64Array(9)
  const [bloom, sweeping, sweepTime, ringing, blend, speed, spread, home, register] = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const
  function store() {
    frame.tones.forEach((t, i) => {
      for (const key of Object.keys(goal) as (keyof typeof goal)[]) goal[key][i] = t[key]
    })
    shared.set([frame.bloom, frame.sweep, frame.sweepTime, frame.ring, frame.ensemble, frame.rate, frame.width, frame.root, frame.fold])
  }
  store()
  const share = new Float64Array(4), sweeps = new Float64Array(4)

  /** Compare what sounds with what should sound. A note shared by both
   * chords keeps ringing. `quick` shortens the fades after a panel edit. */
  function arrange(quick: boolean) {
    for (let tone = 0; tone < 4; tone++) {
      const t = frame.tones[tone]!, wanted = t.level > 0 ? notes[tone]!.map(step => step - 12 * fold) : []
      const wave = waves[t.wave], partner = tone ? undefined : waves[frame.tones[1]!.wave]
      for (const v of voices) {
        if (v.tone !== tone || !v.held || wanted.includes(v.step)) continue
        v.held = false
        v.release = quick ? Math.min(0.7, t.release) : 0
      }
      // Drone may hold this note for good, so it starts with its ring or waits.
      if (!wave || (!tone && frame.ring > 0 && !partner)) continue
      wanted.forEach((step, order) => {
        if (voices.some(v => v.tone === tone && v.held && v.step === step)) return
        voices.push(voice(tone, step, wave, partner, order, quick ? Math.min(frame.entry, t.attack) : 0))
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
    // A root thrown from register to register outruns that. No chord does.
    const over = voices.length - limit - 16
    if (over > 0) for (const v of voices.filter(v => !v.held).sort((a, b) => a.fade - b.fade).slice(0, over)) v.release = 0.005
  }

  /** Go to a new key at once. What sounds falls away at its old pitch. */
  function rekey() {
    for (const v of voices) {
      v.behind = true
      if (v.held) v.release = Math.min(0.7, goal.release[v.tone]!)
      v.held = false
    }
    root = frame.root
    fold = frame.fold
    settled = 0
  }

  // Six reading heads in one stereo line. Their cycles are spread evenly
  // round the circle, so the sum never leans to one side or one pitch.
  // The last head reaches back 22 ms, which is more than 4096 samples on a
  // device at 192 kHz.
  const size = Math.max(4096, 2 ** Math.ceil(Math.log2(rate * 0.024))), mask = size - 1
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
  const dryL = new Float64Array(chunk), dryR = new Float64Array(chunk)
  const top = Math.log2(rate * 0.42)

  function sound(v: ReturnType<typeof voice>) {
    const n = v.tone, attack = v.attack || goal.attack[n]!, drift = goal.drift[n]!, damping = goal.damping[n]!
    v.rise = Math.min(1, v.rise + step / attack)
    v.open = Math.min(1, v.open + step / (0.8 + 2.6 * attack))
    if (!v.held) v.fade *= Math.exp(-6.9 * step / (v.release || goal.release[n]!))
    const { p0, p1, p2 } = v
    v.p0 = (p0 + v.r0 * step) % 1
    v.p1 = (p1 + v.r1 * step) % 1
    v.p2 = (p2 + v.r2 * step) % 1
    const turn = 2 * Math.PI
    v.tune += (goal.tune[n]! - v.tune) * smooth
    const wander = drift * 0.13 * (0.62 * Math.sin(turn * p0) + 0.38 * Math.sin(turn * p1))
    const pitch = v.pitch * 2 ** ((v.tune + wander) / 12)
    const amplitude = levels[v.tone]! * v.rise * (2 - v.rise) * v.fade * (1 + 0.28 * drift * Math.sin(turn * p2)) * share[n]!
    const pan = Math.max(-1, Math.min(1, pans[v.tone]! + (v.order % 2 ? 0.22 : -0.22) * (v.order + 1) / 3))
    if (pan !== v.place) {
      v.place = pan
      v.toLeft = Math.cos((pan + 1) * Math.PI / 4)
      v.toRight = Math.sin((pan + 1) * Math.PI / 4)
    }
    const goalL = amplitude * v.toLeft, goalR = amplitude * v.toRight

    // Two state-variable sections. Coefficients move in a straight line
    // across the chunk, so a sweep has no steps in it.
    // All offsets here are in octaves and 2^5.9 is about 60 Hz. Combine key tracking,
    // sweep and envelope before converting to Hz. The upper bound keeps the tangent
    // away from its pole at half the device rate.
    const open = 5.9 + cutoffs[n]! + sweeps[n]! - shared[bloom]! * (1 - v.open * (2 - v.open)) + v.key
    const g = Math.tan(Math.PI * 2 ** Math.max(4.8, Math.min(top, open)) / rate)
    // With fixed coefficients, each lowpass has response 1/(1−x² + i·d·x), where x
    // = tan(πf/rate)/g and d is its damping. At cutoff x = 1, so the pair gives
    // (−i/1.25)(−i/damping). At resonance 127 a 2 kHz tone right at cutoff came
    // through inverted at 7.27 times its input before trim.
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
    // Each output frame consumes pitch/main.pitch times the usual source step. At
    // native pitch a 32 kHz loop advances ⅔ of a sample per 48 kHz frame, exactly
    // 32000 samples per second.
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
      // This cubic goes from q to r with slopes (r−p)/2 and (s−q)/2. At f=.5 its
      // weights are (−1,9,9,−1)/16. A straight ramp stays straight, but (0,1,1,0)
      // reaches 1.125. The guard samples supply both slopes across the loop seam.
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
      // The trapezoidal integrator puts n1 midway between the old and new states.
      // Solving n1 = (old + new)/2 gives the update below. n2 feeds the second
      // lowpass, whose output is n4.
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
      sweeps[i] = shared[sweeping]! * Math.sin(2 * Math.PI * (clock * (1 - 0.137 * i) + i * 0.29))
      // Once the chord is let go, what still sounds keeps its share.
      if (notes[i]!.length) share[i] = 1 / Math.sqrt(notes[i]!.length)
      levels[i] = levels[i]! + (goal.level[i]! - levels[i]!) * smooth
      pans[i] = pans[i]! + (goal.pan[i]! - pans[i]!) * smooth
      cutoffs[i] = cutoffs[i]! + (goal.cutoff[i]! - cutoffs[i]!) * smooth
    }
    const goalRoot = shared[home]!
    if (root !== goalRoot) {
      root = Math.abs(goalRoot - root) < 0.001 ? goalRoot : root + (goalRoot - root) * smooth
      for (const v of voices) follow(v)
    }
    // Root may cross into another register and back, so that waits its turn.
    settled += step
    if (fold !== shared[register]! && settled > 0.25) {
      fold = shared[register]!
      settled = 0
      arrange(true)
    }
    let finished = false
    for (const v of voices) {
      sound(v)
      if (v.fade < gone) finished = true
    }
    if (finished) voices = voices.filter(v => v.fade >= gone)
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
      if (!voices.length && quiet === Infinity) {
        outL.fill(0)
        outR.fill(0)
        return
      }
      for (let start = 0; start < outL.length; start += chunk) render(outL, outR, start)
      quiet = voices.length ? 0 : quiet + outL.length / rate
      // Once the ensemble has emptied itself, rest without any work.
      if (quiet > 0.1 && outL.every(v => Math.abs(v) < 1e-5) && outR.every(v => Math.abs(v) < 1e-5)) quiet = Infinity
    },
    /** Start the layers whose loops have arrived since. */
    enter() {
      arrange(true)
    },
    chord(next: number[][]) {
      notes = next
      arrange(false)
    },
    /** Every dial glides, and so does Root. Without a new chord, the notes
     * that sound go on. Only a leap of Root is a new key, unless the last one
     * has hardly been heard: a hand on the dial can leap many times. */
    update(next: WfFrame, chord = notes) {
      const leap = settled > 0.25 && Math.abs(Math.log2(next.root / frame.root)) > 0.1
      frame = next
      notes = chord
      store()
      if (leap || !voices.length) rekey()
      arrange(true)
    },
    /** Let every note go, for a pause or for the next sound. */
    rest(seconds: number) {
      notes = notes.map(() => [])
      for (const v of voices) {
        v.held = false
        v.release = seconds
      }
    },
    get idle() { return !voices.length && quiet === Infinity },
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
  | { sound: number; frame: WfFrame; notes: number[][] }
  | { frame: WfFrame }
  | { when: number; notes: number[][] }
type Options = { processorOptions: { sourceRate: number } }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(kernel: typeof wfKernel, name: string) {
  /** Every deck of this context plays the same loops, whichever asked. */
  const waves: LoopZone[][] = []
  let arrivals = 0
  class Module extends AudioWorkletProcessor {
    private entered = arrivals
    /** The sound that plays, after the one before it. A deck loses `fall` of
     * its gain with every sample. */
    private decks: { kernel: ReturnType<typeof kernel>; gain: number; fall: number }[] = []
    private sound = -1
    /** The latest choice of another sound, and when it may start. Dials that
     * flip the sound faster than this are heard at this pace. */
    private next: { sound: number; frame: WfFrame; notes: number[][] } | undefined
    private free = 0
    private hurried = false
    private active = true
    private readonly score: { when: number; notes: number[][] }[] = []
    private readonly left = new Float32Array(128)
    private readonly right = new Float32Array(128)
    private readonly change: (to: { sound: number; frame: WfFrame; notes: number[][] }) => void
    constructor({ processorOptions: { sourceRate } }: Options) {
      super()
      this.port.onmessage = ({ data }: MessageEvent<WfMessage>) => {
        const deck = this.decks.at(-1)?.kernel
        if (data === 'close') this.active = false
        else if (data === 'rest') {
          this.score.length = 0
          this.next = undefined
          this.free = 0
          for (const each of this.decks) each.kernel.rest(0.1)
        } else if ('zones' in data) {
          waves[data.wave] = data.zones
          arrivals++
        } else if ('sound' in data) {
          this.next = undefined
          this.score.length = 0
          if (data.sound === this.sound) return deck?.update(data.frame, data.notes)
          this.next = data
          this.hurried = currentTime < this.free
        } else if ('frame' in data) {
          // A dial leaves the chords in the queue alone.
          if (this.next) this.next.frame = data.frame
          else deck?.update(data.frame)
        } else this.score.push(data)
      }
      this.change = ({ sound, frame, notes }) => {
        // The old sound falls away while the new one rises, quickly if the
        // changes come in a stream. Only two ever play, so the one before
        // those leaves within 10 ms.
        const old = this.decks.at(-1)
        for (const each of this.decks) if (each !== old) each.fall = Math.max(each.fall, 1 / (0.01 * sampleRate))
        old?.kernel.rest(2.4)
        if (old && this.hurried) old.fall = 1 / (0.06 * sampleRate)
        const next = kernel(sampleRate, sourceRate, frame, waves)
        next.update(frame, notes)
        this.decks.push({ kernel: next, gain: 1, fall: 0 })
        this.sound = sound
        this.free = currentTime + (this.hurried ? 0.4 : 0.25)
        this.next = undefined
      }
    }
    process(_: Float32Array[][], [[outL, outR]]: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      if (this.entered !== arrivals) {
        this.entered = arrivals
        this.decks.at(-1)?.kernel.enter()
      }
      if (this.next && currentTime >= this.free) this.change(this.next)
      while (!this.next && this.score[0] && this.score[0].when <= currentTime) this.decks.at(-1)?.kernel.chord(this.score.shift()!.notes)
      if (this.decks.length > 1) {
        this.decks = this.decks.filter((deck, i) => i === this.decks.length - 1 || (deck.gain > 0 && !deck.kernel.idle))
      }
      const { left, right } = this
      outL.fill(0)
      outR.fill(0)
      for (const deck of this.decks) {
        deck.kernel.process(left, right)
        for (let k = 0; k < outL.length; k++) {
          const gain = deck.gain * deck.gain * (3 - 2 * deck.gain)
          outL[k] = outL[k]! + gain * left[k]!
          outR[k] = outR[k]! + gain * right[k]!
          deck.gain = Math.max(0, deck.gain - deck.fall)
        }
      }
      return true
    }
  }
  registerProcessor(name, Module)
}
export const wfProcessor = 'cascade-wf2080'
export const wfSource = () => `(${register.toString()})(${wfKernel.toString()}, '${wfProcessor}')`
