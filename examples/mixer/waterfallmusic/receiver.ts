import { addDrum, preparedSample } from '@waterfallsim/studio/scene/legowelt'
import { MusicWindow as DetectorWindow } from '@waterfallsim/studio/scene/music-follow'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { standardA, lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { wf33, wf33Sounds, type Wf33Key } from '@waterfallsim/studio/scene/wf33-design'
import { wf33Kernel, wf33Shape, wf33Rows, wf33Frame } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Way, wf33Blend } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import {
  modulate,
  respectSourcePower,
  type ChainSignal,
  type MappingEdit,
} from '@waterfallsim/studio/scene/modulation'
import { ChainFollower } from '@waterfallsim/studio/scene/input-detector'
import type { MidiEvent, StepSequence } from '@waterfallmusic/sdk/sequence'

const rate = 48000
const block = 32
type Note = { pitchedSource?: number; start: number; note: number; velocity: number; duration: number }
export function decodePart(channel: number, events: readonly MidiEvent[]) {
  let volume = 100,
    expression = 127,
    pan = 64,
    program = 0
  const notes: Note[] = []
  const down = new Map<number, Note>()
  for (const {
    seconds,
    bytes: [status, key, value],
    voice,
    drum,
    pitchedSource,
  } of events) {
    if (drum || (status & 15) !== channel - 1) continue
    switch (status >> 4) {
      case 12:
        program = key
        break
      case 11:
        if (key === 7) volume = value!
        if (key === 11) expression = value!
        if (key === 10) pan = value!
        break
      case 9: {
        const hit = {
          ...(pitchedSource ? { pitchedSource } : {}),
          start: seconds,
          note: key,
          velocity: value!,
          duration: 0,
        }
        down.set(voice!, hit)
        notes.push(hit)
        break
      }
      case 8: {
        const hit = down.get(voice!)
        if (hit) hit.duration = seconds - hit.start
        down.delete(voice!)
      }
    }
  }
  return { volume, expression, pan, program, notes }
}

/** Dedicated Drums strip. Channel CCs and per-track effects have the same
 * semantics as the note receivers. Generator notes keep their own pad map. */
export function renderDrums(score: StepSequence) {
  const hits = score.messages().filter(e => e.drum)
  if (!hits.length) return
  const length = Math.ceil((score.seconds + 1) * rate)
  const buffer = new AudioBuffer({ numberOfChannels: 2, sampleRate: rate, length })
  for (const { seconds, bytes, drum } of hits) {
    const channel = score.channel((bytes[0] & 15) + 1)
    const strength = (bytes[2]! * channel.volume * channel.expression) / 127 ** 3
    const pan = (channel.pan - 64) / (channel.pan < 64 ? 64 : 63)
    const at = Math.round(seconds * rate)
    for (const ear of [0, 1]) {
      const balance = Math.min(1, 1 + (ear ? pan : -pan))
      addDrum(
        buffer.getChannelData(ear),
        rate,
        at,
        drum!.kit,
        drum!.pad,
        strength * balance,
        0,
        drum!.duration,
      )
    }
  }
  for (const ear of [0, 1]) {
    const signal = buffer.getChannelData(ear)
    for (let i = 0; i < length; i++) signal[i] = Math.tanh(signal[i]!)
  }
  return buffer
}

/** One WF-33 MIDI input. Program 0–3 selects its four sounds. Unknown programs
 * leave it on the local patch. CCs scale the voice before it enters Mixer. */
export class Wf33Receiver extends EventTarget {
  private input = 1
  private concert = standardA
  private patch: Settings = { ...defaults, audioWf33: 64, depthA: 35, depthB: 35, depthC: 35, depthD: 35 }
  constructor(
    readonly sequence: StepSequence & {
      readonly hasAutomation?: boolean
      automate?(out: Settings, seconds: number, input: ChainSignal, base: Settings): void
    },
  ) {
    super()
  }
  get channel() {
    return this.input
  }
  get tuning() {
    return this.concert
  }
  get authoredSound() {
    return this.patch.audioWf33Sound
  }
  get authored() {
    return structuredClone(this.patch)
  }
  get settings() {
    const pc = this.sequence.channel(this.input).program
    return {
      ...this.patch,
      tempo: this.sequence.tempo,
      audioTempo: this.sequence.tempo,
      audioWf33Sound: pc < wf33Sounds.length ? pc : this.patch.audioWf33Sound,
    }
  }
  /** Share the full routing matrix with a desk. Individual edit methods
   * still validate incoming patch and channel data for standalone use. */
  setScene(settings: Settings) {
    this.patch = structuredClone(settings)
    this.changed()
  }
  private changed() {
    this.dispatchEvent(new Event('change'))
  }
  receive(channel: number) {
    this.sequence.channel(channel)
    this.input = channel
    this.changed()
  }
  tuneA(hz: number) {
    if (!Number.isFinite(hz) || hz < lowestA || hz > highestA)
      throw RangeError('Concert A must be 400–480 Hz')
    this.concert = hz
    this.changed()
  }
  tune(patch: Partial<Settings>) {
    const values: Partial<Settings> = {}
    for (const [id, value] of Object.entries(patch)) {
      if (id === 'audioMixWf33Mute') {
        values.audioMixWf33Mute = Number(!!value)
        continue
      }
      if (!Object.hasOwn(wf33.controls, id)) continue
      const key = id as Wf33Key
      const [, min, max] = wf33.controls[key]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
        throw RangeError(id)
      values[key] = value
    }
    if (values.audioWf33Sound !== undefined)
      this.sequence.setChannel(this.input, { program: Math.round(values.audioWf33Sound) })
    this.patch = { ...this.patch, ...values }
    this.changed()
  }
  connect(key: Parameter, bit: number, on: boolean) {
    if (!Object.hasOwn(wf33.controls, key)) throw RangeError(key)
    this.patch = { ...this.patch, ...setConnection(this.patch, key, bit, on) }
    this.changed()
  }
  route(edit: MappingEdit) {
    if (!Object.hasOwn(wf33.controls, edit.key)) throw RangeError(edit.key)
    this.patch = { ...this.patch, ...editRoute(this.patch, edit) }
    this.changed()
  }
  describe() {
    const s = this.settings
    return {
      input: this.channel,
      concertA: this.concert,
      programs: wf33Sounds.map(p => p.name),
      controls: wf33.controls,
      values: Object.fromEntries(Object.keys(wf33.controls).map(k => [k, s[k as Wf33Key]])),
      routes: structuredClone(s.routes),
      amounts: structuredClone(s.routeAmounts),
      ranges: structuredClone(s.routeRanges),
    }
  }
  /** A stable identity for an unmodulated patch. Conservatively refresh
   * dynamic sounds since a route can depend on any other Studio control. */
  staticPatch(scene = this.settings) {
    if (
      this.sequence.hasAutomation ||
      scene.px24?.on ||
      scene.octopus?.mix ||
      scene.octopus?.targets.length ||
      Object.keys(scene.routes).some(key => key === 'audioRoot' || key.startsWith('audioWf33'))
    )
      return
    return JSON.stringify([this.input, this.concert, scene.audioWf33, scene.audioRoot, wf33Frame(scene)])
  }
  render(sidechain?: AudioBuffer, scene = this.settings, beforeMixer = false) {
    const score = this.sequence
    const { volume, expression, pan, notes } = decodePart(this.input, score.messages())
    const s = scene
    const sixteenth = 15 / score.tempo
    const length = Math.ceil(((score.seconds + 1.5) * rate) / block) * block
    const buffer = new AudioBuffer({ numberOfChannels: 2, sampleRate: rate, length })
    // The scene score never seeds a pattern. An empty or filtered input is silent.
    if (!notes.length || (!beforeMixer && s.audioMixWf33Mute) || !volume || !expression) return buffer
    const frame = (settings: Settings) => ({
      ...wf33Frame(settings),
      root: (this.concert * settings.audioRoot) / 110,
    })
    let last = frame(s)
    const synth = wf33Kernel(rate, wf33Shape, wf33Rows(), last, tableNames.map(wf33Table), wf33Way, wf33Blend)
    synth.time(0, 1 / (16 * last.bars * sixteenth))
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1)
    const detector = new ChainFollower()
    const bands = [new ChainFollower(), new ChainFollower(), new ChainFollower()]
    const analysis = sidechain ? new DetectorWindow(sidechain.sampleRate, 0) : undefined
    const rateRatio = (sidechain?.sampleRate ?? rate) / rate
    const a = sidechain?.getChannelData(0)
    const b = sidechain && sidechain.numberOfChannels > 1 ? sidechain.getChannelData(1) : a
    const sc: ChainSignal = {
      get value() {
        return (detector.level * s.chainDepth) / 100
      },
      lane: id => ((bands[id - 1]?.level ?? 0) * s.chainDepth) / 100,
    }
    const cards = notes.some(n => n.pitchedSource) ? new Float32Array(length) : undefined
    let next = 0
    const gain = (volume * expression) / (127 * 127)
    const balance = (pan - 64) / (pan < 64 ? 64 : 63)
    let level = s.audioWf33 / 100
    const routed = this.staticPatch(s) === undefined
    const stride = 800
    for (let i = 0; i < length; i += block) {
      if (routed && i % stride === 0) {
        // Use only the preceding block of the dry recording. A 44.1 kHz
        // sidechain and a 48 kHz oscillator share time, never frame indices.
        if (analysis && a && b && i > 0) {
          const start = Math.round((i - stride) * rateRatio),
            end = Math.round(i * rateRatio)
          const read = (ear: Float32Array) => {
            if (end <= ear.length) return ear.subarray(start, end)
            const padded = new Float32Array(end - start)
            padded.set(ear.subarray(start, end))
            return padded
          }
          analysis.readPCM(s, read(a), read(b), i / rate, stride / rate, detector, bands)
        }
        const live = modulate(s, i / rate, sc)
        score.automate?.(live, i / rate, sc, s)
        respectSourcePower(s, live)
        const current = frame(live)
        synth.update(current, current.sound !== last.sound)
        if (current.bars !== last.bars)
          synth.time(i / (rate * 16 * current.bars * sixteenth), 1 / (16 * current.bars * sixteenth))
        last = current
        level = live.audioWf33 / 100
      }
      while (next < notes.length && Math.round((notes[next]!.start * rate) / block) * block <= i) {
        const hit = notes[next++]!
        if (hit.pitchedSource && cards) {
          const { signal, rate: hz, root } = preparedSample(hit.pitchedSource - 1)
          const stride = (hz / rate) * (last.root / 440) * 2 ** ((hit.note - root) / 12)
          const start = Math.round(hit.start * rate)
          const end = Math.min(
            length - start,
            Math.ceil((signal.length - 1) / stride),
            Math.round(hit.duration * rate),
          )
          for (let a = 0; a < end; a++) {
            const pos = a * stride,
              b = Math.floor(pos)
            const sample = signal[b]! + (signal[b + 1]! - signal[b]!) * (pos - b)
            cards[start + a] =
              cards[start + a]! + sample * (hit.velocity / 127) * Math.min(1, a / 48, (end - 1 - a) / 240)
          }
        } else synth.notes([[hit.note - 69, hit.velocity / 127, hit.duration / sixteenth]], sixteenth)
      }
      synth.process(left.subarray(i, i + block), right.subarray(i, i + block))
      for (let j = i; j < i + block; j++) {
        const fade = Math.min(1, (length - 1 - j) / 480)
        const local = cards ? Math.tanh(cards[j]!) : 0
        left[j] = (left[j]! + local) * level * gain * fade * Math.min(1, 1 - balance)
        right[j] = (right[j]! + local) * level * gain * fade * Math.min(1, 1 + balance)
      }
    }
    return buffer
  }
}
