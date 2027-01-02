import { MusicWindow as DetectorWindow } from '@waterfallsim/studio/scene/music-follow'
import { copyValues, draftFrame } from '@waterfallsim/studio/scene/frames'
import { defaults, settingNames, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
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
import { shapeLanes } from '@waterfallsim/studio/scene/envelope-lanes'
import { ChainFollower } from '@waterfallsim/studio/scene/input-detector'
import { midiPan } from '@waterfallmusic/sdk/devices/stereo-pan'
import type { MidiEvent, StepSequence } from '@waterfallmusic/sdk/sequence'

const rate = 48000
const block = 32
/** Seconds. `age` is how long the note has sounded when it starts here. */
type Note = { start: number; note: number; velocity: number; duration: number; age?: number }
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
  // MIDI bytes supplied without a voice id release the oldest held strike of that key.
  const keys = new Map<number, Note[]>()
  for (const {
    seconds,
    bytes: [status, key, value],
    voice,
    automation,
    age,
  } of events) {
    if ((status & 15) !== channel - 1) continue
    // Only CC11 has a timed gain envelope. A later controller message must
    // never rewrite the static volume or pan of an earlier note.
    if (automation && !(status >> 4 === 11 && key === 11)) continue
    const type = status >> 4
    switch (type === 9 && value === 0 ? 8 : type) {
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
        const hit = { start: seconds, note: key, velocity: value!, duration: 0, ...(age && { age }) }
        if (voice === undefined) {
          const held = keys.get(key) ?? []
          held.push(hit)
          keys.set(key, held)
        } else down.set(voice, hit)
        notes.push(hit)
        break
      }
      case 8: {
        const hit = voice === undefined ? keys.get(key)?.shift() : down.get(voice)
        if (hit) hit.duration = seconds - hit.start
        if (voice !== undefined) down.delete(voice)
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

// The sequencer owns the clock. The song stores only settings away from
// their defaults. Keep one list for the file writer and its history reader.
export const patchKeys = settingNames.filter(
  key => key !== 'tempo' && key !== 'audioTempo' && !Object.hasOwn(withoutSceneEffects, key),
)

const patchOrder = new Map<keyof Settings, number>(patchKeys.map((key, i) => [key, i]))

/** Property order can differ between SDK hosts. */
export function sameFields(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(b).length &&
    keys.every(k => Object.hasOwn(right, k) && sameFields(left[k], right[k]))
  )
}

export function savedPatch(patch: Partial<Settings>) {
  const changes = patchKeys.filter(key => !sameFields(patch[key], defaults[key]) && Object.hasOwn(patch, key))
  return Object.fromEntries(changes.map(key => [key, patch[key]])) as Partial<Settings>
}

/** Switch both effects off and drop every link to them, so nothing on the
 * desk can turn one on. Settings from WaterfallSim may hold such a link. */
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
      readonly hasPx19Voice?: boolean
      automatePx19?(out: Settings, seconds: number, base: Settings): void
      automate?(out: Settings, seconds: number, input: ChainSignal, base: Settings): void
      envelopeLevel?(index: number, seconds: number): number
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
  private stored: { from: Settings; values: Partial<Settings>; reorder?: boolean } | undefined
  /** Project the authored sound before copying it. A note edit needn't copy
   * the whole Studio catalog, or record the live MIDI program overlay. */
  songPatch() {
    if (this.stored?.from !== this.patch) this.stored = { from: this.patch, values: savedPatch(this.patch) }
    // Overwrites and deletions keep the file order. Sort only when an
    // insertion has occurred since the last save or history snapshot.
    const stored = this.stored
    if (stored.reorder) {
      const ordered = (Object.keys(stored.values) as (keyof Settings)[]).sort(
        (a, b) => patchOrder.get(a)! - patchOrder.get(b)!,
      )
      stored.values = Object.fromEntries(ordered.map(key => [key, stored.values[key]]))
      stored.reorder = false
    }
    return structuredClone(stored.values)
  }
  /** Clear just the authored fields that the destination leaves at default.
   * The listener keeps the level currently on the desk. */
  restorePatch(previous: Partial<Settings>, next: Partial<Settings>, tempo: number) {
    const frame = draftFrame(this.patch)
    for (const key of Object.keys(previous) as (keyof Settings)[])
      if (!Object.hasOwn(next, key)) Object.assign(frame, { [key]: defaults[key] })
    this.editScene(Object.assign(frame, next, { tempo, audioTempo: tempo }))
  }
  /** Programs 0–3 of its channel pick one of its four sounds. Any other one
   * belongs to something else on the channel and stays as it is. */
  get followsProgram() {
    return !!this.input && this.sequence.channel(this.input, false).program < wf33Sounds.length
  }
  get settings() {
    return this.withProgram(copyValues(this.patch))
  }
  /** Share only scalar fields. Program and clock values include the
   * sequencer overlay, and mutable settings get their own copy. */
  readAuthored<K extends keyof Settings>(key: K): Settings[K] {
    if (key === 'tempo' || key === 'audioTempo' || key === 'audioWf33Sound') return this.editBase()[key]
    const value = this.patch[key]
    return typeof value === 'object' ? structuredClone(value) : value
  }
  /** A read-only base for a single synchronous Studio edit. Leave the
   * catalog on its prototype. Never publish this frame to panels or Save. */
  editBase() {
    return this.withProgram(draftFrame(this.patch))
  }
  get currentSound() {
    const pc = this.input ? this.sequence.channel(this.input).program : this.patch.audioWf33Sound
    return pc < wf33Sounds.length ? pc : this.patch.audioWf33Sound
  }
  private withProgram(frame: Settings) {
    return Object.assign(frame, {
      tempo: this.sequence.tempo,
      audioTempo: this.sequence.tempo,
      audioWf33Sound: this.currentSound,
    })
  }
  /** Share the full routing matrix with a desk. Individual edit methods
   * still validate incoming patch and channel data for standalone use. */
  setScene(settings: Settings) {
    this.patch = withoutEffects(structuredClone(settings))
    this.changed()
  }
  /** A validated Studio frame inherits the old scene. Only its own fields
   * need copying. Update the saved projection in the file's canonical order. */
  editScene(frame: Settings) {
    const edit = structuredClone(withoutEffects(frame))
    if (this.patch === receiverStart) this.patch = copyValues(receiverStart)
    const stored = this.stored
    if (stored?.from === this.patch) {
      const keys = Object.keys(edit) as (keyof Settings)[]
      for (const key of keys) {
        if (!patchOrder.has(key)) continue
        if (sameFields(edit[key], defaults[key])) delete stored.values[key]
        else {
          if (!Object.hasOwn(stored.values, key)) stored.reorder = true
          Object.assign(stored.values, { [key]: edit[key] })
        }
      }
    }
    Object.assign(this.patch, edit)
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
  staticVoice(scene = this.settings) {
    if (
      this.sequence.hasAutomation ||
      this.sequence.hasPx19Voice ||
      scene.px24?.on ||
      scene.octopus?.mix ||
      scene.octopus?.targets.length ||
      Object.keys(scene.routes).some(key => key === 'audioRoot' || key.startsWith('audioWf33'))
    )
      return
    return {
      channel: this.input,
      level: scene.audioWf33 / 100,
      frame: { ...wf33Frame(scene), root: (this.concert * scene.audioRoot) / 110 },
    }
  }
  staticPatch(scene = this.settings) {
    const voice = this.staticVoice(scene)
    if (voice)
      return JSON.stringify([this.input, this.concert, scene.audioWf33, scene.audioRoot, wf33Frame(scene)])
  }
  /** `tail` is how many seconds of release to keep after the pattern. */
  render(sidechain?: AudioBuffer, scene = this.settings, beforeMixer = false, tail = 1.5) {
    const score = this.sequence
    const { volume, expression, expressionChanges, pan, notes } = decodePart(
      this.input,
      this.input ? score.midiSchedule().channel(this.input) : [],
    )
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
    // Chosen bars come out of the song, so play it up to them, unheard. The path and the chorus
    // stand still in a rest, and are only then where Play has them. A key that is down goes on,
    // and what ended before rings along with it. When no key is down, the end of the file rings
    // into its start instead. The notes from before have no level then, or that would be twice.
    const down = notes.some(hit => hit.age)
    const lead = score.songTime(0)
    const skip = Math.round(lead * rate)
    const struck: Note[] = [
      ...score.past(this.input).map(({ start, end, note, velocity }) => ({
        start: lead + start,
        note,
        velocity: down ? velocity : 0,
        duration: end - start,
      })),
      ...notes.flatMap(hit => (hit.age ? [] : [{ ...hit, start: lead + hit.start }])),
    ].sort((a, b) => a.start - b.start)
    const ears = [new Float32Array(block), new Float32Array(block)] as const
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
      lane: id => {
        // A voice is rendered before it plays, so a follower has nothing to go by here.
        const shape = shapeLanes.findIndex(lane => lane === id)
        if (shape >= 0) return score.envelopeLevel?.(shape, place) ?? 0
        return ((bands[id - 1]?.level ?? 0) * s.chainDepth) / 100
      },
    }
    let next = 0
    const gain = (volume * (expressionChanges ? 127 : expression)) / (127 * 127)
    const placed = midiPan(pan)
    let level = s.audioWf33 / 100
    const routed = this.staticVoice(s) === undefined
    const stride = 800
    let place = 0
    // Blocks count from the start of the song, as they do in Play.
    for (let i = 0; i < skip + length; i += block) {
      const time = score.songTime(i / rate - lead)
      // Chosen bars can go on from the end of the song to its start.
      if (time < place) synth.time(0, 1 / (16 * last.bars * sixteenth))
      place = time
      if (routed && i % stride === 0) {
        // Use only the preceding block of the dry recording. A 44.1 kHz
        // sidechain and a 48 kHz oscillator share time, never frame indices.
        if (analysis && a && b && i >= skip + stride) {
          const start = Math.round((i - skip - stride) * rateRatio),
            end = Math.round((i - skip) * rateRatio)
          const read = (ear: Float32Array) => {
            if (end <= ear.length) return ear.subarray(start, end)
            const padded = new Float32Array(end - start)
            padded.set(ear.subarray(start, end))
            return padded
          }
          analysis.readPCM(s, read(a), read(b), (i - skip) / rate, stride / rate, detector, bands)
        }
        const sampled = modulate(s, time, sc)
        const live = sampled === s ? draftFrame(s) : sampled
        score.automate?.(live, time, sc, s)
        if (score.hasPx19Voice) score.automatePx19?.(live, time, s)
        respectSourcePower(s, live)
        const current = frame(live)
        synth.update(current, current.sound !== last.sound)
        if (current.bars !== last.bars)
          synth.time(time / (16 * current.bars * sixteenth), 1 / (16 * current.bars * sixteenth))
        last = current
        level = live.audioWf33 / 100
      }
      while (next < struck.length && Math.round((struck[next]!.start * rate) / block) * block <= i) {
        const hit = struck[next++]!
        synth.notes([[hit.note - 69, hit.velocity / 127, hit.duration / sixteenth]], sixteenth)
      }
      synth.process(...ears)
      for (let k = Math.max(0, skip - i); k < block && i + k < skip + length; k++) {
        const j = i + k - skip
        const fade = Math.min(1, (length - 1 - j) / 480)
        const l = ears[0][k]! * level * gain * fade
        const r = ears[1][k]! * level * gain * fade
        left[j] = l * placed.left[0] + r * placed.right[0]
        right[j] = l * placed.left[1] + r * placed.right[1]
      }
    }
    if (expressionChanges) applyExpression(buffer, expression, expressionChanges)
    return buffer
  }
}
