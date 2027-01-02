import {
  held,
  preparedSample,
  sampleDial,
  sampleNames,
  tunedCount,
  samplePitch,
} from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const cardLabel = (index: number) => sampleNames[index]!
const wrap = (x: number, n: number) => x - n * Math.floor(x / n)

// Independent streams keep the palette stable while editing either pad.
function draw(seed: number, index: number, lane: number) {
  let x = Math.imul(seed, 0x9e3779b1) ^ Math.imul(index + 1, 0x85ebca6b) ^ Math.imul(lane + 1, 0x27d4eb2f)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

/** The selected card always gets the first chair. Draw the rest without replacement. */
export function palette(p: Patch, turn: number) {
  const deck = [p.sourceCard!]
  // The rest of the deck comes from the same family: the eight synthesized
  // voices or the recorded notes. Drums stay out of it.
  const recorded = p.sourceCard! >= held(0)
  const pool = sampleNames
    .map((_, i) => i)
    .slice(recorded ? held(0) : 0, recorded ? tunedCount : held(0))
    .filter(i => i !== p.sourceCard)
  while (pool.length && deck.length < p.cards!) {
    const at = Math.floor(draw(p.seed!, turn, deck.length) * pool.length)
    deck.push(pool.splice(at, 1)[0]!)
  }
  return deck
}

// A logarithmic dial keeps the short intervals easy to set.
export const lifetime = (value: number) => Math.round(5 * (7199 / 5) ** (value / 1000))
export function clockLabel(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

export function durationLimits(p: Patch) {
  return { min: Math.min(p.minDur!, p.maxDur!), max: p.maxDur! }
}

/** In ceiling mode all voices draw below one shared ceiling for the set.
 * In range mode the low limit applies directly to every new voice. */
export function duration(p: Patch, turn: number, serial: number) {
  const { min, max } = durationLimits(p)
  const ceiling = min + (max - min) * draw(p.seed!, turn, 32)
  const u = draw(p.seed! + turn * 997, serial, 33)
  return p.shared ? 0.05 + (ceiling - 0.05) * u : min + (max - min) * u
}

/** Browsers fit their head responses to any sample rate. Ask for them at every one, or
 * playback at 32 or 88.2 kHz has another stereo image than the file, which is made at 48. */
export const spatialMode = (request: number) => (request ? 'HRTF' : 'Stereo pan')

const dials: Dial[] = [
  sampleDial('sourceCard', 'Lead sample', held(0)),
  { key: 'cards', label: 'Palette', min: 1, max: 8, step: 1, value: 5, unit: ' cards' },
  { key: 'voices', label: 'Voices', min: 1, max: 24, step: 1, value: 6 },
  { key: 'seed', label: 'Draw seed', min: 1, max: 9999, step: 1, value: 137 },
  {
    key: 'life',
    label: 'Redraw after',
    min: 0,
    max: 1000,
    step: 1,
    value: 190,
    display: v => clockLabel(lifetime(v)),
  },
  { key: 'width', label: 'Pan spread', min: 0, max: 100, step: 1, value: 82, unit: '%' },
  { key: 'color', label: 'Filter', min: 0, max: 100, step: 1, value: 75, unit: '%' },
  { key: 'room', label: 'Room', min: 0, max: 100, step: 1, value: 37, unit: '%' },
  { key: 'echo', label: 'Echo', min: 0, max: 100, step: 1, value: 26, unit: '%' },
  { key: 'density', label: 'Grains per second', min: 1, max: 5, step: 0.05, value: 3.5, hidden: true },
  { key: 'pitch', label: 'Pitch ratio', min: 0.1, max: 3, step: 0.01, value: 1, hidden: true, unit: '×' },
  { key: 'travel', label: 'Travel', min: -2, max: 2, step: 0.01, value: 0.42, hidden: true, unit: '×' },
  { key: 'size', label: 'Grain length', min: 0.1, max: 2, step: 0.01, value: 0.64, hidden: true, unit: ' s' },
  { key: 'minDur', label: 'Min duration', min: 0.5, max: 10, step: 0.1, value: 1.4, hidden: true },
  { key: 'maxDur', label: 'Max duration', min: 1, max: 20, step: 0.1, value: 4.2, hidden: true },
  { key: 'shared', label: 'Shared ceiling', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'binaural', label: 'Headphones', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'run', label: 'Admit voices', min: 0, max: 1, step: 1, value: 1, hidden: true },
]

export const device: Module = {
  id: 'cinderpool',
  title: 'Cinder Pool Social Club',
  kind: 'instrument',
  accent: '#ffbd71',
  patterns: true,
  tone: ['sourceCard', 'density', 'pitch', 'travel', 'size', 'width', 'color', 'room', 'echo'],
  routable: ['minDur', 'maxDur'],
  help: 'Lead sample stays in the draw. Drag the two tables to shape the grains. Stop lets existing voices finish. Play deals a new set on the host clock.',
  dials,
  presets: [
    { name: 'Amber felt', patch: { sourceCard: held(0) } },
    {
      name: 'Backspin',
      patch: {
        sourceCard: held(5),
        seed: 319,
        cards: 4,
        voices: 8,
        density: 4.2,
        pitch: 0.75,
        travel: -1.2,
        size: 0.37,
        width: 96,
        minDur: 0.7,
        maxDur: 2.6,
        life: 74,
        room: 22,
        echo: 39,
      },
    },
    {
      name: 'Velvet rail',
      patch: {
        sourceCard: held(2),
        seed: 840,
        cards: 3,
        voices: 5,
        density: 2.15,
        pitch: 0.5,
        travel: 0,
        size: 1.55,
        width: 65,
        minDur: 5,
        maxDur: 12,
        life: 412,
        color: 42,
        room: 74,
        echo: 10,
      },
    },
    {
      name: 'Bank shots',
      patch: {
        sourceCard: held(7),
        seed: 67,
        cards: 8,
        voices: 10,
        density: 4.9,
        pitch: 1.5,
        travel: 1.64,
        size: 0.12,
        width: 100,
        minDur: 2,
        maxDur: 5,
        shared: 1,
        life: 0,
        color: 93,
        room: 14,
        echo: 60,
      },
    },
  ],
  create: createPool,
}

type Reading = { cards: number[]; voices: number; remaining: number }
// Request a snapshot only from this exact patch. No audio or session data
// lives on the event target, and unrelated instances cannot drive the display.
const meters = new EventTarget()
class MeterRequest extends Event {
  readonly patch: Patch
  value: Reading | undefined
  constructor(p: Patch) {
    super('read')
    this.patch = p
  }
}
export function readPool(p: Patch) {
  const request = new MeterRequest(p)
  meters.dispatchEvent(request)
  return request.value
}

// Cards are recorded at different notes. Keep the recorded note with each window.
const pitches = new WeakMap<AudioBuffer, number>()

/** Mirror each selected window once. A long grain can cross either edge
 * without a discontinuity, including on very short percussion cards. */
function windowFor(ctx: BaseAudioContext, index: number, fraction: number) {
  const { signal, rate, root } = preparedSample(index)
  const n = Math.min(signal.length, Math.round(rate * 6))
  const first = Math.floor((signal.length - n + 1) * fraction)
  const buffer = ctx.createBuffer(1, n * 2, rate)
  pitches.set(buffer, root)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < n; i++) {
    data[i] = signal[first + i]!
    data[2 * n - i - 1] = data[i]!
  }
  return buffer
}

function position(ctx: BaseAudioContext, binaural: number, pan: number) {
  if (binaural) {
    const node = ctx.createPanner()
    node.panningModel = 'HRTF'
    const angle = pan * Math.PI * 0.48
    node.positionX.value = Math.sin(angle)
    node.positionZ.value = -Math.cos(angle)
    return node
  }
  const node = ctx.createStereoPanner()
  node.pan.value = pan
  return node
}

type Voice = {
  start: number
  end: number
  next: number
  offset: number
  buffer: AudioBuffer
  filter: BiquadFilterNode
  pan: PannerNode | StereoPannerNode
  pending: number
  done: boolean
  amount: number
  tilt: number
  side: number
  color: number
  width: number
}

export function createPool(ctx: BaseAudioContext, output: AudioNode): Processor {
  const bus = ctx.createGain()
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.78 * Math.tanh((i - 512) / 400))
  bus.connect(limit)
  limit.connect(output)
  // Finite early reflections and two beat-relative taps. No feedback path.
  const taps = [0.017, 0.029, 0.043, 0.063, 0.091, 0.131, 0, 0].map((seconds, i) => {
    const delay = ctx.createDelay(2)
    delay.delayTime.value = seconds
    const gain = ctx.createGain()
    gain.gain.value = 0
    const pan = ctx.createStereoPanner()
    pan.pan.value = (i % 2 ? 1 : -1) * (0.46 + 0.08 * (i % 4))
    bus.connect(delay).connect(gain).connect(pan).connect(limit)
    return { delay, gain, pan }
  })
  const sources = new Map<AudioBufferSourceNode, () => void>()
  const voices = new Set<Voice>()
  const slots = new Map<number, Voice>()
  let turn = 0,
    serial = 0,
    since = 0,
    through = -1
  let patch: Patch | undefined,
    closed = false
  let seed = -1,
    lead = -1,
    count = -1
  let deck: number[] = []
  const windows = new Map<number, AudioBuffer>()
  let lastRoom = -1,
    lastEcho = -1,
    lastTempo = -1

  function meter(e: Event) {
    if (!(e instanceof MeterRequest) || e.patch !== patch || !deck.length) return
    const now = ctx.currentTime
    let sounding = 0
    for (const v of voices) if (v.start <= now && v.end > now) sounding++
    e.value = {
      cards: deck.slice(),
      voices: sounding,
      remaining: Math.ceil(Math.max(0, lifetime(e.patch.life!) - (now - since))),
    }
  }
  meters.addEventListener('read', meter)

  function deal(p: Patch, time: number) {
    const reset = seed !== p.seed || lead !== p.sourceCard || count !== p.cards
    const life = lifetime(p.life!)
    if (!reset && time < since + life) return
    const passed = reset ? 0 : Math.floor((time - since) / life)
    since = reset ? time : since + passed * life
    turn = reset ? 0 : turn + passed
    serial = 0
    seed = p.seed!
    lead = p.sourceCard!
    count = p.cards!
    deck = palette(p, turn)
    // Reuse short cards across draws. Recut long recordings at the new position.
    for (const [index] of windows) {
      const sample = preparedSample(index)
      if (!deck.includes(index) || sample.signal.length > sample.rate * 6) windows.delete(index)
    }
    // Only future grains move to the new palette. Sources already in flight
    // retain their original buffer and release. A stopped pool simply drains.
    if (p.run) {
      for (const [seat, voice] of slots) {
        voice.buffer = cardBuffer(seat)
        const offset = seat === 0 ? Number(p.travel! < 0) : draw(seed, turn, 200 + seat)
        voice.offset = (offset * voice.buffer.duration) / 2
      }
    }
  }

  function release(v: Voice) {
    v.filter.disconnect()
    v.pan.disconnect()
    voices.delete(v)
  }

  function cardBuffer(order: number) {
    const index = deck[order % deck.length]!
    let buffer = windows.get(index)
    if (!buffer) {
      buffer = windowFor(ctx, index, draw(seed, turn, 50 + index))
      windows.set(index, buffer)
    }
    return buffer
  }

  function admit(p: Patch, seat: number, time: number) {
    const buffer = cardBuffer(serial)
    const rand = (lane: number) => draw(seed + 997 * turn, serial, lane)
    const tilt = 0.6 + rand(0) * 0.6
    const side = 2 * rand(1) - 1
    const span = duration(p, turn, serial)
    // Keep the first attack at the downbeat and spread the other starts.
    const onset = time + (serial ? rand(4) * Math.min(0.2, span * 0.25) : 0)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -4
    filter.frequency.value = Math.min(ctx.sampleRate * 0.44, 320 * 2 ** (p.color! / 18) * tilt)
    const pan = position(ctx, p.binaural!, (side * p.width!) / 100)
    filter.connect(pan).connect(bus)
    const v: Voice = {
      buffer,
      filter,
      pan,
      pending: 0,
      done: false,
      start: onset,
      next: onset,
      end: onset + span,
      tilt,
      side,
      color: p.color!,
      width: p.width!,
      offset: ((serial === 0 ? Number(p.travel! < 0) : rand(2)) * buffer.duration) / 2,
      amount: (0.31 * (0.72 + 0.28 * rand(3))) / Math.sqrt(p.voices!),
    }
    serial++
    slots.set(seat, v)
    voices.add(v)
    return v
  }

  function grain(p: Patch, v: Voice, root: number) {
    const at = v.next
    const span = Math.min(v.end - at, p.size!)
    const interval = 1 / p.density!
    v.next += interval
    const half = v.buffer.duration / 2
    const offset = p.travel! < 0 ? 2 * half - v.offset : v.offset
    v.offset = wrap(v.offset + p.travel! * interval, half)
    if (span < 0.002) return
    if (v.color !== p.color) {
      v.color = p.color!
      const freq = Math.min(ctx.sampleRate * 0.44, 320 * 2 ** (v.color / 18) * v.tilt)
      v.filter.frequency.setTargetAtTime(freq, at, 0.012)
    }
    if (v.width !== p.width) {
      v.width = p.width!
      const side = (v.side * v.width) / 100
      if ('pan' in v.pan) v.pan.pan.setTargetAtTime(side, at, 0.012)
      else {
        v.pan.positionX.setTargetAtTime(Math.sin(side * Math.PI * 0.48), at, 0.012)
        v.pan.positionZ.setTargetAtTime(-Math.cos(side * Math.PI * 0.48), at, 0.012)
      }
    }
    const source = ctx.createBufferSource()
    source.buffer = v.buffer
    source.loop = true
    source.playbackRate.value = p.pitch! * samplePitch(pitches.get(v.buffer)!, root)
    const env = ctx.createGain()
    const level = v.amount / Math.sqrt(Math.max(1, p.size! * p.density!))
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + Math.min(0.045, span * 0.25))
    env.gain.linearRampToValueAtTime(level * 0.74, at + span * 0.59)
    env.gain.linearRampToValueAtTime(0, at + span)
    source.connect(env).connect(v.filter)
    v.pending++
    const finish = () => {
      source.onended = null
      source.disconnect()
      env.disconnect()
      sources.delete(source)
      v.pending--
      if (v.pending === 0 && v.done) release(v)
    }
    source.onended = finish
    sources.set(source, finish)
    source.start(at, wrap(offset, 2 * half))
    source.stop(at + span)
  }

  return {
    update(p, _root, tempo, original = p) {
      if (closed) return
      patch = original
      if (p.room === lastRoom && p.echo === lastEcho && tempo === lastTempo) return
      const initial = lastTempo < 0
      lastRoom = p.room!
      lastEcho = p.echo!
      lastTempo = tempo
      const t = ctx.currentTime
      taps.forEach(({ delay, gain }, i) => {
        const echo = i >= 6
        const level = echo ? p.echo! * (i === 6 ? 0.004 : 0.002) : p.room! * 0.0028 * 0.74 ** i
        gain.gain.setTargetAtTime(level, t, 0.012)
        if (echo) {
          const period = Math.min(2, (i === 6 ? 45 : 75) / tempo)
          if (initial) delay.delayTime.value = period
          else delay.delayTime.setTargetAtTime(period, t, 0.03)
        }
      })
    },
    pulse(p, frame) {
      if (closed || !(frame.seconds > 0)) return
      const until = frame.time + frame.seconds
      // Fill the gap after a swung pulse, skipping missed audio after a stall.
      const from = Math.max(
        ctx.currentTime,
        through < 0 || frame.time - through > frame.seconds ? frame.time : through,
      )
      if (until <= from) return
      through = until
      deal(p, from)
      for (let i = 0; i < 24; i++) {
        let v = slots.get(i)
        let time = from
        while (time < until) {
          if (!v) {
            if (!p.run || i >= p.voices!) break
            v = admit(p, i, time)
          }
          if (!p.run && v.start >= time) {
            // Cancel an unplayed staggered entrance without cutting an active voice.
            v.done = true
            if (!v.pending) release(v)
            slots.delete(i)
            break
          }
          v.next = Math.max(time, v.next)
          while (v.next < Math.min(v.end, until)) grain(p, v, frame.root)
          if (v.end > until) break
          time = Math.max(time, v.end)
          v.done = true
          if (!v.pending) release(v)
          slots.delete(i)
          v = undefined
        }
      }
    },
    close() {
      if (closed) return
      closed = true
      meters.removeEventListener('read', meter)
      for (const [source, finish] of sources) {
        source.stop()
        finish()
      }
      for (const v of voices) release(v)
      for (const tap of taps) {
        tap.delay.disconnect()
        tap.gain.disconnect()
        tap.pan.disconnect()
      }
      slots.clear()
      windows.clear()
      bus.disconnect()
      limit.disconnect()
    },
  }
}
