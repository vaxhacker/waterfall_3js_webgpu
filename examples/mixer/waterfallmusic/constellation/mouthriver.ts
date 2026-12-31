import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

// One row per note, starting at 36. Each voice has three resonances (Hz),
// a breath mix and a duration (ms). Zero duration means a looping vowel.
type Shape = readonly [name: string, first: number, second: number, third: number, air: number, ms: number]
export const phonemes: readonly Shape[] = [
  ['eee', 290, 2370, 3050, 0, 0],
  ['ihh', 405, 2020, 2770, 0, 0],
  ['ehh', 555, 1870, 2580, 0, 0],
  ['aaa', 720, 1670, 2490, 0, 0],
  ['ahh', 840, 1210, 2610, 0, 0],
  ['ohh', 530, 930, 2520, 0, 0],
  ['uhh', 640, 1330, 2450, 0, 0],
  ['uuu', 420, 1120, 2330, 0, 0],
  ['ooo', 305, 815, 2200, 0, 0],
  ['aww', 660, 990, 2710, 0, 0],
  ['rrr', 425, 1320, 1640, 0.08, 166],
  ['lll', 365, 990, 2790, 0.03, 153],
  ['mmm', 240, 1010, 1830, 0.01, 201],
  ['nnn', 310, 1610, 2340, 0.02, 177],
  ['nng', 325, 2020, 2420, 0.05, 187],
  ['ngg', 300, 1410, 2090, 0.08, 155],
  ['fff', 1520, 3820, 6550, 1, 139],
  ['sss', 4840, 6470, 8530, 1, 181],
  ['thh', 1350, 2680, 4530, 1, 124],
  ['shh', 2350, 3190, 5110, 1, 196],
  ['xxx', 1250, 1780, 3700, 0.92, 143],
  ['hee', 300, 2470, 3010, 0.94, 174],
  ['hoo', 340, 850, 2240, 0.95, 180],
  ['hah', 840, 1350, 2510, 0.96, 162],
  ['bbb', 330, 1180, 1740, 0.12, 106],
  ['ddd', 510, 1830, 4040, 0.19, 94],
  ['jjj', 520, 2290, 3190, 0.57, 137],
  ['ggg', 430, 1480, 2270, 0.24, 115],
  ['vvv', 305, 2020, 4100, 0.45, 148],
  ['zzz', 390, 4740, 6270, 0.57, 184],
  ['thz', 435, 1630, 3460, 0.46, 150],
  ['zhh', 460, 2110, 2990, 0.66, 192],
]

export const rest = 34
export const hold = 35
export const cells = Array.from({ length: 8 }, (_, i) => 'cell' + i)
export const shape = (note: number) => phonemes[note - 36]
export const subdivision = (p: Patch) => 2 ** p.span!
export const position = (p: Patch, tick: number) => Math.floor(tick / subdivision(p)) % cells.length
export const readCell = (p: Patch, i: number) => p[cells[i]!]!

/** Count a run of ties across the seam, without retriggering a consonant. */
export function phrase(p: Patch, step: number) {
  const index = position(p, step)
  const note = readCell(p, index)
  if (step % subdivision(p) || !shape(note)) return
  let count = 1
  while (count < cells.length && readCell(p, (index + count) % cells.length) === hold) count++
  return { note, ticks: count * subdivision(p) }
}

// End minus start of the original one-shots, in ms, notes 46–67.
// Interpolate each duration separately: the ratio varies from 1.6 to 4.8.
const fullLength = [
  670.9, 658.7, 715.1, 594.1, 292.1, 291.5, 328.4, 393.5, 478.8, 453.2, 451.4, 829, 724.6, 663.3, 256.2,
  268.3, 381.8, 243.4, 645.7, 701.1, 631.5, 469.9,
]
const rate = 24000

function resonator(hz: number, width: number, neutral: number) {
  const angle = (2 * Math.PI * hz) / rate
  const radius = Math.exp((-Math.PI * width) / rate)
  const feedback = 2 * radius * Math.cos(angle)
  const drive = (1 - radius) * Math.sin(angle)
  let a = 0
  let b = 0
  const shift = (2 * Math.PI * (neutral - hz)) / rate
  return (sample: number, onset: number) => {
    // Start nearer a neutral mouth shape, keeping the resonator state
    // as each formant moves. Leave the steady loop's coefficients alone.
    const w = angle + shift * onset
    const gain = onset ? (1 - radius) * Math.sin(w) : drive
    const pole = onset ? 2 * radius * Math.cos(w) : feedback
    const y = gain * sample + pole * a - radius * radius * b
    b = a
    a = y
    return y
  }
}

/** Synthesize the excitation and mouth cavity together. A loop contains an
 * integral number of glottal cycles, with one warm-up pass before its seam. */
export function articulate(note: number, root: number, p: Patch = {}) {
  const [, first, second, third, air, short] = shape(note)!
  const loop = short === 0
  const ms = loop ? 0 : short + ((fullLength[note - 46]! - short) * (p.length ?? 0)) / 100
  // A lead-in at both ends lets forward and reverse voices start with a
  // slide. Allow 50 ms for the poles to settle before entering the loop.
  const slide = loop ? Math.round((rate * (p.slide ?? 0)) / 1000) : 0
  const lead = slide ? slide + 0.05 * rate : 0
  const pitch = Math.max(20, Math.min(1200, root))
  const cycles = Math.round(pitch / 5)
  const length = Math.round(rate * (loop ? cycles / pitch : ms / 1000))
  const data = new Float32Array(length + 2 * lead)
  const throat = resonator(first, 86 + air * 320, 500)
  const tongue = resonator(second, 106 + air * 420, 1500)
  const lips = resonator(third, 150 + air * 680, 2500)
  const stop = note >= 60 && note <= 63
  const aspirate = note >= 57 && note <= 59
  let seed = 31 * note
  let peak = 0
  for (let i = loop ? -length - lead : 0; i < length + lead; i++) {
    const t = i / length
    const j = i + lead
    const distance = Math.min(j, data.length - 1 - j)
    const onset = slide ? Math.max(0, 1 - Math.max(0, distance) / slide) : 0
    const phase = loop
      ? cycles * t + 0.046 * Math.sin(t * Math.PI * 2)
      : ((pitch * i) / rate) * (1 - t * 0.04)
    const buzz = 2 * (phase - Math.floor(phase)) - 1
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const breath = seed / 2147483648 - 1
    const hiss = stop ? air + (1 - air) * Math.exp(-t * 14) : aspirate ? air * (1 - t) : air
    const input = buzz * (1 - hiss) + breath * hiss
    const filtered = throat(input, onset) + 1.35 * tongue(input, onset) + 0.83 * lips(input, onset)
    if (j < 0) continue
    const edge = Math.min(1, t * (stop ? 50 : 9), (1 - t) * 5)
    const contour = loop
      ? 0.93 + 0.07 * Math.cos(2 * Math.PI * t)
      : edge * (stop ? Math.exp(-3.2 * t) : 1 - 0.32 * t)
    data[j] = filtered * contour
    peak = Math.max(peak, Math.abs(data[j]!))
  }
  const gain = 0.88 / Math.max(peak, 1e-6)
  for (let i = 0; i < data.length; i++) data[i] = data[i]! * gain
  return { data, loop, rate, intro: lead / rate }
}

export function envelope(p: Patch, gate: number) {
  // A note released during the attack starts falling from its current level.
  const attack = Math.max(0.002, p.attack! / 1000)
  const release = Math.max(0.002, p.release! / 1000)
  return { rise: Math.min(gate, attack), level: Math.min(1, gate / attack), end: gate + release }
}

export function filterSettings(p: Patch, sampleRate: number) {
  return {
    hz: Math.min(sampleRate * 0.48, p.wheel! * 100),
    q: -3 + 20 * p.resonance! ** 2,
  }
}

function makeBuffers(ctx: BaseAudioContext, note: number, root: number, p: Patch) {
  const { loop, data, intro } = articulate(note, root, p)
  const forward = ctx.createBuffer(1, data.length, rate)
  const reverse = ctx.createBuffer(1, data.length, rate)
  forward.getChannelData(0).set(data)
  reverse.getChannelData(0).set(data.reverse())
  return { root, loop, forward, reverse, intro, length: p.length, slide: p.slide }
}

type Buffers = ReturnType<typeof makeBuffers>

// Use positive Web Audio rates in both directions. The cursor measures
// seconds in the original material, independent of wall clock and direction.
export function advance(
  cursor: number,
  speed: number,
  elapsed: number,
  duration: number,
  loop: boolean,
  intro = 0,
) {
  const next = cursor + elapsed * speed
  if (intro) {
    if (!speed || (speed > 0 ? next < duration - intro : next >= intro)) return next
    const span = duration - 2 * intro
    return intro + ((((next - intro) % span) + span) % span)
  }
  return loop ? ((next % duration) + duration) % duration : Math.max(0, Math.min(duration, next))
}

function sing(
  ctx: BaseAudioContext,
  output: AudioNode,
  p: Patch,
  start: number,
  gate: number,
  bank: Buffers,
) {
  const extended = !bank.loop && !!p.length
  const amp = ctx.createGain()
  const trim = ctx.createGain()
  amp.connect(trim).connect(output)
  const length = bank.forward.duration
  const last = length - 1 / rate
  let cursor = p.bend! < 0 ? last : 0
  let changed = start
  let speed = p.bend!
  let backwards = speed < 0

  // Track remaining source seconds, including a pause at zero. Only the
  // extended consonants can outlive their gate when a bend slows them down.
  function schedule(time: number) {
    const left = backwards ? cursor + 1 / rate : length - cursor
    const hold = extended ? Math.max(gate, time - start + left / Math.abs(speed)) : gate
    const { rise, end, level } = envelope(p, hold)
    if (time === start) amp.gain.setValueAtTime(0, start)
    if (time <= start + rise) amp.gain.linearRampToValueAtTime(0.115 * level, start + rise)
    if (Number.isFinite(hold)) {
      amp.gain.setValueAtTime(0.115 * level, start + hold)
      amp.gain.linearRampToValueAtTime(0, start + end)
    }
    return start + end
  }
  let end = schedule(start)

  function read(time: number) {
    const source = ctx.createBufferSource()
    const splice = ctx.createGain()
    source.buffer = backwards ? bank.reverse : bank.forward
    source.loop = bank.loop
    if (bank.intro) {
      source.loopStart = bank.intro
      source.loopEnd = length - bank.intro
    }
    source.playbackRate.value = Math.abs(speed)
    source.connect(splice).connect(amp)
    splice.gain.setValueAtTime(0, time)
    splice.gain.linearRampToValueAtTime(1, time + 0.003)
    source.onended = () => {
      source.disconnect()
      splice.disconnect()
    }
    source.start(time, backwards ? Math.max(0, last - cursor) : cursor)
    if (Number.isFinite(end)) source.stop(end)
    return { source, splice }
  }

  let head = read(start)
  return {
    get end() {
      return end
    },
    bend(next: number, now: number) {
      const time = Math.max(now, start)
      if (next === speed || time >= end) return
      const elapsed = time - changed
      cursor = advance(cursor, speed, elapsed, length, bank.loop, bank.intro)
      if (!bank.loop && elapsed > 0 && ((speed > 0 && cursor >= length) || (speed < 0 && cursor <= 0))) return
      const turn = !!next && backwards !== next < 0
      speed = next
      changed = time
      if (turn) {
        backwards = !backwards
        if (time === start) cursor = backwards ? last : 0
        // A turn during the slide would seek past the other buffer's
        // loop end. Keep the phase by wrapping in the new direction.
        else if (bank.intro) cursor = advance(cursor, speed, 0, length, bank.loop, bank.intro)
      }
      if (extended) {
        amp.gain.cancelScheduledValues(time)
        end = schedule(time)
      }
      // A scheduled stop cannot be withdrawn. Park a fresh zero-rate
      // source on pause so a later resume can finish the syllable.
      if (turn || (extended && !speed)) {
        head.splice.gain.cancelScheduledValues(time)
        head.splice.gain.setValueAtTime(1, time)
        head.splice.gain.linearRampToValueAtTime(0, time + 0.003)
        head.source.stop(time + 0.003)
        head = read(time)
      } else {
        head.source.playbackRate.setValueAtTime(Math.abs(speed), time)
        if (extended) head.source.stop(end)
      }
    },
    retire(time: number) {
      trim.gain.setValueAtTime(1, time)
      trim.gain.linearRampToValueAtTime(0, time + 0.005)
      head.source.stop(time + 0.005)
    },
    close() {
      trim.disconnect()
      head.source.stop()
    },
  }
}

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const bank = new Map<number, Buffers>()
  const low = ctx.createBiquadFilter()
  const dc = ctx.createBiquadFilter()
  const pad = ctx.createGain()
  low.type = 'lowpass'
  // Remove DC when the pitch wheel parks the read head at zero speed.
  dc.type = 'highpass'
  dc.frequency.value = 24
  dc.Q.value = -3
  dc.connect(low).connect(pad).connect(output)
  let voices: ReturnType<typeof sing>[] = []
  let previous: Patch | undefined
  let closed = false

  function play(p: Patch, note: number, root: number, time: number, gate: number) {
    if (!shape(note)) return
    let buffers = bank.get(note)
    if (buffers?.root !== root || buffers.length !== p.length || buffers.slide !== p.slide) {
      buffers = makeBuffers(ctx, note, root, p)
      bank.set(note, buffers)
    }
    const start = Math.max(time, ctx.currentTime)
    voices = voices.filter(v => v.end > ctx.currentTime)
    if (voices.length >= 8) {
      const oldest = voices.shift()!
      if (oldest.end > start) oldest.retire(start)
    }
    voices.push(sing(ctx, dc, p, start, gate, buffers))
  }

  function update(p: Patch, root: number) {
    if (closed) return
    const now = ctx.currentTime
    if (!previous || p.wheel !== previous.wheel || p.resonance !== previous.resonance) {
      const { hz, q } = filterSettings(p, ctx.sampleRate)
      const gain = hz === 0 ? 0 : 10 ** (-Math.max(0, q) / 20)
      for (const [param, value] of [
        [low.frequency, hz],
        [low.Q, q],
        [pad.gain, gain],
      ] as const) {
        if (previous) param.setTargetAtTime(value, now, 0.009)
        else param.value = value
      }
    }
    if (previous && p.bend !== previous.bend) for (const v of voices) v.bend(p.bend!, now)
    // Only a press raises the counter and leaves the panel alone. A program,
    // an undo or another scene restores its saved counter silently.
    const before = previous
    if (
      before &&
      p.tap! > before.tap! &&
      device.dials.every(d => !d.hidden || d.key === 'tap' || p[d.key] === before[d.key])
    ) {
      play(p, readCell(p, p.cursor!), root, now, 0.5)
    }
    previous = { ...p }
  }

  return {
    update,
    pulse(p, { step, root, seconds, time }) {
      if (closed) return
      if (!previous) update(p, root)
      const event = phrase(p, step)
      if (event) play(p, event.note, root, time, event.ticks * seconds)
    },
    close() {
      if (closed) return
      closed = true
      for (const voice of voices) voice.close()
      voices.length = 0
      bank.clear()
      dc.disconnect()
      low.disconnect()
      pad.disconnect()
    },
  }
}

function sequence(notes: number[]): Patch {
  return Object.fromEntries(cells.map((key, i) => [key, notes[i]!]))
}

const initial: Patch = {
  ...sequence([40, hold, 55, 36, 60, 44, hold, 49]),
  cursor: 0,
  tap: 0,
  bend: 1,
  wheel: 94,
  resonance: 0.28,
  attack: 8,
  release: 68,
  length: 100,
  slide: 100,
  span: 1,
}
function hidden(key: string, label: string, min: number, max: number): Dial {
  return { key, label, value: initial[key]!, min, max, step: 1, hidden: true }
}

export const device: Module = {
  tone: ['resonance', 'attack', 'release', 'length', 'slide'],
  id: 'mouthriver',
  active(key, p) {
    if (key === 'length') return cells.some((_, i) => !!shape(readCell(p, i))?.[5])
    if (key === 'slide') return cells.some((_, i) => shape(readCell(p, i))?.[5] === 0)
    return true
  },
  title: 'Gurgle Choir',
  accent: '#ffbd65',
  kind: 'instrument',
  help: 'Pick a step, then give it a sound. Hold extends the previous step. Bend through zero to reverse the voices. The mod wheel opens the filter.',
  dials: [
    {
      key: 'span',
      label: 'Step length',
      min: 0,
      max: 2,
      step: 1,
      value: initial.span!,
      choices: ['1/16', '1/8', '1/4'],
    },
    { key: 'bend', label: 'Pitch bend', min: -1, max: 1, step: 0.01, value: initial.bend!, unit: '×' },
    { key: 'wheel', label: 'Mod wheel', min: 0, max: 127, step: 1, value: initial.wheel! },
    { key: 'resonance', label: 'Resonance', min: 0, max: 0.99, step: 0.01, value: initial.resonance! },
    { key: 'attack', label: 'Attack', min: 0, max: 5000, step: 1, value: initial.attack!, unit: ' ms' },
    { key: 'release', label: 'Release', min: 0, max: 6000, step: 1, value: initial.release!, unit: ' ms' },
    {
      key: 'length',
      label: 'Consonant extension',
      min: 0,
      max: 100,
      step: 1,
      value: initial.length!,
      legacyValue: 0,
      added: true,
      unit: '%',
    },
    {
      key: 'slide',
      label: 'Vowel slide',
      min: 0,
      max: 150,
      step: 1,
      value: initial.slide!,
      legacyValue: 0,
      added: true,
      unit: ' ms',
    },
    hidden('cursor', 'Selected step', 0, 7),
    hidden('tap', 'Audition', 0, 65535),
    ...cells.map((key, i) => hidden(key, 'Sound ' + (i + 1), rest, 67)),
  ],
  presets: [
    { name: 'Velvet lips', patch: { ...initial } },
    {
      name: 'Tap shoes',
      patch: {
        ...initial,
        ...sequence([61, 52, 60, rest, 63, 53, 62, 55]),
        span: 0,
        attack: 2,
        release: 17,
        wheel: 121,
        resonance: 0.44,
      },
    },
    {
      name: 'Undertow',
      patch: {
        ...initial,
        ...sequence([44, hold, hold, 58, 38, hold, 45, 65]),
        span: 2,
        bend: -0.75,
        attack: 47,
        release: 330,
        wheel: 31,
        resonance: 0.56,
      },
    },
    {
      name: 'Long breath',
      patch: {
        ...initial,
        ...sequence([36, hold, hold, hold, hold, hold, hold, hold]),
        span: 2,
        attack: 420,
        release: 550,
        wheel: 57,
        resonance: 0.19,
      },
    },
  ],
  create,
}
