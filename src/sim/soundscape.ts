import type { NightGlass } from './night-glass'
import { chordOf, chordPitch, type Mood, moodOf, writtenRoot } from './mood-design'
import { noteOutputs, playableAt } from './note-output'
import type { AudioDesign } from './audio-design'
import type { audioNodes } from './audio-nodes'
import type { InsertState } from './insert-design'
import type { SlideWorld } from './rock-slide'
import type { Settings } from './settings'

export type SoundScene = AudioDesign & Partial<InsertState> &
  Partial<Pick<Settings, 'birds' | 'spacing' | 'flight' | 'flockWidth' | 'macawSize'
    | 'boilAway' | 'freeze' | 'fallDirection' | keyof SlideWorld | 'routes' | 'routeAmounts' | 'chainLanes' | 'sceneDepth' | 'effectChains' | 'scriptureWords'>>

// Mirror the lateral flight and depth lanes in macaw.wgsl's birdVS.
export function macawPosition(s: SoundScene, id: number, time: number) {
  const spacing = s.spacing ?? 1
  const span = 24 + (s.birds ?? 0) * spacing
  const fract = (x: number) => x - Math.floor(x)
  // Eight birds at spacing 1 give a span of 32. At flight 1 each bird wraps every
  // eight seconds. Taking the fractional part with floor keeps the same position
  // for a negative time one lap earlier.
  const x = fract((time * 4 * (s.flight ?? 1) + 9.2 - id * 1.27 * spacing) / span) * span - 11
  const lane = fract(0.618034 * id + 0.18) - 0.5
  const z = 3.74 + lane * 3.34 * Math.min(2.3, s.flockWidth ?? 1) + 0.94 * Math.sin(0.31 * x + 1.57 * id)
  // Near the middle, pan ≈ x/4.8. At x = ±4.8 it reaches ±.762 and then approaches
  // the edges gradually.
  return { x, pan: Math.tanh(x / 4.8), level: 0.54 + z * 0.063 }
}

// The two strongest vocal resonances move in opposite directions as the
// mouth closes again. Interpolate in octaves, keeping the middle vowel open.
export function formants(color: number) {
  const t = color / 50
  const move = (oo: number, ah: number, ee: number) =>
    t < 1 ? oo * (ah / oo) ** t : ah * (ee / ah) ** (t - 1)
  return [move(310, 735, 285), move(850, 1160, 2210), move(2250, 2460, 2970)]
}

// Short, arched whistles. The last two notes are answered across
// the stereo field. Derive the register from the root without going ultrasonic.
const calls = [
  // onset, duration, starting pitch, crest, release
  [
    [0, 0.19, 1, 1.42, 1.25],
    [0.24, 0.09, 1.5, 1.57, 1.4],
    [0.39, 0.25, 1.42, 1.53, 1],
  ],
  [
    [0, 0.081, 1.2, 1.48, 1.02],
    [0.11, 0.074, 1.18, 1.36, 1],
    [0.26, 0.32, 0.75, 1, 1.5],
  ],
  [
    [0, 0.35, 1.5, 1.56, 0.9],
    [0.43, 0.14, 1, 1.14, 1.125],
  ],
] as const

export function callPhrase(root: number, random = Math.random, written = root) {
  const motif = calls[Math.floor(random() * calls.length)] ?? calls[0]
  const pitch = root * 2 ** Math.ceil(Math.log2(940 / written))
  const bank = (random() < 0.5 ? -1 : 1) * (0.43 + random() * 0.47)
  const pace = 0.84 + random() * 0.32
  const gap = 0.81 + random() * 0.32
  return [false, true].flatMap((reply) =>
    motif.slice(reply ? -2 : 0).map(([onset, length, start, peak, end]) => {
      const f = pitch * (reply ? 0.75 : 1) * (0.989 + random() * 0.022)
      return {
        offset: (reply ? gap : 0) + onset * pace,
        length: length * pace * (reply ? 1.08 : 1),
        start: f * start,
        peak: f * peak,
        end: f * end,
        level: (reply ? 0.58 : 1) * (0.73 + random() * 0.27),
        pan: reply ? -bank * 0.87 : bank,
      }
    }),
  )
}

const arc = Float32Array.from({ length: 65 }, (_, i) => Math.sin((Math.PI * i) / 64) ** 2)
const intervals = [1.5, 2.25, 1, 3, 2, 1.5, 1.125, 2, 3.375, 1.5, 2.25] as const
const wood = new Map<number, readonly [number, number]>([
  // Sixteenth, ratio and intensity. A seventeen-step bar slips against the drums.
  [0, [1, 1]],
  [3, [3, 0.38]],
  [7, [1.5, 0.68]],
  [9, [2.25, 0.34]],
  [14, [0.75, 0.82]],
])

export const woodPulse = (step: number) => wood.get(step % 17)

export function createSoundscape(
  nodes: ReturnType<typeof audioNodes>,
  inputs: { Birds: AudioNode; Choir: AudioNode; Drums: AudioNode },
  wind: AudioNode,
  glass?: NightGlass,
) {
  const { ctx, set, filter, gain, oscillator, pan } = nodes
  const choir = gain(0)
  const birds = gain(0)
  const percussion = gain(0)
  const flock = gain(0)
  flock.connect(inputs.Birds)
  choir.connect(inputs.Choir)
  birds.connect(inputs.Birds)
  percussion.connect(inputs.Drums)

  // A raspy double syllable with a moving formant. A flock gets one
  // foreground voice at a time, even if many birds cross on the same frame.
  const perch = pan(0)
  perch.connect(flock)
  let nextMacaw = 0
  let caller = 0
  let lastFlight: number | undefined
  function macaw(size: number) {
    const t = ctx.currentTime + 0.008
    const pitch = (625 + Math.random() * 125) / Math.sqrt(size)
    for (const answer of [false, true]) {
      const start = t + (answer ? 0.32 : 0)
      const length = answer ? 0.16 : 0.27
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      const contour = Float32Array.from({ length: 97 }, (_, i) => {
        const u = i / 96
        const rasp = 0.094 * Math.sin(2 * Math.PI * 66 * u * length) + Math.random() * 0.044
        return pitch * ((answer ? 0.93 : 1) + 0.21 * Math.sin(u * Math.PI) - 0.28 * u + rasp)
      })
      o.frequency.setValueCurveAtTime(contour, start, length)
      const beak = filter('bandpass', 1850)
      beak.Q.value = 1.2
      beak.frequency.setValueAtTime(1930, start)
      beak.frequency.linearRampToValueAtTime(1040, start + length)
      const level = gain(0)
      level.gain.setValueCurveAtTime(arc, start, length)
      o.connect(beak)
        .connect(level)
        .connect(gain(answer ? 0.58 : 1))
        .connect(perch)
      o.start(start)
      o.stop(start + length)
    }
    nextMacaw = t + 1.8 + Math.random() * 1.6
  }
  function flyby(s: SoundScene, time: number) {
    const count = Math.round(s.birds ?? 0)
    if (!count || s.flight === 0 || !s.audioMacaw || !s.audioMacawChance) {
      set(flock.gain, 0)
      lastFlight = undefined
      return
    }
    if (ctx.currentTime >= nextMacaw) {
      for (let id = 0; id < count; id++) {
        const { x } = macawPosition(s, id, time)
        if (x < -5 || x > 5) continue
        // On a forward pass a bird already inside the window has had its chance.
        // Drawing again on each frame would turn probability p into 1−(1−p)^N for
        // N frames near the listener.
        if (lastFlight !== undefined && lastFlight <= time && macawPosition(s, id, lastFlight).x >= -5)
          continue
        if (Math.random() * 100 < s.audioMacawChance) {
          caller = id
          macaw(s.macawSize ?? 1)
          break
        }
      }
    }
    lastFlight = time
    const position = macawPosition(s, caller, time)
    set(perch.pan, position.pan)
    set(flock.gain, caller < count ? s.audioMacaw * 0.0027 * position.level : 0)
  }

  // A common excitation feeds three formants. Some breath passes through
  // the same resonances even between notes. Keep the bass out of the hiss.
  const throat = gain(1)
  wind.connect(filter('highpass', 380)).connect(gain(0.16)).connect(throat)
  throat.connect(gain(0.19)).connect(choir)
  const motion = oscillator(0.033)
  const formantBands = [
    { level: 1.2, sweep: 57 },
    { level: 0.82, sweep: -99 },
    { level: 0.38, sweep: 136 },
  ]
  const mouth = formantBands.map(({ level, sweep }, i) => {
    const f = nodes.slowly(filter('bandpass', 900), 'frequency')
    f.Q.value = 3.4 + i
    motion.connect(gain(sweep)).connect(f.frequency)
    throat.connect(f).connect(gain(level)).connect(choir)
    return f.frequency
  })
  const spectrum = Float32Array.from({ length: 33 }, (_, n) => (n ? 1 / n ** 0.92 : 0))
  const voice = ctx.createPeriodicWave(new Float32Array(spectrum.length), spectrum)
  const root = nodes.track(ctx.createConstantSource())
  root.offset.value = 110
  root.start()
  let entrance = 0
  /** Sounding voices, so that a new mood can bring them along. */
  const singing = new Set<{ ratio: GainNode; interval: number }>()
  const tuned = (s: AudioDesign, interval: number) => chordPitch(s, s.audioRoot * interval) / s.audioRoot
  function sing(s: AudioDesign, time: number, length: number, detune: number) {
    const n = entrance++
    const o = ctx.createOscillator()
    o.setPeriodicWave(voice)
    o.frequency.value = 0
    // Retune already sounding notes during a morph. Only this per-note
    // connection retains the short-lived nodes from a permanent source.
    const interval = intervals[n % intervals.length]!
    const ratio = gain(tuned(s, interval)), singer = { ratio, interval }
    singing.add(singer)
    root.connect(ratio).connect(o.frequency)
    o.onended = () => {
      singing.delete(singer)
      root.disconnect(ratio)
    }
    const side = (n % 2 ? -1 : 1) * (0.32 + Math.random() * 0.5)
    const position = pan(side)
    position.pan.setValueAtTime(side, time)
    position.pan.linearRampToValueAtTime(-side * 0.59, time + length)
    const cents = side * detune
    o.detune.setValueAtTime(cents - 13, time)
    o.detune.linearRampToValueAtTime(cents + 2, time + length * 0.28)
    o.detune.linearRampToValueAtTime(cents - 5, time + length)
    const envelope = gain(0)
    envelope.gain.setValueCurveAtTime(arc, time, length)
    glass?.play('vowel', envelope, time, chordPitch(s, s.audioRoot * interval) / 131.66, 1.2, 0, length)
    o.connect(envelope).connect(position).connect(throat)
    o.start(time)
    o.stop(time + length)
  }

  const bird = noteOutputs(nodes)
  function call(time: number, s: AudioDesign) {
    for (const note of callPhrase(s.audioRoot, Math.random, writtenRoot(s))) {
      const start = playableAt(ctx, time + note.offset)
      const o = ctx.createOscillator()
      const envelope = bird(o, birds, start + note.length, note.pan, note.level)
      const contour = Float32Array.from({ length: 65 }, (_, i) => {
        const u = i / 64
        const bend = (1 - u) ** 2 * note.start + 2 * (1 - u) * u * note.peak + u ** 2 * note.end
        return bend * (1 + 0.016 * u * Math.sin(2 * Math.PI * u * note.length * 36))
      })
      o.frequency.setValueCurveAtTime(contour, start, note.length)
      envelope.setValueCurveAtTime(arc, start, note.length)
      o.start(start)
      o.stop(start + note.length)
    }
  }

  // A brief burst of inharmonic FM gives the attack of a hollow log.
  // Let the modulation die well before the pitched body of the strike.
  const pulseOutput = noteOutputs(nodes)
  function pulse(s: AudioDesign, step: number, time: number) {
    const hit = woodPulse(step)
    if (!hit) return
    const [ratio, velocity] = hit
    const f = chordPitch(s, s.audioRoot * ratio)
    const length = 0.38 + 0.96 / ratio
    const body = ctx.createOscillator()
    const partial = ctx.createOscillator()
    const depth = gain(0)
    partial.frequency.value = f * 2.73
    depth.gain.setValueAtTime(f * 1.7 * velocity, time)
    depth.gain.exponentialRampToValueAtTime(0.01, time + 0.17)
    partial.connect(depth).connect(body.frequency)
    body.frequency.setValueAtTime(f * 1.095, time)
    body.frequency.exponentialRampToValueAtTime(f, time + 0.052)
    const envelope = pulseOutput(body, percussion, time + length, Math.sin(step * 1.73) * 0.52)
    envelope.setValueAtTime(0, time)
    envelope.linearRampToValueAtTime(velocity, time + 0.005)
    envelope.exponentialRampToValueAtTime(0.0001, time + length)
    partial.start(time)
    body.start(time)
    partial.stop(time + 0.18)
    body.stop(time + length)
  }

  let vowel = -1
  let mood: Mood | undefined
  let chord = 0
  function update(s: SoundScene, sceneTime = 0) {
    flyby(s, sceneTime)
    set(choir.gain, s.audioChoir * 0.0041, 0.12)
    set(birds.gain, s.audioCalls * 0.0015)
    set(percussion.gain, s.audioPulse * 0.0037)
    set(root.offset, s.audioRoot, 0.12)
    if (mood !== moodOf(s) || chord !== chordOf(s)) {
      chord = chordOf(s)
      mood = moodOf(s)
      for (const { ratio, interval } of singing) set(ratio.gain, tuned(s, interval), 0.12)
    }
    set(motion.frequency, 1.4 / s.audioDrift)
    if (vowel !== s.audioVowel) {
      vowel = s.audioVowel
      formants(vowel).forEach((frequency, i) => {
        set(mouth[i]!, frequency, 0.11)
      })
    }
  }

  let nextVoice = 0
  let nextCall = 0
  function schedule(s: AudioDesign, now: number, horizon: number) {
    if (s.audioChoir && nextVoice < horizon) {
      const start = Math.max(now, nextVoice)
      const length = Math.max(4, Math.min(18, s.audioDrift * 0.32))
      sing(s, start, length, s.audioDetune)
      nextVoice = start + length * (0.28 + 0.08 * Math.random())
    }
    if (s.audioCalls && nextCall < horizon) {
      const start = Math.max(now, nextCall)
      call(start, s)
      nextCall = start + s.audioCallGap * (0.81 + 0.38 * Math.random())
    }
  }
  return { update, schedule, pulse }
}

export function createTrails(nodes: ReturnType<typeof audioNodes>, tone: AudioNode, send: AudioNode) {
  const { ctx, gain, filter, oscillator, set } = nodes
  // Two unequal, slowly wandering paths cross on each repeat. Both loops
  // lose energy on every pass regardless of the send or the dotted echo.
  const trails = gain(0)
  const split = ctx.createChannelSplitter(2)
  const merge = ctx.createChannelMerger(2)
  const input = gain(0)
  tone.connect(input).connect(filter('highpass', 150)).connect(split)
  merge.connect(trails).connect(send)
  const paths = [0.73, 1.19].map((seconds, i) => {
    const delay = ctx.createDelay(1.5)
    delay.delayTime.value = seconds
    oscillator(i ? 0.109 : 0.071)
      .connect(gain(0.004))
      .connect(delay.delayTime)
    split.connect(delay, i)
    const returnPath = delay.connect(filter('lowpass', i ? 2880 : 3490))
    returnPath.connect(merge, 0, 1 - i)
    return { delay, returnPath }
  })
  paths.forEach(({ returnPath }, i) => {
    returnPath.connect(gain(0.56)).connect(paths[1 - i]!.delay)
  })

  return (s: AudioDesign) => {
    const amount = s.audioOrbitOff >= .5 ? 0 : s.audioOrbit
    set(input.gain, amount ? 1 : 0)
    set(trails.gain, amount * 0.0064, 0.12)
  }
}
