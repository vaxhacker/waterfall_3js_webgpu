import { audioModule } from '@waterfallsim/sdk/audio/module'
import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { effectPort } from '@waterfallmusic/sdk/constellation/voices'

export const lanes = ['delay', 'pitch', 'size'] as const
export type Lane = (typeof lanes)[number]
const opening = {
  delay: 112,
  pitch: 12,
  size: 78,
  recycle: 36,
  echo: 178,
  voices: 3,
  repeats: 46,
  send: 59,
  smear: 34,
  duck: 44,
  reverse: 1,
  octaves: 1,
  rise: 42,
  body: 100,
  fall: 78,
  edit: 1,
  delayDepth: 18,
  delayPeriod: 12,
  delayPhase: 0,
  delayShape: 0,
  pitchDepth: 56,
  pitchPeriod: 8,
  pitchPhase: 0,
  pitchShape: 1,
  sizeDepth: 32,
  sizePeriod: 6,
  sizePhase: 90,
  sizeShape: 0,
}

function dial(
  key: keyof typeof opening,
  label: string,
  min: number,
  max: number,
  unit = '%',
  hidden = false,
): Dial {
  return { key, label, min, max, value: opening[key], step: 1, unit, hidden }
}

const controls = [
  dial('delay', 'Delay', 10, 610, ' ms'),
  dial('pitch', 'Pitch', -24, 24, ' st'),
  dial('size', 'Grain size', 18, 180, ' ms'),
  dial('recycle', 'Recycle', 0, 85),
  dial('echo', 'Echo time', 50, 600, ' ms'),
  dial('voices', 'Voices', 1, 4, ''),
  dial('repeats', 'Repeats', 0, 85),
  dial('send', 'Echo level', 0, 100),
  dial('smear', 'Smear', 0, 100),
  dial('duck', 'Duck', 0, 100),
  dial('reverse', 'Reverse', 0, 1, '', true),
  dial('octaves', 'Octaves', 0, 1, '', true),
  dial('rise', 'Grain rise', 0, 100, '%', true),
  dial('body', 'Grain body', 5, 100, '%', true),
  dial('fall', 'Grain fall', 0, 100, '%', true),
  dial('edit', 'LFO target', 0, 2, '', true),
  ...lanes.flatMap(lane => [
    dial(`${lane}Depth`, `${lane} depth`, 0, 100, '%', true),
    dial(`${lane}Period`, `${lane} cycle`, 1, 32, ' sixteenths', true),
    dial(`${lane}Phase`, `${lane} phase`, 0, 359, '°', true),
    dial(`${lane}Shape`, `${lane} wave`, 0, 3, '', true),
  ]),
]

// Shared by the display and the worklet. The LFO adds to a dial's live value.
// Octave snapping comes last so it applies to hand, routed and LFO movement.
export function sprayTools() {
  function wave(phase: number, shape: number) {
    const x = phase - Math.floor(phase)
    if (shape === 1) return 1 - Math.abs(((x + 0.25) % 1) * 4 - 2)
    if (shape === 2) return x * 2 - 1
    if (shape === 3) return x < 0.5 ? 1 : -1
    return Math.sin(2 * Math.PI * x)
  }
  function motion(p: Patch, lane: Lane, tick: number) {
    const phase = tick / p[lane + 'Period']! + p[lane + 'Phase']! / 360
    return (p[lane + 'Depth']! * wave(phase, p[lane + 'Shape']!)) / 100
  }
  function settings(p: Patch, tick: number) {
    const pitch = p.pitch! + 24 * motion(p, 'pitch', tick)
    return {
      pitch: Math.max(-24, Math.min(24, p.octaves ? Math.round(pitch / 12) * 12 : pitch)),
      delay: Math.max(10, Math.min(610, p.delay! + 300 * motion(p, 'delay', tick))),
      size: Math.max(18, Math.min(180, p.size! + 81 * motion(p, 'size', tick))),
    }
  }
  function windowAt(p: Patch, t: number) {
    if (t <= 0 || t >= 1) return 0
    const x = 4 * t,
      u = x - Math.floor(x)
    const a = x < 1 ? 0 : x < 2 ? p.rise! : x < 3 ? p.body! : p.fall!
    const b = x < 1 ? p.rise! : x < 2 ? p.body! : x < 3 ? p.fall! : 0
    return (a + (b - a) * u * u * (3 - 2 * u)) / 100
  }
  function wait(delay: number, size: number, ms: number) {
    return Math.max(delay * ms, (size * ms) / 2 + 2)
  }
  return { wave, motion, settings, windowAt, wait }
}

type Grain = {
  start: number
  center: number
  half: number
  speed: number
  level: number
  generation: number
  patch: Patch
}

/** A rolling stereo recorder, a bank of movable readers and a downstream
 * echo. This function is self-contained for audio-thread installation. */
export function sprayKernel(
  rate: number,
  tools: ReturnType<typeof sprayTools>,
  makeQueue: typeof pulseQueue = pulseQueue,
  output = streamOutput,
) {
  const ms = rate / 1000
  const memory = Math.ceil(2 * rate)
  const left = new Float32Array(memory),
    right = new Float32Array(memory)
  const grains: Grain[] = []
  const pulses = makeQueue<Frame>()
  const decay = Math.exp(-1 / (95 * ms))
  const release = Math.exp(-1 / (13 * ms))
  const smooth = 1 - Math.exp(-1 / (7 * ms))
  const limit = (v: number) => Math.max(-1, Math.min(1, v))
  let count = 0,
    last = -rate,
    fast = 0,
    slow = 0,
    peak = 0
  let patch: Patch | undefined,
    clock: Frame | undefined,
    seconds = 0
  // The gains that glide to another setting, as amounts from 0 to 1.
  const mix = { send: 0, blur: 0, feedback: 0, duck: 0, recycle: 0 }
  const gains = (p: Patch) => ({
    send: p.send! / (100 * Math.sqrt(p.voices!)),
    blur: p.smear! / 100,
    feedback: p.repeats! / 100,
    duck: p.duck! / 100,
    recycle: p.recycle! / 100,
  })
  let goal = { ...mix }
  function configure(next: Patch, tempo: number) {
    goal = gains(next)
    if (!patch) Object.assign(mix, goal)
    patch = next
    if (tempo > 0 && Number.isFinite(tempo)) seconds = 15 / tempo
  }
  function pulse(f: Frame) {
    if (Number.isFinite(f.time) && f.seconds > 0) pulses.push(f)
  }
  function position(time: number) {
    const { next } = pulses
    if (!clock) {
      if (next) return Math.max(0, next.step - (next.time - time) / next.seconds)
      return seconds > 0 ? time / seconds : 0
    }
    const began = clock.time - (clock.late ?? 0)
    const span = next && next.step === clock.step + 1 && next.time > began ? next.time - began : clock.seconds
    return clock.step + Math.max(0, Math.min(1, (time - began) / span))
  }

  // Centre the first reader exactly on the attack, even at +24 st. Reverse
  // playback waits for the far edge of its window to reach the recorder.
  function trigger(p: Patch, time: number, generation: number) {
    const { delay, pitch, size } = tools.settings(p, position(time))
    const span = size * ms
    const speed = (p.reverse ? -1 : 1) * 2 ** (pitch / 12)
    const half = Math.max(1, Math.round(span / (2 * Math.abs(speed))))
    const wait = tools.wait(delay, size, ms)
    for (let i = 0; i < (generation ? 1 : 3) && grains.length < 48; i++) {
      grains.push({
        center: count + Math.round(i * span * 0.14),
        start: count + Math.ceil(wait + i * span * 0.62),
        half,
        speed,
        level: i === 0 ? 1 : i === 1 ? 0.62 : 0.38,
        generation: i ? -1 : generation,
        patch: p,
      })
    }
  }
  function read(ring: Float32Array, at: number) {
    const frame = Math.floor(at),
      i = (frame + memory) % memory
    const a = ring[i]!
    return a + (ring[(i + 1) % memory]! - a) * (at - frame)
  }

  // Each voice owns its own cross-feedback line. Stagger both the times and
  // stereo balance. Four short, unequal all-pass sections diffuse each return.
  const taps = [1, 1.375, 1.625, 2.125].map((ratio, i) => {
    const length = Math.ceil(601 * ratio * ms) + 2
    return {
      ratio,
      length,
      a: new Float32Array(length),
      b: new Float32Array(length),
      pan: [0, -0.6, 0.6, -0.21][i]!,
      delay: 0,
      gain: 0,
      outA: output(rate),
      outB: output(rate),
    }
  })
  function diffuser(lengths: number[]) {
    const lines = lengths.map(n => new Float32Array(Math.max(1, Math.round(n * ms))))
    return (signal: number) => {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!,
          pos = count % line.length
        const out = line[pos]! - 0.66 * signal
        line[pos] = signal + 0.66 * out
        signal = out
      }
      return signal
    }
  }
  const smearL = diffuser([4.3, 8.9, 13.1, 21.7])
  const smearR = diffuser([5.1, 7.7, 14.3, 23.9])
  function render(
    inputL: Float32Array | undefined,
    inputR: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
    time: number,
  ) {
    const p = patch
    if (!p) {
      outL.fill(0)
      outR.fill(0)
      return
    }
    for (let n = 0; n < outL.length; n++, count++) {
      const now = time + n / rate
      while (pulses.next && pulses.next.time <= now) clock = pulses.take()
      const a = inputL?.[n] || 0,
        b = inputR ? inputR[n] || 0 : a
      const x = limit(a),
        y = limit(b),
        level = Math.max(Math.abs(x), Math.abs(y))
      peak = Math.max(level, peak * decay)
      fast = Math.max(level, fast * release)
      slow += (fast - slow) * (1 - decay)
      const elapsed = count - last
      // A sustained strip gets new windows too, without retriggering silence.
      if (level > 0.00002 && elapsed > 32 * ms && (level > slow * 1.7 || elapsed > 104 * ms)) {
        trigger(p, now, 0)
        last = count
      }

      mix.send += (goal.send - mix.send) * smooth
      mix.blur += (goal.blur - mix.blur) * smooth
      mix.feedback += (goal.feedback - mix.feedback) * smooth
      mix.duck += (goal.duck - mix.duck) * smooth
      mix.recycle += (goal.recycle - mix.recycle) * smooth
      let l = 0,
        r = 0,
        weight = 0
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i]!,
          age = count - g.start
        if (age < 0) continue
        if (age >= g.half * 2) {
          grains[i] = grains[grains.length - 1]!
          grains.pop()
          continue
        }
        const gain = g.level * tools.windowAt(g.patch, age / (2 * g.half))
        const at = g.center + (age - g.half) * g.speed
        l += gain * read(left, at)
        r += gain * read(right, at)
        weight += gain
        if (age === g.half && p.recycle && g.generation >= 0 && g.generation < 6) {
          trigger(p, now, g.generation + 1)
        }
      }
      l /= Math.max(1, weight)
      r /= Math.max(1, weight)
      // The feedback coefficient is <1 even with all readers coincident.
      left[count % memory] = limit(x + l * mix.recycle)
      right[count % memory] = limit(y + r * mix.recycle)

      let echoL = 0,
        echoR = 0
      for (let i = 0; i < taps.length; i++) {
        const tap = taps[i]!,
          target = p.echo! * ms * tap.ratio
        // A glide from far away would race through the echoes at more than four times
        // their speed. Go there at once instead, and fade.
        if (Math.abs(target - tap.delay) * smooth > 3) {
          tap.delay = target
          tap.outA.switchMode()
          tap.outB.switchMode()
        } else tap.delay += (target - tap.delay) * smooth
        tap.gain += ((i < p.voices! ? 1 : 0) - tap.gain) * smooth
        const at = count % tap.length,
          d = Math.floor(tap.delay),
          f = tap.delay - d
        const j = (at + tap.length - d) % tap.length,
          k = (j + tap.length - 1) % tap.length
        const u = tap.outA.sample(tap.a[j]! * (1 - f) + tap.a[k]! * f)
        const v = tap.outB.sample(tap.b[j]! * (1 - f) + tap.b[k]! * f)
        tap.a[at] = limit(l + v * mix.feedback) * tap.gain
        tap.b[at] = limit(r + u * mix.feedback) * tap.gain
        echoL += u * (1 - tap.pan) * tap.gain
        echoR += v * (1 + tap.pan) * tap.gain
      }
      const duck = 1 / (1 + peak * mix.duck * 12)
      const wetL = l + mix.send * (echoL * (1 - mix.blur) + mix.blur * smearL(echoL))
      const wetR = r + mix.send * (echoR * (1 - mix.blur) + mix.blur * smearR(echoR))
      outL[n] = Math.tanh(wetL * duck * 0.83)
      outR[n] = Math.tanh(wetR * duck * 0.83)
    }
  }
  return { configure, pulse, cancel: pulses.cancel, render }
}

export function spraySource() {
  return `
    const tools = (${sprayTools.toString()})()
    const kernel = ${sprayKernel.toString()}
    registerProcessor('wf-sprayglass', class extends AudioWorkletProcessor {
      constructor() {
        super()
        this.engine = kernel(sampleRate, tools, ${pulseQueue.toString()}, ${streamOutput.toString()})
        this.port.onmessage = ({data}) => {
          if (data === 'received') this.port.postMessage(data)
          else if (data === null) this.engine = null
          else if (data.patch) this.engine.configure(data.patch, data.tempo)
          else if ('cancel' in data) this.engine.cancel(data.cancel)
          else this.engine.pulse(data)
        }
      }
      process(inputs, outputs) {
        if (!this.engine) return false
        this.engine.render(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
        return true
      }
    })
  `
}

const install = audioModule(spraySource)
type Message = Frame | { patch: Patch; tempo: number } | { cancel: number }
function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  let unit: ScriptProcessorNode | AudioWorkletNode | undefined
  let closed = false,
    tempo = 0,
    current: Patch | undefined
  const pending: Message[] = []
  let send = (message: Message) => {
    pending.push(message)
  }
  function connect(node: ScriptProcessorNode | AudioWorkletNode, dispatch: (m: Message) => void) {
    unit = node
    input.connect(node)
    node.connect(output)
    send = dispatch
    pending.forEach(send)
    pending.length = 0
  }
  function buffered() {
    if (closed) return
    const processor = ctx.createScriptProcessor(512, 2, 2)
    const engine = sprayKernel(ctx.sampleRate, sprayTools())
    processor.onaudioprocess = ({ inputBuffer: from, outputBuffer: to, playbackTime }) =>
      engine.render(
        from.getChannelData(0),
        from.getChannelData(1),
        to.getChannelData(0),
        to.getChannelData(1),
        playbackTime - from.length / ctx.sampleRate,
      )
    connect(processor, m => {
      if ('patch' in m) engine.configure(m.patch, m.tempo)
      else if ('cancel' in m) engine.cancel(m.cancel)
      else engine.pulse(m)
    })
  }
  let port: ReturnType<typeof effectPort> | undefined
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) buffered()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'wf-sprayglass', { outputChannelCount: [2] })
      port = effectPort(ctx, node, device.title, output)
      connect(node, port.send)
      return port.ready
    })
  return {
    input,
    get ready() {
      return port?.ready ?? ready
    },
    update(p, _root, bpm) {
      if (closed || (tempo === bpm && current && controls.every(d => current?.[d.key] === p[d.key]))) return
      current = { ...p }
      tempo = bpm
      send({ patch: current, tempo })
    },
    pulse(_p, frame) {
      if (!closed) send(frame)
    },
    cancelPulses(from) {
      if (!closed) send({ cancel: from })
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      port?.close()
      port = undefined
      if (unit && 'onaudioprocess' in unit) {
        unit.onaudioprocess = null
        unit.disconnect()
      }
      unit = undefined
      pending.length = 0
      send = () => {}
    },
  }
}

export const device: Module = {
  id: 'sprayglass',
  kind: 'effect',
  bufferFrames: 512,
  title: 'Spray Glass Disco',
  accent: '#ffa2d4',
  help: 'Each attack scatters three grains. Recycle cuts them again. Duck tucks the return under fresh attacks.',
  dials: controls,
  presets: [
    { name: 'Mirror pop', patch: opening },
    {
      name: 'Velvet ropes',
      patch: {
        ...opening,
        delay: 185,
        size: 154,
        pitch: -12,
        reverse: 0,
        octaves: 0,
        pitchDepth: 4,
        delayDepth: 7,
        recycle: 16,
        rise: 78,
        fall: 22,
        smear: 88,
        voices: 4,
        echo: 262,
        repeats: 67,
        send: 78,
        duck: 62,
        edit: 0,
      },
    },
    {
      name: 'Stiletto',
      patch: {
        ...opening,
        delay: 48,
        size: 32,
        pitch: 0,
        pitchDepth: 60,
        pitchShape: 3,
        pitchPeriod: 3,
        delayDepth: 4,
        sizeDepth: 14,
        recycle: 61,
        echo: 103,
        smear: 3,
        repeats: 25,
        voices: 2,
        rise: 9,
        fall: 92,
        duck: 15,
        edit: 2,
      },
    },
    {
      name: 'Last dance',
      patch: {
        ...opening,
        delay: 317,
        size: 122,
        pitch: 7,
        octaves: 0,
        pitchDepth: 0,
        delayShape: 2,
        delayPeriod: 16,
        delayDepth: 55,
        recycle: 0,
        echo: 385,
        voices: 1,
        repeats: 78,
        send: 86,
        smear: 67,
        duck: 78,
        rise: 92,
        body: 55,
        fall: 85,
        edit: 0,
      },
    },
  ],
  create,
}
