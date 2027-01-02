import { captures } from '@waterfallmusic/sdk/devices/cycles'
import type { AudioFrame, Device, Dial, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'
import { inputNotes } from '@waterfallmusic/sdk/devices/types'
import { holdPointer } from '@waterfallsim/sdk/input/pointer'

const tau = 2 * Math.PI
const limit = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const mix = (x: number, y: number, u: number) => x + u * (y - x)
const materials = ['Pearl', 'Reed', 'Alloy']
const divisions = [2, 4, 8, 16, 32]
const pct = (key: string, label: string, value: number): Dial => ({
  key,
  label,
  min: 0,
  max: 100,
  step: 1,
  value,
  unit: '%',
})
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  key,
  label,
  min: 0,
  max: choices.length - 1,
  step: 1,
  value,
  choices,
})
const dials: Dial[] = [
  pct('strike', 'Strike', 71),
  { key: 'ring', label: 'Ring', min: 40, max: 1200, step: 10, value: 340, unit: 'ms' },
  pct('bloom', 'Bloom', 73),
  { key: 'release', label: 'Release', min: 10, max: 2000, step: 10, value: 480, unit: 'ms' },
  { ...choice('material', 'Body', materials), advanced: true },
  pct('position', 'Wave', 36),
  pct('motion', 'Travel', 46),
  choice('period', 'Scan cycle', ['1/8', '1/4', '1/2', '1 bar', '2 bars'], 2),
  { ...choice('hold', 'Scan', ['Moving', 'Fixed']), advanced: true },
  { key: 'interval', label: 'Twin pitch', min: -12, max: 12, step: 1, value: 0, unit: 'st' },
  { key: 'fine', label: 'Twin fine', min: -30, max: 30, step: 1, value: 8, unit: 'ct' },
  pct('couple', 'Cross FM', 14),
  pct('light', 'Brightness', 64),
  pct('peak', 'Resonance', 28),
  pct('width', 'Width', 84),
  choice('priority', 'Voices', ['Six', 'Highest']),
  { key: 'glide', label: 'Glide', min: 0, max: 400, step: 5, value: 55, unit: 'ms' },
  { key: 'seed', label: 'Pick seed', min: 1, max: 127, step: 1, value: 29 },
  pct('echo', 'Echo', 22),
  choice('spacing', 'Delay time', ['105 ms', '210 ms', '1/16', '1/8', '3/16', 'First gate'], 3),
  pct('sweep', 'Time drift', 24),
  choice('shift', 'Tap change', ['Slide', 'Dissolve']),
  choice('pong', 'Returns', ['Parallel', 'Alternate'], 1),
  pct('feedback', 'Feedback', 45),
  pct('shade', 'Echo shade', 53),
  pct('room', 'Chamber', 28),
  pct('tide', 'Air motion', 34),
]

// Each voice has two independent vibrating lines and two periodic bodies.
// Build the three timbres from partial ratios. Blend the quiet and bright
// endpoints continuously, removing partials above the voice's usable band.
const size = 512
// The opening and sustained spectra share the same fundamental. Keeping
// the two endpoints separate makes travel scan through the recorded attack.
function weights(material: number, frame: number) {
  const take = captures[[3, 1, 4][material]!]!
  return Array.from({ length: 12 }, (_, j) => {
    const offset = frame * 64 + j * 2
    return Math.hypot(take[offset]!, take[offset + 1]!)
  })
}
const colors = materials.map((_, i) => weights(i, 0))
const sustained = materials.map((_, i) => weights(i, 10))
function bank(material: number, partials: number) {
  const dark = new Float32Array(size + 1)
  const bright = new Float32Array(size + 1)
  const coeff = colors[material]!
  for (let i = 0; i < size; i++) {
    const phase = (tau * i) / size
    for (let k = 1; k <= partials; k++) {
      const harmonic = Math.sin(k * phase)
      dark[i] = dark[i]! + (sustained[material]![k - 1]! * harmonic) / (k * k)
      bright[i] = bright[i]! + coeff[k - 1]! * harmonic
    }
  }
  return { dark, bright }
}

const previews = materials.map((_, i) => bank(i, 12))

function strand(
  rate: number,
  hz: number,
  startHz: number,
  glide: number,
  seed: number,
  table: ReturnType<typeof bank>,
  ring: number,
  minimumHz: number,
  factor: number,
) {
  const count = Math.ceil(rate / Math.min(minimumHz, startHz)) + 4
  const line = new Float32Array(count)
  let state = seed || 1
  let mean = 0
  for (let i = 0; i < count; i++) {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    const angle = (tau * (i - count) * startHz) / rate
    const v = 0.66 * Math.sin(angle) + 0.22 * Math.sin(3 * angle) + (0.4 * state) / 2147483648
    line[i] = v
    mean += v / count
  }
  for (let i = 0; i < count; i++) line[i] = line[i]! - mean
  let head = 0,
    previous = 0,
    phase = 0
  const loss = Math.exp(-1 / (ring * hz))
  let string = 0,
    body = 0
  return {
    get string() {
      return string
    },
    get body() {
      return body
    },
    step(age: number, wave: number, fm: number, pitchHz: number) {
      const target = limit(pitchHz * factor, 4, rate * 0.43)
      const f = age < glide ? startHz + age * ((target - startHz) / glide) : target
      // Subtract the loop filter's group delay before fractional interpolation.
      let read = head - rate / f + 0.32
      if (read < 0) read += count
      const j = Math.floor(read)
      string = mix(line[j]!, line[j + 1 === count ? 0 : j + 1]!, read - j)
      line[head] = loss * mix(string, previous, 0.32)
      previous = string
      head = head + 1 === count ? 0 : head + 1
      const cursor = phase + fm
      const x = size * (cursor - Math.floor(cursor))
      const k = Math.floor(x)
      const a = mix(table.dark[k]!, table.dark[k + 1]!, x - k)
      const b = mix(table.bright[k]!, table.bright[k + 1]!, x - k)
      body = mix(a, b, wave)
      phase += f / rate
      if (phase >= 1) phase -= 1
    },
  }
}

function filter(rate: number, cut: number, resonance: number) {
  // Trapezoidal state-variable low pass with a bounded damping term.
  const g = Math.tan(Math.PI * Math.min(0.42, cut / rate))
  const k = 1.85 - 1.53 * resonance
  const a = 1 / (1 + g * (g + k))
  let bp = 0,
    lp = 0
  return (x: number) => {
    const b = a * (bp + g * (x - lp))
    const l = lp + g * b
    bp = 2 * b - bp
    lp = 2 * l - lp
    return l
  }
}

interface Strike {
  at: number
  end: number
  stop: number
  releaseEnd?: number
  hit: Hit
  from: number
}
const bend = (n: Hit, v = n.bend ?? 0) => limit(Number.isFinite(v) ? v : 0, -24, 24)
function pitch(n: Hit, phase = 0) {
  const curve = n.curves?.bend
  if (!curve?.length) return n.note + bend(n)
  const at = limit(phase) * (curve.length - 1)
  const lo = Math.floor(at)
  return n.note + mix(bend(n, curve[lo]), bend(n, curve[Math.ceil(at)]), at - lo)
}
function schedule(frame: AudioFrame, p: Patch) {
  const scale = (frame.rate * 15) / frame.tempo
  const tail = Math.round((p.release! * frame.rate) / 1000)
  const notes = inputNotes(frame)
    .filter(
      n =>
        Number.isFinite(n.at + n.length + n.note + n.velocity + (n.bend ?? 0)) &&
        n.velocity > 0 &&
        n.note >= 0 &&
        n.note <= 127 &&
        n.at >= 0 &&
        n.length > 0 &&
        n.at < frame.length,
    )
    .map(hit => ({
      hit,
      at: Math.round(hit.at * scale),
      end: Math.round(Math.min(frame.length, hit.at + hit.length) * scale),
    }))
    .filter(n => n.end > n.at)
    .sort((a, b) => a.at - b.at || a.hit.note - b.hit.note)
  const played: Strike[] = []
  if (p.priority) {
    // At releases the highest surviving key takes the line back.
    const points = [...new Set(notes.flatMap(n => [n.at, n.end]))].sort((a, b) => a - b)
    for (const at of points) {
      let best: (typeof notes)[number] | undefined
      for (const n of notes) if (n.at <= at && n.end > at && (!best || n.hit.note >= best.hit.note)) best = n
      const last = played.at(-1)
      if (!best || (last && best.hit === last.hit && last.end > at)) continue
      const linked = last && last.end >= at
      if (linked) {
        last.end = at
        last.stop = at + Math.round(0.003 * frame.rate)
      }
      played.push({
        ...best,
        at,
        stop: best.end + tail,
        from: linked
          ? pitch(last.hit, (at / scale - last.hit.at) / last.hit.length)
          : pitch(best.hit, (at / scale - best.hit.at) / best.hit.length),
      })
    }
  } else {
    const voices: Strike[] = []
    for (const n of notes) {
      const last = played.at(-1)
      const from =
        last && last.at < n.at && last.end > n.at
          ? pitch(last.hit, (n.hit.at - last.hit.at) / last.hit.length)
          : pitch(n.hit)
      const next = { ...n, stop: n.end + tail, from }
      if (voices.length === 6) {
        voices.sort((a, b) => a.stop - b.stop || a.at - b.at)
        const stolen = voices.shift()!
        // A note in release has already sounded part of its original
        // envelope. Fade it from that level only when the new key arrives.
        const cut = n.at + Math.round(0.002 * frame.rate)
        if (stolen.end < n.at && cut < stolen.stop) stolen.releaseEnd = stolen.stop
        stolen.stop = Math.min(stolen.stop, cut)
        stolen.end = Math.min(stolen.end, n.at)
      }
      voices.push(next)
      played.push(next)
    }
  }
  // Simultaneous voice steals can erase a gate before it sounds.
  // Exclude those strikes from both playback and First gate timing.
  return played.filter(strike => strike.end > strike.at)
}

function scan(p: Patch, tick: number) {
  const cycle = divisions[Math.round(p.period!)]!
  return limit(0.01 * p.position! + (p.hold ? 0 : 0.005 * p.motion! * Math.sin((tau * tick) / cycle)))
}

function play(p: Patch, f: AudioFrame, events: Strike[]) {
  const { rate, left, right, root } = f
  const tables = new Map<number, ReturnType<typeof bank>>()
  const ratio = 2 ** ((p.interval! + p.fine! * 0.01) / 12)
  const width = 0.005 * p.width!
  const ring = 0.001 * p.ring!
  const tick = f.tempo / (rate * 15)
  for (const e of events) {
    const stop = Math.min(e.stop, left.length)
    if (stop <= e.at || e.end <= e.at) continue
    const hit = e.hit
    // Size both delay lines for the lowest bend and band-limit for the highest.
    // A key returning after a higher key releases resumes its original gesture.
    const moving = (hit.curves?.bend?.length ?? 0) > 1
    const hz = root * 2 ** ((pitch(hit, (e.at * tick - hit.at) / hit.length) - 69) / 12)
    let minHz = hz,
      maxHz = hz
    if (moving)
      for (const point of hit.curves!.bend!) {
        const value = root * 2 ** ((hit.note + bend(hit, point) - 69) / 12)
        minHz = Math.min(minHz, value)
        maxHz = Math.max(maxHz, value)
      }
    const from = root * 2 ** ((e.from - 69) / 12)
    const seed = Math.imul(p.seed! + hit.note * 131 + Math.floor(hit.at * 4096), 0x9e3779b1)
    const make = (factor: number, index: number) => {
      const to = limit(hz * factor, 4, rate * 0.43)
      const start = p.glide ? limit(from * factor, 4, rate * 0.43) : to
      const limitHz = Math.max(limit(maxHz * factor, 4, rate * 0.43), start)
      const harmonics = limit(Math.floor((rate * 0.45) / limitHz), 1, 12)
      const key = 13 * ((Math.round(p.material!) + index) % 3) + harmonics
      const table = tables.get(key) ?? bank(Math.floor(key / 13), harmonics)
      tables.set(key, table)
      return strand(
        rate,
        to,
        start,
        Math.round(rate * p.glide! * 0.001),
        seed ^ (index * 0x7fa37c53),
        table,
        ring,
        limit(minHz * factor, 4, rate * 0.43),
        factor,
      )
    }
    const a = make(1, 0),
      b = make(ratio, 1)
    const gain = 0.29 * limit(hit.velocity / 127)
    const cut = limit(hz * (1.4 + 28 * (0.01 * p.light!) ** 2), 110, rate * 0.42)
    const lowA = filter(rate, cut, 0.01 * p.peak!),
      lowB = filter(rate, cut, 0.01 * p.peak!)
    const fm =
      0.00092 * p.couple! * limit(((0.44 * rate) / Math.max(maxHz, from) / Math.max(1, ratio) - 1) / 5)
    const follow = 1 - Math.exp(-1 / (0.009 * rate))
    const releaseEnd = e.releaseEnd ?? e.stop
    const fade = 1 / Math.max(1, releaseEnd - e.end)
    const stealFade = e.releaseEnd === undefined ? 0 : Math.round(0.002 * rate)
    const pick = 0.01 * p.strike!,
      swell = 0.01 * p.bloom!
    let power = 0.3,
      crest = 0.3,
      wave = scan(p, e.at * tick),
      delta = 0
    for (let i = e.at; i < stop; i++) {
      const age = i - e.at
      if ((age & 31) === 0) delta = (scan(p, (i + 32) * tick) - wave) / 32
      const old = a.body
      const pitchHz = moving ? root * 2 ** ((pitch(hit, (i * tick - hit.at) / hit.length) - 69) / 12) : hz
      a.step(age, wave, b.body * fm, pitchHz)
      b.step(age, 1 - wave, -old * fm, pitchHz)
      wave += delta
      power += follow * (0.5 * (a.string * a.string + b.string * b.string) - power)
      crest = Math.max(crest, power)
      const transfer = 1 - Math.sqrt(power / crest)
      const body = swell * (0.18 + 0.82 * transfer)
      const v1 = lowA(a.string * pick + body * a.body)
      const v2 = lowB(b.string * pick + body * b.body)
      let release = limit((releaseEnd - i) * fade)
      if (i > e.stop - stealFade) release *= (e.stop - i) / stealFade
      const level = gain * limit(age / (0.002 * rate)) * release * release
      const mid = 0.5 * (v1 + v2) * level
      const side = width * (v1 - v2) * level
      left[i] = left[i]! + mid + side
      right[i] = right[i]! + mid - side
    }
  }
}

function echo(p: Patch, f: AudioFrame, first: Strike) {
  if (!p.echo) return
  const { left, right, rate } = f
  const step = 15 / f.tempo
  const time = [0.105, 0.21, step, step * 2, step * 3, (first.end - first.at) / rate][Math.round(p.spacing!)]!
  // The two fixed taps dissolve without a moving read head.
  const center = limit(time * rate, 3, rate * 2)
  const offset = Math.min(center * 0.12, rate * 0.019) * p.sweep! * 0.01
  const n = Math.ceil(center + offset) + 3
  const lines = [new Float32Array(n), new Float32Array(n)]
  const high = 1 - Math.exp((-tau * (30 + 3 * p.shade!)) / rate)
  const low = 1 - Math.exp((-tau * limit(14500 * 2 ** (-p.shade! * 0.04), 120, rate * 0.44)) / rate)
  const wet = p.echo! * 0.01
  const feedback = p.feedback! * 0.0084
  const lp = [0, 0],
    hp = [0, 0]
  function tap(buffer: Float32Array, at: number) {
    const v = at < 0 ? at + n : at
    const a = Math.floor(v)
    return mix(buffer[a]!, buffer[a + 1 === n ? 0 : a + 1]!, v - a)
  }
  let head = 0
  for (let i = 0; i < left.length; i++) {
    const t = 0.5 + 0.5 * Math.sin((tau * i) / (rate * step * 12))
    for (let c = 0; c < 2; c++) {
      const line = lines[c]!
      const a = head - center
      const value = p.shift
        ? mix(tap(line, a + offset), tap(line, a - offset), t)
        : tap(line, a + offset * (1 - 2 * t))
      hp[c] = hp[c]! + high * (value - hp[c]!)
      lp[c] = lp[c]! + low * (value - hp[c]! - lp[c]!)
    }
    const l = left[i]!,
      r = right[i]!
    lines[0]![head] = (p.pong ? 0.5 * (l + r) : l) + feedback * lp[p.pong ? 1 : 0]!
    lines[1]![head] = (p.pong ? 0 : r) + feedback * lp[p.pong ? 0 : 1]!
    left[i] = l + wet * lp[0]!
    right[i] = r + wet * lp[1]!
    head = head + 1 === n ? 0 : head + 1
  }
}

function chamber(p: Patch, f: AudioFrame) {
  if (!p.room) return
  const { left, right, rate } = f
  const pipes = [17.9, 23.7, 29.3, 31.9, 37.1, 41.1, 43.7, 48.9].map(
    ms => new Float32Array(Math.max(2, Math.round(rate * ms * 0.001))),
  )
  const memory = new Float64Array(8)
  const index = new Uint32Array(8)
  const wet = p.room! * 0.006
  const loss = 0.58 + 0.0025 * p.room!
  const cutoff = 1 - Math.exp((-tau * 4600) / rate)
  // Reflect the filtered returns about their mean. This orthogonal scatter
  // preserves energy before loss. Slow rotation only changes the stereo taps.
  for (let i = 0; i < left.length; i++) {
    let sum = 0,
      x = 0,
      y = 0
    for (let j = 0; j < 8; j++) {
      const v = memory[j]! + cutoff * (pipes[j]![index[j]!]! - memory[j]!)
      memory[j] = v
      sum += v
      x += j & 2 ? v : -v
      y += j & 4 ? v : -v
    }
    for (let j = 0; j < 8; j++) {
      const buffer = pipes[j]!,
        pos = index[j]!
      const source = j & 1 ? left[i]! : right[i]!
      buffer[pos] = 0.25 * source * (j === 3 || j === 6 ? -1 : 1) + loss * (sum * 0.25 - memory[j]!)
      index[j] = pos + 1 === buffer.length ? 0 : pos + 1
    }
    const angle = p.tide! * 0.01 * Math.sin((tau * 0.06 * i) / rate)
    const c = Math.cos(angle) * wet,
      s = Math.sin(angle) * wet
    left[i] = left[i]! + x * c - y * s
    right[i] = right[i]! + y * c + x * s
  }
}

function render(p: Patch, f: AudioFrame) {
  const { left, right } = f
  left.fill(0)
  right.fill(0)
  if (
    !left.length ||
    !f.notes.length ||
    !Number.isFinite(f.rate + f.root + f.tempo) ||
    f.rate < 1000 ||
    f.root <= 0 ||
    f.tempo <= 0
  )
    return
  const strikes = schedule(f, p)
  if (!strikes.length) return
  const size = left.length
  const { opening } = f
  // A repeating pass rings on past its end, for at most one more pass.
  const tail = opening ? Math.min(size, Math.round(f.rate * 3)) : 0
  const wet = tail ? { ...f, left: new Float32Array(size + tail), right: new Float32Array(size + tail) } : f
  play(p, wet, strikes)
  echo(p, wet, strikes[0]!)
  chamber(p, wet)
  const edge = Math.max(1, Math.round(f.rate * 0.002))
  if (!opening) {
    for (let i = 0; i < size; i++) {
      const fade = limit((size - 1 - i) / edge)
      left[i] = Math.tanh(left[i]!) * fade
      right[i] = Math.tanh(right[i]!) * fade
    }
    return
  }
  for (let i = 0; i < size; i++) {
    const l = wet.left[i]!,
      r = wet.right[i]!
    opening.left[i] = Math.tanh(l)
    opening.right[i] = Math.tanh(r)
    // The first pass runs straight into this tail, and so does every later one.
    const fold = i < tail ? limit((tail - 1 - i) / edge) : 0
    left[i] = Math.tanh(l + (fold && fold * wet.left[size + i]!))
    right[i] = Math.tanh(r + (fold && fold * wet.right[size + i]!))
  }
}

function face({ html, svg, patch: p, change, tick, tempo, notes }: Face) {
  const x = 22 + (316 * (p.ring! - 40)) / 1160
  const y = 121 - p.bloom!
  const wave = scan(p, Math.max(tick, 0))
  const active = notes
    .filter(n => n.at <= tick && tick < n.at + n.length)
    .sort((a, b) => (p.priority ? a.note - b.note : a.at - b.at))
    .at(-1)
  const time = active ? ((tick - active.at) * 15000) / tempo : 0
  const edit = (e: PointerEvent) => {
    const target = e.currentTarget as HTMLElement
    if (!holdPointer(e)) return
    const box = target.getBoundingClientRect()
    const dx = (360 * (e.clientX - box.left)) / box.width
    const dy = (142 * (e.clientY - box.top)) / box.height
    change({
      ring: 40 + 10 * Math.round(116 * limit((dx - 22) / 316)),
      bloom: Math.round(limit(121 - dy, 0, 100)),
    })
  }
  const keyboard = (e: KeyboardEvent) => {
    const h = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const v = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    if (!h && !v) return
    e.preventDefault()
    e.stopPropagation()
    change({ ring: limit(p.ring! + 10 * h, 40, 1200), bloom: limit(p.bloom! + v, 0, 100) })
  }
  // The contours show the idealized exchange before damping and release.
  const points = Array.from({ length: 81 }, (_, i) => {
    const start = Math.exp(-(40 + i * 14.5) / p.ring!)
    return { x: 22 + i * 3.95, a: 121 - p.strike! * start, b: 121 - p.bloom! * (1 - 0.82 * start) }
  })
  const outline = (key: 'a' | 'b') => points.map(v => v.x.toFixed(1) + ',' + v[key].toFixed(1)).join(' ')
  return html`
    <style>
      .glassfin-shell{
        container-type:inline-size;box-sizing:border-box;min-width:0;position:relative;isolation:isolate;
        color:#edfdff;background:linear-gradient(170deg,#e7fcff77,transparent 14% 77%,#c7feff36),
        linear-gradient(100deg,#091a39,#316483 18%,#154468 35%,#071c3b 66%,#25506d 86%,#0e233e);
        border:1px solid #081326;border-radius:26px 10px 26px 10px;
        padding:clamp(8px,1.35cqi,15px);display:grid;gap:8px;
        font:700 12px/1.25 Arial,sans-serif;
        box-shadow:inset 0 1px 2px white,inset 0 0 1px 3px #d4f8ff4d,inset 0 -4px 1px #0006,0 3px 4px #0009
      }
      .glassfin-shell::before{content:"";position:absolute;inset:3px;z-index:-1;border-radius:inherit;
        background:linear-gradient(140deg,transparent 20%,#e3f5ff15 21% 39%,transparent 40% 59%,#bdefff12 60% 68%,transparent 69%)}
      .glassfin-shell .glassfin-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:9px}
      .glassfin-shell .glassfin-read{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;
        gap:3px 6px;font-weight:800;font-size:11px;letter-spacing:.1em;padding:6px 10px;
        border-radius:17px 4px 4px 4px;border:1px solid #050d1b;
        background:linear-gradient(#11314d,#081a2e);color:#ffbb86;
        box-shadow:inset 0 2px 5px #000a,0 1px 1px #bcecff80}
      .glassfin-shell .glassfin-read:last-child{color:#87ffe2;border-radius:4px 4px 17px 4px}
      .glassfin-shell .glassfin-read strong{white-space:nowrap;font:bold clamp(14px,2.6cqi,20px)/1.12 monospace;
        letter-spacing:0;text-shadow:0 0 9px currentColor}
      .glassfin-shell button{position:relative;cursor:pointer;min-height:44px;touch-action:manipulation;min-width:0;
        padding:4px 8px;border:1px solid #102030;text-shadow:none;
        background:linear-gradient(#fbffff,#accaeb 48%,#799bc1 49%,#c0e2f6 94%,#7792b2);
        color:#0b223c;font:800 12px/1.18 Arial,sans-serif;box-shadow:0 3px 2px #061429,0 4px 1px #bde9ff6b,inset 0 0 0 1px #fff6}
      .glassfin-shell .glassfin-head button{display:flex;align-items:center;justify-content:center;
        gap:7px;border-radius:22px;padding:3px clamp(8px,2cqi,20px);min-width:86px}
      .glassfin-shell .glassfin-head button i{display:block;width:12px;height:12px;border:2px solid #233b51;
        box-shadow:0 1px 2px #fff;border-radius:50%;background:radial-gradient(circle at 35% 27%,#d9effb,#274762 38%,#15293c)}
      .glassfin-shell .glassfin-head button[aria-pressed=true] i{background:#6cffe8;box-shadow:0 0 6px #66fff6,inset 0 -1px 2px #05847f}
      .glassfin-shell .glassfin-head button b{display:block;font:bold 12px/1.12 monospace}
      .glassfin-shell .glassfin-body{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
      .glassfin-shell .glassfin-body button{display:grid;grid-template-columns:auto 1fr;gap:8px;
        align-items:center;border-radius:7px;padding:6px 8px;font:italic 700 clamp(15px,2.4cqi,21px)/1 Georgia,serif}
      .glassfin-shell .glassfin-body button:last-child{border-bottom-right-radius:18px}
      .glassfin-shell .glassfin-body svg{min-width:0;display:block;width:100%;height:38px;
        background:linear-gradient(170deg,#e3fdff21 39%,#08172430 40%),#0d2133;
        box-shadow:inset 0 2px 5px #0009,0 1px #fff9;border-radius:4px;color:#9ebedc}
      .glassfin-shell button[aria-pressed=true]{background:linear-gradient(#c1fff8,#63efd8 48%,#32bfae 49%,#bafff2);
        box-shadow:inset 0 2px 3px #0c706b,0 1px 1px #031725,0 2px 2px #bcffff9e;color:#072c39}
      .glassfin-shell .glassfin-body button[aria-pressed=true] svg{color:#97ffe5}
      .glassfin-shell button:hover{filter:brightness(1.09)}
      .glassfin-shell .glassfin-pad{position:relative;display:block;width:100%;height:clamp(155px,25cqi,220px);
        padding:0;border:0;overflow:hidden;border-radius:8px 20px;
        background:linear-gradient(118deg,#051734de,#08314791 56%,#141638ac),
          var(--cascade) center 48%/cover no-repeat,#071427;
        box-shadow:inset 0 0 0 3px #071423,inset 0 3px 12px 5px #000b,0 1px 1px #b4d9e4;
        touch-action:none;cursor:crosshair;user-select:none}
      .glassfin-shell .glassfin-pad:before{content:"";position:absolute;inset:3px;pointer-events:none;
        background:repeating-linear-gradient(#09193266 0 1px,transparent 1px 7px),
          repeating-linear-gradient(90deg,#09193277 0 1px,transparent 1px 9px),linear-gradient(164deg,#cffcff19 35%,transparent 35.3%);
        border-radius:6px 18px}
      .glassfin-shell .glassfin-pad svg{display:block;width:100%;height:100%;position:relative;pointer-events:none}
      .glassfin-shell .glassfin-ball{display:block;position:absolute;width:25px;height:25px;transform:translate(-50%,-50%);
        border:3px solid white;border-radius:50%;background:radial-gradient(circle,#98ffe7 0 3px,#00284299 4px 8px,transparent 9px);
        box-shadow:0 1px 4px #000,inset 0 0 3px #02192d,0 0 9px #6df6f9;pointer-events:none}
      .glassfin-shell .glassfin-scan{display:flex;align-items:center;gap:8px;font:700 11px/1 monospace;color:#cbeefe}
      .glassfin-shell .glassfin-scan i{position:relative;flex:1;height:6px;border-radius:6px;background:
        repeating-linear-gradient(90deg,#091721 0 1px,transparent 1px 5px),linear-gradient(90deg,#80ffdf var(--scan),#0a2539 var(--scan));
        box-shadow:0 1px 1px #b7dfff7d,inset 0 1px 1px #0009}
      .glassfin-shell .glassfin-scan i:after{content:"";position:absolute;left:var(--scan);top:-2px;
        height:10px;width:3px;transform:translateX(-50%);background:white;box-shadow:0 0 5px #70ffeb}
      .glassfin-shell :focus-visible{outline:3px solid #ffcf94;outline-offset:2px}
      @container (width < 495px) {
        .glassfin-shell .glassfin-head{gap:4px}
        .glassfin-shell .glassfin-read{padding:6px 3px;justify-content:center;letter-spacing:.04em}
        .glassfin-shell .glassfin-head button{min-width:60px;padding:3px 5px;gap:4px}
        .glassfin-shell .glassfin-body button{grid-template-columns:minmax(0,1fr);gap:4px;padding:4px}
        .glassfin-shell .glassfin-body svg{height:33px}
      }
    </style>
    <div class="glassfin-shell">
      <div class="glassfin-head">
        <div class="glassfin-read">RING<strong>${p.ring} ms</strong></div>
        <button type="button" aria-label="Hold wave scan" aria-pressed=${p.hold ? 'true' : 'false'} @click=${() => change(p.hold ? { hold: 0 } : { hold: 1, position: Math.round(wave * 100) })}>
          <i></i><span>${p.hold ? 'Held' : 'Hold'}<b>${Math.round(100 * wave)}%</b></span></button>
        <div class="glassfin-read">BLOOM<strong>${p.bloom}%</strong></div>
      </div>
      <div class="glassfin-pad" role="slider" tabindex="0" aria-label="Ring time, up and down adjust bloom"
        aria-valuemin="40" aria-valuemax="1200" aria-valuenow=${p.ring} aria-valuetext=${p.ring + ' milliseconds, bloom ' + p.bloom + ' percent'}
        @pointerdown=${edit} @pointermove=${edit} @keydown=${keyboard}>
        <svg viewBox="0 0 360 142" preserveAspectRatio="none" aria-hidden="true">
          ${Array.from({ length: 9 }, (_, i) => svg`<path d=${'M' + (22 + 39.5 * i) + ' 13v116'} stroke="#c2f6ff" opacity=".25" vector-effect="non-scaling-stroke"/>`)}
          ${[21, 46, 71, 96, 121].map(v => svg`<path d=${'M13 ' + v + 'h334'} stroke="#c2f6ff" opacity=".36" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>`)}
          <polygon points=${'22,121 ' + outline('a') + ' 338,121'} fill="#ff9a68" opacity=".14"/>
          <polygon points=${'22,121 ' + outline('b') + ' 338,121'} fill="#62e9e7" opacity=".12"/>
          ${points.filter((_, i) => i % 2 === 0).map((v, i) => svg`<path d=${'M' + v.x + ' ' + v.a + 'Q' + (v.x + 5 + 9 * wave) + ' 72 ' + v.x + ' ' + v.b} stroke=${i % 2 ? '#95f8e5' : '#ffbd8c'} fill="none" opacity=".22"/>`)}
          ${(['a', 'b'] as const).map(
            k => svg`<polyline points=${outline(k)} stroke="#061127" stroke-width="5" opacity=".65" vector-effect="non-scaling-stroke" fill="none"/>
          <polyline points=${outline(k)} stroke=${k === 'a' ? '#ffb484' : '#86ffe1'} stroke-width="2.6" vector-effect="non-scaling-stroke" fill="none"/>`,
          )}
          ${active && time <= 1200 ? svg`<path d=${'M' + (22 + (316 * Math.max(0, time - 40)) / 1160) + ' 9v124'} stroke="#fff" opacity=".78" />` : null}
          <path d=${'M' + x + ' 8V134M10 ' + y + 'H350'} stroke="#c7e2ff" stroke-dasharray="4 4" opacity=".68"/>
        </svg>
        <i aria-hidden="true" class="glassfin-ball" style=${'left:' + x / 3.6 + '%;top:' + y / 1.42 + '%'}></i>
      </div>
      <div class="glassfin-scan">WAVE<i aria-hidden="true" style=${'--scan:' + wave * 100 + '%'}></i>
        <span>${active ? 'KEY ' + active.note : p.priority ? 'HIGHEST' : '6 VOICES'}</span>
      </div>
      <div class="glassfin-body" role="group" aria-label="Harmonic body">
        ${materials.map((name, i) => {
          const table = previews[i]!
          const curve = Array.from(
            { length: 65 },
            (_, k) =>
              k * 0.56 + ',' + (10 - 5.6 * mix(table.dark[k * 8]!, table.bright[k * 8]!, wave)).toFixed(2),
          ).join(' ')
          return html`<button type="button" aria-label=${name + ' body'} aria-pressed=${i === p.material ? 'true' : 'false'}
            @click=${() => change({ material: i })}>
            <span>${name}</span>
            <svg viewBox="0 0 56 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 10H37M38 2V18" stroke="#9fc1cb" stroke-opacity=".45" vector-effect="non-scaling-stroke"/>
              <polyline transform="translate(1 0)" fill="none" stroke="currentColor" stroke-width="1.8" vector-effect="non-scaling-stroke" points=${curve}/>
              ${colors[i]!.map((level, j) => {
                const energy = Math.sqrt(level * mix(1 / (j + 1) ** 2, 1, wave))
                return svg`<rect x=${40 + j * 1.24} y=${17 - 14 * energy} width=".92" height=${1 + 14 * energy} fill=${p.material === i ? '#ffbe8b' : '#87a9bc'}/>`
              })}
            </svg></button>`
        })}
      </div>
    </div>
  `
}

export const device: Device = {
  id: 'glassfin',
  title: 'Glassfin',
  kind: 'instrument',
  rings: true,
  surface: '#0b1729',
  accent: '#89f4dd',
  help: 'Drag across for ring time and up for bloom. Hold freezes the wave scan. Highest follows the top held key.',
  dials,
  presets: [
    { name: 'Shell light', patch: { material: 0, ring: 340, bloom: 73 } },
    {
      name: 'Woven cane',
      patch: {
        material: 1,
        interval: -12,
        fine: -6,
        position: 77,
        motion: 24,
        priority: 1,
        glide: 125,
        echo: 10,
        room: 15,
        release: 230,
        ring: 160,
        bloom: 88,
        light: 43,
      },
    },
    {
      name: 'Tin rain',
      patch: {
        material: 2,
        interval: 7,
        fine: 19,
        position: 69,
        motion: 60,
        period: 0,
        strike: 100,
        ring: 80,
        bloom: 21,
        couple: 68,
        release: 140,
        echo: 42,
        spacing: 4,
        feedback: 67,
        shift: 1,
        room: 35,
      },
    },
    {
      name: 'Blue depth',
      patch: {
        material: 0,
        position: 12,
        motion: 83,
        period: 4,
        interval: 12,
        fine: -21,
        strike: 26,
        ring: 860,
        release: 1700,
        bloom: 100,
        light: 51,
        echo: 37,
        room: 83,
        tide: 72,
        spacing: 1,
        peak: 59,
      },
    },
  ],
  render,
  face,
}
