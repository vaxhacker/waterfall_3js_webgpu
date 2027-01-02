import type { Attack, Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import type { StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'

export const models = ['Analog', 'Bell', 'Reed', 'Organ']
export const sources = ['Amp', 'Env 2', 'Env 3', 'LFO 1', 'LFO 2']
export const routes = ['Pitch', 'Cutoff A', 'Cutoff B', 'Pan']
export const divisions = [1, 2, 3, 4, 6, 8, 12, 16, 32, 64]
const times = ['1/16', '1/8', '3/16', '1/4', '3/8', '1/2', '3/4', '1 bar', '2 bars', '4 bars']
const filterTypes: BiquadFilterType[] = ['lowpass', 'highpass', 'bandpass', 'notch']
const shapes = ['Sine', 'Triangle', 'Ramp', 'Square']
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const wrap = (n: number) => n - Math.floor(n)
const tau = 2 * Math.PI
const dial = (
  key: string,
  label: string,
  value: number,
  min = 0,
  max = 100,
  unit = '%',
  hidden = false,
): Dial => ({ key, label, value, min, max, step: 1, unit, hidden })
const pick = (key: string, label: string, value: number, choices: string[], hidden = true): Dial => ({
  ...dial(key, label, value, 0, choices.length - 1, '', hidden),
  choices,
})

function envelopeDials(i: number, attack: number, decay: number, sustain: number, release: number) {
  const values = [attack, decay, sustain, release]
  return ['Attack', 'Decay', 'Sustain', 'Release'].map((name, j) =>
    dial(name[0]! + i, sources[i]! + ' ' + name, values[j]!, j === 2 ? 0 : 1, j === 0 ? 99 : 100, '%', true),
  )
}

function filterDials(id: string, mode: number, frequency: number, q: number) {
  return [
    pick('filter' + id, 'Filter ' + id, mode, ['Low pass', 'High pass', 'Band pass', 'Notch'], false),
    dial('cut' + id, 'Cutoff ' + id, frequency, 35, 16000, ' Hz'),
    dial('res' + id, 'Resonance ' + id, q),
  ]
}

const dials: Dial[] = [
  dial('transpose', 'Transpose', 0, -12, 24, ' st'),
  dial('pulse', 'Pulse width', 32, 5, 95),
  dial('detune', 'Detune', 8, -70, 70, ' ct'),
  dial('saw', 'Saw blend', 41),
  dial('glide', 'Glide', 22, 0, 500, ' ms'),
  pick('color', 'Noise color', 1, ['White', 'Pink'], false),
  pick('topology', 'Plumbing', 0, ['Series A to B', 'Parallel'], false),
  ...filterDials('A', 0, 640, 43),
  ...filterDials('B', 1, 65, 15),
  dial('drive', 'Drive', 19),
  dial('chorus', 'Chorus', 29),
  pick('speed', 'Chorus cycle', 2, times.slice(2), false),
  pick('model', 'Voice model', 0, models),
  pick('held', 'Gate mode', 0, ['Strike', 'Hold']),
  pick('every', 'Strike interval', 3, times.slice(0, 8)),
  dial('gate', 'Gate length', 62, 10, 95, '%', true),
  ...['Main', 'Aux', 'Noise'].flatMap((label, i) => [
    dial('mix' + i, label, [76, 37, 7][i]!, 0, 100, '%', true),
    pick('mute' + i, label + ' mute', 0, ['Open', 'Muted']),
  ]),
  pick('tab', 'Editor', 0, [...sources, 'Map']),
  dial('cell', 'Matrix cell', 5, 0, sources.length * routes.length - 1, '', true),
  ...envelopeDials(0, 3, 57, 36, 82),
  ...envelopeDials(1, 2, 95, 0, 32),
  ...envelopeDials(2, 68, 30, 64, 85),
  ...[3, 4].flatMap(i => [
    pick('cycle' + i, sources[i]! + ' cycle', i === 3 ? 7 : 4, times),
    pick('shape' + i, sources[i]! + ' shape', i - 3, shapes),
    dial('phase' + i, sources[i]! + ' phase', i === 3 ? 0 : 90, 0, 359, '°', true),
  ]),
  ...sources.flatMap((label, i) =>
    routes.map((route, j) =>
      dial(
        'm' + i + j,
        label + ' to ' + route,
        [
          [0, 0, 0, 0],
          [0, 59, 0, 0],
          [0, 0, 23, 0],
          [0, 14, 0, 15],
          [0, 0, -10, 0],
        ][i]![j]!,
        -100,
        100,
        '%',
        true,
      ),
    ),
  ),
  ...[1, 2, 3, 4].map((value, i) => pick('out' + i, 'Output ' + (i + 1) + ' source', value, sources)),
]

const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
export function period(p: Patch) {
  return divisions[p.every!]!
}

// A controls the fraction of the gate spent rising, D a fraction of the rest.
// R uses the space before the next strike. Hold leaves the gate open.
export function contour(p: Patch, i: number) {
  const gate = p.gate! / 100
  const peak = (gate * p['A' + i]!) / 100
  const decay = peak + ((gate - peak) * p['D' + i]!) / 100
  const end = gate + ((1 - gate) * p['R' + i]!) / 100
  return { peak, decay, gate, end, sustain: p['S' + i]! / 100 }
}

export function envelope(p: Patch, i: number, phase: number) {
  const { peak, decay, gate, end, sustain } = contour(p, i)
  if (phase < peak) return clamp(phase / peak)
  if (phase < decay) return 1 - ((1 - sustain) * (phase - peak)) / (decay - peak)
  return sustain * (p.held ? 1 : 1 - clamp((phase - gate) / (end - gate)))
}

export function lfo(p: Patch, i: number, tick: number) {
  const x = wrap(tick / divisions[p['cycle' + i]!]! + p['phase' + i]! / 360)
  switch (p['shape' + i]) {
    case 1:
      return 1 - Math.abs(2 * x - 1)
    case 2:
      return x
    case 3:
      return x < 0.5 ? 1 : 0
    default:
      return 0.5 + 0.5 * Math.sin(x * tau)
  }
}

export function signal(p: Patch, i: number, tick: number, onset = 0) {
  if (i >= 3) return lfo(p, i, tick)
  return envelope(p, i, p.held ? (tick - onset) / period(p) : wrap(tick / period(p)))
}

// The rack consumes unipolar signals. Local routes use bipolar LFOs.
export function modulate(
  p: Patch,
  tick: number,
  index: number,
  _samples?: Float32Array,
  _target?: number,
  attack?: Attack,
) {
  const source = p['out' + index]!
  if (!attack || source >= 3) return signal(p, source, tick)
  const phase =
    attack.elapsed !== undefined && attack.duration
      ? (attack.elapsed * (p.gate! / 100)) / Math.max(0.002, attack.duration)
      : (tick - attack.at) / period(p)
  return envelope({ ...p, held: 0 }, source, phase)
}

/** A note of a channel has its own envelope phase. The LFOs keep to the clock. */
export function movement(p: Patch, tick: number, onset = 0, phase?: number) {
  const levels = sources.map((_, i) => {
    const v = phase === undefined || i >= 3 ? signal(p, i, tick, onset) : envelope(p, i, phase)
    return i >= 3 ? 2 * v - 1 : v
  })
  const amount = (j: number) =>
    clamp(
      levels.reduce((sum, v, i) => sum + (v * p['m' + i + j]!) / 100, 0),
      -1,
      1,
    )
  return {
    amp: levels[0]!,
    cents: amount(0) * 1200,
    a: amount(1) * 4800,
    b: amount(2) * 4800,
    pan: amount(3),
  }
}

export function level(p: Patch, i: number) {
  return p['mute' + i] ? 0 : p['mix' + i]! / 100
}

// A pulse of adjustable duty, with DC omitted, crossfades to a falling saw.
// Bell emphasizes the lowest modes, reed two formants, organ the open pipes.
// The auxiliary uses a complementary width and a separate harmonic balance.
export function spectrum(p: Patch, aux: boolean) {
  const real = new Float32Array(97)
  const imag = new Float32Array(97)
  const width = aux ? (1 - p.pulse! / 100) * 0.5 : p.pulse! / 100
  const saw = aux ? (100 - p.saw!) / 130 : p.saw! / 100
  for (let n = 1; n < real.length; n++) {
    let weight = aux ? 1 / Math.sqrt(n) : 1
    if (p.model === 1) weight = n === 1 ? 1 : n === (aux ? 5 : 3) ? 0.86 : 0.14 / n
    if (p.model === 2) {
      const center = aux ? 6 : 3
      weight = (n % 2 ? 0.6 : 0.12) + 2.6 / (1 + (n - center) ** 2)
    }
    if (p.model === 3) weight = [1, 2, 4, 8].includes(n) ? Math.sqrt(n) : n === 3 ? 0.48 : 0
    const gain = (weight * 2) / (n * Math.PI)
    real[n] = gain * (1 - saw) * Math.sin(tau * n * width)
    imag[n] = gain * (saw + (1 - saw) * (1 - Math.cos(tau * n * width)))
  }
  return { real, imag }
}

export function frequencies(p: Patch, root: number, sampleRate: number) {
  const base = root * 2 ** (p.transpose! / 12)
  const second = [1, 2.72, 1, 1.5][p.model!]! * 2 ** (p.detune! / 1200)
  return [1, second, [0.5, 1.41, 2, 0.5][p.model!]!].map(v => Math.min(sampleRate * 0.23, base * v))
}

export function noise(samples: Float32Array, pink: boolean) {
  let seed = 937
  let low = 0,
    mid = 0,
    high = 0
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const v = seed / 2147483648 - 1
    low = 0.996 * low + 0.004 * v
    mid = 0.95 * mid + 0.05 * v
    high = 0.6 * high + 0.4 * v
    samples[i] = pink ? clamp(2.1 * low + 1.12 * mid + 0.45 * high + v * 0.1, -1, 1) : v
  }
}

function create(ctx: BaseAudioContext, output: AudioNode): StreamPlayer {
  const nodes: AudioNode[] = []
  function keep<T extends AudioNode>(node: T) {
    nodes.push(node)
    return node
  }
  function gain(value = 1) {
    const n = keep(ctx.createGain())
    n.gain.value = value
    return n
  }
  const mix = gain()
  const voicing = [0.63, 0.37, 0.85].map(weight => {
    const osc = keep(ctx.createOscillator())
    const trim = gain(weight)
    osc.connect(trim).connect(mix)
    osc.start()
    return { osc, trim, weight }
  })
  const pitch = keep(ctx.createConstantSource())
  pitch.offset.value = 0
  for (const { osc } of voicing) pitch.connect(osc.detune)
  pitch.start()
  const hiss = [false, true].map(pink => {
    const src = keep(ctx.createBufferSource())
    // Firefox can take its snapshot as soon as the buffer is assigned.
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.5), ctx.sampleRate)
    noise(buffer.getChannelData(0), pink)
    src.buffer = buffer
    src.loop = true
    const trim = gain(0)
    src.connect(trim).connect(mix)
    src.start()
    return { src, trim }
  })

  const a = keep(ctx.createBiquadFilter())
  const b = keep(ctx.createBiquadFilter())
  const series = gain()
  const direct = gain(0)
  const aOut = gain(0)
  const bOut = gain()
  const sum = gain(0.55)
  mix.connect(a).connect(series).connect(b)
  mix.connect(direct).connect(b)
  a.connect(aOut).connect(sum)
  b.connect(bOut).connect(sum)

  const drive = gain()
  const linear = gain()
  const grit = gain(0)
  const saturate = keep(ctx.createWaveShaper())
  saturate.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i - 1024) / 512))
  saturate.oversample = '2x'
  const amp = gain(0)
  sum.connect(linear).connect(amp)
  sum.connect(drive).connect(saturate).connect(grit).connect(amp)

  const dry = gain()
  const wet = gain(0)
  const stereo = keep(ctx.createChannelMerger(2))
  const chorus = keep(ctx.createOscillator())
  chorus.start()
  for (const side of [0, 1]) {
    const delay = keep(ctx.createDelay(0.05))
    delay.delayTime.value = 0.016
    chorus.connect(gain(side ? 0.0028 : -0.0028)).connect(delay.delayTime)
    amp.connect(delay).connect(stereo, 0, side)
  }
  const pan = keep(ctx.createStereoPanner())
  amp.connect(dry).connect(pan)
  stereo.connect(wet).connect(pan)
  const rumble = keep(ctx.createBiquadFilter())
  rumble.type = 'highpass'
  rumble.frequency.value = 18
  const guard = keep(ctx.createWaveShaper())
  guard.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.32 * Math.tanh((i - 1024) / 1024))
  pan.connect(rumble).connect(guard).connect(output)

  const last = new Map<AudioParam, number>()
  function smooth(param: AudioParam, value: number, seconds = 0.009) {
    if (last.get(param) === value) return
    if (last.has(param)) param.setTargetAtTime(value, ctx.currentTime, seconds)
    else param.value = value
    last.set(param, value)
  }

  let timbre = ''
  let closed = false
  let onset: number | undefined
  type Note = { start: number; off: number; span: number; step: number; ratio: number; level: number }
  let held: Note[] = []
  // Each attack replaces the rest of this single voice. Keep the original
  // timing and patch so taking it back also restores the release it shortened.
  type Part = { from: number; to: number; note: Note; slide: boolean }
  type Plan = { start: number; cut: number; p: Patch; root: number; tick: number; parts: Part[] }
  const plans: Plan[] = []
  let tick = 0
  const fade = 0.003
  const params = [amp.gain, pitch.offset, a.detune, b.detune, pan.pan]
  // Keep the two ends of the ramp at a cut. Cancelling only its endpoint
  // would bend the preceding audio back to the previous grid point.
  type Point = { at: number; values: number[] }
  const ramps: Point[] = []
  function ramp(at: number, values: number[]) {
    for (let i = 0; i < params.length; i++) params[i]!.linearRampToValueAtTime(values[i]!, at)
    ramps.push({ at, values })
  }
  function prune(now: number) {
    while (plans[1] && plans[1].start < now - 1e-9) plans.shift()
    let past = 0
    while (ramps[past + 1] && ramps[past + 1]!.at < now) past++
    if (past) ramps.splice(0, past)
  }

  function update(p: Patch, root: number, tempo: number) {
    if (closed) return
    tick = 15 / tempo
    const now = ctx.currentTime
    prune(now)
    const current = plans.findLast(plan => plan.start <= now)
    const ratio = current?.parts.findLast(part => part.from <= now)?.note.ratio ?? 1
    const key = [p.model, p.pulse, p.saw].join('/')
    if (key !== timbre) {
      const tables = [false, true].map(aux => {
        const { real, imag } = spectrum(p, aux)
        return ctx.createPeriodicWave(real, imag)
      })
      voicing.forEach(({ osc }, i) => {
        osc.setPeriodicWave(tables[i === 2 ? 1 : 0]!)
      })
      timbre = key
    }
    const hz = frequencies(p, root * ratio, ctx.sampleRate)
    voicing.forEach(({ osc, trim, weight }, i) => {
      smooth(osc.frequency, hz[i]!, Math.max(0.002, p.glide! / 1000))
      smooth(trim.gain, level(p, i === 2 ? 1 : 0) * weight)
    })
    hiss.forEach(({ trim }, i) => {
      smooth(trim.gain, p.color === i ? level(p, 2) : 0)
    })
    for (const [id, node] of [
      ['A', a],
      ['B', b],
    ] as const) {
      const mode = p['filter' + id]!
      const type = filterTypes[mode]!
      if (type !== node.type) node.type = type
      smooth(node.frequency, Math.min(ctx.sampleRate * 0.45, p['cut' + id]!))
      const q = p['res' + id]! / 100
      smooth(node.Q, mode < 2 ? -3 + 18 * q : 0.5 + 10 * q)
    }
    smooth(series.gain, 1 - p.topology!)
    smooth(direct.gain, p.topology!)
    smooth(aOut.gain, p.topology! / 2)
    smooth(bOut.gain, 1 - p.topology! / 2)
    const distortion = p.drive! / 100
    smooth(linear.gain, 1 - distortion)
    smooth(drive.gain, 0.5 + 4.5 * distortion)
    smooth(grit.gain, distortion * 0.76)
    smooth(chorus.frequency, tempo / (15 * divisions[p.speed! + 2]!))
    smooth(dry.gain, 1 - p.chorus! / 200)
    smooth(wet.gain, p.chorus! / 200)
  }

  /** Follow one held note from `from` to `to`. */
  function draw(plan: Plan, part: Part, erased?: Plan, resume = 0) {
    const { p, root, tick } = plan
    const { note, from, to, slide } = part
    if (erased && to < erased.cut) return
    const { start, span, step, ratio, level } = note
    if (!erased || from >= erased.start) {
      frequencies(p, root * ratio, ctx.sampleRate).forEach((hz, i) => {
        const { frequency } = voicing[i]!.osc
        if (slide) frequency.setTargetAtTime(hz, from, Math.max(0.002, p.glide! / 1000))
        else frequency.setValueAtTime(hz, from)
      })
    }
    const times = new Set([to])
    const grid = Math.max(tick / 16, (to - from) / 1024)
    // The note below resumes with a short ramp from where the last one ended.
    for (let i = from > start ? 1 : 0; from + i * grid < to; i++) times.add(from + i * grid)
    for (const i of [0, 1, 2]) {
      const { peak, decay, gate, end } = contour(p, i)
      for (const t of [peak, decay, gate, end]) {
        const at = start + t * span
        if (at > from && at < to) times.add(at)
      }
    }
    for (const at of [...times].sort((u, v) => u - v)) {
      if (erased && at < erased.cut) continue
      if (at < resume && (at !== to || part !== plan.parts.at(-1))) continue
      const v = movement(p, step + (at - start) / tick, 0, (at - start) / span)
      ramp(Math.max(at, resume), [v.amp * level, v.cents, v.a, v.b, v.pan])
    }
  }

  function cancel({ start, cut }: Plan, hold?: number) {
    const at = hold ?? cut
    for (const param of params) param.cancelScheduledValues(at)
    let right: Point | undefined
    while (ramps.length && ramps.at(-1)!.at >= at) right = ramps.pop()
    const left = ramps.at(-1)
    if (hold !== undefined && left && right) {
      const next = right.values
      const f = (at - left.at) / (right.at - left.at)
      const values = left.values.map((value, i) => value + f * (next[i]! - value))
      ramp(at, values)
    }
    for (const { osc } of voicing) osc.frequency.cancelScheduledValues(start)
  }

  function follow(plan: Plan) {
    const { start, p } = plan
    const previous = plans.findLast(prev => prev.start < start)
    const last = previous?.parts.findLast(part => part.from < start)
    let slide = !!last && last.to > start
    cancel(plan, plan.cut)
    let rest = held.filter(n => n.start <= start && n.off > start + 0.001)
    for (let from = start; rest.length; ) {
      const note = rest.pop()!
      rest = rest.filter(n => n.off > note.off + 0.001)
      const to = rest.length ? note.off : note.start + contour(p, 0).end * note.span
      const part = { from, to, note, slide }
      draw(plan, part)
      plan.parts.push(part)
      from = to
      slide = true
    }
    plans.push(plan)
  }

  return {
    update,
    /** One voice, last note first. When it ends, the note still held under it
     * comes back. Note 45 is the shared root. The key takes the place of Gate
     * mode, and each envelope keeps its share of the time the key is down. */
    trigger(patch, { step, time, seconds, root }, note, velocity, duration) {
      if (closed) return
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      const p: Patch = { ...patch, held: 0 }
      if (!timbre) update(p, root, 15 / seconds)
      const start = Math.max(ctx.currentTime, time)
      const gate = p.gate! / 100
      const span = Math.max(0.002, duration ?? period(p) * seconds * gate) / gate
      const off = start + gate * span
      // Keep each key until it is up, for when this note is taken back.
      held = held.filter(n => n.off > ctx.currentTime)
      held.push({ start, off, span, step, ratio: 2 ** ((note - 45) / 12), level: velocity / 127 })
      prune(ctx.currentTime)
      // Leave the last ramp room to fall, however close to the attack it ends.
      const cut = Math.max(ctx.currentTime, start - fade)
      // A delayed key may already be queued when an earlier one arrives.
      // Rebuild that suffix in time order so recall can remove it as a unit.
      const index = plans.findLastIndex(plan => plan.start <= start) + 1
      const later = index < plans.length ? plans.splice(index) : undefined
      if (later) held.sort((a, b) => a.start - b.start)
      follow({ start, cut, p, root, tick, parts: [] })
      if (later) {
        for (const plan of later) {
          plan.parts.length = 0
          follow(plan)
        }
      }
    },
    recall(now) {
      if (closed) return
      const i = plans.findIndex(plan => plan.start >= now - 1e-9)
      if (i < 0) return
      held = held.filter(n => n.start < now - 1e-9)
      const erased = plans[i]!
      plans.length = i
      // If the fade into the attack has already begun, keep its rendered
      // level and ease back onto the previous curve without a sample jump.
      const late = ctx.currentTime > erased.cut
      cancel(erased, late ? ctx.currentTime : undefined)
      // Restore just the events lost to the first cancelled attack. Its
      // envelope cut can precede both its pitch change and the recall time.
      const previous = plans.at(-1)
      if (previous) {
        const resume = late ? ctx.currentTime + fade : 0
        for (const part of previous.parts) draw(previous, part, erased, resume)
      }
    },
    // Its oscillators never stop, so the host cannot hear a note end.
    lastSound: () => plans.at(-1)?.parts.at(-1)?.to ?? 0,
    pulse(p, { step, time, seconds, root }) {
      if (closed) return
      if (!timbre) update(p, root, 15 / seconds)
      if (!p.held) onset = undefined
      else onset ??= step
      const span = period(p)
      // Preserve the envelope corners even for attacks shorter than the LFO grid.
      const times = new Set(Array.from({ length: 17 }, (_, i) => i / 16))
      const age = p.held ? step - onset! : step % span
      for (const i of [0, 1, 2]) {
        const { peak, decay, gate, end } = contour(p, i)
        for (const t of [peak, decay, gate, end]) {
          const x = t * span - age
          if (x > 0 && x < 1) times.add(x)
        }
      }
      const start = Math.max(ctx.currentTime, time)
      for (const param of params) param.cancelScheduledValues(start)
      for (const x of [...times].sort((u, v) => u - v)) {
        const v = movement(p, step + x, onset)
        const at = start + x * seconds
        const set = (param: AudioParam, value: number) => param.linearRampToValueAtTime(value, at)
        set(amp.gain, v.amp)
        set(pitch.offset, v.cents)
        set(a.detune, v.a)
        set(b.detune, v.b)
        set(pan.pan, v.pan)
      }
    },
    close() {
      if (closed) return
      closed = true
      for (const { osc } of voicing) osc.stop()
      for (const { src } of hiss) src.stop()
      pitch.stop()
      chorus.stop()
      for (const node of nodes) node.disconnect()
      last.clear()
    },
  }
}

export const device: Module = {
  tone: ['color', 'filterA', 'cutA', 'resA', 'filterB', 'cutB', 'resB', 'drive', 'chorus'],
  id: 'facets',
  title: 'Faucet Facets',
  accent: '#77efd7',
  kind: 'instrument',
  midi: true,
  keyEnvelopes: true,
  sustains: true,
  help: 'Pick a jewel to change the voice. Blend the three taps, then choose Strike or Hold. Open Map to route the envelopes and LFOs.',
  dials,
  presets: [
    { name: 'Mint condition', patch: initial },
    {
      name: 'Porcelain ping',
      patch: {
        ...initial,
        model: 1,
        transpose: 12,
        detune: 27,
        saw: 84,
        mix1: 54,
        mix2: 3,
        every: 2,
        gate: 43,
        A0: 1,
        D0: 72,
        S0: 12,
        R0: 92,
        cutA: 4470,
        resA: 22,
        filterB: 3,
        cutB: 1410,
        resB: 42,
        drive: 6,
        chorus: 53,
        m10: 6,
        m11: 25,
        m33: 52,
      },
    },
    {
      name: 'Velvet brass',
      patch: {
        ...initial,
        model: 2,
        held: 1,
        every: 5,
        detune: -14,
        mix1: 18,
        mix2: 13,
        A0: 37,
        D0: 50,
        S0: 86,
        filterB: 2,
        topology: 1,
        cutB: 2130,
        resB: 32,
        cutA: 840,
        drive: 41,
        chorus: 49,
        m30: 1,
        m31: 22,
        m42: 15,
        m43: 42,
      },
    },
    {
      name: 'Gilt pipes',
      patch: {
        ...initial,
        model: 3,
        every: 4,
        pulse: 61,
        saw: 70,
        mix0: 65,
        mix1: 75,
        mix2: 2,
        A0: 14,
        D0: 28,
        S0: 68,
        R0: 97,
        gate: 79,
        cutA: 2460,
        resA: 21,
        cutB: 45,
        chorus: 74,
        speed: 6,
        drive: 14,
        m31: -27,
        m33: 47,
      },
    },
  ],
  modulate,
  create,
}
