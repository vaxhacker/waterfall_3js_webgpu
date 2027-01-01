import { recordingChanged } from '@waterfallsim/studio/scene/held-sound'
import { playbackBatch } from '@waterfallsim/studio/scene/audio-playback'
import { gestureAt } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  chordGuard,
  voicePool,
  type StreamPlayer,
  type Voice,
} from '@waterfallmusic/sdk/constellation/voices'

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
  // Two grains always overlap, so longer ones also start less often. At the slowest
  // rate, 4 a second, a grain lasts 500 ms, and four times that is the longest, 2 s.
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
  seamless?: boolean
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
  return { left, right, rate, seamless: true }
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

/** Skip the hidden half of the first grain without rendering it. With constant
 * FM depth the sum of the sine samples has a closed form. Only the moving FM
 * envelope needs to follow the skipped samples one at a time. */
function advance(p: Patch, frames: number, omega: number, length: number) {
  if (!p.fmEnv) {
    const half = omega / 2
    const sines = (Math.sin(frames * half) * Math.sin((frames - 1) * half)) / Math.sin(half)
    return frames + (p.fm! / 100) * sines
  }
  let distance = frames
  for (let i = 0; i < frames; i++)
    distance += ((p.fm! + p.fmEnv * envelope(p, i / length)) / 100) * Math.sin(i * omega)
  return distance
}

/** Cut a grain, or one block of it. Keep the same FM phase, source position
 * and window across blocks. 'first' counts frames from the start of the grain. */
export function shave(
  ice: Ice,
  p: Patch,
  g: Grain,
  root: number,
  rate: number,
  left: Float32Array,
  right: Float32Array,
  level = p.velocity! / 127,
  first = 0,
  position?: number,
) {
  const speed = (((2 ** (p.key! / 12) * root) / 110) * ice.rate) / rate
  const gain = 0.53 * g.level * level
  const omega = (circle * p.frequency!) / rate
  const duration = Math.max(g.left, g.right)
  const length = ice.left.length
  let pos = position ?? g.position * length
  if (first && position === undefined)
    pos = wrap((pos + speed * advance(p, first, omega, duration * rate)) / length) * length
  // A grab can end at the opposite peak from its start. Blend the two ends
  // equally at the join, easing back to the original over 5 ms on each side.
  // This keeps the length, level of a constant take and the stored audio intact.
  const seam = ice.seamless ? 0 : Math.min(length / 2, ice.rate * 0.005)
  for (let j = 0; j < left.length; j++) {
    const i = first + j
    const time = i / rate
    let l = sample(ice.left, pos)
    let r = sample(ice.right, pos)
    const edge = Math.min(pos, length - 1 - pos)
    if (edge < seam && seam) {
      const mix = 0.25 * (1 + Math.cos((Math.PI * Math.max(0, edge)) / seam))
      const other = length - 1 - pos
      // The last fractional sample interpolates across the join itself.
      const mirror = other < 0 ? other + length : other
      l += mix * (sample(ice.left, mirror) - l)
      r += mix * (sample(ice.right, mirror) - r)
    }
    left[j] = gain * contour(p, time / g.left, g.seed) * l
    right[j] = gain * contour(p, time / g.right, g.seed) * r
    const depth = (p.fm! + p.fmEnv! * envelope(p, time / duration)) / 100
    pos += speed * (1 + depth * Math.sin(i * omega))
    if (pos >= length || pos < 0) pos = wrap(pos / length) * length
  }
  return pos
}

/** `from` is the share of the grain that has gone by when it starts to sound. */
function filter(
  ctx: BaseAudioContext,
  p: Patch,
  id: 'A' | 'B',
  time: number,
  duration: number,
  from: number,
) {
  const node = ctx.createBiquadFilter()
  node.type = modes[p['mode' + id]!]!
  const resonance = p['q' + id]! / 100
  node.Q.value =
    node.type === 'lowpass' || node.type === 'highpass' ? resonance * 10 - 3 : 0.55 + resonance * 5
  node.gain.value = 6
  const curve = Float32Array.from({ length: 65 }, (_, i) => {
    const octaves = (p['env' + id]! * envelope(p, from + ((1 - from) * i) / 64)) / 12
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

// The panel owns the unmodulated patch. A copy with matching numbers might
// belong to another open song, so never lend it a waveform or a Keep button.
const meters = new WeakMap<Patch, () => Reading | undefined>()
export function readHopper(patch: Patch) {
  return meters.get(patch)?.()
}

// A destination can be shared by two songs or replaced on the next Play.
// Keep a single grab per song, including the length it requested. It is there
// from the request on, and its sound follows once and never changes.
export type Grab = { readonly take: number; readonly seconds: number; ice?: Ice }
const parked = new WeakMap<object, Grab>()

/** The export has a separate project and audio graph. Freeze its source along
 * with the song, before the next Grab can replace it. */
export function copyGrab(from: object, to: object) {
  const grab = parked.get(from)
  if (grab?.ice) parked.set(to, grab)
}

/** History keeps the grab of each step. A song file has only its number. */
export const rememberGrab = (song: object) => parked.get(song)
export function restoreGrab(song: object, grab: Grab | undefined) {
  if (grab) parked.set(song, grab)
}
const answers = (grab: Grab | undefined, p: Patch): grab is Grab =>
  !!grab && !!p.take && !p.kept && grab.take === p.take && grab.seconds === p.seconds

type Recording = { key: number; ice?: Ice; loading?: Promise<void> }
const recordings = new WeakMap<object, Recording>()

/** Share one read between preparation and the processor that plays the take.
 * Keep only the most recent local take. Missing storage still plays snow. */
function recording(song: object, key: number) {
  const cached = recordings.get(song)
  if (cached?.key === key) return cached
  const result: Recording = { key }
  recordings.set(song, result)
  result.loading = localTake(key)
    .then(ice => {
      if (
        ice &&
        ice.left instanceof Float32Array &&
        ice.right instanceof Float32Array &&
        ice.left.length === ice.right.length &&
        Number.isFinite(ice.rate) &&
        ice.left.length > 0 &&
        ice.left.length <= ice.rate * 16 &&
        identity(ice) === key
      )
        result.ice = ice
    })
    .catch(() => {
      // Unavailable storage leaves the seeded bed audible.
    })
    .finally(() => {
      delete result.loading
    })
  return result
}

export function prepareTake(song: object, patch: Patch) {
  if (patch.take && patch.kept) return recording(song, patch.kept).loading
}

// Played from notes, as the original is. Its level envelope starts at 10 ms of
// attack and 600 ms of release. It also decays for a second, but to a sustain of
// 0 dB, which nobody can hear.
const attack = 0.01
const release = 0.6
/** Keys that sound at once. */
const polyphony = 8
/** The snow sings 220 Hz at its own speed, and this is the key of that pitch. */
const ownKey = 57
function create(ctx: BaseAudioContext, output: AudioNode): StreamPlayer {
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
  const notes = voicePool<Key>(ctx, polyphony)
  // The pattern has a limiter of its own.
  const guard = chordGuard(ctx, output)
  const limiter = ctx.createWaveShaper()
  limiter.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.45 * Math.tanh(2 * (i / 512 - 1)))
  limiter.connect(output)
  type Reader = { fill(to: number): void; stop(time?: number): void }
  let patchAt: ((time: number) => Patch) | undefined
  let owner: object | undefined
  const live = new Set<Reader>()
  let frozen: Ice | undefined, view: Reading | undefined, current: Patch | undefined
  let loading: Promise<void> | undefined
  let lastFrame = Math.round(ctx.currentTime * ctx.sampleRate)
  let revision = 0,
    closed = false,
    pending = 0,
    wait = 0
  let carry = 0,
    previous = -1
  /** Seconds of a sixteenth without its swing. */
  let sixteenth = 0.125

  // The grab that this player plays or waits for.
  let held: Grab | undefined
  let panel: Patch | undefined
  const inspect = () => view
  function show(patch?: Patch) {
    if (patch === panel) return
    if (panel && meters.get(panel) === inspect) meters.delete(panel)
    if (patch) meters.set(patch, inspect)
    panel = patch
  }

  function select(p: Patch, frame: number) {
    const version = ++revision
    const song = owner ?? input
    const saved = parked.get(song)
    const previous = frozen
    pending = wait = 0
    loading = frozen = view = undefined
    held = answers(saved, p) ? saved : undefined
    if (held?.ice) {
      frozen = held.ice
      view = reading(frozen, true)
      return
    }
    parked.delete(song)
    if (!p.take) return
    if (p.kept) {
      // Keep does not interrupt a key or read the same samples back from disk.
      if (previous && current?.take === p.take && identity(previous) === p.kept)
        recordings.set(song, { key: p.kept, ice: previous })
      const local = recording(song, p.kept)
      const open = () => {
        if (closed || version !== revision) return
        const waiting = !!loading
        loading = undefined
        frozen = local.ice
        if (frozen) view = reading(frozen, false)
        // Retry an unavailable recording if the user opens it again.
        else if (recordings.get(song) === local) recordings.delete(song)
        if (waiting && current) feed(current)
      }
      if (local.loading) loading = local.loading.then(open)
      else open()
      return
    }
    pending = p.seconds!
    held ??= { take: p.take, seconds: pending }
    parked.set(song, held)
    // A grab that has only just armed the input waits for a complete first pass.
    if (!current?.take || current.kept || history.available() < 0.05) wait = frame + pending * ctx.sampleRate
  }

  function update(p: Patch, _root: number, tempo: number) {
    if (closed) return
    if (!owner) show(p)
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
    // A different length asks for different audio, even if the small
    // request counter has come back to the same number.
    const resized = p.take && !p.kept && current?.seconds !== p.seconds
    // Undo can bring back another grab with the same number.
    const grab = parked.get(owner ?? input)
    const returned = answers(grab, p) && grab !== held
    if (resized || returned || current?.take !== p.take || current?.kept !== p.kept) select(p, frame)
    current = p
    // During a change of graph the other player of this song may have it already.
    if (pending && (held!.ice || frame >= wait)) {
      frozen = held!.ice ?? history.grab(pending)
      if (frozen) {
        view = reading(frozen, true)
        if (!held!.ice) {
          held!.ice = frozen
          if (owner && parked.get(owner) === held) recordingChanged(owner)
        }
        pending = 0
      } else wait = frame + ctx.sampleRate / 2
    }
    // Held keys go on with the settings of this moment.
    if (tempo) sixteenth = 15 / tempo
    feed(p)
  }

  function feed(p: Patch) {
    // Keep two offline blocks ready. Live, a single output callback can
    // consume more than that before the page sees the clock move again.
    const to = ctx.currentTime + Math.max(0.05, playbackBatch(ctx) + 0.032)
    for (const voice of notes.voices) voice.feed(p, to)
  }

  /** One filter pair per grain. Feed it adjacent buffers so a chord never has
   * to render whole seconds of sound on the tick that starts it. */
  function play(
    p: Patch,
    root: number,
    g: Grain,
    when: number,
    out: AudioNode,
    level = p.velocity! / 127,
    skip = 0,
    end = Infinity,
  ) {
    if (!g.level) return
    const pattern = out === limiter
    if (pattern && live.size >= 128 && !('startRendering' in ctx)) return
    const ice = frozen ?? fallback
    const rate = Math.min(48000, ctx.sampleRate)
    const duration = Math.max(g.left, g.right)
    const offset = Math.round(skip * rate)
    let frames = Math.ceil(Math.min(duration - skip, end - when) * rate - 1e-7)
    if (frames <= 0 || when + frames / rate <= ctx.currentTime) return
    const a = filter(ctx, p, 'A', when, duration - skip, skip / duration)
    const b = filter(ctx, p, 'B', when, duration - skip, skip / duration)
    a.connect(b).connect(out)
    const sources = new Set<AudioBufferSourceNode>()
    let written = 0
    let position: number | undefined

    function finish() {
      live.delete(reader)
      a.disconnect()
      b.disconnect()
    }
    function fill(to: number) {
      // After a stall, resume inside a sounding grain. The clock of the key,
      // the next random draw and the original note-off are all unchanged.
      const elapsed = Math.ceil((ctx.currentTime - when) * rate - 1e-7)
      if (elapsed > written) {
        written = elapsed
        position = undefined
      }
      while (written < frames && when + written / rate < to) {
        // Give each long reader one offline block (21 ms at 48 kHz) to
        // start. Double that for refills. Fold a short remainder into the
        // last block. The pattern already books whole pulses.
        const left = frames - written
        const count = pattern || left <= 3072 ? left : written ? 2048 : 1024
        const buffer = ctx.createBuffer(2, count, rate)
        position = shave(
          ice,
          p,
          g,
          root,
          rate,
          buffer.getChannelData(0),
          buffer.getChannelData(1),
          level,
          offset + written,
          position,
        )
        const start = when + written / rate
        written += count
        const late = Math.max(0, ctx.currentTime - start)
        if (late >= count / rate) continue
        const src = ctx.createBufferSource()
        src.buffer = buffer
        src.connect(a)
        sources.add(src)
        src.onended = () => {
          sources.delete(src)
          src.disconnect()
          if (!sources.size && written >= frames) finish()
        }
        src.start(start + late, late)
        // The last frame can straddle the end of the release.
        if (start + count / rate > end) src.stop(end)
      }
      if (!sources.size && written >= frames) finish()
    }
    function stop(time = ctx.currentTime) {
      end = Math.min(end, time)
      frames = Math.min(frames, Math.ceil((end - when) * rate - 1e-7))
      for (const src of sources) src.stop(end)
      if (time <= ctx.currentTime) {
        for (const src of sources) {
          src.onended = null
          src.disconnect()
        }
        sources.clear()
        finish()
      }
    }
    const reader = { fill, stop }
    live.add(reader)
    if (pattern) fill(Infinity)
    return reader
  }

  /** One key with a stream of grains of its own, which starts at the hopper. */
  type Key = Voice & {
    note: number
    off: number
    feed(p: Patch, to: number): void
    lift(time: number): void
  }
  function strike(f: Frame & { age?: number }, note: number, velocity: number, duration: number): Key {
    const at = f.time
    const age = f.age ?? 0
    const off = at + Math.max(attack - age, duration)
    let end = off + release
    const amp = ctx.createGain()
    const trim = ctx.createGain()
    const level = velocity / 508
    // After a clock change the key can already be at its sustain level.
    amp.gain.setValueAtTime(level * Math.min(1, age / attack), at)
    if (age < attack) amp.gain.linearRampToValueAtTime(level, at + attack - age)
    amp.gain.setValueAtTime(level, off)
    amp.gain.linearRampToValueAtTime(0, end)
    amp.connect(trim).connect(guard.input())
    // The host ends a device after the sources it saw at the start of a key. The
    // later grains are news to it, so this silent one lasts as long as the key.
    const hold = ctx.createBufferSource()
    hold.buffer = ctx.createBuffer(1, 128, ctx.sampleRate)
    hold.loop = true
    hold.connect(amp)
    hold.start(at)
    hold.stop(end)
    hold.onended = () => hold.disconnect()
    const grains = new Set<Reader>()
    let elapsed = 0
    let count = 0
    // Where a key that gave way falls silent, and when it did.
    let until = end
    let gave = 0
    function silence() {
      for (const reader of grains) reader.stop()
      grains.clear()
    }
    return {
      at,
      note,
      off,
      get end() {
        return end
      },
      feed(base, to) {
        // Nobody hears the rest of a key that gave way.
        if (ctx.currentTime >= until) return silence()
        if (loading) return
        // The dial is the level of the device. The key adds its own velocity,
        // and drives the scan with it.
        while (at + elapsed < Math.min(to, until) - 1e-9) {
          const next = at + elapsed
          const p = patchAt?.(next) ?? base
          const bend = gestureAt(f.gesture, 'bend', elapsed / Math.max(0.001, duration)) ?? 0
          const own = { ...p, key: p.key! + note - ownKey + bend, velocity }
          const g = grain(own, (age + elapsed) / sixteenth, f.step * 4096 + note * 97 + 31 * count)
          // The first reader is at its peak when the key goes down.
          const early = !count++
          const reader = play(own, f.root, g, next, amp, p.velocity! / 127, early ? g.hop : 0, end)
          if (reader) grains.add(reader)
          if (!early) elapsed += g.hop
        }
        for (const reader of grains) {
          if (live.has(reader)) reader.fill(to)
          else grains.delete(reader)
        }
      },
      lift(time) {
        // Let a release already in progress finish. A key lifted during its
        // 10 ms attack starts releasing from the level reached so far.
        if (time >= off || time >= until) return
        end = time + release
        until = Math.min(until, end)
        amp.gain.cancelScheduledValues(time)
        amp.gain.linearRampToValueAtTime(level * Math.min(1, (age + time - at) / attack), time)
        amp.gain.linearRampToValueAtTime(0, end)
        hold.stop(end)
        for (const reader of grains) reader.stop(end)
      },
      yield(time) {
        // A key that has not begun stays silent.
        gave = time
        until = time > at ? Math.min(end, time + 0.005) : at
        trim.gain.setValueAtTime(time > at ? 1 : 0, time)
        if (time > at) trim.gain.linearRampToValueAtTime(0, until)
      },
      resume() {
        trim.gain.cancelScheduledValues(gave)
        until = end
      },
      close() {
        silence()
        hold.onended = null
        hold.stop()
        hold.disconnect()
        trim.disconnect()
      },
    }
  }

  return {
    input,
    stream(song, patch, read) {
      show(patch)
      owner = song
      patchAt = read
    },
    heldKeys() {
      const now = ctx.currentTime
      return new Set(
        notes
          .playing(now)
          .filter(key => key.at <= now && key.off > now)
          .map(key => key.note),
      )
    },
    releaseKeys(time) {
      show()
      patchAt = undefined
      for (const voice of notes.voices) voice.lift(time)
      return () => {
        if (current) feed(current)
      }
    },
    get ready() {
      return loading
    },
    update,
    trigger(p, f, note, velocity, duration = f.seconds) {
      if (closed) return
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      if (!current) update(p, f.root, 15 / f.seconds)
      const voice = strike(f, note, velocity, duration)
      notes.room(voice.at)
      // Always book the opening pair. Cover one tick here and leave
      // the next tick's work until the rest of the chord has started.
      const first = Math.max(0.025, playbackBatch(ctx) + 0.016)
      notes.add(voice).feed(p, Math.max(voice.at + 0.001, ctx.currentTime + first))
    },
    recall: notes.recall,
    pulse(p, f) {
      // A live recall can also arrive while a take is loading.
      if (loading) {
        const version = revision
        void loading.then(() => {
          if (!closed && revision === version) this.pulse(p, f)
        })
        return
      }
      if (closed || !Number.isFinite(f.seconds) || f.seconds <= 0) return
      if (previous + 1 !== f.step) carry = 0
      previous = f.step
      // Keep sub-step spacing between grains. The host supplies swung onsets.
      for (let i = 0; carry < f.seconds && i < 64; i++) {
        const g = grain(p, f.step + carry / f.seconds, f.step * 4096 + i * 31)
        play(p, f.root, g, Math.max(0, f.time + carry), limiter)
        carry += g.hop
      }
      carry = Math.max(0, carry - f.seconds)
    },
    close() {
      if (closed) return
      closed = true
      show()
      notes.close()
      guard.close()
      for (const reader of live) reader.stop()
      input.disconnect()
      for (const tap of taps) tap.disconnect()
      limiter.disconnect()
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
  midi: true,
  sustains: true,
  help: 'Drag the hopper to place the grains. Every key starts there. Hold parks the scan. Grab freezes recent Falls audio during playback. Keep stores that take in this browser. Snow plays while the hopper fills.',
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
    { ...dial('size', 'Grain length', 1, 4, '×'), step: 0.25 },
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
