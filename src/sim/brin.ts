import { atAudioTime } from './audio-timing'
import { brinParts, type BrinPart } from './brin-design'
import { brinCursor, sameBrinScore, scheduleBrin, type BrinNote, type BrinScore } from './brin-score'
import type { VoiceBuilder, VoiceNodes, VoiceReading } from './voice'

export interface BrinFrame extends VoiceReading {
  /** Notes whose attacks have reached the listener's side of lookahead. */
  notes?: readonly BrinNote[]
}

const harmonics = {
  Bows: [0, 1, 0.54, 0.24, 0.12, 0.07, 0.025, 0.014],
  Felt: [0, 1, 0.36, 0.11, 0.072, 0.024, 0.017],
  Glass: [0, 1, 0.08, 0.033, 0.12, 0.015, 0.01, 0.046],
}

interface Part {
  cursor: ReturnType<typeof brinCursor>
  volume: GainNode
  position: StereoPannerNode
}
interface Section {
  ctx: BaseAudioContext
  score: BrinScore
  parts: Record<BrinPart, Part>
  level: GainNode
  filter: BiquadFilterNode
}

function controls({ set }: VoiceNodes, section: Section, s: BrinScore) {
  section.score = s
  const { parts, filter, level } = section
  for (const part of brinParts) set(parts[part].volume.gain, s[`audioBrin${part}`] / 100)
  set(parts.Felt.position.pan, -0.006 * s.audioBrinWidth)
  set(parts.Glass.position.pan, 0.007 * s.audioBrinWidth)
  set(filter.frequency, Math.min(section.ctx.sampleRate * 0.46, 420 * 2 ** (s.audioBrinLight / 23)))
  set(level.gain, s.audioBrin / 100, 0.018)
}

function openSection(nodes: VoiceNodes, destination: AudioNode, s: BrinScore, now: number, peer?: Section): Section {
  const { ctx, filter, gain, pan } = nodes
  const tone = filter('lowpass', 1800)
  const level = gain(0)
  tone.connect(level).connect(destination)
  function lane(part: BrinPart): Part {
    const volume = gain(0)
    const position = pan(0)
    volume.connect(position).connect(tone)
    // Copy deadlines, never control references. Both decks can still be
    // edited independently while the same held note feeds both mixers.
    const cursor = peer ? { ...peer.parts[part].cursor } : brinCursor(part, now)
    return { volume, position, cursor }
  }
  const parts = { Bows: lane('Bows'), Felt: lane('Felt'), Glass: lane('Glass') }
  const section = { ctx, score: s, parts, level, filter: tone }
  controls(nodes, section, s)
  return section
}

interface Tone {
  note: BrinNote
  source: OscillatorNode
  envelope: GainNode
  owners: Set<Section>
}

function strike(ctx: BaseAudioContext, wave: PeriodicWave, note: BrinNote): Tone {
  const source = ctx.createOscillator()
  source.setPeriodicWave(wave)
  const envelope = ctx.createGain()
  const { time, pitch, index, attack, peak, hold, tail } = note
  const top = time + attack
  const end = top + tail
  const cents = index % 2 ? -1.7 : 1.7
  source.frequency.value = pitch
  source.detune.setValueAtTime(cents, time)
  source.detune.linearRampToValueAtTime(0, top)
  source.detune.linearRampToValueAtTime(-cents, end)
  const amp = envelope.gain
  amp.setValueAtTime(0, time)
  amp.linearRampToValueAtTime(peak * 0.14, time + attack * 0.25)
  amp.linearRampToValueAtTime(peak * 0.86, time + attack * 0.75)
  amp.linearRampToValueAtTime(peak, top)
  if (hold) amp.linearRampToValueAtTime(peak * 0.74, top + hold)
  amp.exponentialRampToValueAtTime(peak * 0.16, top + (hold + tail) * 0.5)
  amp.exponentialRampToValueAtTime(peak * 0.001, end - 0.02)
  amp.linearRampToValueAtTime(0, end)
  source.connect(envelope)
  source.start(time)
  source.stop(end)
  return { note, source, envelope, owners: new Set() }
}

function join(tone: Tone, section: Section) {
  tone.envelope.connect(section.parts[tone.note.part].volume)
  tone.owners.add(section)
}

function sameNote(a: BrinNote, b: BrinNote) {
  return a.part === b.part && a.index === b.index && a.time === b.time && a.pitch === b.pitch &&
    a.spacing === b.spacing && a.attack === b.attack && a.peak === b.peak && a.tail === b.tail
}

// A sound library lives for one mixer. Its two decks may listen to a
// single oscillator and envelope, through their own levels, image and FX.
// No timer, scene names or global transport state are needed here.
export function brinEnsemble(): VoiceBuilder {
  const sections = new Set<Section>()
  const tones = new Set<Tone>()
  const waves = new Map<BrinPart, PeriodicWave>()

  function sound(section: Section, note: BrinNote) {
    for (const tone of tones) {
      if (sameNote(tone.note, note)) {
        join(tone, section)
        return
      }
    }
    const { ctx } = section
    let wave = waves.get(note.part)
    if (!wave) {
      const imaginary = Float32Array.from(harmonics[note.part])
      wave = ctx.createPeriodicWave(new Float32Array(imaginary.length), imaginary)
      waves.set(note.part, wave)
    }
    const tone = strike(ctx, wave, note)
    join(tone, section)
    tones.add(tone)
    tone.source.onended = () => {
      tone.envelope.disconnect()
      tones.delete(tone)
    }
  }

  return (nodes, destination) => {
    const { ctx, set } = nodes
    let section: Section | undefined
    let closed = false
    function enter(s: BrinScore, now: number) {
      let peer: Section | undefined
      for (const other of sections) {
        if (other.score.audioBrin && sameBrinScore(other.score, s)) {
          peer = other
          break
        }
      }
      const next = openSection(nodes, destination, s, now, peer)
      if (peer) for (const tone of tones) if (tone.owners.has(peer)) join(tone, next)
      sections.add(next)
      return next
    }

    function release() {
      if (!section) return
      sections.delete(section)
      const { level } = section
      const end = ctx.currentTime + 0.055
      set(level.gain, 0, 0.005)
      atAudioTime(ctx, end, () => level.disconnect())
      for (const tone of tones) {
        if (tone.owners.delete(section) && !tone.owners.size) {
          tone.source.stop(end)
          tones.delete(tone)
        }
      }
      section = undefined
    }

    return {
      update(s) {
        if (section) controls(nodes, section, s)
      },
      schedule(s, now, horizon) {
        if (closed || !s.audioBrin) return
        section ??= enter(s, now)
        const current = section
        for (const part of brinParts) {
          const { cursor } = current.parts[part]
          if (cursor.next < horizon) scheduleBrin(cursor, s, now, horizon, note => sound(current, note))
        }
      },
      read(): BrinFrame | undefined {
        if (!section?.score.audioBrin) return
        const time = ctx.currentTime
        const notes: BrinNote[] = []
        for (const tone of tones) {
          const { note } = tone
          if (tone.owners.has(section) && time >= note.time && time < note.time + note.attack + note.tail)
            notes.push(note)
        }
        return { time, notes }
      },
      silence: release,
      close() {
        closed = true
        release()
      },
    }
  }
}
