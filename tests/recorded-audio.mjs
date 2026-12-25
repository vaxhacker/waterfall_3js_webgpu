/**
 * A stand-in for the browser's audio. It plays nothing and writes down
 * everything: each node, wire and move of a parameter, in order, with the time
 * it was asked for. Two versions of the sound code that write the same lines
 * make the same sound. build/compare-sound.mjs compares two checkouts with it.
 *
 * It keeps its own clock, timers and random numbers, so a run is the same every
 * time. A parameter reads as if each of its moves were already over.
 */

const quantum = 128

/** A random number that starts the same for every run. */
function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** A short name for the contents of a curve or a wave. */
function digest(samples) {
  let hash = 2166136261
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)
  // Long recordings are read in steps. Every curve is read in full.
  const step = bytes.length > 65536 ? 97 : 1
  for (let i = 0; i < bytes.length; i += step) hash = Math.imul(hash ^ bytes[i], 16777619)
  return `${samples.length}~${(hash >>> 0).toString(36)}`
}

const params = {
  Gain: ['gain'],
  BiquadFilter: ['frequency', 'detune', 'Q', 'gain'],
  Oscillator: ['frequency', 'detune'],
  ConstantSource: ['offset'],
  BufferSource: ['playbackRate', 'detune'],
  Delay: ['delayTime'],
  StereoPanner: ['pan'],
  DynamicsCompressor: ['threshold', 'knee', 'ratio', 'attack', 'release'],
}
const starts = { gain: 1, frequency: 350, Q: 1, offset: 1, playbackRate: 1 }
const sources = new Set(['Oscillator', 'ConstantSource', 'BufferSource'])
const plain = {
  WaveShaper: { curve: null },
  Analyser: { fftSize: 2048, smoothingTimeConstant: 0.8 },
}

/** One audio context and the page around it. `fail(line)` may throw, to try
 * what happens when the browser refuses something. `firefox` leaves out the one
 * method that the sound code recognizes it by. */
export function recordAudio({
  sampleRate = 48000,
  seed = 7,
  offline = false,
  worklets = true,
  firefox = false,
  fail,
} = {}) {
  const lines = []
  const names = new WeakMap()
  const timers = new Map()
  const ends = []
  const random = seededRandom(seed)
  let count = 0
  let clock = 0
  let stamped = -1
  let draws = 0
  let timer = 0

  const show = (value) => {
    if (typeof value === 'function') return 'function'
    if (ArrayBuffer.isView(value)) return digest(value)
    if (!value || typeof value !== 'object') return Object.is(value, -0) ? '-0' : String(value)
    const name = names.get(value)
    if (name) return name
    if (Array.isArray(value)) return `[${value.map(show)}]`
    return `{${Object.entries(value).map(([key, inner]) => `${key}:${show(inner)}`)}}`
  }
  function note(line) {
    if (stamped !== ctx.currentTime) {
      stamped = ctx.currentTime
      lines.push(`at ${stamped}`)
    }
    lines.push(line)
  }
  function write(line) {
    note(line)
    fail?.(line)
  }
  const call = (owner, method, args) =>
    write(`${show(owner)}.${method}(${args.map(show).join(', ')})`)
  function named(value, name) {
    names.set(value, name)
    return value
  }

  function param(node, name) {
    let value = starts[name] ?? 0
    let rate = 'a-rate'
    const self = named({}, `${show(node)}.${name}`)
    const move =
      (method) =>
      (to, ...rest) => {
        call(self, method, [to, ...rest])
        value = ArrayBuffer.isView(to) ? to.at(-1) : to
        return self
      }
    for (const method of [
      'setValueAtTime',
      'setTargetAtTime',
      'linearRampToValueAtTime',
      'exponentialRampToValueAtTime',
      'setValueCurveAtTime',
    ])
      self[method] = move(method)
    for (const method of ['cancelScheduledValues', 'cancelAndHoldAtTime'])
      self[method] = (at) => {
        call(self, method, [at])
        return self
      }
    Object.defineProperties(self, {
      value: {
        get: () => value,
        set(to) {
          value = to
          write(`${show(self)} = ${show(to)}`)
        },
      },
      automationRate: {
        get: () => rate,
        set(to) {
          rate = to
          write(`${show(self)} rate ${to}`)
        },
      },
    })
    return self
  }

  /** A property that is only remembered and written down. */
  function property(node, name, value) {
    Object.defineProperty(node, name, {
      get: () => value,
      set(to) {
        value = to
        write(`${show(node)}.${name} = ${show(to)}`)
      },
    })
  }

  function node(kind, args = []) {
    const self = named({ context: ctx }, `${kind}${++count}`)
    write(`new ${show(self)}(${args.map(show).join(', ')})`)
    const wires = new Set()
    self.connect = (to, ...ports) => {
      call(self, 'connect', [to, ...ports])
      wires.add(to)
      return to
    }
    self.disconnect = (to, ...ports) => {
      call(self, 'disconnect', to ? [to, ...ports] : [])
      if (!to) wires.clear()
      else if (!wires.has(to)) throw Error(`${show(self)} is not connected to ${show(to)}`)
      else if (!ports.length) wires.delete(to)
    }
    for (const name of params[kind] ?? []) self[name] = param(self, name)
    for (const [name, value] of Object.entries(plain[kind] ?? {})) property(self, name, value)
    for (const name of [
      'channelCount',
      'channelCountMode',
      'channelInterpretation',
      'type',
      'buffer',
      'loop',
      'loopStart',
      'loopEnd',
    ])
      property(self, name, undefined)
    if (sources.has(kind)) source(self)
    return self
  }

  function source(self) {
    const listeners = []
    const item = { self, at: Infinity, order: 0, over: false, listeners }
    const until = (at) => {
      if (item.over) return
      item.at = at
      item.order = ++count
      if (!ends.includes(item)) ends.push(item)
    }
    self.start = (when = 0, offset, seconds) => {
      call(self, 'start', [when, offset, seconds])
      if (self.buffer && !self.loop) {
        const rate = self.playbackRate.value || 1
        until(
          Math.max(when, ctx.currentTime) +
            (seconds ?? (self.buffer.duration - (offset ?? 0)) / rate),
        )
      }
    }
    self.stop = (when = 0) => {
      call(self, 'stop', [when])
      until(Math.min(item.at, Math.max(when, ctx.currentTime)))
    }
    self.setPeriodicWave = (wave) => call(self, 'setPeriodicWave', [wave])
    self.addEventListener = (_, listener) => listeners.push(listener)
    self.onended = null
  }

  function audioBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return named(
      {
        numberOfChannels: channels,
        length,
        sampleRate: rate,
        duration: length / rate,
        getChannelData: (channel) => data[channel],
        copyToChannel: (from, channel, at = 0) => data[channel].set(from, at),
        copyFromChannel: (to, channel, at = 0) =>
          to.set(data[channel].subarray(at, at + to.length)),
      },
      `Buffer${++count}`,
    )
  }

  const ctx = named(offline ? { startRendering() {} } : {}, 'context')
  Object.assign(ctx, {
    sampleRate,
    currentTime: 0,
    state: 'running',
    baseLatency: 0.01,
    outputLatency: 0.02,
    addEventListener() {},
    createBuffer(channels, length, rate) {
      const buffer = audioBuffer(channels, length, rate)
      write(`new ${show(buffer)}(${channels}, ${length}, ${rate})`)
      return buffer
    },
    createPeriodicWave(real, imaginary) {
      const wave = named({}, `Wave${++count}`)
      write(`new ${show(wave)}(${show(real)}, ${show(imaginary)})`)
      return wave
    },
    async decodeAudioData(data) {
      const seconds = 3 + (data.byteLength % 7)
      const buffer = audioBuffer(2, seconds * sampleRate, sampleRate)
      for (let c = 0; c < 2; c++)
        buffer.getChannelData(c).forEach((_, i, all) => {
          all[i] = Math.sin(i * (0.01 + c * 0.003)) * 0.3
        })
      return buffer
    },
  })
  for (const kind of [
    'Gain',
    'BiquadFilter',
    'Oscillator',
    'ConstantSource',
    'BufferSource',
    'Delay',
    'StereoPanner',
    'DynamicsCompressor',
    'WaveShaper',
    'Convolver',
    'ChannelSplitter',
    'ChannelMerger',
    'Analyser',
  ]) {
    ctx[`create${kind}`] = (...args) => {
      const made = node(kind, args)
      if (kind === 'Analyser') {
        Object.defineProperty(made, 'frequencyBinCount', { get: () => made.fftSize / 2 })
        for (const read of ['getFloatTimeDomainData', 'getFloatFrequencyData'])
          made[read] = (into) => into.fill(0.01)
      }
      return made
    }
  }
  ctx.destination = node('Destination')
  if (worklets)
    ctx.audioWorklet = {
      async addModule() {
        write('add a module')
      },
    }

  function WorkletNode(_, name, options) {
    const self = node(`Worklet:${name}`, [options])
    const known = new Map()
    self.parameters = {
      get(key) {
        if (!known.has(key)) known.set(key, param(self, key))
        return known.get(key)
      },
    }
    self.port = {
      postMessage: (message) => call(self, 'post', [message]),
      close: () => call(self, 'closePort', []),
    }
    return self
  }
  class FakeWorker {
    postMessage(wave) {
      write(`ask a worker for ${show(wave)}`)
      queueMicrotask(() =>
        this.onmessage?.({ data: { wave, zones: [{ data: new Float32Array(8) }] } }),
      )
    }
    terminate() {}
  }

  const page = {
    AudioWorkletNode: WorkletNode,
    Worker: FakeWorker,
    AudioParam: firefox
      ? class {}
      : class {
          cancelAndHoldAtTime() {}
        },
    OfflineAudioContext: class {
      decodeAudioData = ctx.decodeAudioData
    },
    document: { getElementById: () => null },
    async fetch(url) {
      write(`fetch ${url}`)
      return { ok: true, arrayBuffer: async () => new TextEncoder().encode(url).buffer }
    },
    window: {
      setInterval(action, wait) {
        timers.set(++timer, { action, wait, next: clock + wait / 1000 })
        write(`every ${wait} ms`)
        return timer
      },
      setTimeout: (action, wait) => setTimeout(action, wait),
    },
    clearInterval: (id) => {
      if (timers.delete(id)) write('stop the timer')
    },
  }

  /** Move the clock on. Timers fire and sources end on the way, in order. */
  function advance(to) {
    while (clock < to) {
      const due = Math.min(
        to,
        ...[...timers.values()].map(({ next }) => next),
        ...ends.map(({ at }) => at),
      )
      clock = Math.max(clock, due)
      ctx.currentTime = Math.floor((clock * sampleRate) / quantum) * (quantum / sampleRate)
      const over = ends
        .filter(({ at }) => at <= clock)
        .sort((a, b) => a.at - b.at || a.order - b.order)
      for (const item of over) {
        ends.splice(ends.indexOf(item), 1)
        item.over = true
        item.self.onended?.()
        for (const listener of item.listeners.splice(0)) listener()
      }
      for (const entry of timers.values())
        if (entry.next <= clock) {
          entry.next += entry.wait / 1000
          entry.action()
        }
    }
  }

  /** Run something with this page in place of the real one. */
  async function visit(action) {
    const before = new Map()
    for (const [name, value] of Object.entries(page)) {
      before.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
    }
    const { random: chance } = Math
    const { now } = performance
    Math.random = () => {
      draws++
      return random()
    }
    performance.now = () => clock * 1000
    try {
      return await action()
    } finally {
      Math.random = chance
      performance.now = now
      for (const [name, value] of before) {
        if (value) Object.defineProperty(globalThis, name, value)
        else delete globalThis[name]
      }
    }
  }

  return {
    ctx,
    lines,
    advance,
    visit,
    note: (text) => note(`# ${text}`),
    show,
    get draws() {
      return draws
    },
    /** Let promises finish: modules, recordings and rooms. */
    settle: async () => {
      for (let i = 0; i < 3; i++) await new Promise((done) => setImmediate(done))
    },
  }
}
