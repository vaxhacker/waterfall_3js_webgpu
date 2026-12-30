import type { AudioFrame, Device, Dial, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'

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
  choice('material', 'Body', materials),
  pct('position', 'Wave', 36),
  pct('motion', 'Travel', 46),
  choice('period', 'Scan cycle', ['1/8', '1/4', '1/2', '1 bar', '2 bars'], 2),
  choice('hold', 'Scan', ['Moving', 'Fixed']),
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
const colors = [
  [1, 0.32, 0.14, 0.07, 0.14, 0.26, 0.06, 0.02, 0.09, 0.06, 0.02, 0.05],
  [1, 0.04, 0.64, 0.04, 0.27, 0.02, 0.18, 0.02, 0.16, 0, 0.11, 0],
  [1, 0.19, 0.08, 0.43, 0.04, 0.14, 0.33, 0.15, 0.01, 0.08, 0.22, 0.02],
]
function bank(material: number, partials: number) {
  const dark = new Float32Array(size + 1)
  const bright = new Float32Array(size + 1)
  const coeff = colors[material]!
  for (let i = 0; i < size; i++) {
    const phase = (tau * i) / size
    for (let k = 1; k <= partials; k++) {
      const amp = coeff[k - 1]! * Math.sin(k * phase)
      dark[i] = dark[i]! + amp / (k * k)
      bright[i] = bright[i]! + amp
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
) {
  const count = Math.ceil(rate / Math.min(hz, startHz)) + 4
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
  const slope = glide ? (hz - startHz) / glide : 0
  let string = 0,
    body = 0
  return {
    get string() {
      return string
    },
    get body() {
      return body
    },
    step(age: number, wave: number, fm: number) {
      const f = age < glide ? startHz + age * slope : hz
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
  hit: Hit
  from: number
}
const pitch = (n: Hit) => n.note + limit(n.bend ?? 0, -24, 24)
function schedule(frame: AudioFrame, p: Patch) {
  const scale = (frame.rate * 15) / frame.tempo
  const tail = Math.round((p.release! * frame.rate) / 1000)
  const notes = frame.notes
    .slice(0, 512)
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
      played.push({ ...best, at, stop: best.end + tail, from: linked ? pitch(last.hit) : pitch(best.hit) })
    }
  } else {
    const voices: Strike[] = []
    for (const n of notes) {
      const last = played.at(-1)
      const from = last && last.at < n.at && last.end > n.at ? pitch(last.hit) : pitch(n.hit)
      const next = { ...n, stop: n.end + tail, from }
      if (voices.length === 6) {
        voices.sort((a, b) => a.stop - b.stop || a.at - b.at)
        const stolen = voices.shift()!
        stolen.stop = Math.min(stolen.stop, n.at + Math.round(0.002 * frame.rate))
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
    const hz = root * 2 ** ((pitch(hit) - 69) / 12)
    const from = root * 2 ** ((e.from - 69) / 12)
    const seed = Math.imul(p.seed! + hit.note * 131 + Math.floor(hit.at * 4096), 0x9e3779b1)
    const make = (factor: number, index: number) => {
      const to = limit(hz * factor, 4, rate * 0.43)
      const start = p.glide ? limit(from * factor, 4, rate * 0.43) : to
      const limitHz = Math.max(to, start)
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
      )
    }
    const a = make(1, 0),
      b = make(ratio, 1)
    const gain = 0.29 * limit(hit.velocity / 127)
    const cut = limit(hz * (1.4 + 28 * (0.01 * p.light!) ** 2), 110, rate * 0.42)
    const lowA = filter(rate, cut, 0.01 * p.peak!),
      lowB = filter(rate, cut, 0.01 * p.peak!)
    const fm = 0.00092 * p.couple! * limit(((0.44 * rate) / Math.max(hz, from) / Math.max(1, ratio) - 1) / 5)
    const follow = 1 - Math.exp(-1 / (0.009 * rate))
    const fade = 1 / Math.max(1, e.stop - e.end)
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
      a.step(age, wave, b.body * fm)
      b.step(age, 1 - wave, -old * fm)
      wave += delta
      power += follow * (0.5 * (a.string * a.string + b.string * b.string) - power)
      crest = Math.max(crest, power)
      const transfer = 1 - Math.sqrt(power / crest)
      const body = swell * (0.18 + 0.82 * transfer)
      const v1 = lowA(a.string * pick + body * a.body)
      const v2 = lowB(b.string * pick + body * b.body)
      const release = limit((e.stop - i) * fade)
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
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      target.setPointerCapture(e.pointerId)
    } else if (!target.hasPointerCapture(e.pointerId)) return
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
      .glassfin-shell{box-sizing:border-box;min-width:0;color:#e0fbff;background:radial-gradient(ellipse at 15% 100%,#153649,transparent 75%),#0b1729;border:1px solid #2f5768;border-radius:12px;padding:10px;display:grid;gap:8px;font:600 12px/1.3 system-ui,sans-serif}
      .glassfin-shell .glassfin-key{display:flex;justify-content:space-between;flex-wrap:wrap;gap:5px 10px;font-variant-numeric:tabular-nums}
      .glassfin-shell .glassfin-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .glassfin-shell .glassfin-head strong{font:italic bold 21px/1.15 Georgia,serif;color:#c3fff6;letter-spacing:.03em}
      .glassfin-shell .glassfin-head button{margin-left:auto;background:#132f45;color:#c4e9ff;border:1px solid #3b6278;min-height:44px;min-width:92px;border-radius:7px;font:inherit;cursor:pointer;font-variant-numeric:tabular-nums}
      .glassfin-shell .glassfin-head button[aria-pressed=true]{background:#89f4dd;color:#062637;box-shadow:inset 0 -4px #45aeae}
      .glassfin-shell .glassfin-body{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
      .glassfin-shell .glassfin-body button{display:flex;flex-wrap:wrap;gap:3px 7px;align-items:center;justify-content:center;min-width:0;min-height:44px;padding:5px 2px;font:inherit;letter-spacing:.03em;cursor:pointer;border:1px solid #35566e;border-radius:7px;background:#102339;color:#d0ddea}
      .glassfin-shell .glassfin-body button[aria-pressed=true]{color:#062637;background:#89f4dd;box-shadow:inset 0 -4px #45aeae}
      .glassfin-shell .glassfin-pad{display:block;width:100%;height:clamp(116px,32vw,190px);padding:0;border:0;background:linear-gradient(180deg,#05131e,#0b1d30);border-radius:8px;touch-action:none;cursor:crosshair;user-select:none}
      .glassfin-shell .glassfin-pad svg{display:block;width:100%;height:100%;pointer-events:none}
      .glassfin-shell :focus-visible{outline:2px solid #ffcf94;outline-offset:2px}
    </style>
    <div class="glassfin-shell">
      <div class="glassfin-head">
        <svg width="33" height="24" viewBox="0 0 33 24" aria-hidden="true">
          <path d="M1 19Q11 19 19 1Q24 14 32 16L15 23Z" fill="#66e7df"/>
          <path d="M1 19Q12 21 26 5L28 19L15 23Z" fill="#7a8aff" opacity=".67"/>
          <path d="M1 19L15 23L32 16" fill="none" stroke="#ffbc96" stroke-width="1.5"/>
        </svg>
        <strong>Glassfin</strong><button type="button" aria-label="Hold wave scan" aria-pressed=${p.hold ? 'true' : 'false'} @click=${() => change(p.hold ? { hold: 0 } : { hold: 1, position: Math.round(wave * 100) })}>${p.hold ? 'Held' : 'Hold'} · ${Math.round(100 * wave)}%</button>
      </div>
      <div class="glassfin-key"><span style="color:#ffbf94">Ring · ${p.ring} ms</span><span style="color:#88f5dc">Bloom · ${p.bloom}%</span></div>
      <div class="glassfin-pad" role="slider" tabindex="0" aria-label="Ring time, up and down adjust bloom"
        aria-valuemin="40" aria-valuemax="1200" aria-valuenow=${p.ring} aria-valuetext=${p.ring + ' milliseconds, bloom ' + p.bloom + ' percent'}
        @pointerdown=${edit} @pointermove=${edit} @keydown=${keyboard}>
        <svg viewBox="0 0 360 142" preserveAspectRatio="none" aria-hidden="true">
          ${Array.from({ length: 9 }, (_, i) => svg`<path d=${'M' + (22 + 39.5 * i) + ' 13v116'} stroke="#193c50"/>`)}
          ${[21, 46, 71, 96, 121].map(v => svg`<path d=${'M13 ' + v + 'h334'} stroke="#234155" stroke-dasharray="2 3"/>`)}
          <polygon points=${'22,121 ' + outline('a') + ' 338,121'} fill="#ff9a68" opacity=".14"/>
          <polygon points=${'22,121 ' + outline('b') + ' 338,121'} fill="#62e9e7" opacity=".12"/>
          ${points.filter((_, i) => i % 2 === 0).map((v, i) => svg`<path d=${'M' + v.x + ' ' + v.a + 'Q' + (v.x + 5 + 9 * wave) + ' 72 ' + v.x + ' ' + v.b} stroke=${i % 2 ? '#95f8e5' : '#ffbd8c'} fill="none" opacity=".22"/>`)}
          <polyline points=${outline('a')} stroke="#ffb484" stroke-width="2.4" fill="none"/>
          <polyline points=${outline('b')} stroke="#86ffe1" stroke-width="2.4" fill="none"/>
          ${active && time <= 1200 ? svg`<path d=${'M' + (22 + (316 * Math.max(0, time - 40)) / 1160) + ' 9v124'} stroke="#fff" opacity=".78" />` : null}
          <path d=${'M' + x + ' 8V134M10 ' + y + 'H350'} stroke="#c7e2ff" stroke-dasharray="4 4" opacity=".68"/>
          <circle cx=${x} cy=${y} r="11" fill="#09223a" stroke="#fff" stroke-width="1.6"/>
          <circle cx=${x} cy=${y} r="5" fill="#86ffe1"/>
        </svg>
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
            <svg width="36" height="20" viewBox="0 0 36 20" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points=${curve}/></svg>${name}</button>`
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
  help: 'Twin strings give way to a moving harmonic tone. Drag across the graph for ring time and up for bloom. Highest follows the top held key.',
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
