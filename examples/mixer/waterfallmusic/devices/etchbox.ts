import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { choiceMenu } from '@waterfallmusic/sdk/choice'

const voices = ['kick', 'hat', 'acid', 'rim']
const rows = [...voices, 'split', 'pitch']
const steps = Array.from({ length: 8 }, (_, i) => i)
const taps = [2, 18, 11, 1, 26, 8, 1, 2, 4, 8, 16, 32]
const sockets = taps.map((_, i) => (i < 6 ? 'U' : 'D') + (1 + (i % 6)))
const source = [0, 6, 3, 8, 2, 6]
const spans = [8, 7, 8, 4, 5, 5]
const labels = ['Kick', 'Hat', 'Acid', 'Rim', 'Split', 'Pitch']
const tau = Math.PI * 2
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const lit = (mask: number, step: number) => Boolean(mask & (1 << step))
const dials: Dial[] = []
function dial(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = true,
) {
  dials.push({ key, label, min, max, value, unit, step: 1, advanced })
}
function choice(key: string, label: string, choices: string[], value = 0) {
  dials.push({ key, label, choices, value, min: 0, max: choices.length - 1, step: 1, advanced: true })
}

// The rack exposes these performance controls beside the editor.
dial('cut', 'Acid cutoff', 45, 5500, 335, 'Hz', false)
dial('res', 'Resonance', 0, 100, 79, '%', false)
dial('sweep', 'Filter sweep', -48, 84, 48, 'st', false)
dial('drive', 'Overdrive', 0, 100, 42, '%', false)
dial('prob', 'Split to rim', 0, 100, 52, '%', false)
dial('impact', 'Impact accent', 0, 100, 62, '%', false)
dial('duck', 'Impact hat cut', 0, 100, 53, '%')
dial('seed', 'Pattern seed', 1, 9999, 381)
dial('mutation', 'Gate mutation', 0, 100, 0, '%')
dial('reset', 'Reset interval', 0, 64, 0, 'pulses')
choice('clock', 'Pulse source', ['Sixteenth', 'Note in'])
dial('gate', 'Gate length', 0, 100, 71, '%')
dial('glide', 'Glide time', 1, 320, 66, 'ms')
choice('travel', 'Pitch order', ['Forward', 'Reverse', 'Pendulum', 'Ping-pong', 'Random', 'Walk'])
dial('latch', 'Pitch gates', 0, 255, 223)
dial('slide', 'Pitch glides', 0, 255, 148)

for (const i of steps) {
  dial('note' + i, 'Pitch ' + (i + 1), 24, 72, [36, 37, 44, 36, 43, 39, 48, 31][i]!)
  dial('vel' + i, 'Velocity ' + (i + 1), 1, 127, [100, 78, 91, 81, 104, 62, 95, 74][i]!)
}
for (const [i, key] of rows.entries()) {
  const name = labels[i]!
  choice(key + 'Src', name + ' divider', sockets, source[i]!)
  dial(key + 'Span', name + ' steps', 1, 8, spans[i]!)
  dial(key + 'Stage', name + ' stage', 1, 8, 1)
  if (key === 'pitch') continue
  dial(key + 'Bits', name + ' gates', 0, 255, [85, 109, 183, 10, 23][i]!)
  dial(key + 'Pop', name + ' accents', 0, 255, [17, 36, 132, 8, 4][i]!)
  if (key === 'split') continue
  dial(key + 'Level', name + ' level', 0, 100, [85, 58, 49, 45][i]!, '%')
  dial(key + 'Pan', name + ' pan', -100, 100, [0, 32, -8, -42][i]!)
  choice(key + 'Mute', name + ' mute', ['Off', 'Muted'])
  choice(key + 'Mono', name + ' width', ['Stereo', 'Mono'])
}
for (const [i, value] of taps.entries()) {
  dial('div' + i, sockets[i]! + ' divide', 1, 64, value)
  dial('mod' + i, sockets[i]! + ' motion', -24, 24, 0)
}
for (const [i, key] of ['shift', 'metal', 'morph'].entries()) {
  const name = ['Divider', 'Hat', 'Oscillator'][i]!
  dial(key + 'Rate', name + ' rate', 1, 12000, [974, 1333, 10000][i]!, 'cHz')
  dial(key + 'Hold', name + ' held phase', -1, 9999, -1)
}
dial('body', 'Drum decay', 20, 950, 314, 'ms')
dial('snap', 'Noise decay', 2, 480, 34, 'ms')
dial('blend', 'Drum noise', 0, 100, 15, '%')
dial('bend', 'Pitch drop', 0, 48, 24, 'st')
dial('hatTone', 'Hat pitch', 80, 2700, 834, 'Hz')
dial('hatCut', 'Hat high-pass', 300, 14000, 6290, 'Hz')
dial('hatMix', 'Hat noise', 0, 100, 48, '%')
dial('hatTail', 'Hat decay', 8, 750, 94, 'ms')
dial('metalDepth', 'Hat motion', 0, 100, 37, '%')
dial('oscA', 'Saw offset', -48, 24, -24, 'st')
dial('oscB', 'Pulse offset', -48, 24, -12, 'st')
dial('mix', 'Saw to pulse', 0, 100, 34, '%')
dial('morphDepth', 'Oscillator motion', 0, 100, 24, '%')
dial('fall', 'Filter decay', 12, 1200, 182, 'ms')
dial('rimPitch', 'Rim pitch', 120, 1880, 528, 'Hz')
dial('ring', 'Rim decay', 20, 700, 114, 'ms')
choice('sum', 'Output width', ['Stereo', 'Mono'])

function dice(seed: number, n: number, stream: number) {
  let h = Math.imul(seed + 17, 31243) ^ Math.imul(n + 13, 25165843) ^ Math.imul(stream + 1, 16807)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function phase(p: Patch, key: string, seconds: number) {
  const hold = p[key + 'Hold']!
  return hold >= 0 ? hold / 10000 : ((seconds * p[key + 'Rate']!) / 100) % 1
}
function position(mode: number, n: number, span: number, last: number, draw: number) {
  if (span === 1) return 0
  switch (mode) {
    case 1:
      return span - 1 - (n % span)
    case 2:
      return span - 1 - Math.abs((n % (2 * span - 2)) - (span - 1))
    case 3:
      return Math.min(n % (2 * span), 2 * span - 1 - (n % (2 * span)))
    case 4:
      return Math.floor(draw * span)
    case 5:
      return n === 0 ? 0 : (last + (draw < 0.5 ? -1 : 1) + span) % span
    default:
      return n % span
  }
}

type ClockEdge = { at: number; length: number }
interface Pulse extends ClockEdge {
  heads: number[]
  active: boolean[]
  periods: number[]
  route: number
  reset: boolean
  hits: Hit[]
}
function schedule(p: Patch, s: Score) {
  const unit = 15 / s.tempo
  const clock: ClockEdge[] = p.clock
    ? s.notes
        .slice(0, 512)
        .sort((a, b) => a.at - b.at)
        .filter((h, i, all) => h.at < s.length && (!i || h.at !== all[i - 1]!.at))
    : Array.from({ length: Math.min(512, Math.ceil(s.length)) }, (_, at) => ({ at, length: 0.01 / unit }))
  const pulses: Pulse[] = []
  const notes: Hit[] = []
  const previous: (Hit | undefined)[] = []
  const counts = taps.map(() => 0)
  const periods = [...taps]
  const index = rows.map(() => -1)
  const heads = rows.map(() => -1)
  const last = rows.map(() => -1)
  let pitch = 36,
    velocity = 100,
    slide = false,
    walk = 0
  for (const [n, edge] of clock.entries()) {
    const { at } = edge
    const reset = n === 0 || (p.reset! > 0 && n % p.reset! === 0)
    if (reset) {
      index.fill(-1)
      heads.fill(-1)
      last.fill(-1)
      counts.fill(0)
      pitch = 36
      velocity = 100
      slide = false
      walk = 0
    }
    // Up compares the elapsed count to a live divisor. Down samples it on reload.
    const lfo = Math.sin(tau * phase(p, 'shift', at * unit))
    const active = counts.map((count, i) => {
      const target = clamp(p['div' + i]! + Math.round(p['mod' + i]! * lfo), 1, 64)
      const fire = reset || (i < 6 ? count >= target : count === 0)
      if (fire || i < 6) periods[i] = target
      counts[i] = (fire ? (i < 6 ? 0 : target) : count) + (i < 6 ? 1 : -1)
      return fire
    })
    const previousAcid = last[2]
    const widths: number[] = []
    const gates = rows.map((key, lane) => {
      const src = p[key + 'Src']!
      if (!active[src]) return 0
      const span = p[key + 'Span']!
      const cursor = index[lane]! + 1
      index[lane] = cursor
      const pos = position(key === 'pitch' ? p.travel! : 0, cursor, span, walk, dice(p.seed!, n, 6))
      const cell = (pos + p[key + 'Stage']! - 1) % span
      heads[lane] = cell
      const incoming = (clock[n + 1]?.at ?? at + (n ? at - clock[n - 1]!.at : 1)) - at
      const interval = last[lane]! < 0 ? incoming * periods[src]! : at - last[lane]!
      widths[lane] = p.gate ? (interval * p.gate) / 100 : edge.length
      last[lane] = at
      if (key === 'pitch') {
        walk = pos
        slide = lit(p.slide!, cell)
        if (lit(p.latch!, cell) || slide) {
          pitch = p['note' + cell]!
          velocity = p['vel' + cell]!
        }
        return 0
      }
      const flip = dice(p.seed!, n, lane) < p.mutation! / 100
      return lit(p[key + 'Bits']!, cell) !== flip ? (lit(p[key + 'Pop']!, cell) ? 2 : 1) : 0
    })
    const route = gates[4] ? (dice(p.seed!, n, 7) < p.prob! / 100 ? 3 : 1) : -1
    if (route !== -1 && gates[4]! > gates[route]!) {
      gates[route] = gates[4]!
      widths[route] = widths[4]!
    }
    const impact = gates[0] && gates[1] && !p.hatMute && !p.kickMute
    const hits: Hit[] = []
    for (const [lane, key] of voices.entries()) {
      if (p[key + 'Mute'] || !gates[lane] || notes.length >= 512) continue
      const pop = gates[lane] === 2
      const pitched = lane === 0 || lane === 2
      const base = pitched ? velocity : lane === 1 ? 75 : 82
      const loss = lane === 1 && impact ? p.duck! / 100 : 0
      const boost = lane === 0 && impact ? p.impact! * 0.29 : 0
      const strength = Math.round((base + (pop ? 19 : 0) + boost) * (1 - loss))
      if (!strength) continue
      // Split can retrigger a lane before its own clock advances.
      const prior = previous[lane]
      // A slide ties consecutive acid gates, even with Gate below 100%. Leave rests alone.
      if (prior) {
        const tie = p.soundVersion && lane === 2 && slide && prior.at === previousAcid
        prior.length = tie ? at - prior.at : Math.min(prior.length, at - prior.at)
      }
      const hit: Hit = {
        note: lane === 0 ? pitch : lane === 1 ? 42 : lane === 2 ? pitch + 36 : 37,
        at,
        lane,
        velocity: clamp(strength, 1, 127),
        length: Math.min(widths[lane]!, s.length - at),
        articulation:
          lane === 0 && impact
            ? slide
              ? 'glide impact'
              : 'impact'
            : pitched && slide
              ? 'glide'
              : pop
                ? 'accent'
                : 'strike',
      }
      previous[lane] = hit
      hits.push(hit)
      notes.push(hit)
    }
    pulses.push({ ...edge, heads: [...heads], periods: [...periods], active, route, reset, hits })
  }
  return { notes, pulses }
}

// A short polynomial step correction keeps the bright oscillators smooth near a wrap.
function stepCorrection(x: number, step: number) {
  if (x < step) {
    const v = 1 - x / step
    return -v * v
  }
  if (x > 1 - step) {
    const v = (x - 1) / step + 1
    return v * v
  }
  return 0
}
function saw(x: number, step: number) {
  return 2 * x - 1 - stepCorrection(x, step)
}
function square(x: number, step: number) {
  return (x < 0.5 ? 1 : -1) + stepCorrection(x, step) - stepCorrection((x + 0.5) % 1, step)
}
function oscillator(p: Patch, key: string, start: number, rate: number) {
  const angle = tau * phase(p, key, start)
  const delta = p[key + 'Hold']! >= 0 ? 0 : (tau * p[key + 'Rate']!) / (rate * 100)
  const cos = Math.cos(delta),
    sin = Math.sin(delta)
  let x = Math.cos(angle),
    y = Math.sin(angle)
  return () => {
    const value = y
    y = x * sin + y * cos
    x = x * cos - value * sin
    return value
  }
}

// Trapezoidal state variable filter, with separate state for each strike.
function filter(rate: number, damping: number, high: boolean) {
  let z1 = 0,
    z2 = 0,
    g = 0,
    scale = 0
  return (sample: number, cut: number) => {
    if (cut > 0) {
      g = Math.tan(Math.PI * Math.min(0.41, cut / rate))
      scale = 1 / (1 + g * (g + damping))
    }
    const band = (z1 + g * (sample - z2)) * scale
    const low = z2 + g * band
    z1 = band * 2 - z1
    z2 = low * 2 - z2
    return high ? sample - low - damping * band : low
  }
}
function pan(p: Patch, key: string) {
  const pos = p[key + 'Pan']! / 100
  const trim = (p[key + 'Level']! / 100) * 10 ** (-3 / 20)
  return [trim * Math.min(1, 1 - pos), trim * Math.min(1, 1 + pos)] as const
}

interface Slide {
  a: number
  b: number
  env: number
  port: number
  age: number
  vcf: ReturnType<typeof filter>
  lfo: ReturnType<typeof oscillator>
}

function strike(
  p: Patch,
  f: AudioFrame,
  h: Hit,
  lane: number,
  previous: number,
  stop: number,
  slide?: Slide,
  linked = false,
): Slide | undefined {
  const key = voices[lane]!
  const { left, right, rate, root } = f
  const t0 = (h.at * 15) / f.tempo
  const start = Math.round(t0 * rate)
  const gate = (h.length * 15) / f.tempo
  const [l, r] = pan(p, key)
  const width = p[key + 'Mono'] ? 0 : 1
  const vel = h.velocity / 127
  const accent = clamp((vel - 0.65) * 3)
  const impact = h.articulation?.includes('impact') ? p.impact! / 100 : 0
  const glide = h.articulation?.includes('glide') ? previous - h.note : 0
  const glideSpeed = Math.exp(-4605 / (p.glide! * rate))
  const pitch = root * 2 ** ((h.note - 69) / 12)
  const decay = (ms: number) => Math.exp(-4605 / (ms * rate))
  const ring = lane === 0 ? p.body! : lane === 1 ? p.hatTail! : lane === 2 ? p.fall! : p.ring!
  const tail = decay(ring)
  const hiss = decay(p.snap!)
  const sweep = decay(68)
  const release = decay(lane === 2 ? 75 : lane === 0 ? 178 : 102)
  const duration = Math.min(
    gate + 0.22,
    lane === 2 ? gate + 0.09 : Math.max(ring, lane === 0 ? p.snap! : 0) * 0.00155,
  )
  const count =
    Math.min(left.length, Math.round((stop * rate * 15) / f.tempo), start + Math.ceil(duration * rate)) -
    start
  const lfo = slide?.lfo ?? oscillator(p, lane === 1 ? 'metal' : 'morph', t0, rate)
  const vcf = slide?.vcf ?? filter(rate, lane === 1 ? 0.94 : 1.6 * 0.06 ** (p.res! / 100), lane === 1)
  const ratioA = 2 ** (p.oscA! / 12) / rate
  const ratioB = 2 ** (p.oscB! / 12) / rate
  const hat = (p.hatTone! * 2 ** ((h.note - 42) / 12)) / rate
  const rim = (p.rimPitch! * 2 ** ((h.note - 37) / 12)) / rate
  const mix = (lane === 0 ? p.blend! : lane === 1 ? p.hatMix! : p.mix!) / 100
  const drive = 1.2 + p.drive! * 0.057
  // The pitched acid line stays continuous through legato slides.
  const take = lane === 2 ? undefined : recording(lane === 0 ? 4 : lane === 1 ? 6 : 8)
  const step = take ? (take.rate / rate) * (root / 440) * 2 ** ((h.note - [36, 42, 60, 37][lane]!) / 12) : 0
  const fade = 1 / (rate * 0.002)
  let seed = (p.seed! + 7 * lane + 7919 * (1 + Math.round(h.at * 1000))) | 0
  const noise = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return seed / 2147483648
  }
  const age = slide?.age ?? 0
  let a = slide?.a ?? 0,
    b = slide?.b ?? 0.23,
    c = 0.63,
    env = slide?.env ?? 1,
    grit = 1,
    fall = 1,
    port = glide + (slide?.port ?? 0),
    amp = 1
  for (let j = 0; j < count; j++) {
    let mid = 0,
      side = 0
    if (lane === 0) {
      const bend = (p.bend! + 14 * impact + 4 * accent) * fall
      a += Math.min(0.42, (pitch * 2 ** ((port + bend) / 12)) / rate)
      const sine = Math.sin(tau * a)
      mid = 0.82 * (1 - mix) * env * sine + mix * noise() * grit * 0.58
      side = 0.055 * (sine * Math.cos(tau * a) * env + mix * noise() * grit)
    } else if (lane === 1) {
      const motion = (lfo() * p.metalDepth!) / 100
      const freq = hat * (1 + 0.16 * motion)
      const da = Math.min(0.43, freq),
        db = Math.min(0.43, freq * 1.471),
        dc = Math.min(0.43, freq * 2.107)
      const metal = square(a, da) * square(b, db) + 0.5 * square(c, dc)
      a = (a + da) % 1
      b = (b + db) % 1
      c = (c + dc) % 1
      const cut = j % 8 ? 0 : p.hatCut! * (1 + motion * 0.61)
      mid = 0.52 * env * vcf(0.58 * metal * (1 - mix) + noise() * mix, cut)
      side = env * 0.045 * square(c, dc)
    } else if (lane === 2) {
      const freq = pitch * (port ? 2 ** (port / 12) : 1)
      const da = Math.min(0.43, freq * ratioA),
        db = Math.min(0.43, freq * ratioB)
      const morph = clamp(mix + (lfo() * p.morphDepth!) / 100)
      const rawA = saw(a, da) * (1 - morph),
        rawB = square(b, db) * morph * 0.76
      a = (a + da) % 1
      b = (b + db) % 1
      const cut =
        (age + j) % 8
          ? 0
          : p.cut! * 2 ** ((p.sweep! * env + 13 * accent * Math.sqrt(env) + 0.25 * (h.note - 72)) / 12)
      const low = vcf(rawA + rawB, cut)
      mid = 0.61 * Math.tanh(drive * low) * (0.52 + 0.48 * Math.sqrt(env))
      side = (rawA - rawB) * 0.045 * env
    } else {
      a += Math.min(0.43, rim * (1 + 0.28 * fall))
      b += Math.min(0.43, 1.672 * rim)
      const ringA = Math.sin(tau * a),
        ringB = Math.sin(tau * b)
      mid = env * (0.46 * ringA + 0.32 * ringB + 0.32 * noise() * fall)
      side = env * 0.12 * (ringA - ringB)
    }
    if (take) {
      const amount = lane === 0 ? Math.min(1, 2 * mix) : 0.78
      mid = (1 - amount * 0.72) * mid + amount * readTake(take, j * step) * env
    }
    const gain = vel * amp * Math.min(1, linked ? 1 : (count - j - 1) * fade, (age + j) * fade * 4)
    const i = start + j
    left[i] = left[i]! + gain * l * (mid + side * width)
    right[i] = right[i]! + gain * r * (mid - side * width)
    if (j >= gate * rate) amp *= release
    env *= tail
    grit *= hiss
    fall *= sweep
    port *= glideSpeed
  }
  if (linked) return { a, b, env, port, age: age + count, vcf, lfo }
}

function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  const notes = f.scheduled
    ? f.notes.slice(0, noteLimit(f)).sort((a, b) => a.at - b.at)
    : schedule(p, f).notes
  for (const [lane, key] of voices.entries()) {
    if (p[key + 'Mute'] || !p[key + 'Level']) continue
    const line = notes.filter(h => (h.lane ?? 2) === lane)
    let slide: Slide | undefined
    for (const [i, h] of line.entries()) {
      const next = line[i + 1]
      const linked = !!(
        p.soundVersion &&
        lane === 2 &&
        next?.articulation?.includes('glide') &&
        next.at <= h.at + h.length + 1e-9
      )
      slide = strike(p, f, h, lane, line[i - 1]?.note ?? h.note, next?.at ?? f.length, slide, linked)
    }
  }
  for (let i = 0; i < f.left.length; i++) {
    const a = Math.tanh(f.left[i]!),
      b = Math.tanh(f.right[i]!)
    f.left[i] = p.sum ? (a + b) * 0.5 : a
    f.right[i] = p.sum ? (a + b) * 0.5 : b
  }
}

const css = `
.etch {container-type:inline-size; color-scheme:dark; min-width:0}
.etch .ebPlate {
  --ebLime:#c3ff28; --ebInk:#161b1d;
  border:1px solid #697279; border-radius:11px; padding:clamp(6px,1.6cqi,15px);
  font:bold 12px/1.22 Arial,sans-serif; color:var(--ebInk);
  background:repeating-linear-gradient(#fdfefe3b 0 1px,#3a424616 1px 2px,transparent 2px 4px),
    linear-gradient(109deg,#97a0a4,#ecf1f4 24%,#acb6ba 56%,#d5dde0 88%,#979da4);
  box-shadow:inset 0 2px 1px #f3f5f6,inset 0 -3px 1px #5f656e,0 4px 6px #0007;
}
.etch .ebName {display:flex; justify-content:space-between; align-items:center; gap:6px; margin:0 2px 7px;
  font:italic 900 15px/1.2 Arial; letter-spacing:-.04em; text-shadow:0 1px #fff9}
.etch .ebName span {flex:1; height:7px; background:repeating-linear-gradient(119deg,#303639 0 5px,transparent 5px 9px)}
.etch .ebName:before,.etch .ebName:after {content:""; width:10px; height:10px; border:1px solid #515859; border-radius:50%;
  background:linear-gradient(140deg,#eceff0,#747979 43%,#333736 43% 56%,#ecf1f4 56%,#808689); box-shadow:inset 1px 1px 2px #0009,0 1px #fff}
.etch .ebGlass {
  color:var(--ebLime); display:grid; grid-template-columns:min(26%,136px) 1fr minmax(82px,17%);
  align-items:center; gap:clamp(4px,2cqi,18px); min-height:110px;
  padding:6px clamp(5px,2cqi,16px); border:4px solid #242a2c; border-radius:8px 8px 22px 8px;
  background:linear-gradient(170deg,#ffffff16 34%,transparent 34.3%),linear-gradient(90deg,#061008ab,#0b1c0d69 35%,#08170deb 84%),
    var(--cascade) center 49%/cover no-repeat, #102011;
  box-shadow:inset 0 3px 7px #000,inset 0 -1px 1px #6e7e64,0 -2px 1px #000b,0 2px 1px #fff;
  font:bold 11px/1.25 monospace; text-shadow:0 1px 2px black
}
.etch .ebGlass svg {display:block; width:100%; overflow:visible}
.etch .ebScope {display:grid; gap:5px; min-width:0}
.etch .ebScope svg {height:61px; background:repeating-linear-gradient(#d6ffa926 0 1px,transparent 1px 13px),
  repeating-linear-gradient(90deg,#dbff902b 0 1px,transparent 1px 15px),#0e1b11b0; border:1px solid #87be624f}
.etch .ebBar {display:flex; gap:6px; align-items:center; font:700 10px/1 monospace}
.etch .ebBar i {height:7px; flex:1; background:
  repeating-linear-gradient(90deg,transparent 0 5px,#132016 5px 7px),
  linear-gradient(90deg,#c3ff28 0 var(--level),#3b4938 var(--level))}
.etch .ebRead {text-align:right; display:grid; gap:2px; color:#edffe7}
.etch .ebRead strong {color:var(--ebLime); font:700 clamp(20px,4.2cqi,30px)/1.2 monospace; text-shadow:0 0 7px #b1ff2c77}
.etch .ebRead b {margin-top:5px; letter-spacing:.04em}
.etch .ebTabs {display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:3px; margin:10px 0}
.etch .ebTabs label,.etch button,.etch :is(select, music-dropdown) {
  position:relative; display:block; min-width:0; max-width:100%; margin:0; padding:4px; cursor:pointer;
  font:bold 12px/1.15 Arial,sans-serif; text-align:center; color:#f0f3f3;
  border:1px solid #181e1f; border-radius:5px; background:linear-gradient(#515858,#252b2d);
  box-shadow:inset 0 1px 1px #ffffff4d,0 2px 1px #0008,0 3px 1px #fff5;
  min-height:32px;
}
.etch .ebTabs label {display:flex; align-items:center; justify-content:center; gap:6px;
  text-transform:uppercase; font:900 clamp(10px,2.2cqi,12px)/1 Arial,sans-serif; min-height:34px; padding:2px}
.etch .ebTabs label:before {content:""; width:5px; height:5px; border-radius:50%; background:#151911; border:1px solid #171914}
.etch .ebTabs label:has(:checked) {color:var(--ebLime); background:linear-gradient(#191d1d,#343b3b); box-shadow:inset 0 2px 4px #0008,0 1px #fff}
.etch .ebTabs label:has(:checked):before {background:var(--ebLime); box-shadow:0 0 4px #bafa18}
.etch .ebTabs input {position:absolute; inset:0; width:100%; height:100%; cursor:pointer; opacity:0; margin:0}
.etch button:hover,.etch :is(select, music-dropdown):hover {border-color:#c4ff57}
.etch button:focus-visible,.etch :is(select, music-dropdown):focus-visible,.etch input:focus-visible,.etch .ebTabs label:has(:focus-visible) {outline:2px solid #4a21bc; outline-offset:1px}
.etch .ebPage {display:none}
.etch .ebPlate:has(.ebT0:checked) .ebGates,.etch .ebPlate:has(.ebT1:checked) .ebPitch,
.etch .ebPlate:has(.ebT2:checked) .ebClocks,.etch .ebPlate:has(.ebT3:checked) .ebSound,
.etch .ebPlate:has(.ebT4:checked) .ebMixer {display:grid; gap:7px}
.etch .ebRow {display:grid; grid-template-columns:52px 1fr 197px; align-items:center; gap:7px;
  border-bottom:1px solid #555d5f66; box-shadow:0 1px #fefefe55; padding-bottom:7px}
.etch .ebRow > b {font:italic 900 14px/1 Arial; text-transform:uppercase; text-shadow:0 1px #fffd}
.etch .ebRow > b i {display:block; height:4px; width:75%; margin-top:4px; background:#262c2e; border-radius:2px; box-shadow:0 1px #fff}
.etch .ebRow > b i.on {background:#d3ff22; box-shadow:0 0 0 1px #4c5323,0 0 6px #d3ff22}
.etch .ebSetup,.etch .ebFields,.etch .ebMix {display:grid; align-items:end; gap:5px; grid-template-columns:1.3fr 1fr 1fr; min-width:0}
.etch .ebPads,.etch .ebNotes {display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); gap:clamp(3px,.6cqi,7px)}
.etch button.ebPad {height:43px; padding:0; color:#e2ebec; font:700 13px monospace; border:1px solid #171919;
  border-radius:6px; background:linear-gradient(#ffffff30 0 45%,transparent 48%),linear-gradient(110deg,#414947,#212527);
  box-shadow:inset 0 0 0 2px #ffffff17,inset 0 -4px 3px #06090c99,0 2px 2px #161919,0 3px 1px #fff}
.etch button.ebPad:before {content:""; display:block; height:5px; width:64%; margin:0 auto 6px; border-radius:2px; background:#141615; box-shadow:0 1px #fff4}
.etch button.ebPad[aria-pressed=true] {background:linear-gradient(#7d8b5b,#343e26 49%,#27321a 51%,#36432b); color:white}
.etch button.ebPad[aria-pressed=true]:before {background:var(--ebLime); box-shadow:0 0 7px #c0ff0b}
.etch button.ebPad.hot[aria-pressed=true] {background:linear-gradient(#a77443,#663921 49%,#532f1d 51%,#6e4a22)}
.etch button.ebPad.hot:before {background:#ffb531; box-shadow:0 0 6px #ffbd4c}
.etch button.ebPad[aria-current=true] {border-color:#fff; box-shadow:inset 0 0 0 1px #fff,0 1px 3px #000}
.etch button.ebPad:disabled {opacity:.49; cursor:default}
.etch .ebFields {grid-template-columns:repeat(auto-fit,minmax(min(100%,99px),1fr)); gap:8px}
.etch .ebField {display:grid; grid-template-columns:minmax(0,1fr); min-width:0; gap:3px; text-align:center; font:bold 11px/1.2 Arial}
.etch .ebField :is(select, music-dropdown) {--drop-focus:#4a21bc; width:100%; padding:2px 1px; font:700 12px monospace; min-height:30px; color:#deffa2; background:#202828}
.etch .ebEdit {background:linear-gradient(#43494b,#242929); border:1px solid #191c1c; padding:7px 5px;
  border-radius:5px; box-shadow:inset 0 1px #ffffff4a,0 1px #fff; color:#f4f6f8}
.etch .ebEdit output {font:700 12px/1.1 monospace; color:var(--ebLime); white-space:nowrap}
.etch .ebEdit input {display:block; width:100%; margin:0; min-width:0; accent-color:#b6e843; cursor:pointer; height:24px}
.etch .ebEdit input.vert {height:76px; writing-mode:vertical-lr; direction:rtl}
.etch .ebFlag {display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:3px 0; font:bold 11px Arial}
.etch .ebFlag b,.etch .ebClock>b {background:#212625; color:white; padding:5px 7px; border-radius:3px; font:bold 11px monospace}
.etch .ebFlag b.live,.etch .ebClock>b.live {color:var(--ebLime)}
.etch .ebFlag b.orange,.etch .ebNotes button.hot[aria-pressed=true] {color:#ffbf42}
.etch .ebNotes>div,.etch .ebClock {display:grid; gap:5px; text-align:center; min-width:0}
.etch .ebNotes>div.current {box-shadow:0 0 0 2px #506625; border-radius:4px}
.etch .ebNotes button[aria-pressed=true],.etch .ebPress[aria-pressed=true] {color:var(--ebLime); background:#181e1d; box-shadow:inset 0 1px 3px #000b,0 1px #fff}
.etch .ebBank {display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px}
.etch .ebMix {grid-template-columns:52px 1fr 1fr minmax(49px,12%) minmax(49px,12%); align-items:center}
.etch .ebGroup {border-top:1px solid #232a2a66; display:grid; gap:6px; padding:5px 0}
.etch .ebGroup > b {text-transform:uppercase; letter-spacing:.09em}
@container (width < 665px) {
  .etch .ebRow {grid-template-columns:54px 1fr; gap:4px 5px}
  .etch .ebPads {grid-row:2; grid-column:1/-1}
  .etch .ebSetup {grid-row:1; grid-column:2}
  .etch .ebSetup label {display:flex; align-items:center; justify-content:end; gap:3px}
  .etch .ebSetup :is(select, music-dropdown) {max-width:76px}
  .etch .ebNotes {grid-template-columns:repeat(4,minmax(0,1fr))}
  .etch .ebMix {grid-template-columns:minmax(52px,1fr) minmax(0,1fr) minmax(0,1fr)}
  .etch .ebMix>b {text-align:center}
  .etch .ebMix label:nth-child(2) {grid-column:2; grid-row:1/4}
  .etch .ebMix label:nth-child(3) {grid-column:3; grid-row:1/4}
}
@container (width < 425px) {
  .etch .ebGlass {grid-template-columns:76px 1fr; gap:6px; min-height:90px}
  .etch .ebScope svg {height:42px}
  .etch .ebRead {grid-column:1/-1; display:flex; align-items:center; justify-content:space-between; gap:3px; font-size:10px}
  .etch .ebRead b {margin:0}
  .etch .ebSetup label {display:grid; justify-content:stretch}
  .etch .ebTabs label:before {display:none}
  .etch .ebTabs label {font-size:clamp(9px,4cqi,11px); letter-spacing:-.03em}
  .etch .ebBank {grid-template-columns:repeat(3,minmax(0,1fr))}
  .etch .ebRow {grid-template-columns:47px minmax(0,1fr)}
  .etch .ebRow > b {font-size:13px}
}
`

function noteName(note: number) {
  return (
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][note % 12]! +
    (Math.floor(note / 12) - 1)
  )
}

function face(f: Face) {
  const { html, svg, patch: p, change, tick, tempo } = f
  const { pulses } = schedule(p, f)
  const index = pulses.findLastIndex(pulse => pulse.at <= tick)
  const pulse = pulses[index]
  const seconds = (tick * 15) / tempo
  const alter = (key: string, value: number) => change({ [key]: value })
  const head = (i: number) => pulse?.heads[i] ?? -1
  function field(key: string) {
    return dials.find(d => d.key === key)!
  }
  function select(key: string, label: string) {
    const d = field(key)
    const options = d.choices ?? Array.from({ length: d.max - d.min + 1 }, (_, i) => String(i + d.min))
    const choices = key.endsWith('Src')
      ? options.map((option, i) => option + '÷' + (pulse?.periods[i] ?? p['div' + i]))
      : options
    return html`<label class="ebField">${label}${choiceMenu(html, { ...d, choices }, p[key]!, n => alter(key, n))}</label>`
  }
  function slider(key: string, label?: string, vert = false) {
    const d = field(key),
      value = p[key]!
    const scale = d.unit === 'cHz' ? 100 : 1
    const text = key.startsWith('note')
      ? noteName(value)
      : key === 'reset' && !value
        ? 'Off'
        : key === 'gate' && !value
          ? 'Input'
          : scale === 100
            ? (value / 100).toFixed(2) + ' Hz'
            : value + (d.unit === 'pulses' ? '' : (d.unit ?? ''))
    return html`<label class="ebField ebEdit">${label ?? d.label}
      <output>${text}</output>
      <input type="range" class=${vert ? 'vert' : ''} aria-label=${d.label} aria-valuetext=${text}
        min=${d.min / scale} max=${d.max / scale} step=${d.step / scale} .value=${String(value / scale)}
        @input=${(e: Event) => alter(key, Math.round((e.currentTarget as HTMLInputElement).valueAsNumber * scale))}>
    </label>`
  }
  function toggle(key: string, label: string, cell?: number) {
    const mask = cell === undefined ? 1 : 1 << cell
    const name = field(key).label + (cell === undefined ? '' : ' ' + (cell + 1))
    return html`<button type="button" class=${key === 'slide' ? 'hot' : 'ebPress'}
      aria-label=${name} title=${name} aria-pressed=${String(Boolean(p[key]! & mask))}
      @click=${() => alter(key, p[key]! ^ mask)}>${label}</button>`
  }
  function hold(key: string) {
    const id = key + 'Hold'
    const held = p[id]! >= 0
    return html`<button type="button" class="ebPress" aria-label=${'Hold ' + field(key + 'Rate').label}
      aria-pressed=${String(held)} @click=${() => {
        const t = (Math.max(0, f.now?.() ?? tick) * 15) / tempo
        alter(id, held ? -1 : Math.floor(phase(p, key, t) * 10000))
      }}>${held ? 'Held' : 'Hold'}</button>`
  }
  const setup = (key: string) =>
    html`${select(key + 'Src', 'Tap')}${select(key + 'Stage', 'Stage')}${select(key + 'Span', 'Steps')}`
  function pad(key: string, i: number, j: number) {
    const bit = key + 'Bits',
      pop = key + 'Pop'
    const on = lit(p[bit]!, j),
      hot = on && lit(p[pop]!, j)
    const state = hot ? 'accent' : on ? 'hit' : 'rest'
    const name = labels[i] + ' ' + (j + 1) + ' · ' + state
    return html`<button class=${'ebPad' + (hot ? ' hot' : '')}
      type="button" aria-label=${name} title=${name} aria-current=${String(head(i) === j)} aria-pressed=${String(on)}
      ?disabled=${j >= p[key + 'Span']!} @click=${() => {
        const mask = 1 << j
        change({
          [bit]: hot ? p[bit]! & ~mask : p[bit]! | mask,
          [pop]: on && !hot ? p[pop]! | mask : p[pop]! & ~mask,
        })
      }}>${j + 1}</button>`
  }
  function ring(i: number, radius: number) {
    const key = rows[i]!,
      n = p[key + 'Span']!
    const sweep = tau / n
    const dash = (tau * radius) / n
    return svg`<g transform="translate(60 60) rotate(-90)">
      ${Array.from({ length: n }, (_, j) => {
        const on = lit(p[key + 'Bits']!, j)
        const color = on ? (lit(p[key + 'Pop']!, j) ? '#ffaf31' : '#b8fa16') : '#405441'
        const theta = (j + 0.5) * sweep
        return svg`<circle cx="0" cy="0" r=${radius} fill="none" stroke=${color}
          stroke-width=${j === head(i) ? 12 : 8} stroke-dasharray=${(dash - 4) + ' ' + n * dash} transform=${'rotate(' + ((j * 360) / n + 2) + ')'} />
          ${head(i) === j ? svg`<circle cx=${Math.cos(theta) * radius} cy=${Math.sin(theta) * radius} r="3.8" fill="#fff" stroke="#223" />` : null}`
      })}
    </g>`
  }
  // The scope shows the two oscillators at their current blend, before filtering.
  const mix = clamp((p.mix! + Math.sin(tau * phase(p, 'morph', seconds)) * p.morphDepth!) / 100)
  const trace = Array.from({ length: 201 }, (_, j) => {
    const x = j / 100
    const a = (x * 2 ** ((p.oscA! + 24) / 12)) % 1
    const b = (x * 2 ** ((p.oscB! + 24) / 12) + 0.23) % 1
    return j + ',' + (26 - 23 * (saw(a, 0.01) * (1 - mix) + square(b, 0.01) * mix * 0.76)).toFixed(1)
  }).join(' ')
  // Meter the routed trigger levels. The channel's audio meter follows the synth.
  const bars = [0, 0]
  for (const hit of pulse?.hits ?? []) {
    const pair = pan(p, voices[hit.lane!]!)
    for (const i of [0, 1]) bars[i] = bars[i]! + (pair[i]! * hit.velocity) / 127
  }
  return html`<style>${css}</style>
    <div class="etch"><div class="ebPlate">
      <div class="ebName">EB–04<span></span>POLYRHYTHM</div>
      <div class="ebGlass">
        <svg viewBox="0 0 120 120" role="img" aria-label="Outer kick and inner hat steps">
          <circle cx="60" cy="60" r="59" fill="#080f09cc" stroke="#99ad74"/>
          ${ring(0, 50)}${ring(1, 34)}
          <text x="60" y="68" font-size="24" text-anchor="middle" fill="#ddff8e">${String(index + 1).padStart(2, '0')}</text>
        </svg>
        <div class="ebScope">
          <svg viewBox="0 0 200 52" preserveAspectRatio="none" role="img" aria-label="Acid oscillators before filter">
            <polyline points=${trace} fill="none" stroke="#c1ff3f" stroke-width="1.25" vector-effect="non-scaling-stroke" />
          </svg>
          ${bars.map(
            (level, i) => html`<div class="ebBar" title="Trigger level">${i ? 'R' : 'L'}
            <i style=${'--level:' + Math.round(100 * clamp(p.sum ? (bars[0]! + bars[1]!) / 2 : level)) + '%'}></i></div>`,
          )}
        </div>
        <div class="ebRead"><span>${p.clock ? 'NOTE IN' : 'EXT · 1/16'}</span>
          <strong>${Number(tempo.toFixed(2))}</strong>BPM
          <b>${pulse?.reset ? 'RESET' : 'STEP ' + (head(5) + 1)}</b>
        </div>
      </div>
      <div class="ebTabs" role="radiogroup" aria-label="Etch Box editor">
        ${['Gates', 'Pitch', 'Clock', 'Sound', 'Mix'].map(
          (title, i) => html`<label>
          <input type="radio" name=${'etchView' + f.channel} class=${'ebT' + i} ?checked=${i === 0}>${title}</label>`,
        )}
      </div>
      <div class="ebPage ebGates">
        ${rows.slice(0, 5).map(
          (key, i) => html`<div class="ebRow">
          <b>${labels[i]}<i class=${(i === 4 ? (pulse?.route ?? -1) >= 0 : pulse?.hits.some(h => h.lane === i)) ? 'on' : ''}></i></b>
          <div class="ebPads">${steps.map(j => pad(key, i, j))}</div>
          <div class="ebSetup">${setup(key)}</div>
        </div>`,
        )}
        <div class="ebFlag"><b>REST</b><b class="live">HIT</b><b class="orange">ACCENT</b>
          Split · ${pulse?.route === 1 ? 'Hat' : pulse?.route === 3 ? 'Rim' : 'Idle'}</div>
        <div class="ebFields">${slider('duck')}${slider('mutation')}${slider('seed')}</div>
      </div>
      <div class="ebPage ebPitch">
        <div class="ebFields">${setup('pitch')}${select('travel', 'Order')}</div>
        <div class="ebNotes">
          ${steps.map(
            i => html`<div class=${i === head(5) ? 'current' : ''}>
            ${slider('note' + i, 'P' + (i + 1), true)}${slider('vel' + i, 'Vel')}
            ${toggle('latch', 'Gate', i)}${toggle('slide', 'Glide', i)}
          </div>`,
          )}
        </div>
        <div class="ebFields">${slider('gate')}${slider('glide')}</div>
      </div>
      <div class="ebPage ebClocks">
        <div class="ebFields">${select('clock', 'Pulse source')}${slider('reset', 'Reset pulses')}${slider('shiftRate')}${hold('shift')}</div>
        ${['Count up', 'Count down'].map(
          (name, k) => html`<div class="ebGroup"><b>${name}</b>
          <div class="ebBank">${sockets.slice(k * 6, k * 6 + 6).map((socket, j) => {
            const i = k * 6 + j
            return html`<div class="ebClock"><b class=${pulse?.active[i] ? 'live' : ''}>${socket} ÷${pulse?.periods[i] ?? p['div' + i]}</b>
              ${slider('div' + i, 'Divide')}${slider('mod' + i, 'Motion')}</div>`
          })}</div></div>`,
        )}
      </div>
      <div class="ebPage ebSound">
        ${[
          ['body', 'snap', 'blend', 'bend'],
          ['hatTone', 'hatCut', 'hatMix', 'hatTail', 'metalRate', 'metalDepth'],
          ['oscA', 'oscB', 'mix', 'fall', 'morphRate', 'morphDepth'],
          ['rimPitch', 'ring'],
        ].map(
          (keys, i) =>
            html`<div class="ebGroup"><b>${labels[i]}</b><div class="ebFields">
            ${keys.map(key => slider(key))}${i === 1 ? hold('metal') : i === 2 ? hold('morph') : null}</div></div>`,
        )}
      </div>
      <div class="ebPage ebMixer">
        ${voices.map(
          (key, i) => html`<div class="ebMix"><b>${labels[i]}</b>
          ${slider(key + 'Level', 'Level')}${slider(key + 'Pan', 'Pan')}${toggle(key + 'Mute', 'Mute')}${toggle(key + 'Mono', 'Mono')}</div>`,
        )}
        ${select('sum', 'Stereo output')}
      </div>
    </div></div>`
}

export const device: Device = {
  id: 'etchbox',
  title: 'Etch Box',
  kind: 'generator',
  accent: '#c3ff28',
  surface: '#252b2d',
  help: 'Kick and hat meet on the outer and inner rings. Split sends extra hits to the hat or rim. The pitch row drives the kick and acid together.',
  dials: [...dials, soundVersion],
  presets: [
    { name: 'Aluminium Run', patch: {} },
    {
      name: 'Seven Bells',
      patch: {
        div0: 3,
        div6: 7,
        kickBits: 255,
        hatBits: 255,
        kickSpan: 3,
        hatSpan: 7,
        acidSpan: 5,
        acidBits: 21,
        pitchSpan: 7,
        travel: 2,
        rimBits: 13,
        splitBits: 0,
        duck: 96,
        impact: 100,
        hatTail: 372,
        hatCut: 4021,
        hatMix: 21,
        rimPitch: 780,
        ring: 310,
        cut: 163,
        res: 71,
        fall: 415,
        note1: 43,
        note2: 48,
        note3: 34,
        note4: 39,
        note5: 41,
        note6: 31,
      },
    },
    {
      name: 'Corrosion',
      patch: {
        div0: 1,
        kickBits: 73,
        kickSpan: 7,
        hatSpan: 5,
        hatBits: 27,
        hatStage: 2,
        hatTail: 61,
        hatTone: 1372,
        hatMix: 10,
        metalDepth: 89,
        metalRate: 2130,
        pitchSpan: 8,
        travel: 3,
        note1: 48,
        note4: 53,
        acidBits: 237,
        acidPop: 201,
        acidLevel: 70,
        cut: 932,
        res: 94,
        sweep: -23,
        oscB: -24,
        mix: 64,
        morphDepth: 61,
        morphRate: 3374,
        drive: 81,
        slide: 254,
        glide: 142,
        bend: 34,
        shiftRate: 62,
        splitSrc: 1,
        div1: 3,
        mod1: 2,
        splitBits: 31,
        prob: 72,
        rimBits: 0,
      },
    },
    {
      name: 'Slow Distillate',
      patch: {
        kickSrc: 8,
        kickSpan: 3,
        kickBits: 5,
        body: 701,
        snap: 268,
        blend: 49,
        bend: 9,
        acidSrc: 7,
        hatBits: 5,
        hatSpan: 6,
        rimSpan: 5,
        rimBits: 18,
        ring: 355,
        rimPitch: 253,
        splitSrc: 0,
        prob: 17,
        pitchSrc: 7,
        pitchSpan: 8,
        travel: 5,
        acidBits: 119,
        oscA: -36,
        oscB: -24,
        cut: 212,
        res: 59,
        drive: 21,
        sweep: 29,
        fall: 795,
        gate: 92,
        mix: 12,
        morphRate: 22,
        morphDepth: 42,
        slide: 255,
        hatTone: 322,
        hatMix: 82,
        hatTail: 410,
        metalRate: 117,
        seed: 776,
        mutation: 7,
      },
    },
  ],
  process(p, score) {
    return { notes: schedule(p, score).notes }
  },
  render,
  face,
}
