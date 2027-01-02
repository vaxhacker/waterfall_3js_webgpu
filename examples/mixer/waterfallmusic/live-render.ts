import { blendSeam, renderStrike } from '@waterfallmusic/sdk/devices/audio'
import { chainDevice } from '@waterfallmusic/sdk/devices/bank'
import type { AudioFrame, Hit, Score, Stereo } from '@waterfallmusic/sdk/devices/types'
import { applyMidiEffects, processChain, type MidiChain } from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'
import { wf33Frame, wf33Kernel, wf33Rows, wf33Shape } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Blend, wf33Way } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'

type Stages = { pre: Score; post: Score }
type Voice = {
  channel: number
  rate: number
  sustain?: { start: number; end: number }
  /** The key is down and the sound is not over where the buffer ends. */
  more?: boolean
} & Stereo

/** Drum pads and One Wave's one-shot play a recording to its end. */
function playsOnce(chain: MidiChain) {
  return chain.order.some(id => {
    if (chain.bypassed.includes(id)) return false
    const model = chainDevice(id)?.id
    return model === 'legowelt' || (model === 'onewave' && chain.patches?.[id]?.mode === 0)
  })
}

// A sustained, single gate can outlast the finite renderer. Keep its attack
// intact and join the settled section with the device renderer's crossfade.
// Never repeat a sequence, a recording or a tail fading into silence.
function sustain(voice: Voice, score: Score, chain: MidiChain) {
  const { left, right, rate } = voice
  const [note] = score.notes
  if (
    !note ||
    score.notes.length !== 1 ||
    note.at ||
    (note.length * 15 * rate) / score.tempo < left.length - 1
  )
    return
  if (playsOnce(chain)) return
  const end = left.length - Math.round(0.025 * rate)
  const start = Math.floor(end / 2)
  const step = Math.floor((end - start) / 8)
  if (step < 0.04 * rate) return
  let floor = Infinity
  let peak = 0
  for (let block = 0; block < 8; block++) {
    const at = start + block * step
    let power = 0
    for (let i = at; i < at + step; i++) power += left[i]! ** 2 + right[i]! ** 2
    peak = Math.max(peak, power)
    floor = Math.min(floor, power)
  }
  if (floor < step * 1e-9 || floor < peak / 4) return
  const prefix = (n: number) => ({ left: left.subarray(0, n), right: right.subarray(0, n) })
  blendSeam(prefix(start), prefix(end), Math.round(0.045 * rate))
  voice.sustain = { start: start / rate, end: end / rate }
}

/** Whether a sound is still heard in the last quarter second, at more than -60 dB. Its
 * very end is left out, as every render fades there for 8 ms. */
function goesOn({ left, right, rate }: Voice) {
  const end = left.length - Math.round(0.01 * rate)
  for (let i = Math.max(0, left.length - Math.round(0.25 * rate)); i < end; i++)
    if (Math.abs(left[i]!) > 1e-3 || Math.abs(right[i]!) > 1e-3) return true
  return false
}

/** Beat effects such as Slipgate divide the sound they get by its bars, so they need
 * whole bars. Only then is more rendered than sounds, at 60 BPM 4 s for 2 s. */
function renderSeconds(chain: MidiChain, score: Score, seconds: number) {
  const beats = chain.order.some(id => {
    const device = chainDevice(id)
    return device?.render && device.kind === 'effect' && !chain.bypassed.includes(id)
  })
  return beats ? Math.max(seconds, (score.length * 15) / score.tempo) : seconds
}

// A sound can go on where its buffer ends. It fades over the last quarter
// second instead of stopping there.
function ease({ left, right, rate }: Voice) {
  const count = Math.min(left.length, Math.round(0.25 * rate))
  for (const side of [left, right])
    for (let i = 0; i < count; i++) {
      const at = side.length - 1 - i
      side[at] = (side[at]! * i) / count
    }
}

/** Inject one attack at the track input. A connected stage with no notes is
 * distinct from a disconnected one. This also lets the routing display use
 * the same walk without cloning patches, running processors or reading a song.
 * `span` is the length of the sound in steps, which outlasts a short note. */
function livePath(project: MusicProject, track: number, hit?: Hit, span = hit?.length ?? 0) {
  const { sequence, tracks } = project
  const { tempo, length: bar } = sequence
  const tick = 15 / tempo
  const bars = hit ? Math.ceil(span / bar) : 1
  const length = bars * bar
  const seed: Score = {
    channel: track,
    tempo,
    length,
    bars,
    notes: hit ? [hit] : [],
    controls: [],
    first: true,
  }
  const lanes = new Map<number, Stages | undefined>()
  const channels = new Map<number, Stages | undefined>()
  const chains = new Map<number, MidiChain>()

  function lane(n: number): Stages | undefined {
    if (lanes.has(n)) return lanes.get(n)
    lanes.set(n, undefined)
    if (!sequence.enabled(n, true)) return
    let input: Score | undefined
    if (n === track) input = seed
    else if (sequence.hearsInput(n)) {
      const { source, stage } = sequence.routeSummary(n).feed!
      if (stage === 'pre' || stage === 'post') input = lane(source)?.[stage]
      else if (stage === 'channel-pre') input = channel(source)?.pre
      else if (!sequence.channel(source).mute) input = channel(source)?.post
    }
    if (!input) return
    const { transpose, velocityScale } = sequence.track(n)
    const effects = sequence.effects(n)
    const pre = {
      ...input,
      notes: input.notes.flatMap(h => {
        const note = h.note + transpose
        const velocity = Math.min(127, Math.round((h.velocity * velocityScale) / 100))
        return velocity && note >= 0 && note <= 127 ? [{ ...h, note, velocity }] : []
      }),
    }
    const post = {
      ...pre,
      notes: pre.notes.flatMap(h => {
        const start = h.at * tick
        const end = (h.at + h.length) * tick
        const out = applyMidiEffects(
          effects,
          { start, end, note: h.note, velocity: h.velocity },
          length * tick,
        )
        if (!out) return []
        const { note, velocity } = out
        return [{ ...h, note, velocity, at: out.start / tick, length: (out.end - out.start) / tick }]
      }),
    }
    const stages = { pre, post }
    lanes.set(n, stages)
    return stages
  }

  function channel(n: number): Stages | undefined {
    if (channels.has(n)) return channels.get(n)
    channels.set(n, undefined)
    const inputs: Score[] = []
    const shared = sequence.sharedInput(n)
    for (const source of tracks.midi) {
      if (sequence.playsInto(source, n)) {
        const input = lane(source)
        if (input) inputs.push(input.post)
      }
      // MIDI From and MIDI To can name the very same Post FX connection.
      if (source !== shared && sequence.sendTo(source) === n) {
        const sent = channel(source)
        if (sent) inputs.push(sent.post)
      }
    }
    if (!inputs.length) return
    const pre: Score = {
      ...seed,
      channel: n,
      expression: sequence.channel(n).expression,
      notes: inputs.flatMap(s => s.notes),
      controls: inputs.flatMap(s => s.controls),
    }
    let post = pre
    if (hit && pre.notes.length) {
      const chain = sequence.chain(n)
      chains.set(n, chain)
      // A press replaces pattern sources, including the internal sequence
      // of a playing instrument. Its actual renderer still runs below.
      const order = chain.order.filter(id => chainDevice(id)?.kind !== 'generator')
      post = processChain({ ...chain, order }, pre)
    }
    const stages = { pre, post }
    channels.set(n, stages)
    return stages
  }

  const targets: Score[] = []
  if (!tracks.midi.includes(track)) return { targets, chains, reason: 'Select a MIDI track' }
  if (!sequence.enabled(track, true))
    return { targets, chains, reason: 'MIDI track is muted or excluded by solo' }
  const gates = [...project.gateRouting()]
  const instruments = project.constellationReceivers()
  let reason = 'Add an instrument or route MIDI to one'
  for (const n of tracks.midi) {
    const output = channel(n)
    if (!output) continue
    const { order, bypassed } = sequence.chainLayout(n)
    const attached = order.filter(id => {
      const d = chainDevice(id)
      return d?.render && d.kind !== 'effect'
    })
    const rack = instruments.find(d => d.channel === n)
    const gate = gates.find(([, receiver]) => receiver === n)
    const active = attached.filter(id => !bypassed.includes(id))
    if (!rack && !gate && project.receiver.channel !== n && !active.length) {
      if (attached.length) reason = 'Instrument bypassed'
      continue
    }
    if (!sequence.channelAudible(n)) {
      reason = 'Instrument channel is muted or excluded by solo'
      continue
    }
    if (!project.destination(n)) {
      reason = 'Audio To is Off'
      continue
    }
    if (rack || gate) {
      // A gate is stored by its id. Show the name its track has.
      const title = rack?.title ?? mixerBuses.find(b => b.id === gate?.[0])?.name
      reason = title + ' does not support live keys'
      return { targets: [], chains, reason }
    }
    // Never start another copy of a free-running pattern on every press.
    const continuous = active.find(id => sequence.runsWithoutKeys(n, id))
    if (continuous) {
      reason = chainDevice(continuous)!.title + ' runs continuously · choose a MIDI-triggered instrument'
      return { targets: [], chains, reason }
    }
    targets.push(output.post)
  }
  return { targets, chains, reason: targets.length ? '' : reason }
}

export function liveReason(project: MusicProject, channel: number): string {
  return livePath(project, channel).reason
}

/** Preflight once per render. Retain the actual destinations so a failure
 * can be attributed to the inputs of a live take. */
export function liveRoute(project: MusicProject, channel: number) {
  const { reason, targets } = livePath(project, channel)
  return { reason, channels: targets.map(target => target.channel) }
}

/** How many channels a live note reaches. One of them can stay silent until key-up. */
export function liveTargets(project: MusicProject, channel: number): number {
  return livePath(project, channel).targets.length
}

/** WF-33 uses the same program, tuning and 32-sample clock as the receiver.
 * Only its own level belongs here. The mixer applies the track and Main. */
function playReceiver(project: MusicProject, frame: AudioFrame, bend: number, tone: number) {
  const { rate, tempo, root, notes, left, right } = frame
  const settings = project.settings
  const patch = wf33Frame(settings)
  patch.root = ((root * settings.audioRoot) / 110) * 2 ** (bend / 12)
  patch.bright += tone * 2.5
  patch.x = Math.max(-1, Math.min(1, patch.x + tone))
  const synth = wf33Kernel(rate, wf33Shape, wf33Rows(), patch, tableNames.map(wf33Table), wf33Way, wf33Blend)
  const tick = 15 / tempo
  synth.time(0, 1 / (16 * patch.bars * tick))
  const block = 32
  const l = new Float32Array(block)
  const r = new Float32Array(block)
  const gain = settings.audioWf33 / 100
  let next = 0
  for (let i = 0; i < left.length; i += block) {
    while (next < notes.length && Math.round((notes[next]!.at * tick * rate) / block) * block <= i) {
      const h = notes[next++]!
      synth.notes([[h.note - 69, h.velocity / 127, h.length]], tick, 0.015)
    }
    synth.process(l, r)
    for (let k = 0; k < block && i + k < left.length; k++) {
      left[i + k] = l[k]! * gain
      right[i + k] = r[k]! * gain
    }
  }
}

/** A finite live voice per destination channel. No song edits, scheduled
 * backing notes or fallback synth. A filter or an unmapped pad may be silent.
 * `seconds` is the length of the sound and `held` how long the key was down.
 * Without `held` the key stays down and a steady sound can repeat. One that is
 * neither steady nor over by then says so in `more`, and a longer render goes on. */
export function renderLive(
  project: MusicProject,
  channel: number,
  pitch: number,
  velocity: number,
  seconds: number,
  bend = 0,
  tone = 0,
  held = seconds,
): Voice[] {
  if (!Number.isInteger(pitch) || pitch < 0 || pitch > 127 || !Number.isFinite(velocity) || velocity <= 0)
    return []
  if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(bend) || !Number.isFinite(tone)) return []
  if (!Number.isFinite(held) || held <= 0) return []
  const { tempo, length: bar } = project.sequence
  const steps = tempo / 15
  const span = Math.ceil((seconds * steps) / bar) * bar
  const hit = {
    at: 0,
    // A key that stays down does so for all whole bars. Its end after `seconds` would
    // otherwise play a key-up sound in the padding, which Slipgate reads.
    length: held < seconds ? held * steps : span,
    note: pitch,
    velocity: Math.min(127, Math.max(1, Math.round(velocity))),
    ...(bend && { bend }),
    ...(tone && { timbre: Math.round(Math.max(0, Math.min(127, 64 + tone * 64))) }),
  }
  const { targets, chains } = livePath(project, channel, hit, span)
  const voices: Voice[] = []
  for (const score of targets) {
    if (!score.notes.length) continue
    const receive =
      project.receiver.channel === score.channel
        ? (frame: AudioFrame) => playReceiver(project, frame, bend, tone)
        : undefined
    const chain = chains.get(score.channel)!
    const whole = renderSeconds(chain, score, seconds)
    const voice: Voice | undefined = renderStrike(chain, score, whole, project.receiver.tuning, receive)
    if (voice && whole > seconds) {
      const size = Math.ceil(seconds * voice.rate)
      voice.left = voice.left.slice(0, size)
      voice.right = voice.right.slice(0, size)
    }
    if (voice && (voice.left.some(Boolean) || voice.right.some(Boolean))) {
      if (held >= seconds) {
        sustain(voice, score, chain)
        voice.more = !voice.sustain && goesOn(voice)
      }
      if (held < seconds || (whole > seconds && !voice.sustain)) ease(voice)
      voices.push(voice)
    }
  }
  return voices
}
