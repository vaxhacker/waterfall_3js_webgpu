import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

const initial = {
  position: 270,
  motion: 1,
  scan: 7,
  velocity: 96,
  response: 55,
  curve: 18,
  spray: 4,
  key: 0,
  rate: 18,
  size: 2,
  track: 60,
  jitter: 13,
  stereo: 12,
  lfo: 22,
  wander: 0,
  period: 8,
  window: 0,
  shape: 0,
  spike: 10,
  flux: 25,
  mute: 6,
  residual: 12,
  fm: 3,
  frequency: 5,
  fmEnv: 0,
  attack: 12,
  decay: 24,
  sustain: 54,
  release: 28,
  modeA: 0,
  cutoffA: 2900,
  qA: 12,
  envA: 12,
  modeB: 1,
  cutoffB: 95,
  qB: 7,
  envB: 0,
  seconds: 4,
  take: 0,
  kept: 0,
}

function dial(key: keyof typeof initial, label: string, min: number, max: number, unit = ''): Dial {
  return { key, label, min, max, step: 1, value: initial[key], unit }
}
function panel(key: keyof typeof initial, label: string, max: number, min = 0): Dial {
  return { ...dial(key, label, min, max), hidden: true }
}

const modes: BiquadFilterType[] = ['lowpass', 'highpass', 'bandpass', 'notch', 'peaking']
function filterDials(id: 'A' | 'B'): Dial[] {
  return [
    {
      ...dial(`mode${id}`, `${id} · Filter`, 0, 4),
      choices: ['Low pass', 'High pass', 'Band pass', 'Notch', 'Peak +6 dB'],
    },
    dial(`cutoff${id}`, `${id} · Cutoff`, 35, 12000, ' Hz'),
    dial(`q${id}`, `${id} · Resonance`, 0, 100, '%'),
    dial(`env${id}`, `${id} · Envelope`, -36, 36, ' st'),
  ]
}

const circle = Math.PI * 2
const wrap = (t: number) => t - Math.floor(t)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function random(i: number) {
  let n = Math.imul(i + 17, 0x9e3779b1)
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad)
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}

export function head(p: Patch, tick: number) {
  const speed = 1 + ((p.velocity! / 64 - 1) * p.response!) / 100
  const travel = (p.scan! * speed * tick) / 400
  const t = wrap(Math.abs(travel))
  const curve = p.curve! / 100
  const sweep = t + curve * t * (t - 1)
  const drift = (p.wander! / 100) * Math.sin((circle * tick) / (4 * p.period!))
  return wrap(p.position! / 1000 + (p.motion ? Math.sign(travel) * sweep : 0) + drift)
}

/** Normalized time on each ear. The smooth base curve gives an equal-power
 * crossfade for two readers spaced half a window apart. */
export function contour(p: Patch, t: number, seed = 0) {
  if (t <= 0 || t >= 1) return 0
  const tilt = p.window === 1 ? -0.76 : p.window === 2 ? 0.76 : 0
  const peak = 0.5 + 0.48 * clamp(tilt + p.shape! / 100, -1, 1)
  const u = t < peak ? t / peak : (1 - t) / (1 - peak)
  const noise = p.window === 3 ? random(seed + Math.floor(t * 117)) : 1
  return noise * Math.sin((Math.PI / 2) * u) ** (1 + p.spike! * 0.06)
}

export function envelope(p: Patch, t: number) {
  const a = p.attack! / 100
  const end = 1 - p.release! / 100
  const d = ((end - a) * p.decay!) / 100
  const s = p.sustain! / 100
  if (t < a) return t / a
  if (t < a + d) return 1 - ((1 - s) * (t - a)) / d
  return s * Math.min(1, (1 - t) / (1 - end))
}

export function grain(p: Patch, tick: number, seed: number) {
  const lfo = Math.sin((circle * tick) / (4 * p.period!))
  const key = 2 ** (((p.key! / 12) * p.track!) / 100)
  const depth = (p.lfo! * lfo + p.jitter! * (random(seed) * 2 - 1)) / 100
  // Two grains always overlap, so longer ones also start less often. Older songs
  // stop at 4 a second and 500 ms, and four times that is the longest here, 2 s.
  const rate = clamp(p.rate! * key * 2 ** depth, 4, 96) / p.size!
  const position = wrap(head(p, tick) + ((2 * random(seed + 1) - 1) * p.spray!) / 100)
  const level = random(seed + 2) < p.mute! / 100 ? p.residual! / 100 : 1 - (p.flux! / 100) * random(seed + 3)
  const width = p.stereo! / 200
  return {
    seed,
    position,
    level,
    hop: 1 / rate,
    left: (2 * (1 - width)) / rate,
    right: (2 * (1 + width)) / rate,
  }
}
type Grain = ReturnType<typeof grain>

export interface Ice {
  left: Float32Array
  right: Float32Array
  rate: number
}

/** A bed of filtered snow with two ringing partials and an uneven, repeating
 * frost pattern. The read speed tunes its 220 Hz centre to the host root. */
export function snow(): Ice {
  const rate = 24000
  const left = new Float32Array(rate * 4),
    right = new Float32Array(left.length)
  let a = 0,
    b = 0
  for (let i = 0; i < left.length; i++) {
    const angle = (circle * i) / left.length
    const bloom =
      0.52 + 0.24 * Math.sin(angle * 5) + 0.13 * Math.cos(angle * 13) + 0.09 * Math.sin(angle * 29)
    const body = 0.48 * Math.sin(880 * angle) + 0.21 * Math.sin(1760 * angle + 5 * Math.sin(3 * angle))
    a = a * 0.92 + 0.18 * (random(i) - 0.5)
    b = b * 0.94 + 0.16 * (random(i + left.length) - 0.5)
    left[i] = bloom * (body + a)
    right[i] = bloom * (body + b)
  }
  return { left, right, rate }
}

export function peaks(ice: Ice, size = 96) {
  const points = new Float32Array(size)
  let peak = 0
  for (let i = 0; i < ice.left.length; i++) {
    const j = Math.floor((i * size) / ice.left.length)
    const a = Math.max(Math.abs(ice.left[i]!), Math.abs(ice.right[i]!))
    if (a > points[j]!) points[j] = a
    if (a > peak) peak = a
  }
  return Array.from(points, n => n / (peak || 1))
}

/** Circular Falls history. A late animation frame inserts a gap instead of
 * repeating old audio. While warming up, grab just the available duration. */
export function hopper(rate: number) {
  const size = Math.ceil(16 * rate)
  const left = new Float32Array(size),
    right = new Float32Array(size)
  let index = 0,
    filled = 0
  function push(l: Float32Array, r: Float32Array, elapsed: number) {
    const count = Math.min(size, Math.max(0, Math.round(elapsed)))
    const start = l.length - count
    for (let i = start; i < l.length; i++) {
      left[index] = i >= 0 && Number.isFinite(l[i]) ? l[i]! : 0
      right[index] = i >= 0 && Number.isFinite(r[i]) ? r[i]! : 0
      index = (index + 1) % size
    }
    filled = Math.min(size, filled + count)
  }
  function grab(seconds: number): Ice | undefined {
    const count = Math.min(filled, Math.round(seconds * rate))
    if (count < rate * 0.05) return
    const a = new Float32Array(count),
      b = new Float32Array(count)
    let peak = 0
    for (let i = 0; i < count; i++) {
      const j = (index + size - count + i) % size
      a[i] = left[j]!
      b[i] = right[j]!
      peak = Math.max(peak, Math.abs(a[i]!), Math.abs(b[i]!))
    }
    if (peak < 0.00001) return
    const gain = Math.min(20, 0.85 / peak)
    for (let i = 0; i < count; i++) {
      a[i] = a[i]! * gain
      b[i] = b[i]! * gain
    }
    return { left: a, right: b, rate }
  }
  return {
    push,
    grab,
    clear: () => {
      filled = 0
    },
    available: () => filled / rate,
  }
}

function sample(channel: Float32Array, pos: number) {
  const index = Math.floor(pos)
  const a = channel[index]!,
    b = channel[(index + 1) % channel.length]!
  return a + (b - a) * (pos - index)
}

export function shave(
  ice: Ice,
  p: Patch,
  g: Grain,
  root: number,
  rate: number,
  left: Float32Array,
  right: Float32Array,
) {
  const speed = (((2 ** (p.key! / 12) * root) / 110) * ice.rate) / rate
  const gain = (0.53 * g.level * p.velocity!) / 127
  const omega = (circle * p.frequency!) / rate
  let pos = g.position * ice.left.length
  const duration = Math.max(g.left, g.right)
  for (let i = 0; i < left.length; i++) {
    const time = i / rate
    left[i] = gain * contour(p, time / g.left, g.seed) * sample(ice.left, pos)
    right[i] = gain * contour(p, time / g.right, g.seed) * sample(ice.right, pos)
    const depth = (p.fm! + p.fmEnv! * envelope(p, time / duration)) / 100
    pos += speed * (1 + depth * Math.sin(i * omega))
    if (pos >= ice.left.length || pos < 0) pos = wrap(pos / ice.left.length) * ice.left.length
  }
}

function filter(ctx: BaseAudioContext, p: Patch, id: 'A' | 'B', time: number, duration: number) {
  const node = ctx.createBiquadFilter()
  node.type = modes[p['mode' + id]!]!
  const resonance = p['q' + id]! / 100
  node.Q.value =
    node.type === 'lowpass' || node.type === 'highpass' ? resonance * 10 - 3 : 0.55 + resonance * 5
  node.gain.value = 6
  const curve = Float32Array.from({ length: 65 }, (_, i) => {
    const octaves = (p['env' + id]! * envelope(p, i / 64)) / 12
    return clamp(p['cutoff' + id]! * 2 ** octaves, 20, 0.45 * ctx.sampleRate)
  })
  node.frequency.setValueCurveAtTime(curve, time, duration)
  return node
}

/** A take gets an immutable, content-derived numeric reference. Scene files
 * only carry this number. A missing local take must never start a recording. */
function identity(ice: Ice) {
  let a = 0x811c9dc5,
    b = ice.rate
  for (const samples of [ice.left, ice.right]) {
    const words = new Uint32Array(samples.buffer, samples.byteOffset, samples.length)
    for (const word of words) {
      a = Math.imul(a ^ word, 16777619)
      b = Math.imul(b ^ word, 0x9e3779b1)
    }
  }
  return (a >>> 0) * 1048576 + (b & 1048575) + 1
}

function localTake(key: number, ice?: Ice): Promise<Ice | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('waterfallsim.glaciermill', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('takes')
    open.onerror = () => reject(open.error)
    open.onblocked = () => reject(new Error('Storage busy'))
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('takes', ice ? 'readwrite' : 'readonly')
      const store = tx.objectStore('takes')
      const request = store.get(key)
      request.onsuccess = () => {
        if (ice && !request.result) store.add(ice, key)
      }
      tx.oncomplete = () => resolve(ice ?? request.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

interface Reading {
  trace: number[]
  seconds: number
  keep?: () => Promise<number>
}
function reading(ice: Ice, writable: boolean): Reading {
  const result: Reading = { trace: peaks(ice), seconds: ice.left.length / ice.rate }
  if (writable)
    result.keep = async () => {
      const key = identity(ice)
      await localTake(key, ice)
      return key
    }
  return result
}

// The face has only a patch and a clock. Request a read-only meter snapshot
// synchronously. No audio or capture state lives outside the owning processor.
const meters = new EventTarget()
class RequestReading extends Event {
  exact: Reading | null | undefined
  possible: (Reading | undefined)[] = []
  readonly patch: Patch
  constructor(patch: Patch) {
    super('read')
    this.patch = patch
  }
}
export function readHopper(patch: Patch) {
  const request = new RequestReading(patch)
  meters.dispatchEvent(request)
  if (request.exact !== undefined) return request.exact ?? undefined
  return request.possible.length === 1 ? request.possible[0] : undefined
}

// Pausing and powering off close the processor. Hand an unkept take to the next
// one in this context, so the patch that still names it can go on playing it.
const parked = new WeakMap<BaseAudioContext, { take: number; ice: Ice }>()

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createChannelSplitter(2)
  const taps = [ctx.createAnalyser(), ctx.createAnalyser()] as const
  for (const [i, tap] of taps.entries()) {
    tap.fftSize = 16384
    input.connect(tap, i)
  }
  const left = new Float32Array(taps[0].fftSize),
    right = new Float32Array(left.length)
  const history = hopper(ctx.sampleRate)
  const fallback = snow()
  const limiter = ctx.createWaveShaper()
  limiter.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.45 * Math.tanh(2 * (i / 512 - 1)))
  limiter.connect(output)
  const live = new Map<AudioBufferSourceNode, () => void>()
  let frozen: Ice | undefined, view: Reading | undefined, current: Patch | undefined
  let lastFrame = Math.round(ctx.currentTime * ctx.sampleRate)
  let revision = 0,
    closed = false,
    pending = 0,
    wait = 0
  let carry = 0,
    previous = -1

  function inspect(event: Event) {
    if (!(event instanceof RequestReading) || !current) return
    if (event.patch === current) event.exact = view ?? null
    // Modulation copies the patch. Only accept a unique match on panel
    // controls that a modulation route cannot change.
    else if (device.dials.every(d => !d.hidden || event.patch[d.key] === current?.[d.key])) {
      event.possible.push(view)
    }
  }
  meters.addEventListener('read', inspect)

  function update(p: Patch) {
    if (closed) return
    const frame = Math.round(ctx.currentTime * ctx.sampleRate)
    if (!p.take || p.kept) {
      lastFrame = frame
      history.clear()
    }
    if (frame > lastFrame) {
      taps[0].getFloatTimeDomainData(left)
      taps[1].getFloatTimeDomainData(right)
      history.push(left, right, frame - lastFrame)
      lastFrame = frame
    }
    const saved = current ? undefined : parked.get(ctx)
    if (saved && p.take === saved.take && !p.kept) {
      frozen = saved.ice
      view = reading(frozen, true)
    } else if (current?.take !== p.take || current?.kept !== p.kept) {
      const version = ++revision
      const keepCurrent = !!p.kept && current?.take === p.take && frozen && identity(frozen) === p.kept
      pending = wait = 0
      if (!keepCurrent) frozen = view = undefined
      if (p.take && p.kept && !keepCurrent) {
        const key = p.kept
        void localTake(key)
          .then(ice => {
            if (
              closed ||
              version !== revision ||
              !ice ||
              !(ice.left instanceof Float32Array) ||
              !(ice.right instanceof Float32Array) ||
              ice.left.length !== ice.right.length ||
              !Number.isFinite(ice.rate) ||
              ice.left.length < 1 ||
              ice.left.length > ice.rate * 16 ||
              identity(ice) !== key
            )
              return
            frozen = ice
            view = reading(ice, false)
          })
          .catch(() => {
            /* Unavailable storage leaves the seeded bed audible. */
          })
      } else if (keepCurrent && frozen) view = reading(frozen, false)
      else if (p.take) {
        pending = p.seconds!
        // A grab that has only just armed the input waits for a complete first pass.
        if (!current?.take || current.kept || history.available() < 0.05)
          wait = frame + pending * ctx.sampleRate
      }
    }
    current = p
    if (pending && frame >= wait) {
      frozen = history.grab(pending)
      if (frozen) {
        view = reading(frozen, true)
        pending = 0
      } else wait = frame + ctx.sampleRate / 2
    }
  }

  function play(p: Patch, f: Frame, g: Grain, when: number) {
    if (!g.level || (live.size >= 128 && !('startRendering' in ctx))) return
    const rate = Math.min(48000, ctx.sampleRate)
    const duration = Math.max(g.left, g.right)
    const buffer = ctx.createBuffer(2, Math.ceil(duration * rate), rate)
    shave(frozen ?? fallback, p, g, f.root, rate, buffer.getChannelData(0), buffer.getChannelData(1))
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const a = filter(ctx, p, 'A', when, duration),
      b = filter(ctx, p, 'B', when, duration)
    src.connect(a).connect(b).connect(limiter)
    function finish() {
      live.delete(src)
      src.onended = null
      src.disconnect()
      a.disconnect()
      b.disconnect()
    }
    live.set(src, finish)
    src.onended = finish
    src.start(when)
  }

  return {
    input,
    update,
    pulse(p, f) {
      if (closed || !Number.isFinite(f.seconds) || f.seconds <= 0) return
      if (previous + 1 !== f.step) carry = 0
      previous = f.step
      // Keep sub-step spacing between grains. The host supplies swung onsets.
      for (let i = 0; carry < f.seconds && i < 64; i++) {
        const g = grain(p, f.step + carry / f.seconds, f.step * 4096 + i * 31)
        play(p, f, g, Math.max(0, f.time + carry))
        carry += g.hop
      }
      carry = Math.max(0, carry - f.seconds)
    },
    close() {
      if (closed) return
      closed = true
      meters.removeEventListener('read', inspect)
      for (const [source, finish] of live) {
        source.stop()
        finish()
      }
      input.disconnect()
      for (const tap of taps) tap.disconnect()
      limiter.disconnect()
      if (frozen && current?.take && !current.kept) parked.set(ctx, { take: current.take, ice: frozen })
      else parked.delete(ctx)
      frozen = view = current = undefined
    },
  }
}

export const device: Module = {
  tone: ['spray', 'jitter', 'stereo', 'wander', 'attack', 'release'],
  capture: p => !!p.take && !p.kept,
  id: 'glaciermill',
  title: 'Glacier Mill 77',
  accent: '#88eddc',
  kind: 'instrument',
  help: 'Drag the hopper to place the grains. Hold parks the scan. Grab freezes recent Falls audio during playback. Keep stores that take in this browser. Snow plays while the hopper fills.',
  dials: [
    panel('position', 'Grain position', 999),
    panel('motion', 'Scan enabled', 1),
    panel('key', 'Key interval', 12, -12),
    panel('window', 'Grain window', 3),
    panel('seconds', 'Grab length', 16, 2),
    panel('take', 'Grab request', 65535),
    panel('kept', 'Local take', 2 ** 52),
    dial('spray', 'Spray', 0, 50, '%'),
    dial('rate', 'Grains', 4, 64, '/s'),
    { ...dial('size', 'Grain length', 1, 4, '×'), step: 0.25, legacyValue: 1, added: true },
    dial('scan', 'Scan per beat', -50, 50, '%'),
    dial('curve', 'Scan curve', -95, 95, '%'),
    dial('velocity', 'Velocity', 1, 127),
    dial('response', 'Vel to scan', 0, 100, '%'),
    dial('track', 'Key to rate', -100, 100, '%'),
    dial('jitter', 'Rate jitter', 0, 100, '%'),
    dial('stereo', 'Size offset', -75, 75, '%'),
    dial('period', 'LFO cycle', 1, 128, ' beats'),
    dial('lfo', 'LFO to rate', 0, 100, '%'),
    dial('wander', 'LFO to head', 0, 50, '%'),
    dial('shape', 'Shape tilt', -100, 100, '%'),
    dial('spike', 'Spike', 0, 100, '%'),
    dial('flux', 'Fluxus level', 0, 100, '%'),
    dial('mute', 'Mute chance', 0, 100, '%'),
    dial('residual', 'Mute residue', 0, 100, '%'),
    dial('frequency', 'FM speed', 1, 2000, ' Hz'),
    dial('fm', 'FM depth', 0, 150, '%'),
    dial('fmEnv', 'Env to FM', -100, 100, '%'),
    dial('attack', 'Env attack', 1, 45, '%'),
    dial('decay', 'Env decay', 1, 100, '%'),
    dial('sustain', 'Env sustain', 0, 100, '%'),
    dial('release', 'Env release', 1, 45, '%'),
    ...filterDials('A'),
    ...filterDials('B'),
  ],
  presets: [
    { name: 'Peppermint', patch: initial },
    {
      name: 'Blue slush',
      patch: {
        ...initial,
        key: -12,
        scan: -9,
        rate: 10,
        curve: -66,
        window: 1,
        stereo: 32,
        spray: 9,
        spike: 20,
        fm: 12,
        lfo: 63,
        cutoffA: 1300,
        cutoffB: 50,
        release: 40,
      },
    },
    {
      name: 'Lemon pearls',
      patch: {
        ...initial,
        key: 7,
        rate: 31,
        size: 1,
        motion: 0,
        spray: 17,
        window: 2,
        spike: 60,
        flux: 50,
        mute: 32,
        frequency: 373,
        fm: 9,
        fmEnv: 40,
        modeB: 4,
        cutoffB: 890,
        envB: 12,
      },
    },
    {
      name: 'Fizzy cherry',
      patch: {
        ...initial,
        window: 3,
        scan: 24,
        velocity: 114,
        rate: 39,
        size: 1,
        spray: 29,
        jitter: 62,
        stereo: -47,
        modeA: 3,
        cutoffA: 640,
        modeB: 2,
        cutoffB: 1400,
        envB: 18,
      },
    },
  ],
  create,
}
