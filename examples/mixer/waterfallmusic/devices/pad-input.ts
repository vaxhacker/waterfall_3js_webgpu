import { PadPlayer } from '@waterfallmusic/sdk/devices/legowelt-pads'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { musicOutput, openPreview, previewBlocks } from '@waterfallmusic/sdk/output'
import { openOutput } from '@waterfallsim/studio/scene/audio-output'

// Keep the first strike immediate. Allow a busy frame to delay its refill
// by up to 45 ms, including time spent painting the pad.
const blockLength = 0.008
const refillDelay = 0.045
// A missing speaker can leave resume() pending indefinitely.
const startupTimeout = 5000
const queueLimit = 128

// Keep short blocks queued so a
// release or a new hat can cut a sounding note without starting the desk.
export class PadInput {
  private context?: AudioContext
  private events?: EventTarget
  private player?: PadPlayer
  private readonly timing = new Map<number, { settings: Patch; tempo: number }>()
  // A slow series of presses still cycles through the slices, even when
  // each sound finishes and gives back its audio context between strikes.
  private readonly turns = new Uint32Array(16)
  private next = 0
  private readonly queued = new Map<AudioBufferSourceNode, number>()
  // Until the output has the chosen speaker, strikes wait here with the time they
  // were played, in milliseconds. Then they follow in the same rhythm, each held as
  // long as it was. Whatever is struck after that, or on the system default, is
  // heard at once and takes the place of the strikes that still wait.
  private opening = false
  private deadline?: number
  private readonly stateChanged = () => {
    if (this.context?.state === 'closed') this.stop()
  }
  private readonly waiting = new Set<{ id: string; at: number; strike: boolean; play: () => void }>()
  // How far that replay is, on the same clock.
  private replayed = 0
  // Strikes that no block has yet. A quick tap still sounds for one of them.
  private readonly fresh = new Set<string>()
  // The strikes that are held down. Each has a name of its own, so the release of an
  // earlier one that still waits never ends the next one on the same key.
  private held = new Map<string, { id: string; late: boolean }>()
  private strikes = 0

  down(face: Face, note: number, velocity: number, key: string, light: (pad: number, slice: number) => void) {
    if (!face.audition || typeof AudioContext === 'undefined') return
    if (!this.context) {
      let ctx: AudioContext
      try {
        ctx = openPreview({ latencyHint: 'interactive' })
      } catch {
        return
      }
      const active = () => this.context === ctx
      this.context = ctx
      ctx.addEventListener('error', this.stop)
      ctx.addEventListener('statechange', this.stateChanged)
      this.deadline = window.setTimeout(this.stop, startupTimeout)
      this.events = face.audition.events
      this.events.addEventListener('stop-preview', this.stop)
      // Leave 6 dB before the stereo limiter for two full-strength strikes
      // or a hard pan. The song and export retain their own mix levels.
      this.player = new PadPlayer(ctx.sampleRate, face.audition.root, this.turns, 0.5)
      this.next = ctx.currentTime
      this.opening = !!musicOutput.value.speaker
      void openOutput(ctx, active)
        .then(() => {
          if (!active()) return
          window.clearTimeout(this.deadline)
          delete this.deadline
          if (!this.opening) return
          this.opening = false
          const [first] = this.waiting
          this.replayed = first!.at
          this.fill()
        })
        .catch(() => {
          if (active()) this.stop()
        })
      if (!active()) return
    }
    // Bound pending gestures while allowing every accepted key its release.
    if (this.deadline !== undefined && this.waiting.size >= queueLimit) return
    const player = this.player!
    const late = this.opening
    const id = this.held.get(key)?.id ?? String(++this.strikes)
    this.held.set(key, { id, late })
    // A strike below the threshold of its pad is none.
    let heard = false
    const play = () => {
      this.fresh.add(id)
      player.down(face.patch, face.tempo, id, { note, velocity, at: 0, length: 1 }, 1, (pad, slice) => {
        heard = true
        light(pad, slice)
      })
    }
    if (late) {
      this.waiting.add({ id, at: performance.now(), strike: true, play })
      return
    }
    play()
    if (heard) for (const old of this.waiting) if (old.strike) this.waiting.delete(old)
    this.fill()
  }

  up(key: string) {
    const { player } = this
    const strike = this.held.get(key)
    this.held.delete(key)
    if (!player || !strike) return
    const { id, late } = strike
    const play = () => player.up(id)
    // Without a delay of its own it is due with the next block.
    if (late || this.fresh.has(id))
      this.waiting.add({ id, at: late ? performance.now() : 0, strike: false, play })
    else play()
  }
  /** Play what is due at the start of the next block. */
  private replay() {
    for (const next of this.waiting) {
      if (next.at > this.replayed || (!next.strike && this.fresh.has(next.id))) continue
      this.waiting.delete(next)
      next.play()
    }
  }

  warp(pad: number, settings: Patch, tempo: number) {
    if (this.player) this.timing.set(pad, { settings, tempo })
  }

  private fill() {
    const ctx = this.context!
    const frames = Math.round(ctx.sampleRate * blockLength)
    const seconds = frames / ctx.sampleRate
    const blocks = previewBlocks(ctx, seconds, refillDelay, this.queued)
    const ready: AudioBufferSourceNode[] = []
    while (ready.length < blocks) {
      // Between two strikes that wait there can be silence.
      const more = [...this.waiting].some(({ strike }) => strike)
      this.replay()
      this.replayed += seconds * 1000
      const player = this.player
      if (this.context !== ctx || !player) return
      if (!player.sounding && !more) break
      // Coalesce pointer events at the audio boundary. A delayed strike
      // waiting for its speaker should also hear the most recent edit.
      for (const [pad, { settings, tempo }] of this.timing) player.warp(pad, settings, tempo)
      if (!more) this.timing.clear()
      const block = ctx.createBuffer(2, frames, ctx.sampleRate)
      player.render(block.getChannelData(0), block.getChannelData(1))
      this.fresh.clear()
      const source = ctx.createBufferSource()
      source.buffer = block
      source.connect(ctx.destination)
      source.onended = () => {
        source.disconnect()
        if (this.context !== ctx || !this.queued.delete(source)) return
        this.fill()
      }
      ready.push(source)
    }
    // The second render of a cold instrument can take longer than the
    // first block lasts. Schedule from one clock reading after rendering.
    this.next = Math.max(ctx.currentTime, this.next)
    for (const source of ready) {
      source.start(this.next)
      this.next += seconds
      this.queued.set(source, this.next)
    }
    if (!this.queued.size) this.close()
  }

  readonly stop = () => {
    this.turns.fill(0)
    this.close()
  }
  private close() {
    this.events?.removeEventListener('stop-preview', this.stop)
    window.clearTimeout(this.deadline)
    delete this.deadline
    const ctx = this.context
    if (ctx) {
      ctx.removeEventListener('error', this.stop)
      ctx.removeEventListener('statechange', this.stateChanged)
      if (ctx.state !== 'closed') void ctx.close().catch(() => {})
    }
    this.queued.clear()
    this.opening = false
    this.waiting.clear()
    this.timing.clear()
    this.fresh.clear()
    this.held.clear()
    delete this.events
    delete this.player
    delete this.context
  }
}
