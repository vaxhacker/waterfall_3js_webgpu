import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { isOutputStage } from '@waterfallsim/studio/scene/master-output'
import { rivetTape, rivetKits } from '@waterfallsim/studio/scene/rivet-kits'
import { noteOutputs } from '@waterfallsim/studio/scene/note-output'
import { atDrive, levelDrop } from '@waterfallsim/studio/scene/output-levels'
import { analogStage } from '@waterfallsim/studio/scene/analog'
import { sceneFailure } from '@waterfallsim/sdk/audio/module'
import { debugSound } from '@waterfallsim/studio/scene/sound-debug'
import type { MixTiming } from '@waterfallsim/studio/scene/audio-timing'
import { BarEntry } from '@waterfallsim/studio/scene/bar-entry'
import { refillClock, scheduleAhead } from '@waterfallsim/studio/scene/audio-playback'
import type { MonitoredVoice, VoiceReading } from '@waterfallsim/studio/scene/voice'
import { voiceGuard } from '@waterfallsim/studio/scene/voice-guard'
import { createVoiceRack, voiceBuilders } from '@waterfallsim/studio/scene/voice-rack'
import { createInfinity, infinityEntry } from '@waterfallsim/studio/scene/infinity'
import { playBreak } from '@waterfallsim/studio/scene/break-score'
import { forgeBell } from '@waterfallsim/studio/scene/forge-bell'
import { afterFade, audioNodes, noiseBuffer } from '@waterfallsim/sdk/audio/nodes'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import { impactBubbles, whitewater } from '@waterfallsim/studio/scene/audio-water'
import { fieldLibrary } from '@waterfallsim/studio/scene/field-library'
import type { FieldClip } from '@waterfallsim/studio/scene/field-monitor'
import { createFieldPlayer } from '@waterfallsim/studio/scene/field-player'
import { createGrains } from '@waterfallsim/studio/scene/grain-player'
export { grainPitch, grainShape } from '@waterfallsim/studio/scene/grain-player'
import { createChant } from '@waterfallsim/studio/scene/chant'
import { createCarrier } from '@waterfallsim/studio/scene/carrier'
import { createTail } from '@waterfallsim/studio/scene/pan-ford-tail'
import { bassHeadroom } from '@waterfallsim/studio/scene/bass-headroom'
import { createSequencer } from '@waterfallsim/studio/scene/sequencer'
import { beatMix, type BeatStep, rememberBeat } from '@waterfallsim/studio/scene/beat-devil'
import { moodScore } from '@waterfallsim/studio/scene/mood-score'
import { chordPitch, overlay } from '@waterfallsim/studio/scene/mood-design'
import { createInsert, sameOrder } from '@waterfallsim/studio/scene/insert'
import { masterEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { TapeId } from '@waterfallsim/studio/scene/tape-design'
import type {KeyReader} from '@waterfallsim/studio/scene/bus-glue'
import { tapeRack } from '@waterfallsim/studio/scene/tape'
import { createMixer, type MeterReader, noSignal } from '@waterfallsim/studio/scene/mixer'
import { deckLoudness, mixResponse } from '@waterfallsim/studio/scene/deck-level'
import { waterTone } from '@waterfallsim/studio/scene/water-response'
import { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import { createPercussion } from '@waterfallsim/studio/scene/percussion'
import { birdShelf, wildlifeVoices } from '@waterfallsim/studio/scene/wildlife'
import { createFire } from '@waterfallsim/studio/scene/fire-sound'
import { metalCenter, metalDials } from '@waterfallsim/studio/scene/metal-design'
import { createSoundscape, type SoundScene } from '@waterfallsim/studio/scene/soundscape'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { audioDefaults, type AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { createNoiseMachine } from '@waterfallsim/studio/scene/noise-machine'

// A short overlap removes the field recording's loop seam. Playback starts
// just after the head that was folded into the tail, including on wraparound.
export function joinLoop(buffer: AudioBuffer) {
  const { sampleRate, length, numberOfChannels } = buffer
  const n = Math.min(Math.floor(sampleRate * 0.35), Math.floor(length / 4))
  const channels = Array.from({ length: numberOfChannels }, (_, c) => buffer.getChannelData(c))
  for (let i = 0; i < n; i++) {
    // Stereo and quad share the weights for each frame. cos²θ + sin²θ = 1
    // keeps the expected power steady for unrelated head and tail samples.
    const theta = (i * Math.PI) / (2 * n)
    const tail = Math.cos(theta), head = Math.sin(theta)
    const j = length - n + i
    for (let c = 0; c < channels.length; c++) {
      const samples = channels[c]!
      samples[j] = samples[j]! * tail + samples[i]! * head
    }
  }
  // The loop start skips the head now mixed into the tail. AudioBufferSourceNode takes
  // this offset in seconds, while n counts sample frames.
  return n / sampleRate
}

let embedded: Record<string, string> | undefined
async function readSound(ctx: BaseAudioContext, file: string, signal: AbortSignal) {
  // In the single-file edition this map contains several MB of encoded audio.
  if (!embedded) {
    const data = document.getElementById('cascade-audio')?.textContent
    if (data) embedded = JSON.parse(data)
  }
  const url = embedded ? embedded[file] : file
  if (!url) throw Error('Missing audio file')
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(file)
  const bytes = await response.arrayBuffer()
  signal.throwIfAborted()
  // Decoding has no abort signal. A closed mixer must not assemble
  // the loop or populate the room cache when its result arrives.
  const buffer = await ctx.decodeAudioData(bytes)
  signal.throwIfAborted()
  return buffer
}

function reverseSample(ctx: BaseAudioContext, sample: AudioBuffer) {
  const copy = ctx.createBuffer(sample.numberOfChannels, sample.length, sample.sampleRate)
  for (let c = 0; c < sample.numberOfChannels; c++) {
    const track = copy.getChannelData(c)
    track.set(sample.getChannelData(c))
    track.reverse()
  }
  return copy
}

// All overlapping cues share immutable material. The room cache is keyed
// by space, with size and processing still local to each reverb.
export function soundLibrary(ctx: BaseAudioContext) {
  const pending = new AbortController()
  const read = (file: string) => readSound(ctx, file, pending.signal)
  const gorge = noiseBuffer(ctx, true)
  const noise = noiseBuffer(ctx)
  const start = joinLoop(noise)
  // Filtered noise plays in place of a recording that did not load. The next
  // scene asks for it again.
  const failure = sceneFailure(ctx)
  let water: Promise<FieldClip | undefined> | undefined
  let lost = false
  function recording() {
    if (lost && !failure.lasts) water = undefined
    if (water) return water
    lost = false
    water = read('audio/water.wav')
      .then((buffer) => ({ buffer, start: joinLoop(buffer) }))
      .catch(() => {
        failure.note()
        lost = true
        return undefined
      })
    return water
  }
  const birds = birdShelf()
  const fields = fieldLibrary(ctx, recording, joinLoop)
  const reversed = new WeakMap<AudioBuffer, AudioBuffer>()
  function backwards(source: AudioBuffer) {
    let result = reversed.get(source)
    if (!result) {
      result = reverseSample(ctx, source)
      reversed.set(source, result)
    }
    return result
  }
  const rooms = new Map<number, Promise<AudioBuffer>>()
  return { read, birds, onRefill: refillClock(ctx), rivet: rivetTape(ctx, read), gorge, noise, start, get recording() { return recording() }, fields, rooms, backwards, voices: voiceBuilders(),
    close() { birds.clear(); fields.close(); pending.abort() } }
}

type Sources = ReturnType<typeof audioNodes>
type Bank = { tune(s: AudioDesign, set: Sources['set']): void; detach(): void }

// A channel mute leaves the part running. Only zero source level can
// retire its oscillators. Keep the fader and clock outside the bank, and
// give short rests and automation crossings time to resume in phase.
function oscillatorBank(ctx: BaseAudioContext, build: (nodes: Sources) => Bank) {
  let live: { nodes: Sources; bank: Bank } | undefined
  let cold = true
  let cancel: (() => void) | undefined
  function release() {
    cancel = undefined
    live?.bank.detach()
    live?.nodes.stop()
    live = undefined
  }
  return {
    update(s: AudioDesign, level: number) {
      const initial = cold
      cold = false
      if (!level) {
        if (live) {
          live.bank.tune(s, live.nodes.set)
          cancel ??= afterFade(ctx, 0.5, release)
        }
        return
      }
      cancel?.()
      cancel = undefined
      const fresh = !live
      if (!live) {
        const nodes = audioNodes(ctx)
        nodes.begin()
        live = { nodes, bank: build(nodes) }
      }
      // At a cold re-entry take the current tuning immediately. Preserve
      // the original opening glide on the first render of a cue.
      live.bank.tune(s, fresh && !initial ? live.nodes.initialize : live.nodes.set)
    },
    close() {
      cancel?.()
      release()
    },
  }
}

/** Optional per-deck patch point for hosts that route native generators
 * independently from clips and external players sharing the same inserts. */
type SourceInputs = Record<Bus, GainNode> & { genericStrips?: boolean }
export type SourcePatch = (strips: Record<Bus, GainNode>) => SourceInputs

export function createStudio(
  ctx: AudioContext | OfflineAudioContext,
  destination: AudioNode = ctx.destination,
  shared?: ReturnType<typeof soundLibrary>,
  edge?: EdgeReader,
  readKey?: KeyReader,
  ceiling?: () => number | undefined,
  sharedLevel?: () => number | undefined,
  patchSources?: SourcePatch,
) {
  const library = shared ?? soundLibrary(ctx)
  const pending = new AbortController()
  const nodes = audioNodes(ctx)
  const { set, gain, filter, oscillator, slowly } = nodes
  function saturate() {
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 2) * 0.5)
    return limiter
  }

  // A voice can reach sum twice, directly and via a tape return. Master tone, deck
  // inserts and the peak guard act on that combined signal before it reaches the
  // live crossfader.
  const sum = gain(1)
  const output = gain(0)
  const tape = tapeRack(nodes, sum, undefined, readKey, library, !!patchSources)
  // The original scene graph needs no extra post-insert splitters.
  const mixer = createMixer(nodes, sum, tape.b.input, output, tape, readKey, !!patchSources)
  const inputs: SourceInputs = patchSources?.(mixer.inputs) ?? mixer.inputs
  const panFord = mixer.strip('PanFord')
  const tail = createTail(nodes, panFord.balance, panFord.output)
  // The Master tone and peak guard that the other strips share would bend
  // its sines and pull a deep note down whenever the water is loud. The strip
  // joins behind them and the fixed Master Tone and EQ+ stages. SoundMixer
  // can move the rack's Tape and EQ across the fader to include this bass.
  // The deck's Master level is there from the start. Fading in with the
  // water softens the first note.
  const bass = gain(0)
  let bassFirst = true
  // A numbered music strip must traverse the same master chain as its peers.
  if (!inputs.genericStrips) mixer.setMainPath('PanFord', bass)
  const headroom = bassHeadroom(nodes, bass, output, destination)
  const beats: BeatStep[] = []
  const timeline = new PulseClock(({ step, swung, seconds, swing }, clock) => {
    const s = pulseDesign(step, swing)
    instruments.recover(s, step, swung, seconds, clock)
    drumPulse(s, step, swung, seconds, clock)
    if (s.audioBeatDevil) rememberBeat(beats, s, step, instruments.lastTekher, (clock - swung) / seconds)
  })
  const parts = voiceGuard()
  const instruments = createVoiceRack(nodes, inputs, library.voices, timeline, edge)
  // Keep each cue's peak guard and listener gain at the original handoff.
  // SoundMixer owns the common inserts after the two cues have mixed.
  const guard = saturate()
  guard.connect(output).connect(destination)
  const tone = analogStage(nodes, 'Master', sum)
  const master = createInsert('Master', tone.output, guard, readKey, undefined, library)
  const defaultDeck = masterEffects.slice(0, 2)
  let deckOrder: readonly RackEffect[] | undefined
  function setMasterOrder(order: readonly RackEffect[], stagger = false, hold = 0) {
    deckOrder = order
    if (stopRefill !== undefined) master.updateMaster(design, order, hold ? { hold } : stagger)
  }

  // The tide belongs to Falls. The recorder has its own envelope and mic rack.
  const wave = oscillator(0.12)
  const swell = gain(0)
  const brightness = gain(0)
  wave.connect(swell)
  wave.connect(brightness)
  function waterStrip(bus: AudioNode) {
    const inlet = gain(1)
    const foam = slowly(filter('lowpass', 5200), 'frequency')
    swell.connect(inlet.gain)
    brightness.connect(foam.frequency)
    inlet.connect(foam).connect(bus)
    return { inlet, foam }
  }
  const falls = waterStrip(inputs.Falls)
  const water = falls.inlet
  const noise = library.noise
  const kits = rivetKits(nodes, library.rivet)
  const percussion = createPercussion(nodes, noise, inputs.Rings)
  const infinity = createInfinity(nodes, inputs.Infinity, timeline)
  const sequencer = createSequencer(nodes, inputs.Synth, edge)
  let chant: ReturnType<typeof createChant> | undefined
  let lastChant = 0
  let carrierPair: ReturnType<typeof createCarrier> | undefined
  function loop(buffer: AudioBuffer, rate: number) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = rate
    return nodes.track(source)
  }
  const deep = loop(noise, 0.78)
  const wind = loop(noise, 1.16)
  deep.loopStart = wind.loopStart = library.start
  // Without an end, Firefox and Safari ignore the start and replay the seam.
  deep.loopEnd = wind.loopEnd = noise.duration
  deep.start(0, deep.loopStart)
  wind.start(0, 1.1)
  const cascade = whitewater(nodes, deep, wind, water)
  const field = gain(0)
  const { substitute } = cascade
  substitute.connect(field).connect(inputs.Field)
  const waterPlayer = createFieldPlayer(nodes, library.fields, field, substitute)
  let sample = noise
  const ready = library.recording.then((clip) => {
    if (clip && !pending.signal.aborted) sample = clip.buffer
  })

  const metal = gain(0)
  metal.connect(inputs.Metal)
  const metalBank = oscillatorBank(ctx, ({ oscillator, gain, filter }) => {
    const ring = gain(0)
    const carrier = oscillator(620, 'triangle')
    const resonance = slowly(filter('bandpass', metalCenter), 'frequency')
    resonance.Q.value = metalDials.defaults.audioMetalFocus
    const sweep = oscillator(metalDials.defaults.audioMetalRate)
    const sweepDepth = gain(metalDials.defaults.audioMetalDepth)
    sweep.connect(sweepDepth).connect(resonance.frequency)
    oscillator(3.31).connect(gain(84)).connect(carrier.frequency)
    carrier.connect(ring.gain)
    wind.connect(resonance).connect(ring).connect(metal)
    return {
      tune(s, adjust) {
        adjust(carrier.frequency, s.audioMetalRatio * s.audioRoot)
        adjust(resonance.Q, s.audioMetalFocus)
        adjust(sweep.frequency, s.audioMetalRate)
        adjust(sweepDepth.gain, s.audioMetalDepth)
      },
      detach() {
        wind.disconnect(resonance)
        ring.disconnect()
      },
    }
  })

  // Slowly overlapping voices breathe at incommensurate rates. Two adjacent
  // fundamentals beat against one another as the detune control opens.
  const pad = gain(0)
  const padEntry = new BarEntry(pad.gain, timeline, .035, nodes.start)
  pad.connect(inputs.Drone)
  const padBank = oscillatorBank(ctx, ({ oscillator, gain, pan }) => {
    const voices = [1, 1, 1.5, 2, 2.25, 3.75].map((ratio, i) => {
      const o = oscillator(110 * ratio, i === 2 ? 'triangle' : 'sine')
      const motion = oscillator(0.02)
      const envelope = gain(0.55)
      motion.connect(gain(0.44)).connect(envelope.gain)
      const position = pan((i % 2 ? 1 : -1) * (0.22 + i * 0.12))
      o.connect(envelope).connect(position).connect(pad)
      return { o, motion, ratio, position }
    })
    return {
      tune(s, adjust) {
        voices.forEach(({ o, motion, ratio }, i) => {
          adjust(o.frequency, chordPitch(s, s.audioRoot * ratio), 0.12)
          adjust(o.detune, (i % 2 ? -1 : 1) * s.audioDetune * (1 - i * 0.12))
          adjust(motion.frequency, (1 + Math.sqrt(i + 1) * 0.7) / s.audioDrift)
        })
      },
      detach() {
        for (const { position } of voices) position.disconnect()
      },
    }
  })

  const drums = gain(0)
  const bells = gain(0)
  const grains = createGrains(nodes, falls.foam, inputs.Grains, () => sample, library)
  drums.connect(inputs.Drums)
  bells.connect(inputs.Bells)
  const strikeOutput = noteOutputs(nodes)
  function strike(
    bus: AudioNode,
    time: number,
    start: number,
    end: number,
    duration: number,
    level: number,
    x = 0,
  ) {
    const o = ctx.createOscillator()
    const amp = strikeOutput(o, bus, time + duration, x)
    o.frequency.setValueAtTime(start, time)
    o.frequency.exponentialRampToValueAtTime(end, time + duration * 0.55)
    amp.setValueAtTime(0, time)
    amp.linearRampToValueAtTime(level, time + 0.003)
    amp.exponentialRampToValueAtTime(0.0001, time + duration)
    o.start(time)
    o.stop(time + duration)
  }
  const plunk = impactBubbles(edge, (delay, start, end, duration, level) =>
    strike(water, ctx.currentTime + 0.004 + delay, start, end, duration, level))
  const hammer = forgeBell((first, last, seconds, level, position) =>
    strike(inputs.Bells, ctx.currentTime + 0.004, first, last, seconds, level, position),
    edge,
  )
  function hit(time: number, snare: boolean, level: number) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const amp = gain(0)
    const length = (snare ? 0.18 : 0.055) * design.audioBreakDecay
    const pitch = design.audioBreakRate
    amp.gain.setValueAtTime(0, time)
    amp.gain.linearRampToValueAtTime(level, time + 0.001)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + length)
    src
      .connect(filter('highpass', Math.min(ctx.sampleRate*.46,(snare ? 780 : 5400)*pitch)))
      .connect(amp)
      .connect(drums)
    src.start(time, Math.random() * 3, length)
    if (snare) strike(drums, time, 232*pitch, 164*pitch, .105*design.audioBreakDecay, .29*level/.85)
  }
  const harmony = moodScore()
  let room: AreaResponse | undefined
  let written: SoundScene = audioDefaults
  let currentBar = 0
  let design = audioDefaults
  let wildlife: ReturnType<typeof wildlifeVoices> | undefined
  let fire: ReturnType<typeof createFire> | undefined
  let machine: ReturnType<typeof createNoiseMachine> | undefined
  let soundscape: ReturnType<typeof createSoundscape> | undefined
  function pulseDesign(step: number, swing: number) {
    // Scheduled attacks may already belong to the next bar. Do not change
    // the sustained voices until the audio clock reaches that downbeat.
    const bar = Math.floor(step / 16)
    const score = bar === currentBar ? design : harmony(written, bar)
    return swing === score.audioSwing ? score : overlay(score, { audioSwing: swing })
  }
  function drumPulse(s: AudioDesign, step: number, time: number, tick: number, clock = time) {
    if (s.audioBeat) parts.run('Drums', () => {
      playBreak(s, step, (voice, fraction, level) => {
        const due = time + fraction * tick
        if (due < clock) return
        if (!level || kits.play(voice, drums, due, s.audioBreakRate, s.audioBreakDecay, level, step % 4 ? .35 : -.35)) return
        if (voice === 0) strike(drums, due, 157 * s.audioBreakRate, 44 * s.audioBreakRate, .25 * s.audioBreakDecay, .83 * level)
        else hit(due, voice === 1, (voice === 1 ? .85 : .416) * level)
      })
    })
  }
  function pulse(step: number, time: number, tick: number, swing: number) {
    const s = pulseDesign(step, swing)
    const j = step % 16
    if (!j) padEntry.downbeat(time)
    instruments.pulse(s, step, time, tick)
    if (s.audioEuclid) parts.run('Rings', () => percussion.pulse(s, step, time))
    if (s.audioSynth) parts.run('Synth', () => sequencer.pulse(s, step, time, tick))
    if (s.audioPulse) parts.run('Choir and birds', () => soundscape?.pulse(s, step, time))
    drumPulse(s, step, time, tick)
    if (s.audioBeatDevil) rememberBeat(beats, s, step, instruments.lastTekher)
    if (s.audioBells && (step % 13 === 0 || (j === 6 && Math.random() < 0.5))) parts.run('Bells', () => {
      const ratio = [2, 3, 4.5, 5, 4, 6, 3][Math.floor(step / 13) % 7]!
      const f = chordPitch(s, s.audioRoot * ratio)
      const x = ((Math.random() * 2 - 1) * s.audioBellWidth) / 100
      strike(bells, time, f, f, 2.6, 0.37, x)
      strike(bells, time, f * 2.71, f * 2.71, 0.54, 0.1, x)
    })
  }

  // Schedule on the audio clock, independently of GPU frame rate. Skip
  // missing intervals after a background tab wakes instead of playing a burst.
  let nextDrop = 0
  let stopRefill: (() => void) | undefined
  let silentFrom = 0
  function schedule(clock = ctx.currentTime, origin?: number) {
    // Leave 8 ms to start a note on the audio thread. Both bounds are absolute
    // AudioContext seconds. One sixteenth note takes (60 seconds per minute / BPM) / 4,
    // hence the 15 in tick.
    const now = clock + 0.008
    const horizon = now + scheduleAhead
    const s = design
    const tick = 15 / s.audioTempo
    parts.run('Field', () => waterPlayer.schedule(s))
    parts.run('Choir and birds', () => soundscape?.schedule(s, now, horizon))
    parts.run('Wildlife', () => wildlife?.schedule(s, now, horizon))
    parts.run('Fire', () => fire?.schedule(s, now, horizon))
    parts.run('Chant', () => chant?.schedule(s, now, horizon))
    instruments.schedule(s, now, horizon)
    if (stopRefill === undefined) {
      // Restore only the voice rack's queued strikes and pending Strata
      // entrance. Other strips keep their scheduled nodes across a pause.
      for (const p of timeline.resume(clock, origin ?? now)) {
        if (p.step % 16 === 0) padEntry.downbeat(p.time)
        const score = pulseDesign(p.step, p.swing)
        instruments.pulse(score, p.step, p.swung, p.seconds)
        if (score.audioBeatDevil) rememberBeat(beats, score, p.step, instruments.lastTekher)
      }
    }
    timeline.schedule(clock, horizon, tick, s.audioSwing,
      ({ step, seconds, swing, swung }) => pulse(step, swung, seconds, swing),
      ({ step, time, seconds }) => parts.run('Grains', () => grains.pulse(s, step, time, seconds, clock)),
    )
    if (stopRefill && s.audioBeatDevil) mixer.updateDry(beatMix(s, timeline.at(clock), beats))
    parts.run('Infinity', infinity.schedule)
    nextDrop = Math.max(nextDrop, now)
    if (s.audioDrops) parts.run('Drops', () => {
      while (nextDrop < horizon) {
        // For uniform U in [0,1), P(U² ≤ x) = √x on that interval. Half the drops
        // start below 470 + 2100/4 = 995 Hz. The mean is higher, 1170 Hz, since
        // E[U²] = 1/3.
        const f = 470 + Math.random() ** 2 * 2100
        strike(
          water,
          nextDrop,
          f,
          f * 1.46,
          0.048 + Math.random() * 0.074,
          0.045 + Math.random() * 0.09,
          2 * Math.random() - 1,
        )
        // The numerator averages 1. With Drops at 50, the mean gap is 1/7 s and
        // the long-run rate is seven drops per second. The shortest gap is a
        // quarter of that mean.
        nextDrop += (0.25 + 1.5 * Math.random()) / (0.5 + s.audioDrops * 0.13)
      }
    })
    parts.run('Grains', () => grains.schedule(s, now, horizon))
  }

  function silence() {
    // Stop the notes and close the output before anything that can fail.
    const playing = stopRefill !== undefined
    if (playing) silentFrom = ctx.currentTime + nodes.lead + 0.18
    stopRefill?.()
    stopRefill = undefined
    set(output.gain, 0, 0.018, 0, 0)
    parts.end('Infinity', infinity.stop)
    parts.end('PanFord', tail.clear)
    parts.end('Drone', () => padEntry.pause(ctx.currentTime))
    instruments.silence()
    beats.length = 0
    room = undefined
    master.scope.monitor()
    if (!playing) return
    parts.end('Chant', () => chant?.reset())
    parts.end('Grains', grains.pause)
    tape.silence(() => {
      master.silence()
      mixer.silence()
    })
  }
  function updateScene(
    scene: SoundScene,
    sceneTime: number,
    area?: AreaResponse,
    timing?: MixTiming,
    origin?: number | (() => number),
  ) {
    written = scene
    currentBar = Math.max(0, Math.floor(timeline.stepAt(ctx.currentTime) / 16))
    const mix = sharedLevel?.()
    const s = atDrive(harmony(scene, currentBar), mix)
    design = s
    kits.update(s.audioBeat ? s.audioBreakKit : 0)
    if (stopRefill === undefined && ctx.currentTime >= silentFrom) nodes.begin()
    room = area
    mixer.update(s.audioBeatDevil ? beatMix(s, timeline.at(ctx.currentTime), beats) : s, timing, area)
    tone.update(s)
    const standalone = s.effectChains?.Master
    const order = deckOrder ?? (standalone && !sameOrder(standalone, masterEffects) ? standalone : defaultDeck)
    master.updateMaster(s, order, false, area)
    parts.run('Rings', () => percussion.update(s))
    parts.run('Synth', () => sequencer.update(s))
    parts.run('Infinity', () => infinity.update(s))
    instruments.update(s, sceneTime)
    if (s.audioCarrier) {
      carrierPair ??= parts.build('Carrier', () => createCarrier(nodes, inputs.Carrier, s))
      parts.run('Carrier', () => carrierPair?.update(s))
    } else if (carrierPair) {
      parts.end('Carrier', carrierPair.stop)
      carrierPair = undefined
    }
    if (s.audioChant) {
      chant ??= parts.build('Chant', () => createChant(nodes, noise, inputs.Chant))
      lastChant = ctx.currentTime
    } else if (chant && ctx.currentTime - lastChant > 1) {
      parts.end('Chant', chant.stop)
      chant = undefined
    }
    parts.run('Chant', () => chant?.update(s))
    if (s.audioChoir || s.audioCalls || s.audioPulse || s.audioMacaw)
      soundscape ??= parts.build('Choir and birds', () => createSoundscape(nodes, inputs, wind, edge))
    parts.run('Choir and birds', () => soundscape?.update(s, stopRefill === undefined))
    if (s.audioCrickets || s.audioBirdsong) wildlife ??= parts.build('Wildlife', () => wildlifeVoices(nodes, inputs, library.birds))
    parts.run('Wildlife', () => wildlife?.update(s))
    if (s.audioFlame || s.audioTimber || s.audioEmbers)
      fire ??= parts.build('Fire', () => createFire(nodes, noise, wind, inputs.Fire))
    parts.run('Fire', () => fire?.update(s))
    if (s.audioNoiseMachine)
      machine ??= parts.build('Noise Machine', () => createNoiseMachine(nodes, deep, wind, inputs.NoiseMachine))
    parts.run('Noise Machine', () => machine?.(s))
    // A mapped zero is a measurement. With full response it closes the water
    // inputs. An unassigned zero leaves gain at unity and tone at its .65 pivot.
    const linked = !!s.routes?.audioWaterInput || s.audioWaterInput > 0
    const intensity = linked ? s.audioWaterInput / 100 : .65
    const response = linked ? mixResponse(s, intensity) : 1
    // Every master volume passes here, whichever scene, mapping, macro or
    // transition supplied it. The listener's own limit has the last word.
    // It drops to that at once: a scene left at full level must not carry over.
    const most = mix ?? ceiling?.() ?? Infinity
    const level = mix ?? Math.min(s.audioLevel, most)
    const loudness = deckLoudness({ audioLevel: level })
    const drop = (param: AudioParam) => param.value > 0.014 * most ? levelDrop : undefined
    // A song can have a hit on its very first sample. Its strips are still silent
    // here, so they open at once. The scene's own water keeps its soft entry.
    const open: typeof set = bassFirst && inputs.genericStrips ? nodes.initialize : set
    open(output.gain, loudness, drop(output.gain), 0, inputs.genericStrips ? mixer.masterStart(output.gain, loudness) : 0)
    // The voice closes itself when sound stops, so this stays at its level.
    if (bassFirst) nodes.initialize(bass.gain, loudness)
    else set(bass.gain, loudness, drop(bass.gain))
    bassFirst = false
    parts.run('PanFord', () => {
      headroom.update(s.audioPanFord > 0, level)
      if (!inputs.genericStrips) tail.update(s, instruments.echo('PanFord'))
    })
    set(wave.frequency, 1 / s.audioCycle)
    set(swell.gain, response * s.audioSwell * 0.005)
    const color = waterTone(s)
    const cutoff = 7200 * (1 - color) + color * (2100 + 7000 * intensity)
    set(falls.inlet.gain, response * (1 - s.audioSwell * 0.005))
    set(falls.foam.frequency, cutoff)
    set(brightness.gain, cutoff * s.audioSwell * 0.006)
    parts.run('Falls', () => cascade.update(s, intensity, 1))
    parts.run('Drops', () => plunk(s, stopRefill === undefined))
    parts.run('Field', () => waterPlayer.update(s, area))
    set(field.gain, response * s.audioField * 0.01)
    parts.run('Grains', () => grains.update(s))
    parts.run('Drone', () => {
      padBank.update(s, s.audioPad)
      padEntry.update(s.audioPad * 0.0016, s.audioPadEnter, ctx.currentTime)
    })
    parts.run('Metal', () => metalBank.update(s, s.audioNoise))
    set(metal.gain, s.audioNoise * 0.037 * (0.67 + 0.0033 * s.audioNoise))
    open(drums.gain, s.audioBeat * 0.01)
    open(bells.gain, s.audioBells * 0.011)
    parts.run('Bells', () => hammer(s, stopRefill === undefined))
    if (stopRefill === undefined) {
      // Finish building the graph before choosing the opening pulse.
      const start = typeof origin === 'function' ? origin() : origin
      schedule(ctx.currentTime, start)
      stopRefill = 'startRendering' in ctx ? () => {} : library.onRefill(schedule)
    }
  }
  function close() {
    parts.end('PanFord', tail.close)
    parts.end('PanFord', headroom.close)
    silence()
    pending.abort()
    parts.end('Chant', () => chant?.stop())
    parts.end('Carrier', () => carrierPair?.stop())
    parts.end('Wildlife', () => wildlife?.close())
    parts.end('Field', waterPlayer.close)
    instruments.close()
    parts.end('Drone', padBank.close)
    parts.end('Metal', metalBank.close)
    nodes.stop()
    parts.end('Grains', grains.close)
    mixer.close()
    tape.close()
    master.close()
    tone.close()
    output.disconnect()
    bass.disconnect()
    if (!shared) library.close()
  }
  const meterLevels: MeterReader = (id, stage) => {
    if (stopRefill === undefined) return noSignal
    if (id !== 'Master' || !stage) return mixer.meterLevels(id, stage)
    if (isOutputStage(stage)) return noSignal
    // Master tone is upstream of the deck's movable insert path.
    return mixer.readTap(stage === 'Source' ? sum : master.tap(stage, mixer.releaseTap))
  }
  return {
    get ready() { return Promise.all([ready, wildlife?.ready, kits.ready, waterPlayer.ready, tape.ready, grains.ready, tone.ready, mixer.ready, master.ready, instruments.ready, tail.ready, headroom.ready]).then(() => undefined) },
    debugState: () => ({
      running: stopRefill !== undefined,
      loadedVoices: instruments.loadedVoices,
      ...debugSound(design),
    }),
    get timing(){return mixer.timing},
    get masterSeconds() { return master.seconds },
    get area() { return room },
    align: mixer.align,
    readVoice(id: MonitoredVoice): VoiceReading | undefined {
      if (id === 'BeatDevil') return stopRefill === undefined || !design.audioBeatDevil ? undefined : { time: ctx.currentTime, beats }
      if (id === 'Strata') {
        const time = ctx.currentTime
        return stopRefill !== undefined && padEntry.waiting(time) ? { time, waiting: true } : undefined
      }
      if (id === 'Chant') return stopRefill === undefined ? undefined : chant?.read()
      if (id === 'Synth') return stopRefill === undefined ? undefined : sequencer.read()
      return instruments.read(id)
    },
    /** Every new scene asks for this, also one that plays on in this deck. */
    clearTail() {
      tail.clear()
      parts.restart()
      instruments.restart()
    },
    /** PAN•FORD plays, or its last echo still rings. */
    get bass() { return design.audioPanFord > 0 || tail.rings },
    playVoice: instruments.play,
    beginVoice: instruments.begin,
    insert:mixer.insert,
    /** An effect outside the strips that is switched on and has no processor: on the part of
     * the Master that belongs to this deck, such as Tape, or the Reverb of Return B. */
    get missing(): { device: string; id: TrackId } | undefined {
      const device = master.missing
      if (device) return { device, id: 'Master' }
      return tape.b.effect.lost ? { device: 'Reverb', id: 'TapeB' } : undefined
    },
    hapticStrip: mixer.strip,
    setMasterOrder,
    tapeMeter: (id: TapeId) => id === 'Tape' ? master.tape : tape.read(id),
    tapMeter: tape.a.effect.readTaps,
    roomValves: (id?: TrackId) => id === 'Master' ? master.roomValves
      : id ? mixer.insert(id)?.roomValves : tape.b.effect.readValves(),
    grainMeter: grains.meter,
    readField: () => stopRefill === undefined ? undefined : waterPlayer.read(),
    holdGrain: (pitch: number) => stopRefill === undefined ? undefined : grains.hold(design, pitch),
    inputs: mixer.inputs,
    // A live single-deck host may move the existing controls between frames.
    // Master stays before the output guard. Never change the post-limiter trim
    // or the signal level feeding an active level-sensitive master insert.
    manualMix(key: string, value: number) {
      if (!inputs.genericStrips || !stopRefill || design.audioBeatDevil) return false
      if (key !== 'audioLevel') return mixer.manual(key, value)
      if (master.processing || sharedLevel?.() !== undefined) return false
      const level = deckLoudness({ audioLevel: Math.min(value, ceiling?.() ?? 100) })
      nodes.manual(output.gain, level, 0.004, mixer.masterStart(output.gain, level))
      return true
    },
    submix: mixer.submix,
    connectTap: mixer.connectTap,
    tapSeconds: mixer.tapSeconds,
    schedule,
    updateScene,
    update(_flow: number, _distance: number, ...args: Parameters<typeof updateScene>) {
      updateScene(...args)
    },
    output,
    silence,
    close,
    breakEntry: (next: SoundScene) => stopRefill === undefined ? undefined : infinityEntry(timeline, ctx.currentTime, design, next),
    get beat() { return stopRefill === undefined ? undefined : timeline.beat(ctx.currentTime) },
    readStep: () => stopRefill === undefined ? -1 : timeline.stepAt(ctx.currentTime),
    readBeat: () => stopRefill === undefined ? undefined : timeline.beatAt(ctx.currentTime),
    readTick: () => stopRefill === undefined ? undefined : timeline.at(ctx.currentTime),
    // A control frame can catch up several ticks. Measure all their ages
    // from one instant, even as the audio context advances during the loop.
    readPulse() {
      if (stopRefill === undefined) return undefined
      const anchor = ctx.currentTime
      return (secondsAgo: number) => timeline.at(anchor - secondsAgo)
    },
    meterLevels,
    eqScope: master.scope,
    spectrum: mixer.spectrum,
    scopeTap: mixer.scopeTap,
    monitor: mixer.monitor,
  }
}
