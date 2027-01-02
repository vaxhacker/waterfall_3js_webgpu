import {
  fourier,
  fourierNode,
  hostFourier,
  prepareFourier,
  workletFourier,
} from '@waterfallsim/sdk/audio/fourier'
import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { processorLost } from '@waterfallmusic/sdk/constellation/voices'
import { atRate, type HeldSound, soundShelf, unroll } from '@waterfallsim/studio/scene/held-sound'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Module, Patch } from '@waterfallmusic/sdk/constellation/types'

/** The display and audio thread use the same curve. Position is linear from DC to Nyquist.
 * The pivot bends each repeated ramp. Snap rounds delay, not the frequency axis. */
export function delaySteps(p: Patch, position: number, step: number) {
  const phase = p.phase! / 100 + (Math.floor(step) * p.travel!) / 100
  const x = (((Math.min(position, 0.999999) * p.sections! + phase) % 1) + 1) % 1
  const pivot = p.pivot! / 100
  const bend = x < pivot ? x / (2 * pivot) : 0.5 + (x - pivot) / (2 * (1 - pivot))
  const fraction = 0.5 + ((bend - 0.5) * p.tilt!) / 100
  const delay = p.depth! * fraction
  const grid = [0, 0.25, 0.5, 1][p.snap!]!
  return p.pre! + (grid ? Math.round(delay / grid) * grid : delay)
}

type Message =
  | { time: number; step: number }
  | { cancel: number }
  /** When the song comes in, in seconds of the audio clock, or Infinity while none does. */
  | { hear: number }

/** The history of a frozen delay, oldest frame first. Each frame has `size` complex bins. */
type Frozen = HeldSound & { size: number }
type Recording = Omit<Frozen, 'rate'>
type Ring = Recording & { first: number; length: number }

/** Measure the static frozen eighth on its own grid. Bin delays are whole
 * hops. At another rate adjacent bins can interfere quite differently even
 * when the underlying recording is resampled exactly. Run only on restore,
 * outside the audio processor, using the same overlap as the live player. */
function frozenPower(
  data: Float32Array,
  window: Float64Array,
  rate: number,
  patch: Patch,
  tempo: number,
  output = rate,
) {
  const size = window.length
  const hop = size / 2
  const tick = (rate * 15) / (tempo * hop)
  const loop = Math.max(1, Math.min(Math.ceil(2 * tick), (Math.ceil((5 * rate) / hop) + 2) >> 1))
  const count = data.length / (2 * size)
  const ages = Uint32Array.from({ length: size }, (_, i) => {
    const position = Math.min(i, size - i) / hop
    // Lost treble must not turn into a boost for the remaining bands.
    return position * rate > output ? count : Math.round(delaySteps(patch, position, 0) * tick)
  })
  const inverse = hostFourier(size)
  const re = new Float64Array(size)
  const im = new Float64Array(size)
  const tail = new Float64Array(size)
  let sum = 0
  for (let n = -1; n < loop; n++) {
    for (let i = 0; i < size; i++) {
      const age = ages[i]!
      const frame = count - loop + (n < 0 ? loop - 1 : n) - age
      const at = 2 * (frame * size + i)
      const silent = frame < 0 || (!age && patch.omit)
      re[i] = silent ? 0 : data[at]!
      im[i] = silent ? 0 : data[at + 1]!
    }
    inverse(im, re)
    for (let i = 0; i < hop; i++) {
      const j = i + hop
      if (n >= 0) sum += (tail[i]! + re[i]! * window[i]!) ** 2 + (tail[j]! + im[i]! * window[i]!) ** 2
      tail[i] = re[j]! * window[j]!
      tail[j] = im[j]! * window[j]!
    }
  }
  return sum / (loop * hop * size * size)
}

/** Spectra fit one window length and one sample rate. For another one go through the
 * sound that they stand for. */
export function refit(
  frozen: Frozen,
  size: number,
  rate: number,
  patch?: Patch,
  tempo?: number,
): Float32Array {
  const [spectra] = frozen.parts
  if (frozen.size === size && frozen.rate === rate) return spectra!
  const shape = (n: number) => Float64Array.from({ length: n }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / n))
  const before = frozen.size,
    step = before / 2
  const count = spectra!.length / (2 * before)
  const sound = [new Float32Array((count + 1) * step), new Float32Array((count + 1) * step)]
  // The same overlap-add as in the kernel, where a swap of the components inverts.
  const inverse = hostFourier(before),
    out = shape(before)
  const re = new Float64Array(before),
    im = new Float64Array(before)
  for (let n = 0; n < count; n++) {
    for (let i = 0; i < before; i++) {
      re[i] = spectra![2 * (n * before + i)]!
      im[i] = spectra![2 * (n * before + i) + 1]!
    }
    inverse(im, re)
    for (let i = 0; i < before; i++) {
      sound[0]![n * step + i] = sound[0]![n * step + i]! + (re[i]! * out[i]!) / before
      sound[1]![n * step + i] = sound[1]![n * step + i]! + (im[i]! * out[i]!) / before
    }
  }
  // Nothing overlaps the second half of the last frame. Lift it back, except for the very
  // end, where next to nothing is left of it.
  for (let i = 0; i < step; i++)
    for (const data of sound)
      data[count * step + i] = data[count * step + i]! / Math.max(0.05, out[step + i]! ** 2)
  const [left, right] = atRate({ rate: frozen.rate, parts: sound }, rate)
  const hop = size / 2
  const frames = Math.max(1, Math.floor(left!.length / hop) - 1)
  // Both end with the newest sample.
  const start = left!.length - (frames + 1) * hop
  const result = new Float32Array(2 * size * frames)
  const forward = hostFourier(size),
    window = shape(size)
  const x = new Float64Array(size),
    y = new Float64Array(size)
  for (let n = 0; n < frames; n++) {
    for (let i = 0; i < size; i++) {
      x[i] = (left![start + n * hop + i] ?? 0) * window[i]!
      y[i] = (right![start + n * hop + i] ?? 0) * window[i]!
    }
    forward(x, y)
    for (let i = 0; i < size; i++) {
      result[2 * (n * size + i)] = x[i]!
      result[2 * (n * size + i) + 1] = y[i]!
    }
  }
  if (patch && tempo && !patch.travel && frozen.rate !== rate) {
    const original = frozenPower(spectra!, out, frozen.rate, patch, tempo, rate)
    const converted = frozenPower(result, window, rate, patch, tempo)
    if (converted > 1e-12 && original > 1e-12) {
      const gain = Math.min(2, Math.max(0.5, Math.sqrt(original / converted)))
      for (let i = 0; i < result.length; i++) result[i] = result[i]! * gain
    }
  }
  return result
}

/** Stereo weighted overlap-add. A single complex transform carries two real streams.
 * Give positive and negative frequency partners exactly the same delay and feedback
 * so the two channels never bleed into one another. */
export function prismKernel(
  rate: number,
  fft: typeof fourier,
  curve: typeof delaySteps,
  makeQueue: typeof pulseQueue = pulseQueue,
  inOrder: typeof unroll = unroll,
) {
  let size = 0,
    hop = 0,
    count = 0,
    head = 0,
    cursor = 0,
    written = 0
  let transform: ReturnType<typeof fourier>
  let re: Float64Array, im: Float64Array, window: Float64Array
  let left: Float32Array, right: Float32Array, outL: Float32Array, outR: Float32Array
  let history: Float32Array, ages: Uint32Array
  let patch: Patch,
    sixteenth = 0,
    step = 0,
    dirty = true
  let held = false,
    // A freeze that the host has not had a copy of.
    fresh = false,
    eighth = 1,
    loop = 0,
    read = 0,
    oldest = 0
  // Silence from before the song comes in is nothing to freeze. `collected` counts the frames
  // since then, or since the first sound, and `quiet` those without any.
  let arrival = -Infinity,
    collected = 0,
    quiet = Infinity
  let saving: Float32Array | undefined
  let copied = 0
  const pulses = makeQueue<{ time: number; step: number }>()
  function setup(n: number) {
    size = n
    hop = n / 2
    // Eight sixteenths and a frozen eighth fit at 30 BPM. Longer times saturate.
    count = Math.ceil((5 * rate) / hop) + 2
    history = new Float32Array(2 * size * count)
    ages = new Uint32Array(hop + 1)
    transform = fft(size)
    re = new Float64Array(size)
    im = new Float64Array(size)
    window = Float64Array.from({ length: size }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / size))
    left = new Float32Array(size)
    right = new Float32Array(size)
    outL = new Float32Array(size)
    outR = new Float32Array(size)
    head = cursor = written = collected = 0
    quiet = Infinity
    held = fresh = false
    saving = undefined
  }

  // Only these controls feed delaySteps. Keep a private snapshot because
  // an editor can reuse its patch object. A feedback or wet edit must not
  // force a walk over every frequency bin on the next audio block.
  const curveKeys = ['pre', 'depth', 'sections', 'phase', 'travel', 'pivot', 'tilt', 'snap']
  const shape: Patch = {}
  function configure(values: Patch, tempo: number, reset = false) {
    const n = 256 << values.size!
    if (n !== size || reset) {
      setup(n)
      dirty = true
    }
    if (!values.freeze) {
      held = fresh = false
      saving = undefined
    }
    patch = values
    const interval = (rate * 15) / (tempo * hop)
    // Once dirty, stay dirty across further messages until beginFrame
    // consumes the latest shape. Travel pulses invalidate it independently.
    if (sixteenth !== interval) dirty = true
    sixteenth = interval
    for (const key of curveKeys) {
      if (shape[key] !== values[key]) dirty = true
      shape[key] = values[key]!
    }
  }

  function beginFrame(time: number) {
    while (pulses.next && pulses.next.time <= time) {
      step = pulses.take()!.step
      if (patch.travel) dirty = true
    }
    if (dirty) {
      // An eighth is seldom a whole number of frames. Keep the fraction, or the
      // held loop drifts away from the beat.
      eighth = Math.max(1, Math.min(count >> 1, 2 * sixteenth))
      loop = Math.ceil(eighth)
      read %= eighth
      oldest = 0
      for (let i = 0; i <= hop; i++) {
        ages[i] = Math.min(count - loop - 1, Math.round(curve(patch, i / hop, step) * sixteenth))
        oldest = Math.max(oldest, ages[i]!)
      }
      dirty = false
    }
    // A held patch loaded into an empty processor must first collect some audio.
    if (!patch.freeze) held = false
    else if (!held && collected >= loop + oldest) {
      held = fresh = true
      read = 0
    }
  }

  function frame(time: number) {
    beginFrame(time)
    const feedback = patch.feedback! / 100
    // A bin of a tone at -100 dB is about this strong. The transform grows with the size.
    const floor = 4e-6 * size
    let loud = false
    if (!held) {
      for (let i = 0; i < size; i++) {
        re[i] = left[i]! * window[i]!
        im[i] = right[i]! * window[i]!
      }
      transform(re, im)
    }
    // The oldest permitted age leaves room for the entire frozen loop.
    // Even at head zero, subtracting both fits in one trip round the ring.
    const at = held ? head - loop + Math.floor(read) : head
    for (let i = 0; i < size; i++) {
      const age = ages[i <= hop ? i : size - i]!
      const frame = at - age
      const from = 2 * ((frame < 0 ? frame + count : frame) * size + i)
      const to = 2 * (head * size + i)
      const a = history[from]!,
        b = history[from + 1]!
      if (!held) {
        // A zero-length delay has no recirculation path.
        history[to] = re[i]! + (age ? a * feedback : 0)
        history[to + 1] = im[i]! + (age ? b * feedback : 0)
        loud ||= Math.abs(history[to]!) > floor || Math.abs(history[to + 1]!) > floor
      }
      if (held || age) {
        re[i] = a
        im[i] = b
      }
      if (!age && patch.omit) re[i] = im[i] = 0
    }
    if (held) read = (read + 1) % eighth
    else {
      head = (head + 1) % count
      written = Math.min(count, written + 1)
      quiet = loud ? 0 : quiet + 1
      collected = time <= arrival && quiet >= loop + oldest ? 0 : Math.min(count, collected + 1)
    }
    // Swap components for the inverse transform. Adjacent squared sine windows sum to one.
    transform(im, re)
    const gain = (1 - feedback * 0.72) / size
    for (let i = 0; i < hop; i++) {
      const j = i + hop
      outL[i] = outL[j]! + re[i]! * window[i]! * gain
      outR[i] = outR[j]! + im[i]! * window[i]! * gain
      outL[j] = re[j]! * window[j]! * gain
      outR[j] = im[j]! * window[j]! * gain
    }
    left.copyWithin(0, hop)
    right.copyWithin(0, hop)
  }

  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    a: Float32Array,
    b: Float32Array,
    start: number,
  ) {
    if (!size) return
    for (let i = 0; i < a.length; i++) {
      const x = l?.[i] ?? 0,
        y = r?.[i] ?? x
      left[hop + cursor] = Number.isFinite(x) ? x : 0
      right[hop + cursor] = Number.isFinite(y) ? y : 0
      a[i] = outL[cursor]!
      b[i] = outR[cursor]!
      if (++cursor === hop) {
        cursor = 0
        frame(start + (i + 1) / rate)
      }
    }
  }

  function receive(message: Message) {
    if ('hear' in message) arrival = message.hear
    else if ('cancel' in message) pulses.cancel(message.cancel)
    else pulses.push(message)
  }
  /** The frozen history with its oldest frame first, once for each freeze. A later turn of
   * a knob can reach back further, so this is all of it. */
  function frozen(limit = Infinity, reserve?: (length: number) => Float32Array | undefined) {
    if (!held || !fresh) return
    const first = 2 * size * ((head + count - written) % count)
    const length = 2 * size * written
    if (length <= limit && !saving && !reserve) {
      fresh = false
      return { size, parts: [inOrder(history, first, length)] }
    }
    // Freeze stops writes to history immediately. Save it over several
    // render calls so a long loop need not be copied in one audio block.
    if (!saving) {
      // Live worklets borrow an exact destination from the host. While it
      // travels the frozen ring still plays and can be retired immediately.
      saving = reserve ? reserve(length) : new Float32Array(length)
      if (!saving) return
      copied = 0
    }
    const end = Math.min(length, copied + limit)
    while (copied < end) {
      const from = (first + copied) % history.length
      const n = Math.min(end - copied, history.length - from)
      saving.set(history.subarray(from, from + n), copied)
      copied += n
    }
    if (copied < length) return
    const result = saving
    saving = undefined
    fresh = false
    return { size, parts: [result] }
  }
  /** Stay frozen on the history of an earlier processor. It is silent before its start. */
  function load(spectra: Float32Array) {
    if (!size) return
    const frames = Math.min(count, spectra.length / (2 * size))
    history.set(spectra.subarray(spectra.length - 2 * size * frames))
    history.fill(0, 2 * size * frames)
    head = frames % count
    written = collected = count
    quiet = 0
    held = true
    fresh = false
    saving = undefined
    read = 0
  }
  // On retirement or resize, transfer the old ring instead of finishing a
  // multi-megabyte copy on the render thread. No later render may use it.
  function release() {
    // A Freeze message can be followed by retirement before the next FFT hop.
    // The spectra are already complete. Do not pad them with another frame.
    if (!held && patch?.freeze) beginFrame(-Infinity)
    if (!held || !fresh) return
    const first = 2 * size * ((head + count - written) % count)
    return { size, first, length: 2 * size * written, parts: [history] }
  }
  /** Whether a Freeze waits for a first sound while no song plays. */
  const waiting = () => !!patch?.freeze && !held && !collected && arrival === Infinity
  return { configure, process, receive, frozen, load, release, waiting }
}

// Bundle the same self-contained numerical kernel for both live and offline rendering.
export const prismSource = () => `
const engine = ${prismKernel.toString()}
const fft = ${fourier.toString()}
const selectFFT = (${workletFourier.toString()})(fft)
const curve = ${delaySteps.toString()}
registerProcessor('wf-prismist', class extends AudioWorkletProcessor {
  constructor(options) {
    super()
    const plan = selectFFT(options?.processorOptions?.fourierModule)
    this.active = true
    this.offline = options?.processorOptions?.offline
    this.waiting = false
    this.dsp = engine(sampleRate, plan, curve, ${pulseQueue.toString()}, ${unroll.toString()})
    this.reserve = length => {
      if (this.storage?.length === length) {
        const target = this.storage
        this.storage = undefined
        return target
      }
      if (!this.requested) {
        this.requested = true
        this.port.postMessage({reserve: length, generation: this.generation})
      }
    }
    const receive = data => {
      if (!data) this.active = false
      else if (data.retire) {
        this.active = false
        const ring = this.dsp.release()
        if (ring) this.port.postMessage({...ring, generation: this.generation}, [ring.parts[0].buffer])
        else this.port.postMessage(null)
      }
      else if (data.patch) {
        const ring = data.resizing ? this.dsp.release() : undefined
        if (this.generation !== data.generation || data.resizing || data.reset) {
          this.storage = undefined
          this.requested = false
        }
        if (this.generation !== data.generation) this.waiting = false
        this.generation = data.generation
        this.dsp.configure(data.patch, data.tempo, data.reset)
        if (ring) this.port.postMessage({...ring, generation: this.generation}, [ring.parts[0].buffer])
      }
      else if (data.storage) {
        if (this.requested && this.generation === data.generation) {
          this.storage = data.storage
          this.requested = false
        }
      }
      else if (data.held) {
        this.storage = undefined
        this.requested = false
        this.dsp.load(data.held)
      }
      else this.dsp.receive(data)
    }
    for (const data of options?.processorOptions?.initial ?? []) receive(data)
    this.port.onmessage = ({ data }) => receive(data)
  }
  process(inputs, outputs) {
    if (!this.active) return false
    this.dsp.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
    const waiting = !this.offline && this.dsp.waiting()
    if (waiting !== this.waiting) this.port.postMessage({waiting: this.waiting = waiting, generation: this.generation})
    const frozen = !this.offline && this.dsp.frozen(65536, this.reserve)
    if (frozen) this.port.postMessage({...frozen, generation: this.generation}, [frozen.parts[0].buffer])
    return true
  }
})
`
const load = audioModule(prismSource)

const create: NonNullable<Module['create']> = (ctx, output, strip, address = 'prismist') => {
  const input = ctx.createGain()
  let live: AudioWorkletNode | undefined
  let last: Patch | undefined,
    bpm = 0,
    closed = false
  const shelf = soundShelf<Frozen>(ctx, address, strip)
  const rendering = 'startRendering' in ctx
  const previous = shelf.pending()
  let generation = 0
  let refitting = false
  let failed = false
  let source: Frozen | undefined
  let capture: ReturnType<typeof shelf.capture>
  function abandon() {
    failed = true
    capture?.finish()
  }
  function closePort(port: MessagePort) {
    port.onmessage = null
    try {
      port.postMessage(null)
    } catch {
      // A broken port can refuse even the stop message.
    }
    port.close()
  }
  // The frozen sound cannot be kept, or the processor crashed. A ring left playing would
  // no longer answer to any dial, not even to Freeze.
  function stop() {
    abandon()
    processorLost(ctx, device.title, output)
    if (!live) return
    input.disconnect()
    live.disconnect()
    live.onprocessorerror = null
    closePort(live.port)
    live = undefined
  }
  function fitted() {
    if (source && last?.freeze) return refit(source, 256 << last.size!, ctx.sampleRate, last, bpm)
  }
  function recall(sound: Frozen) {
    if (closed || !last?.freeze) return
    source = sound
    if (!live) return
    try {
      const held = fitted()!
      // A same-grid refit aliases the immutable recording shared by Undo
      // and export. Only a new conversion can give up its backing store.
      live.port.postMessage({ held }, held.buffer === sound.parts[0]!.buffer ? [] : [held.buffer])
    } catch (cause) {
      // A replacement output must not interrupt publication by the old one.
      stop()
      audioProcessorFailure(device.title, 'could not restore the frozen sound', cause)
    }
  }
  function save(sound: Recording | Ring) {
    if (!capture?.current()) return
    const { size, parts } = sound
    const stored = capture.finish({
      size,
      parts: 'first' in sound ? [unroll(parts[0]!, sound.first, sound.length)] : parts,
    })
    if (!stored) return
    source = stored
    // The old window can finish saving after a different size was selected.
    if (refitting) recall(stored)
  }
  const pending: Message[] = []
  function send(message: Message) {
    if (live) live.port.postMessage(message)
    else if (!failed) pending.push(message)
  }
  const ready = Promise.all([load(ctx), prepareFourier(), previous]).then(() => {
    if (closed) return
    const waiting = fitted()
    // A fast offline render can finish before a port delivers its first
    // patch. Set the window before restoring history or applying cues.
    const initial = [
      ...(last ? [{ patch: last, tempo: bpm, generation }] : []),
      ...(waiting ? [{ held: waiting }] : []),
      ...pending,
    ]
    live = fourierNode(ctx, 'wf-prismist', {
      outputChannelCount: [2],
      processorOptions: { initial, offline: rendering },
    })
    live.port.onmessage = ({ data }) => {
      if (closed || !last?.freeze || data?.generation !== generation) return
      // Nothing is on its way while the Freeze waits for a sound, and an export that
      // begins now must not wait for it. The request is made again with that sound.
      if (data.waiting) {
        capture?.finish()
        capture = undefined
      } else if (data.waiting === false) capture ??= shelf.capture(recall)
      if (data.waiting !== undefined || !capture?.current()) return
      try {
        if (data.reserve) {
          // Allocate once per recording, outside the audio callback. The
          // finished buffer becomes immutable when it returns to the shelf.
          const storage = new Float32Array(data.reserve)
          live!.port.postMessage({ storage, generation }, [storage.buffer])
        } else save(data)
      } catch (cause) {
        // An export already waiting for this history must also fail.
        stop()
        audioProcessorFailure(device.title, 'could not keep the frozen sound', cause)
      }
    }
    live.onprocessorerror = stop
    pending.length = 0
    input.connect(live)
    live.connect(output)
  })
  return {
    input,
    ready: ready.catch(error => {
      abandon()
      throw error
    }),
    update(p, _root, tempo) {
      if (closed || failed) return
      // Undo can restore a different held sound with identical dial values.
      const restored = !rendering && p.freeze ? shelf.read() : undefined
      const canceled = !source && !!capture && !capture.current()
      const changed = !!p.freeze && !rendering && (restored !== source || canceled)
      if (!changed && last && bpm === tempo && device.dials.every(d => p[d.key] === last?.[d.key])) return
      const entering = !last?.freeze && !!p.freeze
      const resized = !!last?.freeze && !!p.freeze && last.size !== p.size
      const resizing = resized && !changed && !!capture?.current()
      if (!!last?.freeze !== !!p.freeze || changed) {
        generation++
        refitting = false
      }
      if (resizing) refitting = true
      last = { ...p }
      bpm = tempo
      const reset = changed && !restored
      live?.port.postMessage({ patch: last, tempo: bpm, generation, resizing, reset })
      if (!p.freeze) {
        shelf.drop()
        source = undefined
        capture = undefined
      } else if (entering || resized || changed) {
        const sound = rendering ? shelf.read() : restored
        if (sound) recall(sound)
        else if (entering || changed) {
          source = undefined
          capture = shelf.capture(recall)
        }
      }
    },
    pulse(p, { step, time }) {
      if (p.travel) send({ step, time })
    },
    hear(from) {
      send({ hear: from })
    },
    cancelPulses(from) {
      send({ cancel: from })
    },
    close() {
      if (closed) return
      closed = true
      input.disconnect()
      if (live) {
        live.onprocessorerror = null
        const port = live.port
        if (capture?.current()) {
          // Accept a completed save already in transit or the retiring ring.
          // A dead context may no longer dispatch messages. Bound that wait.
          capture.retire()
          function done() {
            clearTimeout(timer)
            port.onmessage = null
            port.close()
            capture?.finish()
          }
          const timer = setTimeout(done, 200)
          port.onmessage = ({ data }) => {
            if (data && (data.reserve || data.waiting !== undefined || data.generation !== generation)) return
            try {
              if (data) save(data)
            } catch (cause) {
              audioProcessorFailure(device.title, 'could not keep the frozen sound', cause)
            } finally {
              done()
            }
          }
          try {
            port.postMessage({ retire: true })
          } catch (cause) {
            done()
            audioProcessorFailure(device.title, 'could not keep the frozen sound', cause)
          }
        } else closePort(port)
        live.disconnect()
      } else {
        capture?.finish()
      }
    },
  }
}

const defaults = {
  size: 2,
  pre: 0.25,
  depth: 3,
  feedback: 37,
  sections: 1,
  phase: 0,
  travel: 0,
  snap: 0,
  tilt: 86,
  pivot: 47,
  freeze: 0,
  omit: 0,
}

export const device: Module = {
  id: 'prismist',
  title: 'Prismist',
  kind: 'effect',
  bufferFrames: 1024,
  latency: p => 256 << p.size!,
  accent: '#61dafa',
  help: 'A spectral delay spreads echoes across frequency bands and freezes a short slice of history.',
  dials: [
    {
      key: 'size',
      label: 'FFT size',
      value: defaults.size,
      min: 0,
      max: 3,
      step: 1,
      choices: ['256', '512', '1024', '2048'],
    },
    { key: 'pre', label: 'Predelay', value: defaults.pre, min: 0, max: 2, step: 0.25, unit: ' steps' },
    { key: 'depth', label: 'Depth', value: defaults.depth, min: 0, max: 6, step: 0.25, unit: ' steps' },
    { key: 'feedback', label: 'Feedback', value: defaults.feedback, min: 0, max: 88, step: 1, unit: '%' },
    { key: 'sections', label: 'Sections', value: defaults.sections, min: 1, max: 8, step: 1 },
    { key: 'phase', label: 'Phase', value: defaults.phase, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'travel', label: 'Phase per step', value: defaults.travel, min: -25, max: 25, step: 1, unit: '%' },
    {
      key: 'snap',
      label: 'Round delays',
      value: defaults.snap,
      min: 0,
      max: 3,
      step: 1,
      choices: ['Free', '¼ step', '½ step', '1 step'],
    },
    { key: 'tilt', label: 'Tilt', value: defaults.tilt, min: -100, max: 100, step: 1, hidden: true },
    { key: 'pivot', label: 'Pivot', value: defaults.pivot, min: 5, max: 95, step: 1, hidden: true },
    { key: 'freeze', label: 'Freeze', value: defaults.freeze, min: 0, max: 1, step: 1, hidden: true },
    { key: 'omit', label: 'Mute zero delay', value: defaults.omit, min: 0, max: 1, step: 1, hidden: true },
  ],
  presets: [
    { name: 'First light', patch: defaults },
    {
      name: 'Descending steps',
      patch: {
        ...defaults,
        size: 1,
        pre: 0,
        depth: 5,
        snap: 3,
        sections: 3,
        tilt: -100,
        pivot: 38,
        feedback: 52,
        omit: 1,
      },
    },
    {
      name: 'Polar drift',
      patch: {
        ...defaults,
        size: 3,
        pre: 1,
        depth: 1.5,
        sections: 5,
        travel: -5,
        pivot: 79,
        phase: 20,
        feedback: 64,
      },
    },
    {
      name: 'Rain glass',
      patch: { ...defaults, size: 0, pre: 0, depth: 0.5, sections: 8, tilt: 97, pivot: 13, feedback: 24 },
    },
  ],
  create,
}
