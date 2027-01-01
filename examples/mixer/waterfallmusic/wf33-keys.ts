import { ControllerSpeaker } from '@waterfallmusic/sdk/controller-speaker'
import type { ControllerPorts } from '@waterfallsim/studio/controls/controllers/ports'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { musicOutput, openPreview, refillPreview } from '@waterfallmusic/sdk/output'
import { pitchName } from '@waterfallmusic/sdk/scales'
import { openOutput, speakerFailure, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { wf33Kernel, wf33Frame, wf33Rows, wf33Shape } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Way, wf33Blend } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'
import type { NoteTarget } from '@waterfallsim/studio/controls/bindings'

export const pitches: Readonly<Record<NoteTarget, string>> = Object.freeze(
  Object.fromEntries(
    Array.from({ length: 128 }, (_, i) => [`note:${i}`, `Play ${pitchName(i)} · ${i} · WF-33`]),
  ),
)
export const typingKeys = 'w3e4rt6y7u8io'

function instrument(rate: number, project: MusicProject) {
  const { settings, receiver, sequence } = project
  const frame = { ...wf33Frame(settings), root: (receiver.tuning * settings.audioRoot) / 110 }
  const synth = wf33Kernel(rate, wf33Shape, wf33Rows(), frame, tableNames.map(wf33Table), wf33Way, wf33Blend)
  synth.time(0, sequence.tempo / (240 * frame.bars))
  return { synth, frame }
}

type Run = ReturnType<typeof instrument> & {
  port: number | undefined
  ctx: AudioContext
  destination: AudioNode
  own: boolean
  queued: Map<AudioBufferSourceNode, number>
  next: number
  opening: boolean
  deadline: number
  switched?: () => void
  fresh: Set<() => void>
  releases: Set<() => void>
}

const silent = () => {}
/** An audition of the desk's WF-33 patch, independent of the song and its
 * routes. Keep at least four short stereo buffers queued, like the drum pads.
 * Key-up releases only that strike, even when several keys play one pitch. */
export class Wf33Keys extends EventTarget {
  readonly speakers = new Map<number, ControllerSpeaker>()
  private readonly runs = new Map<number | undefined, Run>()
  private motionPort: number | undefined
  private bend = 0
  private tone = 0
  readonly held = new Map<() => void, { pitch: number; port: number | undefined }>()
  private readonly octaves = new Map<number | undefined, number>()
  message = ''

  constructor(private readonly project: MusicProject) {
    super()
  }

  private changed() {
    this.dispatchEvent(new Event('change'))
  }

  octave(port?: number) {
    return this.octaves.get(port) ?? 0
  }

  shift(by: number, port?: number) {
    this.octaves.set(port, Math.max(-4, Math.min(4, this.octave(port) + by)))
    this.changed()
  }

  release(port?: number) {
    for (const [up, voice] of this.held) if (voice.port === port) up()
  }

  watch(ports: ControllerPorts) {
    const update = () => {
      for (const [port, speaker] of this.speakers) {
        if (ports.connected.get(port) === speaker.pad) continue
        speaker.close()
        this.speakers.delete(port)
        this.end(port)
      }
      for (const port of ports.motionPads) {
        const pad = ports.connected.get(port)
        if (!pad || this.speakers.has(port)) continue
        const channel = new ControllerSpeaker(
          port,
          pad,
          this.project,
          () => this.end(port),
          id => [...this.speakers.values()].some(channel => channel.sink === id),
        )
        channel.addEventListener('change', () => this.changed())
        this.speakers.set(port, channel)
      }
      this.dispatchEvent(new Event('speakers'))
    }
    ports.addEventListener('change', update)
    update()
  }

  // The reader centers the angle and ignores stale reports. Roll the pad for a
  // sustained bend, or twist about the vertical axis for a small vibrato.
  readonly expression = (input: SenseInput | undefined, sense: SenseOptions, port?: number) => {
    const scale = sense.sensitivity / 100
    const clamp = (v: number) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0)
    const tilt =
      input && sense.motion
        ? clamp((Math.sign(input.bank) * Math.max(0, Math.abs(input.bank) - 2) * scale) / 30)
        : 0
    const twist = input && sense.motion ? clamp((input.yaw * scale) / 150) : 0
    const bend = sense.noteMotion === 'Bend' ? clamp(tilt + twist * 0.15) * 2 : 0
    const tone = sense.noteMotion === 'Tone' ? tilt : 0
    if (this.motionPort === port && this.bend === bend && this.tone === tone) return
    const previous = this.motionPort
    this.motionPort = port
    this.bend = bend
    this.tone = tone
    if (previous !== undefined && previous !== port) this.modulate(previous)
    if (port !== undefined) this.modulate(port)
    this.changed()
  }

  gesture(port?: number) {
    if (port === undefined || port !== this.motionPort) return ''
    const amount = Math.round((this.tone || this.bend) * 100)
    return amount
      ? (this.tone ? 'Tone ' : 'Bend ') + (amount > 0 ? '+' : '') + amount + (this.tone ? '%' : '¢')
      : ''
  }

  private modulate(port: number) {
    const run = this.runs.get(port)
    if (!run) return
    const { frame, synth } = run
    synth.update(
      port !== this.motionPort
        ? frame
        : {
            ...frame,
            root: frame.root * 2 ** (this.bend / 12),
            bright: frame.bright + this.tone * 2.5,
            x: Math.max(-1, Math.min(1, frame.x + this.tone)),
          },
      false,
    )
  }

  private open(port?: number): Run {
    const speaker = port === undefined ? undefined : this.speakers.get(port)?.notes
    const ctx = speaker?.ctx ?? openPreview({ latencyHint: 'interactive' })
    try {
      const run: Run = {
        ...instrument(ctx.sampleRate, this.project),
        ctx,
        port,
        destination: speaker?.input ?? ctx.destination,
        own: !speaker,
        queued: new Map(),
        next: ctx.currentTime,
        opening: true,
        deadline: 0,
        fresh: new Set(),
        releases: new Set(),
      }
      this.runs.set(port, run)
      this.project.clips.events.addEventListener('stop-preview', this.stop)
      if (port !== undefined) this.modulate(port)
      if (speaker) {
        // Let every strike in a chord arrive before queuing its first block.
        queueMicrotask(() => {
          if (this.runs.get(port) !== run) return
          run.opening = false
          try {
            this.fill(run)
          } catch {
            this.failed(port)
          }
        })
        return run
      }
      const active = () => this.runs.get(port) === run
      const failed = () => {
        if (active()) this.failed(port, speakerFailure(ctx))
      }
      run.deadline = window.setTimeout(failed, navigator.userActivation?.hasBeenActive === false ? 250 : 5000)
      ctx.addEventListener('error', failed)
      // A refused switch suspends the output. Its queue can never drain,
      // so retire this run and let the next explicit press open a new one.
      run.switched = () => void speakerReady(ctx).catch(failed)
      musicOutput.addEventListener('speaker', run.switched)
      ctx.addEventListener('statechange', () => {
        if (!active()) return
        if (speakerFailure(ctx)) failed()
        else if (ctx.state === 'closed') this.end(port)
      })
      void openOutput(ctx, active)
        .then(() => {
          if (!active()) return
          window.clearTimeout(run.deadline)
          run.opening = false
          this.fill(run)
        })
        .catch(failed)
      return run
    } catch (error) {
      if (!speaker && !this.runs.has(port)) void ctx.close().catch(silent)
      throw error
    }
  }

  readonly press = (target: NoteTarget, velocity: number, port?: number) => {
    const pitch = Number(target.slice(5)) + 12 * this.octave(port)
    if (pitch < 0 || pitch > 127 || !Number.isInteger(pitch)) {
      this.message = 'Outside MIDI range'
      this.changed()
      return silent
    }
    try {
      const run = this.runs.get(port) ?? this.open(port)
      if (run.fresh.size >= 128) return silent
      const release = run.synth.press(pitch - 69, velocity / 127)
      run.fresh.add(release)
      const up = () => {
        if (!this.held.delete(up) || this.runs.get(port) !== run) return
        // A quick tap can arrive in one MIDI poll or while the speaker opens.
        if (run.fresh.has(release)) run.releases.add(release)
        else release()
        this.changed()
      }
      this.held.set(up, { pitch, port })
      const { audioLevel, audioWf33 } = this.project.settings
      this.message = !audioLevel ? 'Main volume is zero' : !audioWf33 ? 'WF-33 level is zero' : ''
      this.fill(run)
      this.changed()
      return up
    } catch {
      this.failed(port)
      return silent
    }
  }

  private fill(run: Run) {
    if (run.opening) return
    const { ctx, synth, port } = run
    // Refill after 8 ms, with about 24 ms still queued. Split the original
    // 32 ms window at kernel boundaries, including at 44.1 kHz.
    const frames = 32 * Math.round(ctx.sampleRate / 4000)
    const seconds = frames / ctx.sampleRate
    run.next = refillPreview(ctx, seconds, seconds * 3, run.queued, run.next, () => {
      if (synth.idle) return
      const buffer = ctx.createBuffer(2, frames, ctx.sampleRate)
      const left = buffer.getChannelData(0)
      const right = buffer.getChannelData(1)
      synth.process(left, right)
      const { audioLevel, audioWf33 } = this.project.settings
      const gain = (audioLevel * audioWf33) / 10000
      for (let i = 0; i < left.length; i++) {
        left[i] = left[i]! * gain
        right[i] = right[i]! * gain
      }
      for (const release of run.releases) release()
      run.releases.clear()
      run.fresh.clear()
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(run.destination)
      source.onended = () => {
        source.disconnect()
        if (this.runs.get(port) !== run || !run.queued.delete(source)) return
        try {
          this.fill(run)
        } catch {
          this.failed(port)
        }
      }
      return source
    })
    if (!run.queued.size) this.end(port)
  }

  private failed(port?: number, reason?: string) {
    this.end(port)
    this.message = reason ?? 'Tap a preview pad to enable audio'
    this.changed()
  }

  private end(port?: number) {
    const run = this.runs.get(port)
    if (!run) return
    this.runs.delete(port)
    if (run.switched) musicOutput.removeEventListener('speaker', run.switched)
    if (!this.runs.size) this.project.clips.events.removeEventListener('stop-preview', this.stop)
    window.clearTimeout(run.deadline)
    for (const source of run.queued.keys()) {
      source.onended = null
      source.disconnect()
    }
    if (run.own && run.ctx.state !== 'closed') void run.ctx.close().catch(silent)
    this.release(port)
    this.message = ''
    this.changed()
  }

  readonly stop = () => {
    for (const port of this.runs.keys()) this.end(port)
    if (this.motionPort !== undefined) {
      this.motionPort = undefined
      this.bend = this.tone = 0
      this.changed()
    }
  }
}
