import { PadEngine, type Playing } from '@waterfallmusic/sdk/devices/pad-player'
import { retainPadLevels } from '@waterfallmusic/sdk/devices/one-warp'
import type { Patch, Source } from '@waterfallmusic/sdk/devices/types'

declare const sampleRate: number
declare const currentFrame: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, ctor: typeof PadProcessor): void

type Strike = {
  type: 'down'
  key: string
  note: number
  velocity: number
  patch: Patch
  tempo: number
  scheduled?: boolean
  sounds: [number, Source][]
}
type Release = { type: 'up'; key: string }
type Warp = { type: 'warp'; pad: number; settings: Patch; tempo: number }
type Command = { type: 'stop' } | ({ at: number; rev: number } & (Strike | Release | Warp))
type Pending = { frame: number } & (
  | { type: 'down'; rev: number; key: string; scheduled: boolean; voices: Playing[] }
  | Release
  | Warp
)

class PadProcessor extends AudioWorkletProcessor {
  private readonly player: PadEngine
  private readonly sounds = new Map<number, Source>()
  private readonly turns: Uint32Array
  private readonly projected = new Uint32Array(16)
  private readonly pending: Pending[] = []
  private readonly held = new Map<string, number>()
  private origin = Infinity
  private rev = 0
  private idle = true
  private stopped = false

  constructor({
    processorOptions,
  }: { processorOptions: { root: number; turns: Uint32Array; gain?: number } }) {
    super()
    this.turns = processorOptions.turns
    this.player = new PadEngine(
      sampleRate,
      processorOptions.root,
      (kit, pad) => this.sounds.get(kit * 16 + pad)!,
      this.turns,
      processorOptions.gain,
    )
    this.port.onmessage = ({ data }: MessageEvent<Command>) => this.receive(data)
    this.port.postMessage({ type: 'ready' })
  }

  private receive(event: Command) {
    if (this.stopped) return
    if (event.type === 'stop') {
      this.stopped = true
      this.pending.length = 0
      this.sounds.clear()
      this.held.clear()
      this.port.onmessage = null
      return
    }
    this.idle = false
    this.rev = event.rev
    let frame = Math.max(currentFrame, Math.round(event.at * sampleRate))
    // A press and release can arrive together after the speaker opens.
    // A gated hit still gets the same minimum 8 ms as in buffered preview.
    if (event.type === 'up') {
      frame = Math.max(frame, this.held.get(event.key) ?? frame)
      this.held.delete(event.key)
    }
    const queue = this.pending
    let index = queue.length
    while (index && queue[index - 1]!.frame > frame) index--
    if (event.type === 'down') {
      const { patch, note, velocity, tempo, key, rev } = event
      for (const [pad, sound] of event.sounds) {
        // PadVoice reads the mono left channel. Its first fast strike
        // builds only the levels it needs. Later hits reuse that work.
        retainPadLevels(sound.left)
        this.sounds.set(patch.preset! * 16 + pad, sound)
      }
      // Build readers on message delivery. Only strikes which precede
      // this one on the audio clock count towards its slice number.
      this.projected.set(this.turns)
      for (let i = 0; i < index; i++) {
        const earlier = queue[i]!
        if (earlier.type === 'down') for (const v of earlier.voices) this.projected[v.pad] = v.turn
      }
      this.origin = Math.min(this.origin, frame)
      const voices = this.player.prepare(
        patch,
        tempo,
        key,
        { note, velocity, at: 0, length: 1 },
        1,
        this.projected,
        frame - this.origin,
      )
      if (!voices.length) {
        this.ack(key, rev)
        return
      }
      // An audible live press supersedes strikes still waiting for the
      // original speaker. A press below the threshold leaves them alone.
      if (!event.scheduled) {
        for (let i = queue.length - 1; i >= index; i--) {
          const old = queue[i]!
          if (old.type !== 'down' || !old.scheduled) continue
          queue.splice(i, 1)
          this.held.delete(old.key)
          this.ack(old.key, old.rev)
        }
      }
      this.held.set(key, frame + Math.round(sampleRate * 0.008))
      queue.splice(index, 0, { type: 'down', key, rev, frame, voices, scheduled: !!event.scheduled })
    } else if (event.type === 'warp') {
      // Update prepared readers as well as notes currently sounding. A
      // gesture while the speaker was opening applies to the waiting hits.
      const live = frame === currentFrame
      for (let i = live ? 0 : index; i < queue.length; i++) {
        const later = queue[i]!
        if (later.type !== 'down') continue
        for (const v of later.voices) if (v.pad === event.pad) v.voice.warp(event.settings, event.tempo)
      }
      // A live gesture needs no queue entry or reader setup in process().
      if (live) this.player.warp(event.pad, event.settings, event.tempo)
      else queue.splice(index, 0, { ...event, frame })
    } else queue.splice(index, 0, { ...event, frame })
  }

  private ack(key: string, rev: number) {
    this.port.postMessage({ type: 'ack', key, rev })
  }

  private play(event: Pending) {
    if (event.type === 'up') this.player.up(event.key)
    else if (event.type === 'warp') this.player.warp(event.pad, event.settings, event.tempo)
    else {
      const { key, rev, voices } = event
      this.player.start(voices)
      for (const { pad, voice, turn } of voices)
        this.port.postMessage({ type: 'light', key, rev, pad, slice: voice.slice, turn })
      this.ack(key, rev)
    }
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]) {
    if (this.stopped) return false
    const left = outputs[0]![0]!
    const right = outputs[0]![1]!
    const until = currentFrame + left.length
    let from = 0
    while (this.pending.length && this.pending[0]!.frame < until) {
      const next = this.pending.shift()!
      const at = Math.max(from, next.frame - currentFrame)
      if (at > from && this.player.sounding) this.player.render(left, right, from, at)
      this.play(next)
      from = at
    }
    if (this.player.sounding) this.player.render(left, right, from)
    if (!this.idle && !this.player.sounding && !this.pending.length) {
      this.idle = true
      this.held.clear()
      this.port.postMessage({ type: 'idle', rev: this.rev })
    }
    return true
  }
}

registerProcessor('music-pad', PadProcessor)
