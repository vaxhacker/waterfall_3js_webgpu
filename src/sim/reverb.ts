import { audioKernelFailure, audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { failRender } from '@waterfallsim/sdk/audio/render'
import { hasSong } from '@waterfallsim/studio/scene/held-sound'
import { evolvingIR, irShelves } from '@waterfallsim/studio/scene/ir-lab'
import { movingRoom } from '@waterfallsim/studio/scene/room-worklet'
import { roomResponses } from '@waterfallsim/studio/scene/vintage-room'
import { confirms, type audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { sceneFailure } from '@waterfallsim/sdk/audio/module'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { liveProgram, networkShare, reverbDelay, rooms, type ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import { roomImpulse } from '@waterfallsim/studio/scene/reverb-impulses'
import { roomTail, splitRoom } from '@waterfallsim/studio/scene/reverb-tail'

type Rack = ReturnType<typeof audioNodes>
type Mix = ReverbSettings & {
  audioTempo: number; loudness?: number; extraOversampling?: boolean
  denseRoomDiffusion?: boolean; releaseTankDrive?: boolean; audioClockRooms?: boolean
}

// Free milliseconds and thirty-second notes are additive. Leave room for
// the modulation to swing in either direction without crossing zero.
export function delayTimes(s: Mix) {
  const base = reverbDelay(s)
  const offset = s.audioStereoOffset / 1000
  return [base + Math.max(0, -offset), base + Math.max(0, offset)] as const
}

export function tailFeedback(seconds: number, loop = 0.183) {
  // A line of length L seconds makes T/L trips in T seconds. Setting g^(T/L) =
  // .001 budgets 60 dB of loss in T, before damping. At 48 kHz for a 4 s tail, the
  // 4657- and 10129-frame lines get gains of .846 and .695.
  return seconds > 0 ? 10 ** ((-3 * loop) / Math.min(60, seconds)) : 0
}

// Encode and decode outside the four independent, mono feedback loops.
// The orthonormal columns of a normalized Hadamard matrix keep stereo
// energy bounded. No gain boost, modulation or crossfeed inside a loop.
export const tailMatrix = [
  [0.5, 0.5, 0.5, 0.5],
  [0.5, -0.5, 0.5, -0.5],
  [0.5, 0.5, -0.5, -0.5],
  [0.5, -0.5, -0.5, 0.5],
] as const
export const tailIntervals = [0.097, 0.131, 0.173, 0.211] as const

function createLongTail(nodes: Rack, source: AudioNode, sink: AudioNode) {
  const { ctx, gain, filter, set } = nodes
  const active = gain(0),
    output = gain(0)
  const split = ctx.createChannelSplitter(2),
    merge = ctx.createChannelMerger(2)
  source.connect(active).connect(split)
  const wash = diffuser(nodes, merge, 0.0127, 0.57)
  diffuser(nodes, wash, 0.0221, -0.61).connect(output).connect(sink)
  const paths = tailIntervals.map((seconds, i) => {
    const delay = ctx.createDelay(0.3)
    // Use an odd number of samples to avoid fractional-delay attenuation
    // and reduce coincidences across the four return paths.
    delay.delayTime.value = (Math.round(ctx.sampleRate * seconds) | 1) / ctx.sampleRate
    const damping = filter('lowpass', 5500)
    damping.Q.value = -3.02
    const amount = gain(0)
    for (const node of [delay, damping, amount]) {
      node.channelCount = 1
      node.channelCountMode = 'explicit'
    }
    // Input uses columns 0 and 1, output uses 2 and 3. Every input column has zero
    // dot product with both output columns. Four identical paths would cancel
    // completely here. Different delays let their returns arrive apart.
    const row = tailMatrix[i]!
    for (const ear of [0, 1]) {
      const input = gain(row[ear]!)
      split.connect(input, ear)
      input.connect(delay)
      amount.connect(gain(row[ear + 2]!)).connect(merge, 0, ear)
    }
    // Bound a transient inside each line even while a high-feedback
    // filter is being automated. Preserve the entire small-signal slope.
    const guard = ctx.createWaveShaper()
    guard.curve = new Float32Array([-0.82, -0.5, 0, 0.5, 0.82])
    delay.connect(damping).connect(amount).connect(guard).connect(delay)
    return { delay, damping, amount }
  })
  return (seconds: number, cutoff: number, blend: number) => {
    let retained = 0
    for (const { delay, damping, amount } of paths) {
      const g = blend > 0 ? tailFeedback(seconds, delay.delayTime.value) : 0
      set(amount.gain, g)
      set(damping.frequency, cutoff)
      retained += (g * g) / paths.length
    }
    set(active.gain, blend > 0 ? 1 : 0)
    // Decode two of four orthogonal signals. Compensate the accumulating
    // energy of a dense input as the feedback time increases.
    set(output.gain, blend * Math.sqrt(2 * (1 - retained)))
  }
}

async function resize(ctx: BaseAudioContext, source: AudioBuffer, size: number, wanted: () => boolean) {
  if (size === 100) return source
  const scale = size / 100
  // Preserve the full native response. When stretching a long room, cap
  // memory at 12 seconds or its original length and fade the cut.
  const target = Math.floor(source.length * scale)
  const length = Math.min(target, Math.max(source.length, 12 * source.sampleRate))
  const out = ctx.createBuffer(source.numberOfChannels, length, source.sampleRate)
  // Twice as many samples need 1/√2 amplitude to keep the same sum of squares if
  // the waveform is smooth. For one isolated impulse, doubling the length inserts
  // two half-height neighbours. The energy ratio is then (.5² + 1 + .5²)/2 = .75.
  // Alternating ±1 makes every inserted midpoint zero, leaving about half.
  const trim = 1 / Math.sqrt(scale)
  let until = performance.now() + 4
  for (let c = 0; c < out.numberOfChannels; c++) {
    const src = source.getChannelData(c),
      dst = out.getChannelData(c)
    for (let i = 0; i < length; i++) {
      if (i % 65536 === 0 && performance.now() >= until) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
        if (!wanted()) return
        until = performance.now() + 4
      }
      const x = i / scale,
        j = Math.floor(x)
      const value = src[j]! + ((src[j + 1] ?? 0) - src[j]!) * (x - j)
      dst[i] = trim * value * (target === length ? 1 : Math.min(1, (length - i) / (0.08 * ctx.sampleRate)))
    }
  }
  return out
}

// A convolver scales a room by its energy per second. A file that holds
// only the start of a recording would play too quietly, so make up for the
// silence that was cut. Count the length the whole recording would have had.
export function shortenedLevel(recorded: number | undefined, size: number, seconds: number) {
  if (!recorded) return 1
  return Math.sqrt(Math.min((recorded * size) / 100, Math.max(recorded, 12)) / seconds)
}

// The evolving secondary may remain audible while the primary impulse
// is parked at full tank blend. Give both the same decoded-buffer cache,
// independent of either processor's lifetime, without opening a convolver.
function responses(ctx: BaseAudioContext, gorge: AudioBuffer, read: (file: string) => Promise<AudioBuffer>,
  cache = new Map<number, Promise<AudioBuffer>>()) {
  async function build(index: number) {
    const room = rooms[index]
    if (index === 0) return gorge
    if (room?.file) {
      const measured = await read(room.file)
      if (measured === gorge) throw Error('Missing room recording ' + room.file)
      return measured
    }
    if (!room?.model) throw RangeError('Unknown room response')
    const [left, right] = await roomImpulse(room, ctx.sampleRate)
    const ir = ctx.createBuffer(2, left.length, ctx.sampleRate)
    ir.copyToChannel(left, 0)
    ir.copyToChannel(right, 1)
    return ir
  }
  // Remember rejected reads for this scene. A new scene can request the
  // original response again, but no other room may stand in for it.
  const found = new Map<number, Promise<AudioBuffer>>()
  const missing = new Set<number>(), failure = sceneFailure(ctx)
  function find(index: number) {
    let room = found.get(index)
    if (!room) {
      const shared = cache.get(index) ?? build(index)
      cache.set(index, shared)
      room = shared.catch(error => {
        if (cache.get(index) === shared) cache.delete(index)
        missing.add(index)
        failure.note()
        throw error
      })
      found.set(index, room)
    }
    return room
  }
  function retry() {
    if (!missing.size || failure.lasts) return false
    for (const lost of missing) found.delete(lost)
    missing.clear()
    return true
  }
  return { find, retry }
}

function spaces(
  nodes: Rack, source: AudioNode, sink: AudioNode, gorge: AudioBuffer,
  library: ReturnType<typeof responses>, signal: AbortSignal, audioClockRooms: boolean,
  onProcessorFailure?: () => void,
) {
  const { ctx, gain, set } = nodes
  type Voice = {
    room: AudioBuffer
    convolver: ConvolverNode
    level: GainNode
    tail: ReturnType<typeof roomTail> | undefined
  }
  let current: Voice | undefined
  const retiring = new Map<Voice, () => void>()
  function disconnect(voice: Voice) {
    source.disconnect(voice.convolver)
    voice.convolver.disconnect()
    // Chrome keeps the transformed room, many megabytes, until some later
    // garbage collection. This frees it now.
    voice.convolver.buffer = null
    if (voice.tail) {
      source.disconnect(voice.tail.node)
      voice.tail.close()
    }
    voice.level.disconnect()
    retiring.delete(voice)
  }
  function release() {
    const old = current
    current = undefined
    if (old) disconnect(old)
  }
  function retire() {
    const old = current
    if (!old) return
    current = undefined
    set(old.level.gain, 0)
    retiring.set(old, afterFade(ctx, 0.23, () => {
      disconnect(old)
      next()
    }))
  }
  function failed(stage: string, cause: unknown) {
    failRender(ctx, 'Reverb')
    release()
    onProcessorFailure?.()
    audioKernelFailure('Reverb', stage, cause)
  }
  function install(
    room: AudioBuffer, normalize: boolean, volume = 1, parts?: Awaited<ReturnType<typeof splitRoom>>,
  ) {
    if (current?.room === room || signal.aborted) return
    const convolver = ctx.createConvolver()
    const level = gain(0)
    const tail: Voice['tail'] = parts && roomTail(ctx, parts, cause => {
      if (current?.tail !== tail || signal.aborted) return
      failed('room processor stopped', cause)
    })
    let headLinked = false, tailLinked = false
    try {
      convolver.normalize = normalize && !parts
      convolver.buffer = parts ? parts.head : room
      source.connect(convolver)
      headLinked = true
      convolver.connect(level).connect(sink)
      if (tail) {
        source.connect(tail.node)
        tailLinked = true
        tail.node.connect(level)
      }
    } catch (error) {
      if (headLinked) source.disconnect(convolver)
      if (tailLinked && tail) source.disconnect(tail.node)
      tail?.close()
      convolver.disconnect()
      convolver.buffer = null
      level.disconnect()
      throw error
    }
    set(level.gain, volume)
    retire()
    current = { room, convolver, level, tail }
    return tail?.loaded
  }
  // Allocate the gorge only when selected. An unsolicited wet branch
  // would otherwise conceal an initial load failure.
  let room = -1,
    size = 100
  let revision = 0
  const offlineClock = audioClockRooms && 'startRendering' in ctx
  const currentFrame = () => Math.round(ctx.currentTime * ctx.sampleRate)
  let resting = false, resizeAt = 0
  let changed = false, interrupted = false
  let making: number | undefined
  let timer: number | undefined
  let ready: Promise<void> | undefined
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer)
      release()
      for (const [voice, cancel] of retiring) {
        cancel()
        disconnect(voice)
      }
    },
    { once: true },
  )
  function select() {
    if (signal.aborted) return
    const token = ++revision
    const index = room,
      stretch = size
    const wanted = () => !signal.aborted && token === revision && index === room
    resting = true
    changed = false
    making = index
    // Coalesce automation. A stale decode may fill the cache, but must
    // never replace a different room, or leave a final adjustment pending.
    ready = library.find(index)
      .then(async (ir) => {
        if (!wanted()) return
        const response = await resize(ctx, ir, stretch, wanted)
        if (!response) return
        const volume = ir === gorge ? 1 : shortenedLevel(rooms[index]?.recorded, stretch, response.duration)
        const normalize = ir === gorge || !rooms[index]?.model
        const parts = await splitRoom(ctx, response, normalize, response === ir ? undefined : wanted)
        if (!wanted()) return
        const loaded = install(response, normalize, volume, parts)
        // A recording can start before the audio thread has the whole room.
        if (confirms(ctx)) await loaded
      })
      .catch(error => {
        if (wanted()) failed('room setup failed', error)
      })
      .then(() => {
        if (token !== revision) return
        making = undefined
        next()
      })
    if (offlineClock) {
      // At an exact 320 ms boundary, adding seconds can round one step
      // past the suspension and drop a Size change lasting just one tick.
      resizeAt = currentFrame() + Math.ceil(.32 * ctx.sampleRate)
      return
    }
    timer = window.setTimeout(() => {
      timer = undefined
      resting = false
      next()
    }, 320)
  }
  // A moving Size asks for rooms faster than a long one can be made. Finish
  // the one in hand and then make the newest, or none would ever be heard.
  // An ordinary room change is immediate. During a burst, let the oldest
  // fade finish before allocating another live convolver. Only the latest
  // request waits. Offline suspensions must still hear every room on time.
  function next() {
    if (audioClockRooms && !offlineClock && retiring.size >= 4) return
    if (changed && !resting && making !== room) select()
  }
  function pause() {
    // A fade, resize or decode can finish during a brief bypass. Leave the
    // freed slot for the next audible choice, even if it asks for this IR again.
    if (!changed && making === undefined) return
    revision++
    making = undefined
    changed = false
    interrupted = true
  }
  function choose(index: number | undefined, stretch: number) {
    // The moving network owns the entire signal. Cancel pending impulse
    // work so a network failure cannot unmute a different room. The one
    // that sounds stays until leave().
    if (index === undefined) {
      if (room === -1) return
      interrupted = false
      ++revision
      room = -1
      ready = undefined
      making = undefined
      changed = resting = false
      clearTimeout(timer)
      timer = undefined
      return
    }
    if (room === -1 && index === 0 && stretch === 100) {
      room = index
      size = stretch
      try {
        install(gorge, true)
      } catch (cause) {
        failed('room setup failed', cause)
      }
      return
    }
    const again = library.retry() || interrupted
    interrupted = false
    // In Music only Size waits. A room change starts a fresh cooldown in
    // playback too, so the previous timer cannot unlock the new room early.
    if (audioClockRooms && resting && (again || index !== room || (offlineClock && currentFrame() >= resizeAt))) {
      if (timer !== undefined) clearTimeout(timer)
      timer = undefined
      resting = false
    }
    if (again || index !== room || stretch !== size) {
      room = index
      size = stretch
      changed = true
    }
    next()
    return ready
  }
  /** The moving network plays, or it has failed. Either way the last room fades out
   * as it does for the next room. Before the first sound there is nothing to fade. */
  function leave() {
    if (room !== -1) return
    if (ctx.currentTime) retire()
    else release()
  }
  return Object.assign(choose, { pause, leave })
}

function diffuser(nodes: Rack, source: AudioNode, seconds: number, g: number) {
  const { ctx, gain } = nodes
  const line = ctx.createDelay(0.1)
  line.delayTime.value = seconds
  // All-pass H(z) = -g + (1-g²)z⁻ᴺ / (1-gz⁻ᴺ). The bypass reads the
  // original source, leaving only a delay and one gain inside the cycle.
  const out = gain(1)
  source.connect(gain(-g)).connect(out)
  source.connect(line).connect(gain(g)).connect(line)
  line.connect(gain(1 - g * g)).connect(out)
  return out
}

// Geometry never becomes an impulse buffer. Reuse the six delay heads
// while walking the camera or modulating the listener and wall materials.
function createReflections(nodes: Rack, source: AudioNode, response: AreaResponse) {
  const { ctx, gain, filter, pan, set } = nodes
  const inlet = gain(0), out = gain(0)
  const tone = filter('lowpass', Math.min(response.cutoff, ctx.sampleRate * 0.47))
  tone.Q.value = -3.02
  source.connect(inlet).connect(tone)
  const heads = response.taps.map(({ delay, pan: direction, gain: amount }) => {
    const tap = ctx.createDelay(0.5)
    // Drive the read position at audio rate. Repeated changes directly
    // on delayTime can land a block apart during fast listener motion.
    const position = nodes.track(ctx.createConstantSource())
    position.offset.value = Math.round(delay * ctx.sampleRate) / ctx.sampleRate
    position.connect(tap.delayTime)
    position.start()
    const level = gain(amount)
    const stereo = pan(direction)
    tone.connect(tap).connect(level).connect(stereo).connect(out)
    return { position, level, stereo }
  })
  function update(area: AreaResponse | undefined, blend: number) {
    set(inlet.gain, blend > 0 ? 1 : 0)
    set(out.gain, blend)
    if (!area || !blend) return
    set(tone.frequency, Math.min(area.cutoff, ctx.sampleRate * 0.47))
    for (let i = 0; i < heads.length; i++) {
      const head = heads[i], reflection = area.taps[i]
      if (!head || !reflection) continue
      const { position, level, stereo } = head
      const { delay, pan, gain } = reflection
      // Snap sub-sample camera motion and inaudible changes before
      // scheduling smooth ramps on the shared audio clock.
      set(position.offset, Math.round(delay * ctx.sampleRate) / ctx.sampleRate, 0.08)
      set(stereo.pan, Math.round(pan * 1000) / 1000, 0.048)
      set(level.gain, Math.round(gain * 10000) / 10000, 0.048)
    }
  }
  return { out, update }
}

export function createReverb(
  nodes: Rack,
  send: AudioNode,
  wet: AudioNode,
  gorge: AudioBuffer,
  read: (file: string) => Promise<AudioBuffer>,
  signal: AbortSignal,
  cache?: Map<number, Promise<AudioBuffer>>,
  onProcessorFailure?: () => void,
  /** In a song, the strip whose held sounds outlive this output. */
  strip?: string,
  /** A further copy on that strip keeps its own. */
  name = strip,
) {
  const { ctx, gain, filter, set, oscillator } = nodes
  const shelves = name && hasSong(ctx) ? irShelves(ctx, name, strip) : undefined
  const split = ctx.createChannelSplitter(2)
  const merge = ctx.createChannelMerger(2)
  const cut = filter('highpass', 0),
    damping = filter('lowpass', 5500)
  cut.Q.value = -3.01
  send.connect(cut).connect(split)
  merge.connect(damping)
  const predelay = [0, 1].map((i) => {
    // Music reaches 30 BPM. One beat plus the free second, stereo offset
    // and both halves of the wander excursion can reach 3.144 seconds.
    const delay = ctx.createDelay(3.15)
    const wave = oscillator(0.3),
      depth = gain(0)
    wave.connect(depth).connect(delay.delayTime)
    split.connect(delay, i)
    delay.connect(merge, 0, i)
    return { delay, wave, depth }
  })

  const room = gain(1)
  let local: ReturnType<typeof createReflections> | undefined
  const library = responses(ctx, gorge, read, cache)
  // The tank owns the equal-power blend and retirement clock. Its companion
  // may now be an impulse or one of the six moving rooms. Both share the
  // same envelope and abort signal, including offline startup.
  let frame: Mix
  let pauseImpulse: (() => void) | undefined
  // A lost tank or freeze must end an export. Both ask again on each update, so tell once.
  const told = new Set<string>()
  const lost = (part: string) => () => {
    failRender(ctx, 'Reverb')
    onProcessorFailure?.()
    if (told.has(part)) return
    told.add(part)
    audioProcessorFailure('Reverb', part + ' unavailable')
  }
  const chooseRoom = roomResponses(nodes, damping, room, signal, (output, life) => {
    const response = gain(1)
    response.connect(output)
    const impulse = spaces(nodes, damping, response, gorge, library, life,
      !!frame.audioClockRooms, onProcessorFailure)
    pauseImpulse = impulse.pause
    life.addEventListener('abort', () => {
      pauseImpulse = undefined
      response.disconnect()
    }, { once: true })
    let network: ReturnType<typeof movingRoom> | undefined
    return (index, size) => {
      const program = liveProgram(frame)
      const roomReady = impulse(program ? undefined : index, size)
      if (program) network ??= movingRoom(nodes, damping, output, response, life, () => {
        failRender(ctx, 'Reverb')
        onProcessorFailure?.()
        audioKernelFailure('Reverb', 'moving room processor stopped')
      })
      const live = network?.(frame, program, frame.audioTail || rooms[index]?.seconds || 1, 1)
      // Its code may still be loading. The last room plays on until then.
      if (program) {
        if (live) void live.then(impulse.leave)
        else impulse.leave()
      }
      return roomReady && live ? Promise.all([roomReady, live]).then(() => undefined) : roomReady ?? live
    }
  }, lost('tank'))
  const reflected = gain(0)
  const walls = ctx.createChannelMerger(2)
  const sides = ctx.createChannelSplitter(2)
  damping.connect(sides)
  const early = [0, 1].map((i) => {
    const wall = ctx.createDelay(0.1)
    sides.connect(wall, i)
    wall.connect(walls, 0, 1 - i)
    return wall.delayTime
  })
  walls.connect(reflected).connect(room)

  // The long feedback path never touches the convolver. The diffusers are
  // lossless and the return low-pass has no resonant boost, even at max decay.
  const spread = gain(0),
    original = gain(1),
    sum = gain(1)
  const primary = gain(1), paths = gain(1)
  // A live network already owns its decay and diffusion. Match the
  // extension bypass to its power share in the combined wet signal.
  // The second impulse and area keep their own independent sends.
  const ordinary = gain(1), integrated = gain(0)
  room.connect(ordinary).connect(primary).connect(paths)
  paths.connect(original).connect(sum)
  paths.connect(spread)
  const scatter = gain(1)
  spread.connect(scatter)
  const a = diffuser(nodes, scatter, 0.0073, 0.67)
  const b = diffuser(nodes, a, 0.0111, -0.62)
  diffuser(nodes, b, 0.0179, 0.54).connect(sum)
  const loop = ctx.createDelay(0.3),
    returnLevel = gain(0)
  const absorb = filter('lowpass', 5500)
  absorb.Q.value = -3.02
  loop.delayTime.value = 0.183
  // Keep the feedback delay in its own cycle. Nesting the three all-pass
  // cycles in this one can amplify the tail in some Web Audio graph orders.
  // Diffuse each return once on its way out instead.
  paths.connect(loop).connect(absorb).connect(returnLevel).connect(scatter)
  returnLevel.connect(loop)

  const decoded = ctx.createChannelSplitter(2),
    stereo = ctx.createChannelMerger(2)
  const earlySum = gain(1)
  sum.connect(earlySum).connect(decoded)
  let hall: ReturnType<typeof createLongTail> | undefined
  const width = [0, 1].map((i) => {
    const same = gain(1),
      other = gain(0)
    decoded.connect(same, i)
    decoded.connect(other, i)
    same.connect(stereo, 0, i)
    other.connect(stereo, 0, 1 - i)
    return { same, other }
  })
  const direct = gain(1), moving = gain(1)
  stereo.connect(direct).connect(wet)
  room.connect(integrated).connect(moving).connect(decoded)
  async function secondRoom(index: number) {
    const buffer = await library.find(index)
    const normalize = buffer === gorge || !rooms[index]?.model
    const volume = buffer === gorge ? 1 : shortenedLevel(rooms[index]?.recorded, 100, buffer.duration)
    return { buffer, normalize, volume }
  }
  let evolve: ReturnType<typeof evolvingIR> | undefined
  let failedSecondary: { cause: unknown } | undefined
  let first = true
  function play(s: Mix, area?: AreaResponse) {
    const blend = area ? s.audioArea / 100 : 0
    // An isolated rack can have a saved Area setting and no geometry.
    // Use the audible blend for the room, its routing and its pre-delay.
    // Lay that one value over the settings. A copy would read all controls of the scene.
    frame = !area && s.audioArea >= 100 ? Object.create(s, { audioArea: { value: 0 } }) : s
    const bypass = networkShare(frame)
    const amount = blend === 1 ? 0 : Math.cos(blend * Math.PI / 2)
    const route = ctx.currentTime ? set : nodes.initialize
    route(ordinary.gain, 1 - bypass)
    route(integrated.gain, bypass)
    const ready = chooseRoom(s, blend < 1)
    shelves?.release(s)
    if (amount && Math.round(s.audioIRMode))
      evolve ??= evolvingIR(nodes, damping, primary, moving, paths, stereo, direct, wet, secondRoom, signal, lost('second room'), shelves)
    const target = s.audioIRTarget, mode = s.audioIRMode
    const second = evolve?.(s, amount)?.catch(error => {
      if (signal.aborted || target !== frame.audioIRTarget || mode !== frame.audioIRMode) return
      if (failedSecondary && failedSecondary.cause === error) return
      failedSecondary = { cause: error }
      failRender(ctx, 'Reverb')
      onProcessorFailure?.()
      audioKernelFailure('Reverb', 'second response failed', error)
    })
    if (area && blend && !local) {
      local = createReflections(nodes, damping, area)
      local.out.connect(loop)
      local.out.connect(original)
      local.out.connect(spread)
    }
    if (local) {
      set(room.gain, amount)
      local.update(area, Math.sin(blend * Math.PI / 2) * (0.83 + 0.0048 * s.audioEarly))
    }
    const times = delayTimes(frame)
    const seconds = Math.max(blend ? s.audioTail : (1 - bypass) * s.audioTail, blend * (area?.decay ?? 0))
    const diffusion = 1 - (1 - s.audioDiffusion / 100) * (1 - blend * (area?.scatter ?? 0))
    // Keep the original early return unchanged up to 12 s. Crossfade to
    // the denser network over the following 6 s, including during automation.
    const extended = Math.min(1, Math.max(0, (seconds - 12) / 6))
    const tail = tailFeedback(seconds, loop.delayTime.value) * (1 - extended)
    const balance = s.audioWidth / 100
    const energy = Math.sqrt(1 - tail ** 2) / Math.max(1, balance)
    const cutoff = Math.min(s.audioDamping, ctx.sampleRate * 0.47)
    const absorption = cutoff + blend * (Math.min(cutoff, area?.cutoff ?? cutoff) - cutoff)
    if (extended) hall ??= createLongTail(nodes, sum, decoded)
    hall?.(seconds, absorption, extended)
    set(earlySum.gain, 1 - 0.66 * extended)
    set(cut.frequency, s.audioLowCut)
    set(damping.frequency, cutoff)
    set(absorb.frequency, absorption)
    set(returnLevel.gain, tail)
    set(spread.gain, diffusion)
    set(original.gain, 1 - diffusion)
    set(reflected.gain, (1 - bypass) * s.audioEarly * 0.0048)
    predelay.forEach(({ delay, wave, depth }, i) => {
      if (first) delay.delayTime.value = times[i]!
      else set(delay.delayTime, times[i]!, 0.055)
      set(wave.frequency, s.audioWanderRate * (i ? 1.17 : 1))
      set(depth.gain, (1 - bypass) * s.audioWander / 1000, 0.055)
      set(early[i]!, (i ? 0.000271 : 0.000139) * s.audioSize)
      set(width[i]!.same.gain, (energy * (1 + balance)) / 2)
      set(width[i]!.other.gain, (energy * (1 - balance)) / 2)
    })
    first = false
    return second && ready ? Promise.all([second, ready]).then(() => undefined) : second ?? ready
  }
  function pause() {
    pauseImpulse?.()
    chooseRoom.pause()
  }
  return Object.assign(play, { readValves: chooseRoom.readValves, lost: chooseRoom.lost, pause })
}
