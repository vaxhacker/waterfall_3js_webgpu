// A desk that plays into memory, for tests of the transport.
//
// The song, the transport, the strip gates, the rack and the
// clip deck are the real ones. Only the audio device is replaced: it keeps every
// player and every gain step with its time, and listen() adds them up into the
// samples that a loudspeaker would have got. Time moves only when run() says so.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { MidiQueue } from '../midi/score-queue.mjs'
import { ownElements } from '../midi/shared-process.mjs'

const studio = createRequire(resolve('src/package.json'))
/** Bundle SDK entries with the mixer and the clip EQ replaced by plain wires. */
export async function bundle(contents) {
  const { outputFiles } = await build({
    stdin: { contents: contents + "\nexport { MidiGates as TestGates } from '@waterfallmusic/sdk/gates'", resolveDir: resolve('examples/mixer') },
    plugins: [
      {
        name: 'silent-mixer',
        setup(builder) {
          const stub = (filter, namespace, code) => {
            builder.onResolve({ filter }, ({ path }) => ({ path, namespace }))
            builder.onLoad({ filter: /.*/, namespace }, () => ({
              contents: code,
              resolveDir: resolve('examples/mixer'),
            }))
          }
          stub(
            /^@waterfallsim\/studio\/scene\/sound-morph$/,
            'mixer',
            'export class SoundMixer { constructor(ctx) { return ctx } }',
          )
          stub(
            /^@waterfallsim\/sdk\/audio\/eq$/,
            'eq',
            `
          export const outputEQDefaults = {}
          export { bandID, bands, eqKey, eqPresets } from '@waterfallsim/sdk/audio/eq/bands'
          export const eqPlan = () => ({})
          export const eqDelay = () => 0
          export function createEqualizer(ctx) {
            const wire = ctx.createGain()
            return { input: wire, output: wire, seconds: 0, update() {}, disconnect() { wire.disconnect() } }
          }`,
          )
          builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({
            path: studio.resolve(path),
          }))
        },
      },
    ],
    loader: {
      '.css': 'text',
      '.svg': 'text',
      '.webp': 'dataurl',
      '.bin': 'dataurl',
      '.wgsl': 'text',
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    banner: ownElements,
    footer: { js: '//# sourceURL=transport-test.js' },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

/** Frames per second, as in the desk. */
export const rate = 48000
export class Sound {
  constructor({ numberOfChannels = 2, length, sampleRate = rate }) {
    Object.assign(this, {
      numberOfChannels,
      length,
      sampleRate,
      duration: length / sampleRate,
    })
    this.sides = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) {
    return this.sides[side]
  }
}

/** The stereo law of a Web Audio panner, from its specification. */
function panned([l, r], pan) {
  const x = ((pan <= 0 ? pan + 1 : pan) * Math.PI) / 2
  return pan <= 0 ? [l + r * Math.cos(x), r * Math.sin(x)] : [l * Math.cos(x), r + l * Math.sin(x)]
}

class Param {
  steps = []
  constructor(ctx, value) {
    this.ctx = ctx
    this.first = value
  }
  get value() {
    return this.at(this.ctx.currentTime)
  }
  set value(value) {
    this.setValueAtTime(value, this.ctx.currentTime)
  }
  book(step) {
    this.steps.push(step)
    this.steps.sort((a, b) => a.time - b.time)
  }
  setValueAtTime(value, time) {
    this.book({ value, time })
  }
  setTargetAtTime(value, time) {
    this.book({ value, time })
  }
  linearRampToValueAtTime(value, time) {
    this.book({ value, time, ramp: true })
  }
  cancelScheduledValues(time) {
    this.steps = this.steps.filter(step => step.time < time)
  }
  at(time) {
    let last = { value: this.first, time: 0 }
    for (const step of this.steps) {
      if (step.time > time) {
        if (!step.ramp) break
        return last.value + ((step.value - last.value) * (time - last.time)) / (step.time - last.time)
      }
      last = step
    }
    return last.value
  }
}

export class Device {
  currentTime = 0
  sampleRate = rate
  state = 'running'
  players = []
  inputs = new Map()
  constructor() {
    this.context = this
    this.destination = this.node({ bus: 'destination' })
  }
  node(extra = {}) {
    const ctx = this
    const links = []
    return {
      context: ctx,
      links,
      connect(to) {
        if (!links.some(link => link.to === to && link.until === Infinity))
          links.push({ to, from: ctx.currentTime, until: Infinity })
        return to
      },
      disconnect(to) {
        for (const link of links)
          if (!to || link.to === to) link.until = Math.min(link.until, ctx.currentTime)
      },
      ...extra,
    }
  }
  createGain() {
    return this.node({ gain: new Param(this, 1) })
  }
  createStereoPanner() {
    return this.node({ pan: new Param(this, 0) })
  }
  createWaveShaper() {
    return this.node()
  }
  createBufferSource() {
    const ctx = this
    const source = this.node({
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      begin: Infinity,
      end: Infinity,
      offset: 0,
      start(at = 0, offset = 0) {
        Object.assign(source, { begin: Math.max(at, ctx.currentTime), offset })
      },
      stop(at = ctx.currentTime) {
        if (source.end > ctx.currentTime) source.end = Math.max(at, ctx.currentTime)
      },
    })
    this.players.push(source)
    return source
  }
  input(bus) {
    if (!this.inputs.has(bus)) this.inputs.set(bus, this.node({ bus }))
    return this.inputs.get(bus)
  }
  submix() {}
  updateScene() {}
  playbackWindow(start, end) {
    this.window = { start, end }
  }
  close() {}
  async resume() {}

  /** What one bus received between two times, as one array per side. */
  listen(bus, from, to, sides = 2) {
    const frames = Math.round((to - from) * rate)
    const out = Array.from({ length: sides }, () => new Float32Array(frames))
    const paths = node =>
      node.bus
        ? [{ bus: node.bus, links: [], gains: [], pans: [] }]
        : node.links.flatMap(link =>
            paths(link.to).map(path => ({
              bus: path.bus,
              links: [link, ...path.links],
              gains: node.gain ? [node.gain, ...path.gains] : path.gains,
              pans: node.pan ? [node.pan, ...path.pans] : path.pans,
            })),
          )
    for (const source of this.players)
      for (const { bus: end, links, gains, pans } of paths(source)) {
        if (end !== bus) continue
        const begin = Math.max(source.begin, from, ...links.map(link => link.from))
        const stop = Math.min(source.end, to, ...links.map(link => link.until))
        const { loop, loopStart, loopEnd, offset, buffer } = source
        for (let i = Math.max(0, Math.ceil((begin - from) * rate - 1e-3)); i < frames; i++) {
          const time = from + i / rate
          if (time >= stop - 1e-7) break
          let at = offset + time - source.begin
          if (loop && at >= loopEnd - 1e-9) at = loopStart + ((at - loopStart + 1e-9) % (loopEnd - loopStart))
          const frame = Math.round(at * rate)
          if (frame >= buffer.length) {
            if (loop) continue
            break
          }
          const level = gains.reduce((sum, gain) => sum * gain.at(time), 1)
          if (!level) continue
          const sample = side => buffer.getChannelData(Math.min(side, buffer.numberOfChannels - 1))[frame]
          const ears = pans.length && pans.reduce((pair, pan) => panned(pair, pan.at(time)), [sample(0), sample(1)])
          for (let side = 0; side < sides; side++) out[side][i] += level * (ears ? ears[side] : sample(side))
        }
      }
    return out
  }
}

const quiet = ['window', 'AudioBuffer', 'OfflineAudioContext']
/** A song on this device. The WF-33 is a test tone: its left side is one click per
 * attack, as loud as the velocity and three frames wide, because a loop can wrap
 * between two frames. Its right side says the place in the
 * pattern in seconds. */
export function desk(t, { MusicProject, MusicTransport, TestGates }) {
  const saved = quiet.map(key => [key, globalThis[key]])
  Object.assign(globalThis, {
    window: globalThis,
    AudioBuffer: Sound,
    OfflineAudioContext: Device,
  })
  t.after(() => {
    for (const [key, value] of saved)
      if (value) globalThis[key] = value
      else delete globalThis[key]
  })
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const song = new MusicProject()
  const ctx = new Device()
  t.mock.method(performance, 'now', () => ctx.currentTime * 1000)
  song.audio = ctx
  const s = song.sequence
  s.setChannel(1, { volume: 127 })
  song.receive('Wf33', 1)
  t.mock.method(song.receiver, 'render', () => {
    const sound = new Sound({ length: Math.ceil(s.seconds * rate) })
    const [clicks, place] = sound.sides
    for (const {
      bytes: [status, , velocity],
      seconds,
    } of s.messages())
      if (status === 0x90) clicks.fill(velocity, Math.round(seconds * rate), Math.round(seconds * rate) + 3)
    for (let i = 0; i < place.length; i++) place[i] = i / rate
    return sound
  })
  // The picture is of no interest here, and drawing it takes most of the time.
  t.mock.method(song, 'update', () => {})
  const transport = new MusicTransport(song)
  // Observe the score on the same clock as the real strip gates. The
  // reference listener is confined to the test, outside the transport.
  let sent = []
  const listener = {
    send: (bytes, at = performance.now()) => sent.push({ bytes: [...bytes], at: at / 1000 }),
    clear() {
      sent = sent.filter(({ at }) => at <= ctx.currentTime + 1e-9)
    },
  }
  const { schedule, close } = TestGates.prototype
  let queue
  t.mock.method(TestGates.prototype, 'schedule', function (change = this.context.currentTime) {
    if (this.context === ctx) {
      const { origin, start, stop: end, loop } = this
      queue ??= new MidiQueue(listener, s, { origin, start, end, loop }, new Set([1]))
      queue.schedule(ctx.currentTime, performance.now(), change)
    }
    return schedule.call(this, change)
  })
  t.mock.method(TestGates.prototype, 'close', function () {
    if (this.context === ctx) {
      queue?.stop()
      queue = undefined
    }
    return close.call(this)
  })
  t.after(() => {
    transport.close()
    song.close()
  })
  return {
    song,
    s,
    ctx,
    transport,
    /** Move the audio clock on, with a timer tick every 16 ms as in the browser. */
    run(until) {
      while (ctx.currentTime < until - 1e-9) {
        ctx.currentTime = Math.min(until, ctx.currentTime + 0.016)
        t.mock.timers.tick(16)
      }
    },
    midi: () => sent.filter(({ bytes }) => bytes[0] >> 4 < 10).sort((a, b) => a.at - b.at),
    /** Attack times and velocities, counted from Play. */
    struck: () =>
      sent
        .filter(({ bytes, at }) => bytes[0] === 0x90 && at > transport.start - 1e-6)
        .sort((a, b) => a.at - b.at)
        .map(({ bytes, at }) => [at - transport.start, bytes[2]]),
    /** The same, from the sound of the WF-33. */
    clicks(until) {
      const [left] = ctx.listen(song.destination(1, 'Wf33'), transport.start, transport.start + until, 1)
      const found = []
      left.forEach((level, i) => {
        if (level > 0.5 && !(left[i - 1] > 0.5)) found.push([i / rate, level])
      })
      return found
    },
    /** The place in the pattern that sounds, at one time after Play. */
    place: at =>
      ctx.listen(song.destination(1, 'Wf33'), transport.start + at, transport.start + at + 1 / rate)[1][0],
  }
}
