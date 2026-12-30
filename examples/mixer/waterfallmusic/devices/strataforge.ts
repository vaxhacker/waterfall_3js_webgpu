import type {
  AudioFrame,
  Control,
  Device,
  Dial,
  Face,
  Hit,
  Patch,
  Score,
  Source,
} from '@waterfallmusic/sdk/devices/types'

const eight = Array.from({ length: 8 }, (_, i) => i)
const four = [0, 1, 2, 3]
const sixteen = [...eight, ...eight.map(i => i + 8)]
const letters = ['A', 'B', 'C', 'D']
const speeds = [4, 2, 1, 0.5, 2 / 3, 0.25]
const times = ['1/4', '1/8', '1/16', '1/32', '1/16 T', '1/64']
const families = ['Skin', 'Knock', 'Chime', 'Hiss', 'Cable', 'Reed', 'Dust', 'Wash']
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const mod = (x: number, n: number) => ((x % n) + n) % n
function noise(n: number) {
  const x = Math.imul(n + 83057, 0x45d9f3b)
  const y = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((y ^ (y >>> 16)) >>> 0) / 4294967296
}
type Schema = Record<string, [number, number]>
const source: Schema = {
  sample: [1, 128],
  start: [0, 1000],
  delay: [0, 1000],
  pitch: [-240, 240],
  gain: [0, 127],
  pan: [-63, 63],
}
const contour: Schema = {
  attack: [0, 127],
  hold: [0, 127],
  decay: [0, 127],
  sustain: [0, 127],
  release: [0, 127],
  cutoff: [0, 127],
  filter: [-63, 63],
}
const sends: Schema = { grain: [5, 128], stretch: [25, 400], echo: [0, 127], room: [0, 127] }
const controls = { ...source, ...contour, ...sends }
const cells = Object.keys(controls)
const names = [
  'Sample',
  'Start',
  'Delay',
  'Pitch',
  'Gain',
  'Pan',
  'Attack',
  'Hold',
  'Decay',
  'Sustain',
  'Release',
  'Cutoff',
  'Filter',
  'Grain',
  'Stretch',
  'Echo',
  'Room',
]
const switches: Schema = {
  mute: [0, 1],
  reverse: [0, 1],
  invert: [0, 1],
  repeat: [0, 1],
  cloud: [0, 1],
  sync: [0, 1],
  free: [0, 1],
  host: [0, 1],
  factor: [0, 4],
}
const circuit: Schema = { ...sends, ...switches }
const assignment: Schema = {
  target: [0, cells.length],
  depth: [-100, 100],
  spread: [-100, 100],
  from: [1, 16],
  to: [1, 16],
  smooth: [0, 100],
  cycle: [0, 1],
  speed: [0, 5],
}
const output: Schema = { out: [0, 2], address: [0, 119], low: [0, 127], high: [0, 127] }
const segment: Schema = Object.fromEntries(eight.map(i => ['v' + i, [-31, 31]]))
const sceneOptions: Schema = {
  seed: [0, 65535],
  auto: [0, 1],
  snap: [0, 1],
  steps: [0, 1],
  flags: [0, 2 ** cells.length - 1],
}
const boundWords: Schema[] = []
let bounds: Schema = {},
  capacity = 1
for (const [i, k] of cells.entries()) {
  for (const side of ['lo', 'hi']) {
    const range = controls[k]!
    const base = range[1] - range[0] + 1
    if (capacity * base > Number.MAX_SAFE_INTEGER) {
      boundWords.push(bounds)
      bounds = {}
      capacity = 1
    }
    bounds[side + i] = range
    capacity *= base
  }
}
boundWords.push(bounds)
const lockWord: Schema = Object.fromEntries(
  four.map(i => ['pin' + i, [0, 2 ** cells.length - 1]]).slice(0, 3),
)
const pages: Schema[] = [source, contour, circuit]
const dial = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  advanced = true,
  unit = '',
): Dial => ({ key, label, min, max, step: 1, value, advanced, unit })
const choice = (key: string, label: string, choices: string[], value = 0, advanced = true): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value, advanced),
  choices,
})
const on = ['Off', 'On']
const dials: Dial[] = [
  choice('input', 'Trigger', ['Auto', 'Keys', 'Pattern']),
  dial('scene', 'Scene', 1, 8, 1),
  dial('copyTo', 'Copy to', 1, 8, 2),
  dial('layer', 'Layer', 1, 8, 1),
  dial('lane', 'Lane', 1, 4, 1),
  choice('page', 'Editor', ['Layers', 'Motion', 'Offsets']),
  choice('cell', 'Parameter', names, 4),
  choice('direct', 'Output', ['Mix', ...eight.map(i => 'Dry ' + (i + 1))]),
  choice('transpose', 'Transpose', on),
  dial('octave', 'Key octave', -3, 3, 0, false),
  dial('tune', 'Master pitch', -24, 24, 0, false, 'st'),
  dial('fade', 'Master decay', 0, 4000, 1300, false, 'ms'),
  dial('level', 'Volume', 0, 150, 81, false, '%'),
  choice('dynamics', 'Velocity', on, 1, false),
  choice('balance', 'Auto gain', on, 1, false),
  choice('limit', 'Limiter', on, 1, false),
  choice('safe', 'Safe switch', on, 0, false),
  choice('echoMode', 'Delay path', ['Insert', 'Send'], 1, false),
  choice('roomMode', 'Room path', ['Insert', 'Send'], 1, false),
  choice('echoTime', 'Echo time', times, 1, false),
  dial('feedback', 'Feedback', 0, 90, 41, false, '%'),
  ...sixteen.map(i =>
    dial('beat' + i, 'Gate ' + (i + 1), 0, 9, [9, 0, 0, 5, 3, 0, 2, 0, 9, 0, 7, 6, 3, 0, 0, 4][i]!),
  ),
  ...four.flatMap(i => [
    choice('route' + i, 'Offset ' + letters[i], ['None', ...names], [3, 4, 6, 12][i]!),
    dial('amount' + i, 'Shift ' + letters[i], -100, 100, 0),
  ]),
]

// The patch holds all 64 voices. Store small integers together on each
// parameter page, using their exact radices so no field loses resolution.
const words = new Map<string, Schema>()
function pack(spec: Schema, values: Patch) {
  let n = 0,
    place = 1
  for (const [key, [lo, hi]] of Object.entries(spec)) {
    n += (clamp(Math.round(values[key] ?? lo), lo, hi) - lo) * place
    place *= hi - lo + 1
  }
  return n
}
function read(p: Patch, key: string) {
  let n = p[key]!
  const values: Patch = {}
  for (const [k, [lo, hi]] of Object.entries(words.get(key)!)) {
    const base = hi - lo + 1
    values[k] = lo + (n % base)
    n = Math.floor(n / base)
  }
  return values
}
function encode(key: string, values: Patch) {
  return pack(words.get(key)!, values)
}
function init(key: string, label: string, spec: Schema, values: Patch) {
  const count = Object.values(spec).reduce((n, [lo, hi]) => n * (hi - lo + 1), 1)
  if (!Number.isSafeInteger(count)) throw RangeError(label)
  words.set(key, spec)
  dials.push(dial(key, label, 0, count - 1, pack(spec, values)))
}
function edit(p: Patch, key: string, values: Patch) {
  return { [key]: encode(key, { ...read(p, key), ...values }) }
}
const prefix = (s: number) => 's' + s
const row = (s: number, r: number) => prefix(s) + 'r' + r
const track = (s: number, l: number) => prefix(s) + 'l' + l
const locks = (s: number, r: number) => prefix(s) + 'p' + Math.floor(r / 3)
const addr = (s: number, i: number, side: string) =>
  prefix(s) + 'b' + boundWords.findIndex(word => side + i in word)
function factory(s: number, r: number, bank: number): Patch {
  const set = mod(r + bank, 8)
  const v = noise(85 * r + 269 * s + 991 * bank)
  return {
    sample: 1 + 16 * set + ((s * 7 + 3 * r + bank) % 16),
    gain: [93, 54, 39, 32, 26, 23, 18, 21][r]!,
    pan: [0, -8, 12, -32, 27, -46, 42, 3][r]!,
    start: 0,
    delay: r < 2 ? 0 : Math.floor(r * v * 7),
    pitch: ((s % 3) - 1) * 20 + Math.round(v * 8 - 4) * 10,
    attack: r < 5 ? 1 : r * 2,
    hold: r < 3 ? 3 : 7,
    decay: 26 + Math.round(v * 30),
    sustain: r < 3 ? 49 : 27,
    release: 41 + Math.round(v * 22),
    cutoff: 70 + Math.floor(v * 50),
    filter: -36,
    grain: 38,
    stretch: 100,
    cloud: 0,
    factor: 2,
    echo: r % 3 === 2 ? 46 : 0,
    room: r > 1 ? 19 : 0,
    reverse: r === 7 ? 1 : 0,
  }
}
for (const s of eight) {
  const tag = 'Scene ' + (s + 1) + ' '
  const k = prefix(s)
  init(k + 'opts', tag + 'variation', sceneOptions, { seed: 111 + s, flags: 9, steps: 1 })
  for (const r of eight) {
    const defaults = factory(s, r, 0)
    pages.forEach((spec, j) => {
      init(row(s, r) + 'a' + j, tag + '· ' + (r + 1) + ' ' + ['Source', 'Shape', 'Bus'][j], spec, defaults)
    })
    if (r % 3 === 0) init(locks(s, r), tag + 'pins ' + (r + 1), lockWord, r === 0 ? { pin0: 11 } : {})
  }
  const limits: Patch = {}
  for (const [i, name] of cells.entries()) {
    const [lo, hi] = controls[name]!
    limits['lo' + i] = name === 'pitch' ? -50 : lo
    limits['hi' + i] = name === 'pitch' ? 50 : hi
  }
  boundWords.forEach((word, i) => {
    init(k + 'b' + i, tag + 'limits ' + (i + 1), word, limits)
  })
  for (const l of four) {
    const key = track(s, l),
      title = tag + letters[l]
    init(key + 'mod', title + ' motion', assignment, {
      target: [6, 12, 5, 4][l]!,
      depth: l === 0 ? 19 : 0,
      spread: 21,
      from: 1,
      to: 16,
      smooth: 62,
      cycle: 1,
      speed: 2,
    })
    init(key + 'out', title + ' output', output, { address: 16 + l, low: 12, high: 112 })
    for (const half of [0, 1]) {
      const values: Patch = {}
      for (const n of eight) {
        const t = (2 * Math.PI * (n + 8 * half)) / 16
        values['v' + n] = [
          31 * Math.sin(t),
          30 * Math.cos(t * 2),
          29 * (2 * noise(n + 40 * half) - 1),
          31 - n * 8,
        ][l]!
      }
      init(key + 'v' + half, title + ' steps ' + (half * 8 + 1), segment, values)
    }
  }
}
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function layer(p: Patch, s: number, r: number) {
  const key = row(s, r)
  const pin = read(p, locks(s, r))['pin' + (r % 3)]!
  return { ...read(p, key + 'a0'), ...read(p, key + 'a1'), ...read(p, key + 'a2'), pin } as Patch
}
function changeLayer(p: Patch, s: number, r: number, values: Patch) {
  const result: Patch = {}
  pages.forEach((spec, j) => {
    if (Object.keys(values).some(k => k in spec)) Object.assign(result, edit(p, row(s, r) + 'a' + j, values))
  })
  return result
}
function lane(p: Patch, s: number, l: number) {
  const key = track(s, l)
  const left = read(p, key + 'v0'),
    right = read(p, key + 'v1')
  const config: Patch = { ...read(p, key + 'mod'), ...read(p, key + 'out') }
  return { config, values: sixteen.map(n => (n < 8 ? left : right)['v' + (n % 8)]!) }
}
type Lane = ReturnType<typeof lane>
function signal(l: Lane, t: number) {
  const c = l.config,
    start = Math.min(c.from!, c.to!) - 1,
    span = Math.abs(c.from! - c.to!) + 1
  const phase = t / speeds[c.speed!]!
  const index = (n: number) => start + (c.cycle ? n % span : Math.min(n, span - 1))
  const a = l.values[index(Math.floor(phase))]!,
    b = l.values[index(Math.floor(phase) + 1)]!
  const blend = c.smooth ? Math.max(0, 1 - ((1 - (phase % 1)) * 100) / c.smooth) : 0
  return (a + blend * (b - a)) / 31
}
function scene(p: Patch, s: number) {
  const options = read(p, prefix(s) + 'opts')
  const limits: Patch = {}
  boundWords.forEach((_, n) => {
    Object.assign(limits, read(p, prefix(s) + 'b' + n))
  })
  return { options, limits, rows: eight.map(r => layer(p, s, r)), lanes: four.map(i => lane(p, s, i)) }
}
type Scene = ReturnType<typeof scene>
function locked(v: Patch, k: string) {
  return v.sync && !v.free && (k === 'start' || (v.cloud ? k === 'grain' || k === 'stretch' : k === 'pitch'))
}
function variation(bank: Scene, r: number, seed: number) {
  const v = { ...bank.rows[r]! }
  for (const [i, k] of cells.entries()) {
    if (!(bank.options.flags! & (1 << i)) || v.pin! & (1 << i) || locked(v, k)) continue
    const a = bank.limits['lo' + i]!,
      b = bank.limits['hi' + i]!
    v[k] = Math.min(a, b) + Math.floor(noise(seed * 2333 + 31 * r + i) * (Math.abs(a - b) + 1))
  }
  return v
}
function spin(p: Patch, s: number) {
  const bank = scene(p, s)
  const seed = (bank.options.seed! + 1) % 65536
  const result = edit(p, prefix(s) + 'opts', { seed })
  for (const r of eight) Object.assign(result, changeLayer(p, s, r, variation(bank, r, seed)))
  return result
}
function copyScene(p: Patch, s: number, to: number) {
  const patch: Patch = { scene: to + 1 }
  for (const key of words.keys()) if (key.startsWith(prefix(s))) patch[prefix(to) + key.slice(2)] = p[key]!
  return patch
}

const channelNote = (p: Patch) => 60 + p.octave! * 12
function select(p: Patch, h: Hit) {
  const n = h.note - channelNote(p)
  return !p.transpose && n >= 0 && n < 8 ? n : p.scene! - 1
}
const external = 'strataforge-control'
function process(p: Patch, score: Score) {
  const notes: Hit[] = []
  const controls: Control[] = score.controls.slice(0, 1024)
  if (p.input === 1 || (!p.input && score.notes.length)) notes.push(...score.notes.slice(0, 512))
  else {
    for (let at = 0; at < score.length && at < 512; at++) {
      const gate = p['beat' + (at % 16)]!
      if (!gate) continue
      const scene = gate === 9 ? (p.transpose ? 1 : p.scene!) : gate
      notes.push({
        at,
        note: channelNote(p) + scene - 1,
        velocity: at % 4 === 0 ? 118 : at % 2 ? 81 : 101,
        length: Math.min(1.65, score.length - at),
      })
    }
  }
  const count = notes.length
  const lanes = new Map<number, Lane[]>()
  for (let i = 0; i < count; i++) {
    const h = notes[i]!,
      s = select(p, h)
    // Only input triggers delimit lanes. Appended MIDI sends start at notes[count].
    const end = i + 1 < count ? notes[i + 1]!.at : score.length
    if (!lanes.has(s))
      lanes.set(
        s,
        four.map(j => lane(p, s, j)),
      )
    for (const l of lanes.get(s)!) {
      const c = l.config
      if (!c.out) continue
      const step = speeds[c.speed!]!
      const interval = step / (c.out === 1 && c.smooth ? 4 : 1)
      const last = c.cycle ? end : Math.min(end, h.at + step * (1 + Math.abs(c.to! - c.from!)))
      for (let t = h.at; t < last - 1e-7; t += interval) {
        const value = Math.round(c.low! + (c.high! - c.low!) * (0.5 + 0.5 * signal(l, t - h.at)))
        if (c.out === 1 && controls.length < 1024) controls.push({ at: t, cc: c.address!, value })
        if (c.out === 2 && notes.length < 512)
          notes.push({
            at: t,
            length: Math.min(0.72 * interval, last - t),
            note: value,
            velocity: Math.max(1, c.address!),
            articulation: external,
          })
      }
    }
  }
  return { notes: notes.sort((a, b) => a.at - b.at), controls: controls.sort((a, b) => a.at - b.at) }
}

// Each internal entry is a shaped excitation with its own length and colour.
// A row can instead address a host recording by its place in the occupied map.
function kit(slot: number, rate = 24000): Source {
  const set = Math.floor((slot - 1) / 16)
  const variant = (slot - 1) % 16
  const pitch = [58, 172, 722, 420, 91, 241, 138, 61][set]! * 2 ** (variant / 19)
  const seconds = [0.46, 0.16, 0.48, 0.21, 0.23, 0.57, 0.33, 0.74][set]! * (0.85 + 0.35 * noise(slot))
  const data = new Float32Array(Math.ceil(rate * seconds))
  const bright = 1 + variant * 0.22
  let seed = slot,
    low = 0,
    last = 0
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 22695477) + 1) >>> 0
    const white = seed / 2147483648 - 1
    low += (white - low) * (0.081 + variant * 0.012)
    const t = i / rate,
      phase = 2 * Math.PI * pitch * t
    const impact = Math.exp(-t * 240)
    const e = Math.exp((-4.6 * t) / seconds)
    let x = 0
    switch (set) {
      case 0:
        x = 0.87 * Math.sin(phase + bright * 4 * (1 - Math.exp(-100 * t))) + 0.45 * white * impact
        break
      case 1:
        x = 0.69 * Math.sin(phase) + 0.32 * Math.sin(phase * 1.48) + white * impact
        break
      case 2:
        x = 0.51 * Math.cos(phase) + 0.26 * Math.cos(1.78 * phase) + 0.34 * Math.sin(2.86 * phase)
        break
      case 3:
        x = 0.58 * (white - last) + 0.39 * white * Math.sin(9 * phase)
        break
      case 4:
        x = 0.84 * Math.sin(phase + Math.sin(phase * (1.21 + bright)) * e * 5)
        break
      case 5:
        x = 0.67 * Math.tanh(Math.sin(phase) * bright + 0.7 * Math.sin(phase * 2.01))
        break
      case 6:
        x = (Math.abs(white) > 0.89 ? white : 0) + low * 0.36
        break
      case 7:
        x = 3 * low * Math.sin(phase * 0.54) * (1 - e) * 3.1
        break
    }
    last = white
    data[i] = x * e * Math.min(1, t * 3500, (seconds - t) * 240)
  }
  return { id: 'forge' + slot, left: data, right: data, rate }
}
function oscillator(v: Patch, bank: Scene, p: Patch, r: number) {
  // Shared offsets wrap before the four additive modulation lanes. Pins
  // protect parameters from either source without preventing direct edits.
  const base = { ...v }
  for (const j of four) {
    const i = p['route' + j]! - 1
    const k = cells[i]
    if (!k || !p['amount' + j] || v.pin! & (1 << i) || locked(v, k)) continue
    const [lo, hi] = controls[k]!,
      width = hi - lo + 1
    base[k] = lo + mod(base[k]! - lo + Math.round((width * p['amount' + j]!) / 100), width)
  }
  const targets = bank.lanes.flatMap(l => {
    const c = l.config,
      i = c.target! - 1,
      k = cells[i]
    if (!k || !c.depth || v.pin! & (1 << i) || locked(v, k)) return []
    const [lo, hi] = controls[k]!
    return [{ k, lo, hi, amp: ((hi - lo) * c.depth!) / 200, shift: (c.spread! * r) / 100, l }]
  })
  const values = { ...base }
  const update = (elapsed: number) => {
    for (const { k } of targets) values[k] = base[k]!
    for (const { k, l, amp, shift } of targets) {
      const span = 1 + Math.abs(l.config.to! - l.config.from!)
      const phase = (l.config.cycle ? mod(shift, span) : shift) * speeds[l.config.speed!]!
      values[k] = values[k]! + amp * signal(l, Math.max(0, elapsed + phase))
    }
    for (const { k, lo, hi } of targets) values[k] = clamp(values[k]!, lo, hi)
  }
  update(0)
  return { values, update, moving: !!targets.length }
}
function sample(a: Float32Array, t: number, loop: boolean) {
  if (loop) t = mod(t, a.length)
  if (t < 0 || t >= a.length) return 0
  const n = Math.floor(t)
  return a[n]! + ((a[n + 1] ?? (loop ? a[0]! : 0)) - a[n]!) * (t - n)
}
const cutoff = (v: number) => 61 * 2 ** (v / 15.4)
function envelope(v: Patch, rate: number, gate: number) {
  const attack = (v.attack! ** 2 * rate) / 32000
  const decay = Math.max(1, (v.decay! ** 2 * rate) / 8000)
  const held = attack + (v.hold! ** 2 * rate) / 16000
  const release = Math.max(1, (v.release! ** 2 * rate) / 8000)
  const level = (t: number) =>
    t < attack ? t / attack : t < held ? 1 : 1 - (1 - v.sustain! / 127) * Math.min(1, (t - held) / decay)
  const end = level(gate)
  return { release, at: (t: number) => (t < gate ? level(t) : end * (1 - (t - gate) / release) ** 2) }
}
type Bus = { echo: Float32Array; room: Float32Array }
type Stroke = { hit: Hit; at: number; stop: number; scene: Scene; bus: Bus }
function voice(
  p: Patch,
  f: AudioFrame,
  stroke: Stroke,
  origin: Source,
  motion: ReturnType<typeof oscillator>,
  volume: number,
) {
  const { hit: h, at, stop, scene, bus } = stroke
  const v = motion.values,
    hz = f.rate,
    size = origin.left.length
  const start = at + Math.round((hz * v.delay!) / 1000)
  const tick = (hz * 15) / f.tempo
  const env = envelope(v, hz, h.length * tick)
  const count = Math.min(stop - start, Math.ceil(h.length * tick + env.release))
  if (count <= 0) return
  const aligned = v.sync && !v.free
  const ratio = origin.rate / hz
  const dur = 2 ** (v.factor! - 2)
  const timeRate = (v.sync ? size / (4 * tick) : (ratio * 100) / v.stretch!) / dur
  const grain = Math.max(2, Math.round(((aligned ? 38 : v.grain!) * hz) / 1000))
  const offset = aligned ? 0 : scene.options.snap ? Math.round((v.start! * 16) / 1000) / 16 : v.start! / 1000
  const direction = v.reverse ? -1 : 1
  const first = (v.reverse ? 1 - offset : offset) * (size - 1)
  const key = p.transpose ? clamp(h.note - channelNote(p), -36, 36) : 0
  const tune = (f.root / 440) * 2 ** ((key + p.tune! + (h.bend ?? 0)) / 12)
  const cycle = !!v.repeat
  const sign = v.invert ? -1 : 1
  let increment = 0,
    gl = 0,
    gr = 0,
    alpha = 0,
    bleed = 0,
    lowL = 0,
    lowR = 0,
    phase = 0
  function update() {
    const pitch = scene.options.steps ? Math.round(v.pitch! / 10) : v.pitch! / 10
    increment =
      direction *
      (v.sync && !v.cloud
        ? timeRate * (aligned ? 1 : 2 ** (pitch / 12))
        : (ratio * tune * 2 ** (pitch / 12)) / (v.cloud ? 1 : dur))
    const gain = (volume * sign * v.gain!) / 127
    const angle = ((v.pan! + 63) * Math.PI) / 252
    gl = gain * Math.cos(angle)
    gr = gain * Math.sin(angle)
    alpha = 1 - Math.exp((-Math.PI * 2 * cutoff(v.cutoff!)) / hz)
    bleed = v.filter! / 63
  }
  update()
  for (let i = 0; i < count; i++) {
    if (motion.moving && i && !(i % 32)) {
      motion.update(i / tick)
      update()
    }
    const j = start + i
    let pos = first + phase
    let other = 0,
      w = 0
    if (v.cloud) {
      const age = i % grain
      pos = first + direction * (i - age) * timeRate + increment * age
      if (i >= grain) {
        other = pos + grain * (increment - direction * timeRate)
        w = 0.5 + 0.5 * Math.cos((Math.PI * age) / grain)
      }
    }
    phase += increment
    let left = sample(origin.left, pos, cycle)
    let right = sample(origin.right, pos, cycle)
    if (w) {
      left += w * (sample(origin.left, other, cycle) - left)
      right += w * (sample(origin.right, other, cycle) - right)
    }
    lowL += alpha * (left - lowL)
    lowR += alpha * (right - lowR)
    left += bleed < 0 ? -bleed * (lowL - left) : -bleed * lowL
    right += bleed < 0 ? -bleed * (lowR - right) : -bleed * lowR
    const gain = env.at(i) * Math.min(1, ((stop - j) * 800) / hz)
    const l = left * gl * gain,
      rr = right * gr * gain
    f.left[j] = f.left[j]! + l
    f.right[j] = f.right[j]! + rr
    const mono = (l + rr) / 254
    bus.echo[j] = bus.echo[j]! + mono * v.echo!
    bus.room[j] = bus.room[j]! + mono * v.room!
  }
}
// Insert taps see a new delay history at a stroke boundary. Sends use
// the whole pass and return downstream of the master decay envelope.
function mix(p: Patch, f: AudioFrame, starts: number[], bus: Bus) {
  const tick = (15 * f.rate) / f.tempo
  const echo = new Float32Array(Math.max(1, Math.round(tick * speeds[p.echoTime!]!)))
  const near = new Float32Array(Math.ceil(0.0297 * f.rate))
  const far = new Float32Array(Math.ceil(0.0371 * f.rate))
  let cursor = 0,
    start = 0,
    feedback = 0
  const decay = p.fade! ? Math.exp(-6907 / (p.fade! * f.rate)) : 1
  let shape = 1
  const limit = (x: number) =>
    !p.limit || Math.abs(x) <= 0.86
      ? x
      : Math.sign(x) * (0.86 + 0.14 * Math.tanh((Math.abs(x) - 0.86) / 0.14))
  for (let i = 0; i < f.left.length; i++) {
    if (starts[cursor] === i) {
      while (starts[cursor] === i) cursor++
      start = i
      shape = 1
      if (!p.roomMode) feedback = 0
    }
    const elapsed = i - start
    const delayed = p.echoMode || elapsed >= echo.length ? echo[i % echo.length]! : 0
    const l = p.roomMode || elapsed >= near.length ? near[i % near.length]! : 0
    const r = p.roomMode || elapsed >= far.length ? far[i % far.length]! : 0
    feedback += 0.38 * (0.54 * (l + r) - feedback)
    echo[i % echo.length] = bus.echo[i]! + (delayed * p.feedback!) / 100
    near[i % near.length] = bus.room[i]! + 0.52 * r + 0.16 * feedback
    far[i % far.length] = bus.room[i]! - 0.58 * l + 0.27 * feedback
    const repeat = delayed * (p.echoMode ? 1 : shape)
    const air = p.roomMode ? 1 : shape
    f.left[i] = limit(((shape * f.left[i]! + repeat + air * l) * p.level!) / 100)
    f.right[i] = limit(((shape * f.right[i]! + repeat + air * r) * p.level!) / 100)
    shape *= decay
  }
}
function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  const hits = (f.scheduled ? f.notes : process(p, f).notes)
    .filter(h => h.articulation !== external)
    .slice(0, 512)
    .sort((a, b) => a.at - b.at)
  if (!hits.length) return
  const bank = new Map<number, Source>(),
    scenes = new Map<number, Scene>()
  const starts = hits.map(h => Math.round(((h.at * 15) / f.tempo + (p.safe ? 0.011 : 0)) * f.rate))
  const bus = { echo: new Float32Array(f.left.length), room: new Float32Array(f.left.length) }
  for (const [i, h] of hits.entries()) {
    const at = starts[i]!,
      stop = Math.min(starts[i + 1] ?? f.left.length, f.left.length)
    if (at >= stop) continue
    const s = select(p, h)
    if (!scenes.has(s)) scenes.set(s, scene(p, s))
    const bankScene = scenes.get(s)!
    const voices = eight.flatMap(r => {
      if (p.direct && p.direct !== r + 1) return []
      const v = bankScene.options.auto
        ? variation(bankScene, r, bankScene.options.seed! + i)
        : bankScene.rows[r]!
      if (v.mute) return []
      const moving = oscillator(v, bankScene, p, r)
      const slot = Math.round(moving.values.sample!)
      if (!v.host && !bank.has(slot)) bank.set(slot, kit(slot))
      const source = v.host ? f.sources[slot - 1] : bank.get(slot)
      if (!source?.left.length || !source.right.length || !(source.rate > 0)) return []
      return [{ source, moving }]
    })
    const level =
      (p.dynamics ? h.velocity / 127 : 1) / (p.balance ? Math.sqrt(Math.max(1, voices.length)) : 1)
    const stroke = { hit: h, at, stop, scene: bankScene, bus }
    for (const v of voices) voice(p, f, stroke, v.source, v.moving, level)
  }
  if (!p.direct) mix(p, f, starts, bus)
}

function program(name: string, bank: number, params: Patch, layers: (r: number) => Patch) {
  const patch: Patch = { ...params }
  for (const s of eight)
    for (const r of eight) {
      Object.assign(patch, changeLayer(defaults, s, r, { ...factory(s, r, bank), ...layers(r) }))
    }
  return { name, patch }
}
const presets = [
  program(
    'Tin lightning',
    2,
    { echoTime: 3, feedback: 32, scene: 2, tune: 3, fade: 680, beat1: 6, beat7: 2, beat11: 0 },
    r => ({
      gain: r === 0 ? 100 : 29,
      hold: 7,
      decay: 23,
      delay: r * 9,
      echo: r % 2 ? 36 : 0,
      room: 28,
      filter: 15,
      cutoff: 22,
    }),
  ),
  program(
    'Slate weight',
    0,
    { level: 93, fade: 890, tune: -8, echoMode: 0, beat3: 0, beat4: 6, beat6: 0, beat11: 0, beat14: 9 },
    r => ({
      gain: r < 2 ? 95 : 18,
      reverse: 0,
      delay: 0,
      pitch: -4 * r,
      cutoff: 72 - r * 3,
      filter: -54,
      room: 0,
      echo: 0,
      repeat: r < 2 ? 1 : 0,
    }),
  ),
  program(
    'Slow spill',
    7,
    {
      beat3: 0,
      beat4: 0,
      beat6: 0,
      beat10: 0,
      beat11: 0,
      beat12: 0,
      beat15: 0,
      feedback: 67,
      fade: 2300,
      scene: 5,
      amount2: 13,
      tune: -4,
    },
    r => ({
      sync: 1,
      cloud: r % 2,
      factor: 3,
      gain: r === 0 ? 103 : 36,
      hold: 32,
      release: 96,
      decay: 75,
      sustain: 88,
      room: 63,
      echo: 22,
      delay: 12 * r,
    }),
  ),
  program(
    'Drifting wires',
    4,
    { scene: 6, transpose: 1, fade: 1920, echoTime: 2, amount1: 11, amount3: 18 },
    r => ({
      cloud: 1,
      grain: 13 + 7 * r,
      stretch: 180 + 8 * r,
      delay: r * 3,
      filter: -41,
      repeat: 1,
      attack: 7 + r,
      release: 81,
      room: 54,
    }),
  ),
]
const format = (k: string, n: number) => {
  if (k === 'pitch') return (n / 10).toFixed(1) + ' st'
  if (k === 'delay') return n + ' ms'
  if (k === 'attack' || k === 'hold' || k === 'decay' || k === 'release')
    return Math.round((n * n) / (k === 'attack' ? 32 : k === 'hold' ? 16 : 8)) + ' ms'
  if (k === 'start') return (n / 10).toFixed(1) + '%'
  if (k === 'stretch') return n + '%'
  if (k === 'grain') return n + ' ms'
  if (k === 'filter') return n === 0 ? 'Off' : (n < 0 ? 'LP ' : 'HP ') + Math.abs(n)
  if (k === 'cutoff') return Math.round(cutoff(n)) + ' Hz'
  return String(n)
}
function preview(v: Patch) {
  if (v.host) return ''
  const a = kit(v.sample!, 4200).left
  let d = ''
  for (let x = 0; x < 116; x++) {
    let max = 0,
      min = 0
    for (let j = Math.floor((x * a.length) / 116); j < ((x + 1) * a.length) / 116; j++) {
      min = Math.min(min, a[j]!)
      max = Math.max(max, a[j]!)
    }
    const tick = v.reverse ? 115 - x : x
    d += 'M' + tick + ' ' + (16 - 14 * max).toFixed(1) + 'V' + (16.6 - 14 * min).toFixed(1)
  }
  return d
}
function face(state: Face) {
  const { patch: p, change, html, svg } = state
  const s = p.scene! - 1,
    selected = p.layer! - 1,
    l = p.lane! - 1,
    i = p.cell!
  const bank = scene(p, s),
    v = bank.rows[selected]!,
    active = bank.lanes[l]!,
    config = active.config
  const k = cells[i]!,
    key = track(s, l),
    opt = prefix(s) + 'opts'
  const [min, max] = controls[k]!
  const clock = state.tick
  const h = process(p, state).notes.findLast(h => h.articulation !== external && h.at <= clock)
  const on = (state.now?.() ?? -1) >= 0 && h ? select(p, h) : -1
  const current = clock - (h?.at ?? clock)
  const patches = (key: string) => (n: number) => change({ [key]: n })
  const word = (id: string, k: string) => (n: number) => change(edit(p, id, { [k]: n }))
  const option = (name: string) => word(opt, name)
  const rowSwitch =
    (name: string, r = selected) =>
    (n: number) =>
      change({ layer: r + 1, ...changeLayer(p, s, r, { [name]: n }) })
  const trigger = (e: Event) => Number((e.currentTarget as HTMLInputElement).value)
  const menu = (label: string, n: number, items: string[], write: (x: number) => void) => html`
    <select title=${label} aria-label=${label} @change=${(e: Event) => write(trigger(e))}>
      ${items.map((title, j) => html`<option value=${j} .selected=${n === j}>${title}</option>`)}
    </select>`
  const range = (
    label: string,
    n: number,
    lo: number,
    hi: number,
    write: (x: number) => void,
    text = String(n),
  ) => html`
    <label class="sf-value"><span>${label}</span><output>${text}</output>
      <input type="range" min=${lo} max=${hi} aria-label=${label} .value=${String(n)}
        @input=${(e: Event) => write(trigger(e))}></label>`
  const led = (label: string, n: number, write: (x: number) => void) => html`
    <button class="sf-led" type="button" aria-pressed=${!!n} @click=${() => write(n ? 0 : 1)}>${label}</button>`
  const sw = (label: string, id: string) => led(label, v[id]!, rowSwitch(id))
  const bounds = (side: string) =>
    range(
      side === 'lo' ? 'Low' : 'High',
      bank.limits[side + i]!,
      min,
      max,
      word(addr(s, i, side), side + i),
      format(k, bank.limits[side + i]!),
    )
  const laneField = (label: string, id: string) => {
    const [a, b] = (assignment[id] ?? output[id])!
    return range(label, config[id]!, a, b, word(key + (id in assignment ? 'mod' : 'out'), id))
  }
  const sliders = p.page
    ? null
    : bank.rows.map((part, r) => {
        const pin = part.pin!,
          pinned = !!(pin & (1 << i))
        const lock = () =>
          change({ ...edit(p, locks(s, r), { ['pin' + (r % 3)]: pin ^ (1 << i) }), layer: r + 1 })
        const sync = locked(part, k)
        const label = 'Layer ' + (r + 1)
        const source = part.host ? 'Pad' : families[Math.floor((part.sample! - 1) / 16)]
        const name = source + ' ' + part.sample!
        const value = part[k]!
        const start = locked(part, 'start') ? 0 : part.start! / 10
        return html`<div class="sf-strip" data-focus=${selected === r} data-muted=${!!part.mute}>
      <button type="button" class="sf-name" aria-label=${label + ' ' + name} aria-pressed=${selected === r}
        @click=${() => change({ layer: r + 1 })}><b>${r + 1}</b><span>${name}</span></button>
      <div class="sf-wave" data-pin=${pinned} data-sync=${!!sync}
        title=${sync ? 'Sync has locked this value. Select Unlock to override.' : name}>
        <svg aria-hidden="true" viewBox="0 0 116 32" preserveAspectRatio="none">
          <path d="M0 16H116" stroke="#55d8fb" opacity=".55"/>
          <path d=${preview(part)} stroke="currentColor" fill="none" stroke-width="1.1"/>
          <path d=${'M' + (start * 1.15) + ' 0v32'} stroke="#ffdb64" opacity=".75"/>
        </svg>
        <i style=${'left:' + ((value - min) / (max - min)) * 100 + '%'}></i>
        <input type="range" aria-label=${label + ' ' + names[i]} aria-valuetext=${format(k, value)}
          min=${min} max=${max} .value=${String(value)} ?disabled=${!!sync}
          @input=${(e: Event) => rowSwitch(k, r)(trigger(e))} @dblclick=${lock}>
      </div>
      <output title=${name}>${sync ? 'Sync' : format(k, value)}</output>
      <button type="button" aria-label=${label + ' protect ' + names[i]} aria-pressed=${pinned}
        class="sf-pin" title="Protect against motion, offsets and variation" @click=${lock}>P</button>
      <button type="button" aria-label=${label + ' mute'} class="sf-mute" aria-pressed=${!!part.mute}
        @click=${() => rowSwitch('mute', r)(part.mute ? 0 : 1)}>M</button>
      <button type="button" aria-label=${label + ' direct output'} aria-pressed=${p.direct === r + 1}
        title="Monitor dry layer" @click=${() => change({ direct: p.direct === r + 1 ? 0 : r + 1, layer: r + 1 })}>D</button>
    </div>`
      })
  const matrix = html`<div class="sf-matrix">
    <div class="sf-box">
      <div class="sf-row"><strong>Layers</strong>${menu('Edit parameter', i, names, patches('cell'))}
        <small>Protect · Mute · Dry</small></div>
      ${sliders}
    </div>
    <div class="sf-box">
      <div class="sf-scope">
        <div class="sf-row"><strong>Layer ${selected + 1}</strong><span>${v.host ? 'Pad' : families[Math.floor((v.sample! - 1) / 16)]} ${v.sample!}</span></div>
        <svg aria-label="Amplitude envelope" role="img" viewBox="0 0 160 38" preserveAspectRatio="none">
          ${svg`<polyline points=${envelopeLine(v)} fill="none" stroke="#fff1ad" stroke-width="2"/>`}
        </svg>
      </div>
      <div class="sf-row">${sw('Pad map', 'host')}${sw('Reverse', 'reverse')}${sw('Invert', 'invert')}${sw('Loop', 'repeat')}</div>
      <div class="sf-row">${sw('Grains', 'cloud')}${sw('Sync', 'sync')}${sw('Unlock', 'free')}
        ${menu('Duration', v.factor!, ['¼×', '½×', '1×', '2×', '4×'], rowSwitch('factor'))}</div>
      <div class="sf-row">${led('Snap start', bank.options.snap!, option('snap'))}
        ${led('Semitones', bank.options.steps!, option('steps'))}</div>
      <div class="sf-divider">${names[i]} variation</div>
      ${bounds('lo')}${bounds('hi')}
      <div class="sf-row">
        ${led('Include', bank.options.flags! & (1 << i), () => option('flags')(bank.options.flags! ^ (1 << i)))}
        ${led('Auto', bank.options.auto!, option('auto'))}
        <button type="button" @click=${() => change(spin(p, s))}>Vary</button>
      </div>
    </div></div>`
  const n = Math.min(config.to!, config.from!) - 1
  const steps = Math.abs(config.to! - config.from!) + 1
  const cursor = Math.floor(current / speeds[config.speed!]!)
  const playing = n + (config.cycle ? cursor % steps : Math.min(cursor, steps - 1))
  const motion = html`<div class="sf-box">
    <div class="sf-row">${letters.map(
      (letter, j) => html`<button type="button" aria-pressed=${l === j}
      @click=${() => change({ lane: j + 1 })}>${letter}</button>`,
    )}
      ${menu('Target', config.target!, ['None', ...names], word(key + 'mod', 'target'))}
      ${menu('Division', config.speed!, times, word(key + 'mod', 'speed'))}
      ${led('Loop', config.cycle!, word(key + 'mod', 'cycle'))}
    </div>
    <div class="sf-lane">${active.values.map(
      (value, j) => html`<label data-play=${on === s && playing === j} data-off=${j < n || j >= n + steps}>
      ${j + 1}<input type="range" min="-31" max="31" .value=${String(value)}
        aria-label=${'Lane ' + letters[l] + ' step ' + (j + 1)}
        @input=${(e: Event) => word(key + 'v' + Math.floor(j / 8), 'v' + (j % 8))(trigger(e))}><output>${value}</output>
      </label>`,
    )}</div>
    <div class="sf-fields">${laneField('Start', 'from')}${laneField('End', 'to')}${laneField('Depth', 'depth')}
      ${laneField('Spread', 'spread')}${laneField('Smooth', 'smooth')}</div>
    <div class="sf-divider">MIDI output</div>
    <div class="sf-fields">
      ${menu('MIDI output', config.out!, ['Internal', 'Send CC', 'Send notes'], word(key + 'out', 'out'))}
      ${laneField(config.out === 2 ? 'Velocity' : 'CC', 'address')}${laneField('Low', 'low')}${laneField('High', 'high')}
    </div>
  </div>`
  const offsets = html`<div class="sf-box">
    <strong>Global offsets</strong>
    ${four.map(
      j => html`<div class="sf-offset">
      ${menu('Destination ' + letters[j], p['route' + j]!, ['None', ...names], patches('route' + j))}
      ${range('Shift ' + letters[j], p['amount' + j]!, -100, 100, patches('amount' + j), p['amount' + j] + '%')}
    </div>`,
    )}
  </div>`
  return html`<style>
    .sf-rig,.sf-rig *{box-sizing:border-box;min-width:0}
    .sf-rig{container:sf / inline-size;--sf-mint:#83fff0;--sf-warm:#ffd47d;color:#edf6fa;
      font:600 12px/1.25 system-ui,sans-serif;overflow-wrap:normal;
      padding:clamp(5px,1cqi,10px);border-radius:8px;border:1px solid #0b111b;
      background:repeating-linear-gradient(0deg,#08192825 0 1px,transparent 1px 3px),linear-gradient(132deg,#7896a8,#354c65 32%,#223853 65%,#4d7586);
      box-shadow:inset 0 1px #c4d4e3,inset 0 -3px #142741,0 3px 5px #0e1424c7}
    .sf-rig .sf-row,.sf-rig .sf-offset{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
    .sf-rig .sf-row>*{flex:auto}
    .sf-rig .sf-row small{font:600 11px system-ui;color:#d6e8f6}
    .sf-rig .sf-box{display:grid;align-content:start;gap:5px;padding:7px;border:1px solid #080d16;
      background:linear-gradient(132deg,#344c64,#14263a 38%,#253d57);
      box-shadow:0 1px #98afbf88,inset 0 1px #caddff55;border-radius:5px}
    .sf-rig strong,.sf-rig .sf-divider{font:800 11px/1.3 system-ui;letter-spacing:.12em;text-transform:uppercase;color:#d7f3ff}
    .sf-rig .sf-divider{padding-top:5px;border-top:1px solid #718a9f77;color:var(--sf-warm)}
    .sf-rig button,.sf-rig select{cursor:pointer;color:#fff;border-radius:3px;
      border:1px solid #0c1320;box-shadow:0 1px 1px #040a14,inset 0 1px #bcd3e875;
      font:700 12px/1.2 system-ui;min-height:30px;background:linear-gradient(#597488,#354965 43%,#2b3d57 44%,#435670);
      padding:4px 6px}
    .sf-rig select{background:#12253b;color:#cff2ff;box-shadow:inset 1px 2px 4px #091a2a,0 1px #8cabb655}
    .sf-rig button:hover,.sf-rig select:hover{border-color:#b3e2ff}
    .sf-rig button[aria-pressed=true]{color:#0b263a;background:linear-gradient(#b8fff4,#76d1cf);
      text-shadow:0 1px #fefffd80;box-shadow:0 0 6px #85f8ff33,inset 1px 2px 2px #16395370}
    .sf-rig :focus-visible{outline:2px solid #ffcb70;outline-offset:1px;z-index:2}
    .sf-rig .sf-led::before{content:"";display:inline-block;width:5px;height:8px;margin-right:4px;
      background:#1a2435;box-shadow:inset 0 1px 1px #080a10,0 1px #cdeaff55}
    .sf-rig .sf-led[aria-pressed=true]::before{background:#f3ffff;box-shadow:0 0 4px #058b98}
    .sf-rig .sf-matrix{display:grid;gap:7px}
    .sf-rig .sf-strip{display:grid;grid-template-columns:104px minmax(54px,1fr) 65px repeat(3,32px);
      align-items:center;gap:3px;color:#d8edff}
    .sf-rig .sf-strip button{min-height:34px;padding:3px 1px}
    .sf-rig .sf-strip[data-focus=true] .sf-wave{border-color:var(--sf-mint);box-shadow:0 0 6px #34efe170}
    .sf-rig .sf-strip[data-muted=true] .sf-wave,.sf-rig .sf-wave[data-pin=true]{color:#627994}
    .sf-rig .sf-strip output{font:700 12px monospace;text-align:center;color:#d5fbff}
    .sf-rig .sf-strip .sf-name{display:flex;align-items:center;gap:6px;text-align:left}
    .sf-rig .sf-strip .sf-name b{flex:none;font:700 13px monospace;padding:3px 5px;background:#0c1f32;color:#b5ffff;
      box-shadow:inset 0 1px 2px #070f1b,0 1px #d2f0ff44}
    .sf-rig .sf-pin[aria-pressed=true]{background:#ffc16c}
    .sf-rig .sf-mute[aria-pressed=true]{background:#ff988c}
    .sf-rig .sf-wave{display:grid;position:relative;color:#70edf9;border-radius:3px;
      background:repeating-linear-gradient(90deg,#47658b5c 0 1px,transparent 1px 6.25%),linear-gradient(#061320,#172c46 49%,#0d2034 51%,#0f1931);
      overflow:hidden;height:35px;box-shadow:inset 0 3px 4px #041222,0 1px #89aaff44;border:1px solid #020915}
    .sf-rig .sf-wave svg{width:100%;height:33px;filter:drop-shadow(0 0 2px currentColor)}
    .sf-rig .sf-wave input{appearance:none;cursor:ew-resize;position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0}
    .sf-rig .sf-wave[data-sync=true]{border-color:#e5c277;color:#8593a1}
    .sf-rig .sf-wave[data-sync=true] input{cursor:not-allowed}
    .sf-rig .sf-wave:focus-within{outline:2px solid #ffc771}
    .sf-rig .sf-wave i{position:absolute;top:0;bottom:0;width:2px;background:#fff3ae;box-shadow:0 0 5px #ff9f2d;transform:translateX(-50%)}
    .sf-rig .sf-wave i::before{content:"";position:absolute;top:0;left:-5px;width:12px;height:8px;
      background:linear-gradient(#ffdd85,#fba541);clip-path:polygon(0 0,100% 0,50% 100%)}
    .sf-rig .sf-scope,.sf-rig .sf-lane{
      padding:8px;border-radius:4px;box-shadow:inset 0 3px 9px #050d1c,0 1px #608494;
      background:linear-gradient(120deg,#071734d9,#0f32458a,#0c1f35cb),var(--cascade) center 52%/cover}
    .sf-rig .sf-scope svg{width:100%;height:50px;filter:drop-shadow(0 0 3px #090b12)}
    .sf-rig .sf-scope .sf-row{background:#031326bf;padding:4px;font:700 12px monospace;color:var(--sf-mint)}
    .sf-rig .sf-value{display:grid;gap:4px;align-items:center;grid-template-columns:auto minmax(30px,1fr) 8ch}
    .sf-rig .sf-value input{grid-column:2;grid-row:1;margin:0;width:100%;height:26px;accent-color:#72d9e6}
    .sf-rig .sf-value output{grid-column:3;text-align:right;color:#affff0;font:700 12px monospace}
    .sf-rig .sf-offset .sf-value{flex:1 1 180px}
    .sf-rig .sf-pattern,.sf-rig .sf-scenes,.sf-rig .sf-lane{display:grid;gap:4px;grid-template-columns:repeat(8,minmax(0,1fr))}
    .sf-rig .sf-scenes button,.sf-rig .sf-pattern button{position:relative;padding:4px 1px}
    .sf-rig .sf-pattern button{font:700 13px monospace}
    .sf-rig .sf-pattern button:nth-child(4n+1){border-left:2px solid #f8c988}
    .sf-rig button[data-active=true]{outline:2px solid #ffc16d;outline-offset:-2px}
    .sf-rig .sf-lane label{display:grid;justify-items:center;gap:4px;padding:3px 0;border-radius:3px;background:#071d35be;
      font:700 12px monospace;color:#e5f4ff}
    .sf-rig .sf-lane label[data-play=true]{background:#9f6521}
    .sf-rig .sf-lane label[data-off=true]{opacity:.45}
    .sf-rig .sf-lane input{width:100%;writing-mode:vertical-lr;direction:rtl;accent-color:#7bf7f4;margin:0;height:106px}
    .sf-rig .sf-fields{display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr))}
    .sf-rig .sf-tabs{margin:7px 0}
    .sf-rig .sf-bottom{margin-top:7px}
    @container sf (min-width:610px){
      .sf-rig .sf-pattern,.sf-rig .sf-lane{grid-template-columns:repeat(16,minmax(0,1fr))}
    }
    @container sf (min-width:705px){
      .sf-rig .sf-matrix{grid-template-columns:minmax(0,1.56fr) minmax(262px,1fr)}
    }
    @container sf (max-width:405px){
      .sf-rig .sf-strip{grid-template-columns:25px minmax(31px,1fr) 53px repeat(3,24px);gap:2px}
      .sf-rig .sf-strip .sf-name span{display:none}
      .sf-rig .sf-strip output{font-size:11px}
      .sf-rig .sf-scenes,.sf-rig .sf-pattern{gap:2px}
    }
  </style>
  <div class="sf-rig">
    <div class="sf-box">
      <div class="sf-row">
        <strong>Scenes</strong>
        ${menu('Trigger', p.input!, ['Auto', 'Keys', 'Pattern'], patches('input'))}
        ${led('Transpose', p.transpose!, patches('transpose'))}
        <button type="button" @click=${() => change(copyScene(p, s, p.copyTo! - 1))}>Copy to</button>
        ${menu(
          'Copy destination',
          p.copyTo! - 1,
          eight.map(i => String(i + 1)),
          n => change({ copyTo: n + 1 }),
        )}
      </div>
      <div class="sf-scenes">${eight.map(
        j => html`<button type="button" aria-pressed=${j === s}
        aria-label=${'Scene ' + (j + 1)} data-active=${j === on}
        @click=${() => change({ scene: j + 1 })}>${j + 1}</button>`,
      )}</div>
    </div>
    <div class="sf-row sf-tabs">${['Layers', 'Motion', 'Offsets'].map(
      (label, j) => html`<button type="button"
      aria-pressed=${p.page === j} @click=${() => change({ page: j })}>${label}</button>`,
    )}
      ${p.direct ? html`<button type="button" @click=${() => change({ direct: 0 })}>Dry ${p.direct} · Mix</button>` : null}</div>
    ${p.page === 0 ? matrix : p.page === 1 ? motion : offsets}
    <div class="sf-box sf-bottom"><div class="sf-row"><strong>Trigger pattern</strong>
      <small>S · selected scene</small><small>${state.tempo} BPM</small></div>
      <div class="sf-pattern">${sixteen.map(j => {
        const n = p['beat' + j]!
        const status = n === 9 ? 'selected' : n ? 'scene ' + n : 'rest'
        return html`<button type="button" aria-pressed=${!!n} data-active=${on >= 0 && Math.floor(clock) % 16 === j}
          aria-label=${'Trigger ' + (j + 1) + ' · ' + status}
          @click=${(e: MouseEvent) => change({ ['beat' + j]: e.shiftKey ? 0 : n === 0 ? 9 : n === 9 ? 1 : (n + 1) % 9 })}>${n === 9 ? 'S' : n || '·'}</button>`
      })}</div>
    </div>
  </div>`
}
function envelopeLine(v: Patch) {
  const env = envelope(v, 1000, 600)
  return sixteen
    .flatMap(i =>
      eight.map(j => {
        const x = 8 * i + j
        return (
          ((160 * x) / 127).toFixed(1) + ',' + (36 - 33 * env.at(((600 + env.release) * x) / 127)).toFixed(1)
        )
      }),
    )
    .join(' ')
}

export const device: Device = {
  id: 'strataforge',
  title: 'Strata Forge',
  kind: 'generator',
  help: 'Stack eight sounds on one key. Drag a waveform to edit the chosen parameter. Protect a layer value with P. Auto uses the pattern on an empty channel. Keys select scenes from MIDI 60 by default. Pad map uses occupied sampler slots.',
  surface: '#14283d',
  accent: '#7ce4f0',
  dials,
  presets,
  face,
  process,
  render,
}
