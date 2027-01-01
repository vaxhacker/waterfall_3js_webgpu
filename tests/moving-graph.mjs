import { resolveObjectURL } from 'node:buffer'
import { runInNewContext } from 'node:vm'

// Just enough Web Audio to run an insert and its real worklets in Node,
// one block of 128 frames at a time. Glides land at once: these checks listen
// to settled sound, or to what a swap of paths does to it.
const size = 128

export function studio(rate, biquad) {
  const processors = new Map(), created = [], markers = new Set()
  let block = 0
  const param = value => ({
    value, later: [],
    setTargetAtTime(v, at) { this.later.push([at, v]) },
    setValueAtTime(v, at) { this.later.push([at, v]) },
    linearRampToValueAtTime(v, at) { this.later.push([at, v]) },
    cancelScheduledValues(at) { this.later = this.later.filter(([t]) => t < at) },
    now() {
      while (this.later[0]?.[0] <= ctx.currentTime) this.value = this.later.shift()[1]
      return this.value
    },
  })
  // Up and down-mix as the "speakers" rule does for one and two channels.
  function fit(sound, count) {
    if (sound.length === count) return sound
    if (count === 1) return [sound[0].map((v, i) => (v + sound[1][i]) / 2)]
    return [sound[0], sound[0]]
  }
  class Node {
    edges = []
    channelCount = 2
    channelCountMode = 'max'
    context = undefined
    constructor(render) { this.render = render; this.context = ctx }
    connect(to, output = 0, input = 0) { to.edges.push([this, output, input]); return to }
    disconnect(to) {
      let found = false
      for (const node of to ? [to] : all) {
        const kept = node.edges.filter(([from]) => from !== this)
        found ||= kept.length < node.edges.length
        node.edges = kept
      }
      if (to && !found) throw Error('Not connected')
    }
    /** Everything that arrives at one input, mixed. */
    arrive(input = 0) {
      const parts = this.edges.filter(edge => edge[2] === input).map(([from, output]) => from.pull()[output])
      if (!parts.length) return
      const count = this.channelCountMode === 'explicit' ? this.channelCount : Math.max(...parts.map(p => p.length))
      const sum = Array.from({ length: count }, () => new Float64Array(size))
      for (const part of parts) for (const [c, x] of fit(part, count).entries()) for (let i = 0; i < size; i++) sum[c][i] += x[i]
      return sum
    }
    pull() {
      if (this.block !== block) {
        this.block = block
        this.last = this.render(this)
      }
      return this.last
    }
  }
  const silence = (count = 1) => Array.from({ length: count }, () => new Float64Array(size))
  const all = []
  const node = render => {
    const made = new Node(render)
    all.push(made)
    return made
  }
  const recursion = terms => {
    const state = [0, 1].map(() => new Float64Array(4))
    return self => [(self.arrive() ?? silence(self.channelCount)).map((x, c) => {
      const [b0, b1, b2, a1, a2] = terms(self), s = state[c]
      return x.map(v => {
        const y = b0 * v + b1 * s[0] + b2 * s[1] - a1 * s[2] - a2 * s[3]
        s[1] = s[0]; s[0] = v; s[3] = s[2]; s[2] = y
        return y
      })
    })]
  }
  /** A line of past input, read at any whole distance. */
  const history = length => {
    const line = [0, 1].map(() => new Float64Array(length))
    let at = 0
    return { line, length, get at() { return at }, move() { at = (at + size) % length } }
  }
  const ctx = {
    sampleRate: rate, currentTime: 0, state: 'running', startRendering() {},
    destination: undefined,
    createGain() {
      const made = node(self => {
        const g = self.gain.now()
        return [(self.arrive() ?? silence()).map(x => x.map(v => v * g))]
      })
      made.gain = param(1)
      return made
    },
    createDelay() {
      const past = history(2 ** 16)
      const made = node(self => {
        const x = self.arrive() ?? silence(2), frames = Math.round(self.delayTime.now() * rate)
        const out = x.map((data, c) => {
          data.forEach((v, i) => { past.line[c][(past.at + i) % past.length] = v })
          return data.map((_, i) => past.line[c][(past.at + i - frames + past.length) % past.length])
        })
        past.move()
        return [out]
      })
      made.delayTime = param(0)
      return made
    },
    createConvolver() {
      const past = history(2 ** 16)
      return node(self => {
        const taps = self.buffer.data, x = self.arrive() ?? silence(self.channelCount)
        const out = x.map((data, c) => {
          data.forEach((v, i) => { past.line[c][(past.at + i) % past.length] = v })
          return data.map((_, i) => {
            let sum = 0
            for (let k = 0; k < taps.length; k++) sum += taps[k] * past.line[c][(past.at + i - k + past.length) % past.length]
            return sum
          })
        })
        past.move()
        return [out]
      })
    },
    createBuffer: (_, length) => {
      const data = new Float32Array(length)
      return { data, getChannelData: () => data }
    },
    createChannelSplitter: () => node(self => {
      const x = self.arrive() ?? silence(2)
      return [[x[0]], [x[1] ?? new Float64Array(size)]]
    }),
    createChannelMerger: () => node(self => [[0, 1].map(i => {
      const x = self.arrive(i)
      return x ? fit(x, 1)[0] : new Float64Array(size)
    })]),
    createIIRFilter: ([b0, b1 = 0, b2 = 0], [a0, a1 = 0, a2 = 0]) => {
      const terms = [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
      return node(recursion(() => terms))
    },
    createBiquadFilter() {
      const made = node(recursion(self => biquad(self.type, self.frequency.now(), self.gain.now(), self.Q.now())))
      Object.assign(made, { frequency: param(350), gain: param(0), Q: param(1) })
      return made
    },
    createAnalyser: () => Object.assign(node(() => [silence()]), { getFloatTimeDomainData() {} }),
    createConstantSource() {
      const marker = Object.assign(node(() => [silence()]), {
        offset: param(1), start() {}, stop(at = 0) { marker.at = at; markers.add(marker) },
      })
      return marker
    },
    audioWorklet: {
      async addModule(url) {
        const source = await resolveObjectURL(url).text()
        runInNewContext(source, {
          sampleRate: rate, console,
          get currentTime() { return ctx.currentTime },
          get currentFrame() { return Math.round(rate * ctx.currentTime) },
          AudioWorkletProcessor: class { port = ports.shift() },
          registerProcessor: (name, Processor) => processors.set(name, Processor),
        })
      },
    },
  }
  const ports = []
  // Rendering a file runs ahead of the page. A processor that is made between two
  // stops starts at the next one, which is the next call of play().
  let rendering = false
  const asleep = new Set()
  class AudioWorkletNode extends Node {
    constructor(_, name, { processorOptions, outputChannelCount = [2], channelCount = 2, numberOfInputs = 1 }) {
      const Processor = processors.get(name)
      // Tape and Glue sample their k-rate parameters once per block.
      const parameters = new Map(), values = {}
      for (const { name, defaultValue } of Processor.parameterDescriptors ?? []) {
        parameters.set(name, param(defaultValue))
        values[name] = new Float32Array(1)
      }
      super(self => {
        const inputs = Array.from({ length: numberOfInputs }, (_, i) => self.arrive(i)?.map(v => Float32Array.from(v)) ?? [])
        const out = outputChannelCount.map(count => Array.from({ length: count }, () => new Float32Array(size)))
        if (self.closed || asleep.has(self)) return out
        for (const [key, control] of parameters) values[key][0] = control.now()
        if (self.processor.process(inputs, out, values) === false) self.closed = true
        return out
      })
      Object.assign(this, { channelCount, channelCountMode: 'explicit', name, parameters, sent: [] })
      const inside = { postMessage: data => this.port.onmessage?.({ data, target: this.port }) }
      this.port = {
        postMessage: data => {
          this.sent.push(data)
          inside.onmessage?.({ data: structuredClone(data) })
        },
        close() {},
      }
      ports.push(inside)
      this.processor = new Processor({ processorOptions: structuredClone(processorOptions) })
      all.push(this)
      created.push(this)
      if (rendering && ctx.startRendering) asleep.add(this)
    }
  }
  globalThis.AudioWorkletNode = AudioWorkletNode

  /** Play two channels through and hear them on the other side. The page may hear of
   * the end of a source some blocks late, while the render has gone on. */
  function play(input, output, [left, right]) {
    const out = [new Float32Array(left.length), new Float32Array(left.length)]
    let frame = 0
    asleep.clear()
    rendering = true
    const source = node(() => [[left, right].map(x => Float64Array.from({ length: size }, (_, i) => x[frame + i] ?? 0))])
    source.connect(input)
    for (; frame < left.length; frame += size) {
      block++
      for (const marker of markers) if (marker.at + (ctx.late ?? 0) * size / rate <= ctx.currentTime) {
        markers.delete(marker)
        marker.onended?.()
      }
      for (const [c, x] of fit(output.pull()[0], 2).entries()) out[c].set(x.subarray(0, Math.min(size, left.length - frame)), frame)
      ctx.currentTime += size / rate
    }
    source.disconnect(input)
    rendering = false
    return out
  }
  ctx.destination = node(() => [silence()])
  return { ctx, created, play }
}
