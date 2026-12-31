import { MusicWindow as DetectorWindow } from '@waterfallsim/studio/scene/music-follow'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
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
import { midiPan } from '@waterfallmusic/sdk/devices/stereo-pan'
import type { MidiEvent, StepSequence } from '@waterfallmusic/sdk/sequence'

const rate = 48000
const block = 32
type Note = { start: number; note: number; velocity: number; duration: number }
type ExpressionChange = { seconds: number; expression: number }

/** Read the setup at a position in the cycle. Later CC11 events must not
 * change the gain of notes that played before the controller moved. */
export function decodePart(channel: number, events: readonly MidiEvent[], atSeconds = 0) {
  let volume = 100,
    expression = 127,
    pan = 64,
    program = 0
  const notes: Note[] = []
  const expressionChanges: ExpressionChange[] = []
  const down = new Map<number, Note>()
  for (const {
    seconds,
    bytes: [status, key, value],
    voice,
    automation,
  } of events) {
    if ((status & 15) !== channel - 1) continue
    // Only CC11 has a timed gain envelope. A later controller message must
    // never rewrite the static volume or pan of an earlier note.
    if (automation && !(status >> 4 === 11 && key === 11)) continue
    switch (status >> 4) {
      case 12:
        program = key
        break
      case 11:
        if (key === 7) volume = value!
        if (key === 11) {
          if (seconds <= atSeconds) expression = value!
          else expressionChanges.push({ seconds, expression: value! })
        }
        if (key === 10) pan = value!
        break
      case 9: {
        const hit = { start: seconds, note: key, velocity: value!, duration: 0 }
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
  return {
    volume,
    expression,
    pan,
    program,
    notes,
    ...(expressionChanges.length ? { expressionChanges } : {}),
  }
}

/** Timed CC11 scales the whole part, including held voices and release
 * tails. Static parts keep their original gain calculation and render path. */
export function applyExpression(buffer: AudioBuffer, initial: number, changes: readonly ExpressionChange[]) {
  let from = 0
  let value = initial
  for (let i = 0; i <= changes.length; i++) {
    const change = changes[i]
    const to = change
      ? Math.min(buffer.length, Math.round(change.seconds * buffer.sampleRate))
      : buffer.length
    if (value !== 127) {
      const scale = value / 127
      for (let side = 0; side < buffer.numberOfChannels; side++) {
        const data = buffer.getChannelData(side)
        for (let frame = from; frame < to; frame++) data[frame] = data[frame]! * scale
      }
    }
    if (!change || to === buffer.length) break
    from = to
    value = change.expression
  }
}

/** WaterfallSim scene effects that this desk does not have. PUREMOODS and
 * BEAT DEVIL rewrite the notes and levels of the whole mix, behind the tracks. */
export const withoutSceneEffects = Object.freeze({ audioMood: 0, audioBeatDevil: 0 })

/** Switch both effects off and drop every link to them, so nothing on the
 * desk can turn one on. An older song may hold such a link. */
export function withoutEffects(settings: Settings): Settings {
  const kept = (key: string) => !Object.hasOwn(withoutSceneEffects, key)
  const links = <T extends object>(map: T): T =>
    Object.keys(map).every(kept)
      ? map
      : (Object.fromEntries(Object.entries(map).filter(([key]) => kept(key))) as T)
  const { octopus, macroMap } = settings
  const targets = octopus.targets.filter(target => kept(target.key))
  return {
    ...settings,
    ...withoutSceneEffects,
    routes: links(settings.routes),
    routeAmounts: links(settings.routeAmounts),
    routeRanges: links(settings.routeRanges),
    chainLanes: links(settings.chainLanes),
    // A missing input must not hand its arms to another control.
    octopus:
      kept(octopus.source) && targets.length === octopus.targets.length
        ? octopus
        : kept(octopus.source)
          ? { ...octopus, targets }
          : octopus.mix
            ? { ...octopus, source: emptyOctopus.source, targets }
            : emptyOctopus,
    macroMap: macroMap.every(macro => macro.targets.every(target => kept(target.key)))
      ? macroMap
      : macroMap.map(macro => ({ ...macro, targets: macro.targets.filter(target => kept(target.key)) })),
  }
}

const receiverStart: Settings = { ...defaults, audioWf33: 64, depthA: 35, depthB: 35, depthC: 35, depthD: 35 }
/** What an empty song starts on. The simulator's own defaults swing its
 * sequencer, follow the water and move less. */
export const songStart: Settings = { ...receiverStart, audioSwing: 0, audioResponse: 0 }

/** One WF-33 MIDI input. Program 0–3 selects its four sounds. Unknown programs
 * leave it on the local patch. CCs scale the voice before it enters Mixer. */
export class Wf33Receiver extends EventTarget {
  private concert = standardA
  private patch: Settings = receiverStart
  constructor(
    readonly sequence: StepSequence & {
      readonly hasAutomation?: boolean
      automate?(out: Settings, seconds: number, input: ChainSignal, base: Settings): void
    },
    private input = 1,
  ) {
    super()
    if (input !== 0) sequence.channel(input)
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
  /** Programs 0–3 of its channel pick one of its four sounds. Any other one
   * belongs to something else on the channel and stays as it is. */
  get followsProgram() {
    return !!this.input && this.sequence.channel(this.input, false).program < wf33Sounds.length
  }
  get settings() {
    const pc = this.input ? this.sequence.channel(this.input).program : this.patch.audioWf33Sound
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
    this.patch = withoutEffects(structuredClone(settings))
    this.changed()
  }
  private changed() {
    this.dispatchEvent(new Event('change'))
  }
  receive(channel: number) {
    if (channel !== 0) this.sequence.channel(channel)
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
    if (this.followsProgram && values.audioWf33Sound !== undefined)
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
  /** `version` is the sound version of the song, which decides how it pans.
   * `tail` is how many seconds of release to keep after the pattern. */
  render(sidechain?: AudioBuffer, scene = this.settings, beforeMixer = false, version?: number, tail = 1.5) {
    const score = this.sequence
    const { volume, expression, expressionChanges, pan, notes } = decodePart(this.input, score.messages())
    const s = scene
    const sixteenth = 15 / score.tempo
    const length = Math.ceil(((score.seconds + tail) * rate) / block) * block
    const buffer = new AudioBuffer({ numberOfChannels: 2, sampleRate: rate, length })
    // The scene score never seeds a pattern. An empty or filtered input is silent.
    if (
      !notes.length ||
      (!beforeMixer && s.audioMixWf33Mute) ||
      !volume ||
      (!expression && !expressionChanges)
    )
      return buffer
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
    let next = 0
    const gain = (volume * (expressionChanges ? 127 : expression)) / (127 * 127)
    const placed = midiPan(pan, version)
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
        synth.notes([[hit.note - 69, hit.velocity / 127, hit.duration / sixteenth]], sixteenth)
      }
      synth.process(left.subarray(i, i + block), right.subarray(i, i + block))
      for (let j = i; j < i + block; j++) {
        const fade = Math.min(1, (length - 1 - j) / 480)
        const l = left[j]! * level * gain * fade
        const r = right[j]! * level * gain * fade
        left[j] = l * placed.left[0] + r * placed.right[0]
        right[j] = l * placed.left[1] + r * placed.right[1]
      }
    }
    if (expressionChanges) applyExpression(buffer, expression, expressionChanges)
    return buffer
  }
}
