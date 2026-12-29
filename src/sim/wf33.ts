/**
 * The voice of the WF-33 in a scene. It keeps the audio thread supplied
 * with notes and settings, and tells the window where the stick is.
 */
import { audioModule } from '@waterfallsim/studio/scene/audio-module'
import { moodOf, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import type { InstrumentVoice, VoiceNodes, VoiceReading } from '@waterfallsim/studio/scene/voice'
import { wf33, wf33BarsOf, wf33PathAt, wf33SoundAt, wf33Sounds, type Wf33Key, type Wf33Settings } from '@waterfallsim/studio/scene/wf33-design'
import { wf33Frame, type Wf33Frame } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Way } from '@waterfallsim/studio/scene/wf33-path'
import { wf33Processor, wf33Source, type Wf33Beat, type Wf33Message } from '@waterfallsim/studio/scene/wf33-processor'
import { wf33Notes, wf33Pitches, wf33Span, wf33UnderWay } from '@waterfallsim/studio/scene/wf33-score'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'

export interface Wf33Reading extends VoiceReading {
  state: 'loading' | 'active' | 'unavailable'
  /** Where the stick is now, right and up, each from -1 to 1. */
  stick: readonly [number, number]
}

const install = audioModule(wf33Source)
const keys = [...(Object.keys(wf33.defaults) as Wf33Key[]), 'audioRoot'] as const
const soundOf = (s: Wf33Settings) => wf33Sounds[wf33SoundAt(s)]!
const partOf = (s: Wf33Settings) => soundOf(s).part
const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** How far round the path is, from 0 to 1, at a time counted in sixteenths. */
export const wf33PhaseAt = (sixteenths: number, s: Wf33Settings) => {
  // At 120 BPM, two bars span 32 sixteenths or four seconds. Step −1 wraps to
  // phase 31/32 and the path advances .25 cycles per second.
  const round = 16 * wf33BarsOf(s)
  return (((sixteenths % round) + round) % round) / round
}

/** The voice rack builds this when Volume first leaves zero. Until then no wave
 * is computed and no code reaches the audio thread. */
export function createWf33({ ctx, gain, set }: VoiceNodes, destination: AudioNode, clock?: PulseClock): InstrumentVoice {
  const bus = gain(0)
  bus.connect(destination)
  const current = {} as Wf33Settings
  const sent = new Set<string>()
  const way = new Float64Array(2)
  const stick: [number, number] = [0, 0]
  const reading: Wf33Reading = { state: 'loading', time: 0, stick }
  let node: AudioWorkletNode | undefined
  let ready: Promise<void> | undefined
  /** Set by a pause. The chord under way has to begin again after it. */
  let resting = true
  let closed = false
  /** The last step sent, including any queued by a restart. The clock may ask for it again. */
  let given = -1
  let playing: Wf33Frame | undefined

  // Prepare the built-in waves and held chord before the first render block.
  // An offline context can reach the end before a new port delivers them.
  let opening: Wf33Message[] | undefined
  function send(message: Wf33Message) {
    if (opening) opening.push(message)
    else node?.port.postMessage(message)
  }
  /** The music's place now, in sixteenths. */
  const place = () => clock?.at(ctx.currentTime) ?? 0
  const sixteenth = () => clock?.points.at(-1)?.seconds ?? 0.125

  function detach() {
    send('close')
    node?.disconnect()
    node?.port.close()
    node = undefined
  }
  function fail() {
    reading.state = 'unavailable'
    detach()
  }
  /** Each wave goes over once, just before the first sound that needs it. */
  function supply() {
    for (const corner of soundOf(current).corners) {
      if (!('table' in corner) || sent.has(corner.table)) continue
      sent.add(corner.table)
      send({ table: tableNames.indexOf(corner.table), copies: wf33Table(corner.table) })
    }
  }
  function beat(when: number, at: number, seconds: number, notes: Wf33Beat['notes']): Wf33Beat {
    return { when, phase: wf33PhaseAt(at, current), pace: 1 / (16 * wf33BarsOf(current) * seconds), sixteenth: seconds, notes: wf33Pitches(current, notes) }
  }
  /** The chord under way, and the steps that were sent ahead of their time. */
  function* restart(): Generator<Wf33Beat> {
    const now = ctx.currentTime
    const at = clock?.at(now)
    const part = partOf(current)
    // At a whole number the step itself is still to come: a pause ends there.
    // ceil(at) − 1 selects the last strictly earlier integer. At 16 it gives 15,
    // but just after 16 it gives 16. Replaying step 16 at both boundaries would
    // double its attack.
    given = at === undefined ? -1 : Math.ceil(at) - 1
    if (at !== undefined) yield { ...beat(now, at, sixteenth(), wf33UnderWay(part, given)), entry: 0.35 }
    for (const { step, time, seconds, swung } of clock?.points ?? []) {
      if (swung < now) continue
      given = Math.max(given, step)
      yield beat(swung, step + (swung - time) / seconds, seconds, wf33Notes(part, step))
    }
  }
  function refresh(enter: boolean) {
    if (!node && !opening) return
    supply()
    const frame = wf33Frame(current)
    // Root usually glides, and the notes go with it. A leap is a new key.
    // .1 octave is 120 cents. A one-semitone edit can glide in either direction.
    // Two semitones already call for a fresh entry.
    const leap = playing && Math.abs(Math.log2(frame.root / playing.root)) > 0.1
    const anew = enter || !playing || playing.sound !== frame.sound || leap
    playing = frame
    send(anew ? { frame, beats: [...restart()] } : { frame })
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      opening = []
      refresh(!resting)
      if (resting) send('rest')
      node = new AudioWorkletNode(ctx, wf33Processor, {
        numberOfInputs: 0, outputChannelCount: [2], processorOptions: { opening },
      })
      opening = undefined
      node.onprocessorerror = fail
      node.connect(bus)
      reading.state = 'active'
    } catch {
      opening = undefined
      fail()
    }
  }

  return {
    get ready() { return ready },
    update(s: Wf33Settings) {
      if (closed) return
      // A different scale in the same key also changes the held chord.
      const enter = resting || moodOf(s) !== moodOf(current)
      const root = writtenRoot(s)
      let turned = enter || root !== current.writtenRoot
      current.writtenRoot = root
      current.audioMood = s.audioMood
      resting = false
      for (const key of keys) {
        if (current[key] === s[key]) continue
        current[key] = s[key]
        turned ||= key !== 'audioWf33'
      }
      set(bus.gain, s.audioWf33 / 100)
      ready ??= start()
      if (turned) refresh(enter)
    },
    pulse(s: Wf33Settings, step, when, duration) {
      if (closed || !node || step <= given) return
      // Swing moves a note, but not the path.
      const point = clock?.points.at(-1)
      const late = point?.step === step ? (when - point.time) / duration : 0
      // A refill can skip the only attack in two bars. Rejoin that chord
      // once, with its remaining length. Never catch up percussive notes.
      const part = partOf(s)
      const offset = step % wf33Span
      const missed = offset && step - offset > given && part === 'Chords'
      const notes = missed ? wf33UnderWay(part, step) : wf33Notes(part, step)
      const next = beat(when, step + late, duration, notes)
      if (missed) next.entry = 0.35
      given = step
      send(next)
    },
    read() {
      reading.time = ctx.currentTime
      const size = current.audioWf33Size / 100
      wf33Way(wf33PathAt(current), wf33PhaseAt(place(), current), way)
      stick[0] = clamp(current.audioWf33X / 100 + size * way[0]!)
      stick[1] = clamp(current.audioWf33Y / 100 + size * way[1]!)
      return reading
    },
    silence() {
      resting = true
      set(bus.gain, 0, 0.02)
      send('rest')
    },
    close() {
      if (closed) return
      closed = true
      detach()
      bus.disconnect()
    },
  }
}
