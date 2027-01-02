import { ControllerSpeaker } from '@waterfallmusic/sdk/controller-speaker'
import type { ControllerPorts } from '@waterfallsim/studio/controls/controllers/ports'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { liveInput, type PlayerPort } from '@waterfallmusic/sdk/live-input'
import { closePreview, openPreview, refillPreview } from '@waterfallmusic/sdk/output'
import { pitchName } from '@waterfallmusic/sdk/scales'
import { onSpeakerFailure, openOutput, speakerFailure } from '@waterfallsim/studio/scene/audio-output'
import { wf33Kernel, wf33Frame, wf33Rows, wf33Shape } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Way, wf33Blend } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'
import type { NoteTarget } from '@waterfallsim/studio/controls/bindings'

export const pitches: Readonly<Record<NoteTarget, string>> = Object.freeze(
  Object.fromEntries(Array.from({ length: 128 }, (_, i) => [`note:${i}`, `Play ${pitchName(i)} · ${i}`])),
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
  port: PlayerPort | undefined
  ctx: AudioContext
  destination: AudioNode
  own: boolean
  queued: Map<AudioBufferSourceNode, number>
  next: number
  opening: boolean
  deadline: number
  releaseSpeaker?: () => void
  fresh: Set<() => void>
  releases: Set<() => void>
}

const silent = () => {}
type PlayTarget = 'selected' | 'preview' | number
type Destination = { target: PlayTarget; owner?: string }
/** Only an explicit audition uses the independent WF-33 and its USB output. */
export class PlayerKeys extends EventTarget {
  readonly speakers = new Map<number, ControllerSpeaker>()
  private readonly runs = new Map<PlayerPort | undefined, Run>()
  private motionPort: number | undefined
  private bend = 0
  private tone = 0
  readonly held = new Map<() => void, { pitch: number; port: PlayerPort | undefined }>()
  private readonly octaves = new Map<PlayerPort | undefined, number>()
  private readonly destinations = new Map<PlayerPort | undefined, Destination>()
  private readonly liveVoices = new Map<() => void, { channel: number; owner: string }>()
  private readonly live: ReturnType<typeof liveInput>
  message = ''

  constructor(readonly project: MusicProject) {
    super()
    this.live = liveInput(project)
    this.live.addEventListener('change', () => this.changed())
    project.addEventListener('tracks', () => {
      for (const [up, { channel, owner }] of this.liveVoices) {
        if (!project.tracks.midi.includes(channel) || project.trackId(channel) !== owner) up()
      }
      this.message = ''
      this.changed()
    })
    project.sequence.addEventListener('channel-select', () => {
      this.message = ''
      this.changed()
    })
  }

  // Pins are session-local. Restoring a controller layout must never route
  // a new song to a track just because it reused a channel number.
  private destination(port?: PlayerPort) {
    return this.destinations.get(port) ?? this.destinations.get(undefined)
  }

  target(port?: PlayerPort): PlayTarget {
    return this.destination(port)?.target ?? 'selected'
  }

  sharesTarget(port: PlayerPort) {
    return !this.destinations.has(port)
  }

  channel(port?: PlayerPort) {
    const target = this.target(port)
    if (target === 'preview') return
    const channel = target === 'selected' ? this.project.sequence.selectedChannel : target
    if (!this.project.tracks.midi.includes(channel)) return
    if (target !== 'selected' && this.project.trackId(channel) !== this.destination(port)?.owner) return
    return channel
  }

  reason(port?: PlayerPort) {
    const target = this.target(port)
    if (target === 'preview') return ''
    const channel = this.channel(port)
    if (channel === undefined)
      return target === 'selected' ? 'No MIDI track selected' : `MIDI ${target} is no longer here`
    return this.live.reason(channel)
  }

  status(port?: PlayerPort) {
    return this.reason(port) || this.message || (this.target(port) === 'preview' ? '' : this.live.error)
  }

  setTarget(target: PlayTarget | 'shared', port?: PlayerPort) {
    if (target === 'shared' && port === undefined) return
    if (typeof target === 'number' && !this.project.tracks.midi.includes(target)) return
    const prior = this.destinations.get(port)
    if (target === 'shared' && !prior) return
    if (prior?.target === target && (typeof target !== 'number' || this.channel(port) === target)) return
    // A change to the shared layout leaves independent players untouched.
    this.live.cancelPending(
      p => p === port || (port === undefined && p !== undefined && this.sharesTarget(p)),
    )
    const affected = new Set([port])
    if (port === undefined) {
      for (const { port: p } of this.held.values())
        if (p !== undefined && this.sharesTarget(p)) affected.add(p)
      for (const p of this.runs.keys()) if (p !== undefined && this.sharesTarget(p)) affected.add(p)
    }
    for (const p of affected) {
      this.release(p)
      this.end(p)
    }
    if (target === 'shared') this.destinations.delete(port)
    else
      this.destinations.set(
        port,
        typeof target === 'number' ? { target, owner: this.project.trackId(target) } : { target },
      )
    if (
      this.motionPort !== undefined &&
      (this.motionPort === port || (port === undefined && this.sharesTarget(this.motionPort)))
    ) {
      const live = this.target(this.motionPort) !== 'preview'
      this.live.expression(this.motionPort, live ? this.bend : 0, live ? this.tone : 0)
    }
    this.message = ''
    this.changed()
  }

  private changed() {
    this.dispatchEvent(new Event('change'))
  }

  octave(port?: PlayerPort) {
    return this.octaves.get(port) ?? 0
  }

  shift(by: number, port?: PlayerPort) {
    this.octaves.set(port, Math.max(-4, Math.min(4, this.octave(port) + by)))
    this.changed()
  }

  release(port?: PlayerPort) {
    for (const [up, voice] of this.held) if (voice.port === port) up()
  }

  watch(ports: ControllerPorts) {
    const previous = new Map(ports.connected)
    const update = () => {
      for (const [port, pad] of previous) {
        if (ports.connected.get(port) === pad) continue
        // A cold audio start can still be waiting to play a short tap.
        // Unplugging that player cancels even a queued strike.
        if (this.target(port) !== 'preview') this.live.stop(port)
        if (this.motionPort === port) {
          this.motionPort = undefined
          this.bend = this.tone = 0
        }
        this.release(port)
        this.end(port)
        this.octaves.delete(port)
        previous.delete(port)
        this.changed()
      }
      for (const [port, pad] of ports.connected) previous.set(port, pad)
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
          this.target(port) === 'preview' ? 'Pad notes' : 'Main mix',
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
    if (previous !== undefined && previous !== port) {
      this.live.expression(previous, 0, 0)
      this.modulate(previous)
    }
    if (port !== undefined) {
      if (this.target(port) === 'preview') this.modulate(port)
      else this.live.expression(port, bend, tone)
    }
    this.changed()
  }

  gesture(port?: PlayerPort) {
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

  private open(port?: PlayerPort): Run {
    const speaker = typeof port === 'number' ? this.speakers.get(port)?.notes : undefined
    const ctx = speaker?.ctx ?? openPreview({ latencyHint: 'interactive' }, 'instrument')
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
      this.project.clips.events.addEventListener('stop-preview', this.stopPreview)
      if (typeof port === 'number') this.modulate(port)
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
      run.releaseSpeaker = onSpeakerFailure(ctx, failed)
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
      if (!speaker && !this.runs.has(port)) closePreview(ctx)
      throw error
    }
  }

  readonly press = (target: NoteTarget, velocity: number, port?: PlayerPort) => {
    const pitch = Number(target.slice(5)) + 12 * this.octave(port)
    if (pitch < 0 || pitch > 127 || !Number.isInteger(pitch)) {
      this.message = 'Outside MIDI range'
      this.changed()
      return silent
    }
    if (this.target(port) !== 'preview') {
      const channel = this.channel(port)
      this.message = ''
      if (channel === undefined || this.live.reason(channel)) {
        this.changed()
        return silent
      }
      const owner = this.project.trackId(channel)
      let release: () => void
      try {
        release = this.live.press(channel, pitch, velocity, port)
      } catch (error) {
        this.message = error instanceof Error ? error.message : 'Live input unavailable'
        this.changed()
        return silent
      }
      // The release belongs to that voice even if selection changes mid-chord.
      const up = () => {
        if (!this.liveVoices.delete(up)) return
        this.held.delete(up)
        release()
        this.changed()
      }
      this.liveVoices.set(up, { channel, owner })
      this.held.set(up, { pitch, port })
      this.changed()
      return up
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

  private failed(port?: PlayerPort, reason?: string) {
    this.end(port)
    this.message = reason ?? 'Tap a preview pad to enable audio'
    this.changed()
  }

  private end(port?: PlayerPort) {
    const run = this.runs.get(port)
    if (!run) return
    this.runs.delete(port)
    run.releaseSpeaker?.()
    if (!this.runs.size) this.project.clips.events.removeEventListener('stop-preview', this.stopPreview)
    window.clearTimeout(run.deadline)
    for (const source of run.queued.keys()) {
      source.onended = null
      source.disconnect()
    }
    if (run.own) closePreview(run.ctx)
    this.release(port)
    this.message = ''
    this.changed()
  }

  private stopPreview = () => {
    for (const port of this.runs.keys()) this.end(port)
  }

  readonly stop = () => {
    this.stopPreview()
    for (const up of this.liveVoices.keys()) up()
    this.live.stop()
    if (this.motionPort !== undefined) {
      this.live.expression(this.motionPort, 0, 0)
      this.motionPort = undefined
      this.bend = this.tone = 0
      this.changed()
    }
  }
}

// Retain the public export for existing SDK consumers.
export { PlayerKeys as Wf33Keys }
