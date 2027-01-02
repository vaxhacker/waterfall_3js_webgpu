import { audioModule } from '@waterfallsim/sdk/audio/module'
import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { bufferedHost } from '@waterfallmusic/sdk/constellation/voices'
import { ControllerSpeaker } from '@waterfallmusic/sdk/controller-speaker'
import type { ControllerPorts } from '@waterfallsim/studio/controls/controllers/ports'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { closePreview, openPreview, refillPreview } from '@waterfallmusic/sdk/output'
import { pitchName } from '@waterfallmusic/sdk/scales'
import { onSpeakerFailure, openOutput, speakerFailure } from '@waterfallsim/studio/scene/audio-output'
import {
  wf33Kernel,
  wf33Frame,
  wf33Rows,
  wf33Shape,
  type Wf33Frame,
} from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Way, wf33Blend } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'
import type { NoteTarget } from '@waterfallsim/studio/controls/bindings'

export const pitches: Readonly<Record<NoteTarget, string>> = Object.freeze(
  Object.fromEntries(
    Array.from({ length: 128 }, (_, i) => [`note:${i}`, `Play ${pitchName(i)} · ${i} · WF-33`]),
  ),
)
export const typingKeys = 'w3e4rt6y7u8io'

type Patch = { frame: Wf33Frame; pace: number; gain: number }
type Command = Patch | { id: number; note: number; velocity: number } | { id: number } | 'close'
type Synth = ReturnType<typeof wf33Kernel>

function patch(project: MusicProject) {
  const { settings, receiver, sequence } = project
  const frame = { ...wf33Frame(settings), root: (receiver.tuning * settings.audioRoot) / 110 }
  return {
    frame,
    pace: sequence.tempo / (240 * frame.bars),
    gain: (settings.audioLevel * settings.audioWf33) / 10000,
  }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

// The live keyboard owns a continuous oscillator on the audio thread.
// The page sends gestures and patches only, even while a note is held.
function register(
  make: typeof wf33Kernel,
  way: typeof wf33Way,
  blend: typeof wf33Blend,
  shape: typeof wf33Shape,
  rows: readonly number[],
) {
  class Preview extends AudioWorkletProcessor {
    private readonly keys = new Map<number, { release: () => void; until: number; up: boolean }>()
    private played = 0
    private readonly synth: Synth
    private last = 0
    private open = true
    private gain: number
    private target: number

    constructor(options?: { processorOptions: { patch: Patch; tables: Float32Array[][] } }) {
      super()
      const { patch, tables } = options!.processorOptions
      this.synth = make(sampleRate, shape, rows, patch.frame, tables, way, blend)
      this.synth.time(0, patch.pace)
      this.gain = this.target = patch.gain
      this.port.onmessage = ({ data }: MessageEvent<Command>) => {
        if (data === 'close') this.open = false
        else if ('frame' in data) {
          this.synth.update(data.frame, false)
          this.synth.speed(data.pace)
          this.target = data.gain
        } else if ('note' in data) {
          this.last = data.id
          // A first tap can be over before the module loads. Count rendered
          // samples so it still has an audible attack at every device rate.
          this.keys.set(data.id, {
            release: this.synth.press(data.note, data.velocity),
            until: this.played + Math.ceil(sampleRate * 0.03),
            up: false,
          })
        } else {
          const key = this.keys.get(data.id)
          if (!key) return
          if (this.played < key.until) key.up = true
          else {
            this.keys.delete(data.id)
            key.release()
          }
        }
      }
    }

    process(_: Float32Array[][], [[left, right]]: [[Float32Array, Float32Array]]) {
      if (!this.open) return false
      this.synth.process(left, right)
      const step = (this.target - this.gain) / left.length
      for (let i = 0; i < left.length; i++) {
        this.gain += step
        left[i] = left[i]! * this.gain
        right[i] = right[i]! * this.gain
      }
      this.gain = this.target
      this.played += left.length
      for (const [id, key] of this.keys) {
        if (!key.up || this.played < key.until) continue
        this.keys.delete(id)
        key.release()
      }
      if (this.last && this.synth.idle) {
        this.port.postMessage(this.last)
        this.last = 0
      }
      return true
    }
  }
  registerProcessor('music-wf33-preview', Preview)
}

const install = audioModule(
  () =>
    `(${register.toString()})(${wf33Kernel.toString()}, ${wf33Way.toString()}, ${wf33Blend.toString()}, ` +
    `${JSON.stringify(wf33Shape)}, ${JSON.stringify(wf33Rows())})`,
)

type Run = {
  patch: Patch
  synth?: Synth
  node?: AudioWorkletNode
  pending: Command[]
  last: number
  gain: number
  port: number | undefined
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
/** An audition of the desk's WF-33 patch, independent of the song and its
 * routes. Only explicitly buffered hosts render blocks on the page.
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

  private readonly refresh = () => {
    for (const run of this.runs.values()) this.modulate(run.port)
  }

  private modulate(port: number | undefined) {
    const run = this.runs.get(port)
    if (!run) return
    const next = patch(this.project)
    const { frame } = next
    if (port !== undefined && port === this.motionPort) {
      frame.root *= 2 ** (this.bend / 12)
      frame.bright += this.tone * 2.5
      frame.x = Math.max(-1, Math.min(1, frame.x + this.tone))
    }
    if (
      run.patch.gain === next.gain &&
      run.patch.pace === next.pace &&
      (Object.keys(frame) as (keyof Wf33Frame)[]).every(key => frame[key] === run.patch.frame[key])
    )
      return
    run.patch = next
    run.node?.port.postMessage(next)
    run.synth?.update(frame, false)
    run.synth?.speed(next.pace)
  }

  private connect(run: Run) {
    const { ctx, port } = run
    const node = new AudioWorkletNode(ctx, 'music-wf33-preview', {
      numberOfInputs: 0,
      outputChannelCount: [2],
      processorOptions: { patch: run.patch, tables: tableNames.map(wf33Table) },
    })
    run.node = node
    const fault = (event: Event) => {
      if (this.runs.get(port) !== run) return
      this.failed(port, audioProcessorFailure('WF-33 preview', 'processor failed', event).message)
    }
    node.onprocessorerror = node.port.onmessageerror = fault
    node.port.onmessage = ({ data }: MessageEvent<number>) => {
      if (this.runs.get(port) === run && run.last === data) this.end(port)
    }
    node.connect(run.destination)
    for (const command of run.pending) node.port.postMessage(command)
    run.pending.length = 0
  }

  private open(port?: number): Run {
    const speaker = port === undefined ? undefined : this.speakers.get(port)?.notes
    const ctx = speaker?.ctx ?? openPreview({ latencyHint: 'interactive' }, 'instrument')
    try {
      const run: Run = {
        patch: patch(this.project),
        pending: [],
        last: 0,
        gain: 0,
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
      this.project.addEventListener('change', this.refresh)
      if (port !== undefined) this.modulate(port)
      const active = () => this.runs.get(port) === run
      const failed = () => {
        if (active()) this.failed(port, speakerFailure(ctx))
      }
      run.deadline = window.setTimeout(failed, navigator.userActivation?.hasBeenActive === false ? 250 : 5000)
      if (!speaker) {
        ctx.addEventListener('error', failed)
        run.releaseSpeaker = onSpeakerFailure(ctx, failed)
        ctx.addEventListener('statechange', () => {
          if (!active()) return
          if (speakerFailure(ctx)) failed()
          else if (ctx.state === 'closed') this.end(port)
        })
      }
      const output = speaker ? Promise.resolve() : openOutput(ctx, active)
      if (bufferedHost(ctx)) {
        const { frame, pace, gain } = run.patch
        run.synth = wf33Kernel(
          ctx.sampleRate,
          wf33Shape,
          wf33Rows(),
          frame,
          tableNames.map(wf33Table),
          wf33Way,
          wf33Blend,
        )
        run.synth.time(0, pace)
        run.gain = gain
        void output
          .then(() => {
            if (!active()) return
            window.clearTimeout(run.deadline)
            run.opening = false
            this.fill(run)
          })
          .catch(failed)
      } else {
        const module = install(ctx)
        void Promise.all([output, module])
          .then(() => {
            if (!active()) return
            this.connect(run)
            window.clearTimeout(run.deadline)
            run.opening = false
          })
          .catch(cause => {
            if (active())
              this.failed(
                port,
                speakerFailure(ctx) ??
                  audioProcessorFailure('WF-33 preview', 'processor setup failed', cause).message,
              )
          })
      }
      return run
    } catch (error) {
      if (!speaker && !this.runs.has(port)) closePreview(ctx)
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
      if (run.fresh.size >= 128 || run.pending.length >= 256) return silent
      const id = ++run.last
      const strike = { id, note: pitch - 69, velocity: velocity / 127 }
      const release = run.synth?.press(strike.note, strike.velocity)
      if (release) run.fresh.add(release)
      else if (run.node) run.node.port.postMessage(strike)
      else run.pending.push(strike)
      const up = () => {
        if (!this.held.delete(up) || this.runs.get(port) !== run) return
        // A quick tap can arrive in one MIDI poll or while the speaker opens.
        if (!release) {
          if (run.node) run.node.port.postMessage({ id })
          else run.pending.push({ id })
        } else if (run.fresh.has(release)) run.releases.add(release)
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
    const { ctx, synth, port } = run
    if (run.opening || !synth) return
    // Only a host that explicitly asks for blocks reaches this path.
    // Split the 32 ms window at kernel boundaries, including at 44.1 kHz.
    const frames = 32 * Math.round(ctx.sampleRate / 4000)
    const seconds = frames / ctx.sampleRate
    run.next = refillPreview(ctx, seconds, seconds * 3, run.queued, run.next, () => {
      if (synth.idle) return
      const buffer = ctx.createBuffer(2, frames, ctx.sampleRate)
      const left = buffer.getChannelData(0)
      const right = buffer.getChannelData(1)
      synth.process(left, right)
      const step = (run.patch.gain - run.gain) / frames
      let gain = run.gain
      for (let i = 0; i < left.length; i++) {
        gain += step
        left[i] = left[i]! * gain
        right[i] = right[i]! * gain
      }
      run.gain = run.patch.gain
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
    run.releaseSpeaker?.()
    if (!this.runs.size) {
      this.project.clips.events.removeEventListener('stop-preview', this.stop)
      this.project.removeEventListener('change', this.refresh)
    }
    const { node } = run
    if (node) {
      node.onprocessorerror = null
      node.port.onmessage = node.port.onmessageerror = null
      node.port.postMessage('close')
      node.port.close()
      node.disconnect()
    }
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

  readonly stop = () => {
    for (const port of this.runs.keys()) this.end(port)
    if (this.motionPort !== undefined) {
      this.motionPort = undefined
      this.bend = this.tone = 0
      this.changed()
    }
  }
}
