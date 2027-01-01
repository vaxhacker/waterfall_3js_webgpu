import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { afterFade, type audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { atRate, type HeldSound, soundShelf } from '@waterfallsim/studio/scene/held-sound'
import { type IrChange, irSource, type IrStart, type IrState } from '@waterfallsim/studio/scene/ir-processor'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'

const load = audioModule(irSource)

// Both channels use the same grain boundaries and offsets. Keep the full
// response at the neutral settings. Edits work on a short sliding window
// so automated position changes cannot repeatedly copy a long recording.
export function cutImpulse(ctx: BaseAudioContext, input: AudioBuffer, position: number, grain: number, seed: number) {
  if (!position && !grain) return input
  const rate = input.sampleRate
  const from = Math.round(Math.max(0, input.length - .05 * rate) * position / 100)
  const length = Math.min(input.length - from, Math.round(rate * .75))
  const out = ctx.createBuffer(input.numberOfChannels, length, rate)
  const amount = grain / 100
  const hop = Math.max(1, Math.round(rate * (.06 - .052 * amount)))
  const fade = Math.max(1, Math.min(.004 * rate, length / 4))
  for (let c = 0; c < input.numberOfChannels; c++) {
    let state = seed
    const src = input.getChannelData(c), dst = out.getChannelData(c)
    for (let i = 0; i < length; i++) dst[i] = (1 - amount) * src[from + i]!
    if (grain) for (let i = -hop; i < length; i += hop) {
      state = Math.imul(1664525, state) + 1013904223 | 0
      const start = Math.floor((state >>> 0) / 4294967296 * Math.max(0, length - 2 * hop))
      for (let j = Math.max(0, -i); j < 2 * hop && i + j < length; j++) {
        const k = from + (start + j) % length
        const weight = .5 - .5 * Math.cos(Math.PI * j / hop)
        dst[i + j] = dst[i + j]! + amount * weight * src[k]!
      }
    }
    for (let i = 0; i < length; i++) dst[i] = dst[i]! * Math.min(1, from ? i / fade : 1, (length - 1 - i) / fade)
  }
  return out
}

/** The name of a strip's Spectral freeze among the held sounds of a song. A further copy
 * of the Reverb gives its own name in place of the strip, here and for Hold capture. */
export const freezeName = (strip: string) => 'Reverb freeze ' + strip
export const captureName = (strip: string) => 'Reverb capture ' + strip

/** Where a Reverb keeps both sounds, so that they outlive this output. */
export function irShelves(ctx: BaseAudioContext, name: string, strip?: string) {
  // Every file of an export needs the captured room, for its own sound to go through. So
  // this one does not name its strip, which would make it silent in the others.
  const room = soundShelf(ctx, captureName(name))
  const freeze = soundShelf(ctx, freezeName(name), strip)
  return {
    room, freeze,
    /** Forget what these settings no longer hold. Evolving IR on Off ends both. */
    release(s: ReverbSettings) {
      const mode = Math.round(s.audioIRMode)
      if (mode !== 2 || s.audioIRHold < .5) room.drop()
      if (!mode || s.audioIRFreeze < .5) freeze.drop()
    },
  }
}

/** The start of a freeze at this sample rate. The processor always takes the same number
 * of samples, so this is another stretch of time. Keep the newest part of a longer one.
 * A shorter one gets silence after it, and its power is spread over the whole. */
function refit(sound: HeldSound, rate: number) {
  if (sound.rate === rate) return sound.parts
  return atRate(sound, rate).map((part, i) => {
    const whole = new Float32Array(sound.parts[i]!.length)
    const recent = part.subarray(Math.max(0, part.length - whole.length))
    const level = Math.sqrt(whole.length / recent.length)
    for (let n = 0; n < recent.length; n++) whole[n] = level * recent[n]!
    return whole
  })
}

type Impulse = { buffer: AudioBuffer; normalize: boolean; volume: number }
type Rack = ReturnType<typeof audioNodes>
type Voice = { convolver: ConvolverNode; gain: GainNode }

// The normal room is A. The second impulse joins the same width, diffusion
// and decay stages. Spectral hold sits on the wet path alone.
export function evolvingIR(nodes: Rack, source: AudioNode, primary: GainNode, moving: GainNode,
  sum: AudioNode, stereo: AudioNode, direct: GainNode, wet: AudioNode,
  find: (index: number) => Promise<Impulse>, signal: AbortSignal, onProcessorFailure?: () => void,
  shelves?: ReturnType<typeof irShelves>) {
  const { ctx, gain, initialize, set } = nodes
  const secondary = gain(0), processed = gain(0)
  secondary.connect(sum)
  processed.connect(wet)
  let current: Voice | undefined, impulse: AudioBuffer | undefined
  let calibration: Pick<Impulse, 'normalize' | 'volume'> | undefined
  // The newest captured room, if it can go on a shelf.
  let captured: readonly Float32Array[] | undefined
  // Undo brought back the room that Hold plays. It stays until the release.
  let recalled = false
  let processor: AudioWorkletNode | undefined, state: IrState | undefined
  let installing: Promise<void> | undefined, reading: Promise<void> | undefined
  const failure = sceneFailure(ctx)
  let idle: (() => void) | undefined
  const fading = new Map<Voice, () => void>()
  let mode = 0, target = -1, revision = 0, morph = 0, level = 0
  let position = 0, grain = 0, changed = false, next = 0, generation = 0

  function levelOf(node: GainNode, value: number) {
    if (ctx.currentTime === 0) initialize(node.gain, value)
    else set(node.gain, value, .026)
  }
  function balance() {
    const mix = mode && current ? morph : 0
    levelOf(primary, 1 - mix)
    levelOf(moving, 1 - mix)
    levelOf(secondary, level * mix)
    const active = !!processor && !!mode && level > 0
    levelOf(direct, active ? 0 : 1)
    levelOf(processed, active ? 1 : 0)
  }
  function dispose(voice: Voice) {
    source.disconnect(voice.convolver)
    voice.convolver.disconnect()
    voice.convolver.buffer = null
    voice.gain.disconnect()
    fading.delete(voice)
  }
  function retire() {
    if (!current) return
    const old = current
    current = undefined
    levelOf(old.gain, 0)
    if (ctx.currentTime === 0) dispose(old)
    else fading.set(old, afterFade(ctx, .2, () => dispose(old)))
  }
  function refresh() {
    if (!impulse || !mode || !level || signal.aborted || (current && ctx.currentTime < next)) return
    if (!changed && !grain) return
    const response = cutImpulse(ctx, impulse, position, grain, ++generation * 7919)
    const convolver = ctx.createConvolver()
    // Live material can be a sustained tone coherent with its own input.
    // Cap its maximum gain by normalizing the sum of absolute coefficients.
    let volume = 1
    if (calibration && response === impulse) {
      convolver.normalize = calibration.normalize
      volume = calibration.volume
    }
    if (mode === 2) {
      convolver.normalize = false
      let norm = 0
      for (let c = 0; c < response.numberOfChannels; c++) {
        const data = response.getChannelData(c)
        let sum = 0
        for (let i = 0; i < data.length; i++) sum += Math.abs(data[i]!)
        norm = Math.max(norm, sum)
      }
      volume = 1.5 / Math.max(.01, norm)
    }
    convolver.buffer = response
    const branch = gain(0)
    source.connect(convolver).connect(branch).connect(secondary)
    retire()
    current = { convolver, gain: branch }
    set(branch.gain, volume)
    balance()
    changed = false
    next = ctx.currentTime + (grain ? .34 : .18)
  }
  function closeProcessor() {
    idle?.()
    idle = undefined
    if (!processor) return
    processor.onprocessorerror = null
    stereo.disconnect(processor)
    source.disconnect(processor)
    processor.disconnect()
    processor.port.postMessage('close')
    processor.port.close()
    processor = undefined
  }
  // A static second impulse can start on its native convolver alone.
  // Once connected, the worklet carries the entire wet signal. Even in
  // static mode a runtime error loses samples before direct routing resumes.
  function checkProcessor() {
    if (mode && level && !signal.aborted && (processor || state?.freeze || (mode === 2 && morph > 0)))
      onProcessorFailure?.()
  }
  function failed() {
    failure.note()
    checkProcessor()
    closeProcessor()
    balance()
  }
  function roomOf(parts: readonly Float32Array[]) {
    const buffer = ctx.createBuffer(2, parts[0]!.length, ctx.sampleRate)
    for (const ear of [0, 1]) buffer.getChannelData(ear).set(parts[ear]!)
    return buffer
  }
  function create() {
    if (!mode || !state || signal.aborted) return
    const sound = state.freeze ? shelves?.freeze.read() : undefined
    const start: IrStart = shelves
      ? { ...state, captured: !!captured, share: true, frozen: sound && refit(sound, ctx.sampleRate) }
      : state
    const unit = new AudioWorkletNode(ctx, 'cascade-ir-lab', {
      processorOptions: start, numberOfInputs: 2, channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
    })
    processor = unit
    unit.onprocessorerror = () => {
      if (unit === processor) failed()
    }
    unit.port.onmessage = ({ data }: MessageEvent<Float32Array[] | { frozen: Float32Array[] }>) => {
      if (unit !== processor || signal.aborted) return
      if ('frozen' in data) {
        // A release can have crossed this message.
        if (state?.freeze) shelves?.freeze.keep({ parts: data.frozen })
        return
      }
      // A live room can still be on its way when Undo brings an older one back.
      if (mode !== 2 || recalled) return
      if (shelves) {
        captured = data
        if (state?.hold) shelves.room.keep({ parts: data })
      }
      try {
        impulse = roomOf(data)
        changed = true
        refresh()
      } catch {
        impulse = undefined
        failed()
      }
    }
    stereo.connect(unit, 0, 0)
    source.connect(unit, 0, 1)
    unit.connect(processed)
    unit.port.postMessage(state)
    balance()
  }
  signal.addEventListener('abort', () => {
    closeProcessor()
    if (current) dispose(current)
    for (const [voice, cancel] of fading) { cancel(); dispose(voice) }
    secondary.disconnect()
    processed.disconnect()
    impulse = undefined
  }, { once: true })

  return (s: ReverbSettings, amount: number) => {
    const selected = Math.round(s.audioIRMode)
    const hold = s.audioIRHold >= .5, freeze = s.audioIRFreeze >= .5
    // Moving Area blend all the way to the geometry mutes the room.
    // Keep an existing latch until release or an explicit mode change.
    const latched = mode === selected && (freeze || (mode === 2 && hold))
    const nextMode = amount || latched ? selected : 0
    const index = nextMode === 1 ? Math.round(s.audioIRTarget) : -1
    const live = nextMode === 2
    level = amount
    morph = s.audioIRMorph / 100
    if (nextMode !== mode || index !== target) {
      const visit = ++revision
      if (nextMode !== mode) retire()
      mode = nextMode
      target = index
      generation = 0
      impulse = undefined
      calibration = undefined
      captured = undefined
      recalled = false
      // The last output closed with its convolver. Its captured room goes on here.
      const sound = live && hold ? shelves?.room.read() : undefined
      if (sound) {
        captured = atRate(sound, ctx.sampleRate)
        impulse = roomOf(captured)
        changed = true
      }
      reading = mode === 1 ? find(index).then(({ buffer, normalize, volume }) => {
        if (visit !== revision || signal.aborted) return
        calibration = { normalize, volume }
        impulse = buffer
        changed = true
        refresh()
        reading = undefined
      }) : undefined
    }
    if (!mode) {
      if (processor && !idle) {
        state = { live: false, hold: false, freeze: false }
        processor.port.postMessage(state)
        idle = afterFade(ctx, .2, closeProcessor)
      }
      balance()
      return
    }
    idle?.()
    idle = undefined
    // Undo can put an earlier room or freeze on the shelf. Go on with that one.
    const room = state && live && hold && shelves?.room.restored() ? shelves.room.read() : undefined
    recalled = hold && (recalled || !!room)
    const frozen = processor && freeze && shelves?.freeze.restored() ? shelves.freeze.read() : undefined
    if (room) {
      captured = atRate(room, ctx.sampleRate)
      impulse = roomOf(captured)
      changed = true
    }
    if (!state || live !== state.live || hold !== state.hold || freeze !== state.freeze || room || frozen) {
      if (state && captured && hold && !state.hold && !room) shelves?.room.keep({ parts: captured })
      state = { live, hold, freeze }
      const change: IrChange = {
        ...state,
        ...(room && { captured: true }),
        ...(frozen && { frozen: refit(frozen, ctx.sampleRate) }),
      }
      processor?.port.postMessage(change)
    }
    if (!processor && !installing) {
      if (failure.lasts) checkProcessor()
      else installing = load(ctx).then(create).catch(failed).finally(() => { installing = undefined })
    }
    if (position !== s.audioIRPosition || grain !== s.audioIRGrain) changed = true
    position = s.audioIRPosition
    grain = s.audioIRGrain
    refresh()
    balance()
    if (reading && installing) return Promise.all([reading, installing]).then(() => undefined)
    return reading ?? installing
  }
}
