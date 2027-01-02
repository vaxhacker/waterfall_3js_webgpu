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
  private lastBlock = -1
  private lastLength = 0
  private priorLength = 0
  private renderedUntil = 0
  private lastStrike = -Infinity
  private readonly pending: (Pending | undefined)[] = []
  private head = 0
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
    this.projected.set(this.turns)
    this.player = new PadEngine(
      sampleRate,
      processorOptions.root,
      (kit, pad) => this.sounds.get(kit * 16 + pad)!,
      this.turns,
      processorOptions.gain,
    )
    this.port.onmessage = ({ data }: MessageEvent<Command>) => {
      try {
        this.receive(data)
      } catch (cause) {
        this.fail(cause)
      }
    }
    this.port.onmessageerror = () => this.fail('Cannot read pad command')
    this.port.postMessage({ type: 'ready' })
  }

  // Prepared voices store the absolute turn after their strike. Replaying
  // those assignments restores the projection after an out-of-order edit.
  private project(from: number, to: number) {
    for (let i = from; i < to; i++) {
      const event = this.pending[i]!
      if (event.type !== 'down') continue
      this.lastStrike = event.frame
      for (const v of event.voices) this.projected[v.pad] = v.turn
    }
  }

  private cancelWaiting(from: number) {
    // Preserve reverse acknowledgement order. Pack surviving commands
    // against the end, then close the gap once, even for a full replay.
    const queue = this.pending
    // Releases can already be in the queue. Gather the canceled keys
    // before the reverse pass so each matching release leaves with its tap.
    const canceled = new Set<string>()
    for (let i = from; i < queue.length; i++) {
      const event = queue[i]!
      if (event.type === 'down' && event.scheduled) canceled.add(event.key)
    }
    let end = queue.length
    for (let i = end - 1; i >= from; i--) {
      const old = queue[i]!
      if (old.type === 'down' && old.scheduled) {
        this.held.delete(old.key)
        this.ack(old.key, old.rev)
      } else if (old.type !== 'up' || !canceled.has(old.key)) queue[--end] = old
    }
    if (end > from) {
      queue.copyWithin(from, end)
      queue.length -= end - from
    }
  }

  private enqueue(index: number, event: Pending) {
    if (index === this.pending.length) this.pending.push(event)
    else this.pending.splice(index, 0, event)
  }

  // AudioWorklet has its own Wasm instance and error listeners. Pass
  // failures back across the port even if they occurred between blocks.
  private fail(cause: unknown) {
    if (this.stopped) return
    this.receive({ type: 'stop' })
    this.port.postMessage({ type: 'error', message: cause instanceof Error ? cause.message : String(cause) })
  }

  // A block label can repeat while the output still advances. In one
  // observed run the host reported blocks 0, 1, 1, 1, 4 for continuous
  // PCM. Recover the next unwritten frame for both messages and playback.
  // Bound the correction to the last two actual block lengths. A stalled
  // host must not run through future events, and a forward jump wins.
  private blockStart(stamp: number) {
    if (stamp < this.lastBlock || stamp >= this.renderedUntil) return stamp
    return Math.min(this.renderedUntil, stamp + this.lastLength + this.priorLength)
  }

  private receive(event: Command) {
    if (this.stopped) return
    if (event.type === 'stop') {
      this.stopped = true
      this.pending.length = 0
      this.head = 0
      this.sounds.clear()
      this.held.clear()
      this.port.onmessage = null
      this.port.onmessageerror = null
      return
    }
    this.idle = false
    this.rev = event.rev
    const now = this.blockStart(currentFrame)
    let frame = Math.max(now, Math.round(event.at * sampleRate))
    // A press and release can arrive together after the speaker opens.
    // A gated hit still gets the same minimum 8 ms as in buffered preview.
    if (event.type === 'up') {
      const earliest = this.held.get(event.key)
      if (earliest === undefined) return
      frame = Math.max(frame, earliest)
      this.held.delete(event.key)
    }
    const queue = this.pending
    // Compact only on delivery, and only when at least half the slots
    // have been consumed. Rendering never moves future events.
    if (this.head && this.head * 2 >= queue.length) {
      queue.copyWithin(0, this.head)
      queue.length -= this.head
      this.head = 0
    }
    let index = queue.length
    while (index > this.head && queue[index - 1]!.frame > frame) index--
    if (event.type === 'down') {
      const { patch, note, velocity, tempo, key, rev } = event
      for (const [pad, sound] of event.sounds) {
        // PadVoice reads the mono left channel. Its first fast strike
        // builds only the levels it needs. Later hits reuse that work.
        retainPadLevels(sound.left)
        this.sounds.set(patch.preset! * 16 + pad, sound)
      }
      // prepare advances the projected turns. Ordered strikes, including
      // ties and taps ahead of a delayed release, need no replay scan.
      const rewind = frame < this.lastStrike
      if (rewind) {
        this.projected.set(this.turns)
        this.project(this.head, index)
      }
      const origin = Math.min(this.origin, frame)
      const voices = this.player.prepare(
        patch,
        tempo,
        key,
        { note, velocity, at: 0, length: 1 },
        1,
        this.projected,
        frame - origin,
      )
      if (!voices.length) {
        if (rewind) this.project(index, queue.length)
        this.ack(key, rev)
        return
      }
      this.origin = origin
      this.lastStrike = frame
      if (rewind) {
        // Only an audible live press can supersede waiting strikes.
        if (!event.scheduled) this.cancelWaiting(index)
        this.project(index, queue.length)
      }
      this.held.set(key, frame + Math.round(sampleRate * 0.008))
      this.enqueue(index, { type: 'down', key, rev, frame, voices, scheduled: !!event.scheduled })
    } else if (event.type === 'warp') {
      // Update prepared readers as well as notes currently sounding. A
      // gesture while the speaker was opening applies to the waiting hits.
      const live = frame === now
      for (let i = live ? this.head : index; i < queue.length; i++) {
        const later = queue[i]!
        if (later.type !== 'down') continue
        for (const v of later.voices) if (v.pad === event.pad) v.voice.warp(event.settings, event.tempo)
      }
      // A live gesture needs no queue entry or reader setup in process().
      if (live) this.player.warp(event.pad, event.settings, event.tempo)
      else this.enqueue(index, { ...event, frame })
    } else this.enqueue(index, { ...event, frame })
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
    try {
      this.render(left, right)
      return true
    } catch (cause) {
      left.fill(0)
      right.fill(0)
      this.fail(cause)
      return false
    }
  }

  private render(left: Float32Array, right: Float32Array) {
    const stamp = currentFrame
    const start = this.blockStart(stamp)
    const until = start + left.length
    this.priorLength = stamp < this.lastBlock ? 0 : this.lastLength
    this.lastBlock = stamp
    this.lastLength = left.length
    this.renderedUntil = until
    let from = 0
    const queue = this.pending
    while (this.head < queue.length && queue[this.head]!.frame < until) {
      const next = queue[this.head]!
      queue[this.head++] = undefined
      const at = Math.max(from, next.frame - start)
      if (at > from && this.player.sounding) this.player.render(left, right, from, at)
      this.play(next)
      from = at
    }
    if (this.head && this.head === queue.length) {
      queue.length = 0
      this.head = 0
    }
    if (this.player.sounding) this.player.render(left, right, from)
    if (!this.idle && !this.player.sounding && !this.pending.length) {
      this.idle = true
      this.held.clear()
      this.port.postMessage({ type: 'idle', rev: this.rev })
    }
  }
}

registerProcessor('music-pad', PadProcessor)
