import { PadPlayer } from '@waterfallmusic/sdk/devices/legowelt-pads'
import type { Face } from '@waterfallmusic/sdk/devices/types'
import { musicOutput, openPreview } from '@waterfallmusic/sdk/output'
import { openOutput } from '@waterfallsim/studio/scene/audio-output'

// A dry audition, like Sampler preview. Keep two short blocks queued so a
// release or a new hat can cut a sounding note without starting the desk.
export class PadInput {
  private context?: AudioContext
  private events?: EventTarget
  private player?: PadPlayer
  // A slow series of presses still cycles through the slices, even when
  // each sound finishes and gives back its audio context between strikes.
  private readonly turns = new Uint32Array(16)
  private next = 0
  private queued = 0
  // Strikes and releases until the output has the chosen speaker, in the order
  // played. On the system default nothing waits, and a pad answers at once.
  private waiting?: (() => void)[]

  down(face: Face, note: number, velocity: number, key: string, light: (pad: number, slice: number) => void) {
    if (!face.audition || typeof AudioContext === 'undefined') return
    if (!this.context) {
      const ctx = openPreview({ latencyHint: 'interactive' })
      const active = () => this.context === ctx
      this.context = ctx
      this.events = face.audition.events
      this.events.addEventListener('stop-preview', this.stop)
      this.player = new PadPlayer(ctx.sampleRate, face.audition.root, this.turns)
      this.next = ctx.currentTime
      if (musicOutput.value.speaker) this.waiting = []
      void openOutput(ctx, active)
        .then(() => {
          const { waiting } = this
          if (!waiting || !active()) return
          delete this.waiting
          for (const play of waiting) if (active()) play()
        })
        .catch(() => {
          if (active()) this.stop()
        })
    }
    const player = this.player!
    this.play(() => {
      player.down(face.patch, face.tempo, key, { note, velocity, at: 0, length: 1 }, 1, light)
      this.fill()
    })
  }

  up(key: string) {
    const { player } = this
    if (player) this.play(() => player.up(key))
  }
  private play(act: () => void) {
    if (this.waiting) this.waiting.push(act)
    else act()
  }

  private fill() {
    const ctx = this.context!
    while (this.queued < 2 && this.player!.sounding) {
      const block = ctx.createBuffer(2, Math.round(ctx.sampleRate * 0.016), ctx.sampleRate)
      this.player!.render(block.getChannelData(0), block.getChannelData(1))
      const source = ctx.createBufferSource()
      source.buffer = block
      source.connect(ctx.destination)
      source.onended = () => {
        source.disconnect()
        if (this.context !== ctx) return
        this.queued--
        this.fill()
      }
      this.next = Math.max(ctx.currentTime, this.next)
      source.start(this.next)
      this.next += block.duration
      this.queued++
    }
    if (!this.queued) this.close()
  }

  readonly stop = () => {
    this.turns.fill(0)
    this.close()
  }
  private close() {
    this.events?.removeEventListener('stop-preview', this.stop)
    void this.context?.close()
    this.queued = 0
    delete this.waiting
    delete this.events
    delete this.player
    delete this.context
  }
}
