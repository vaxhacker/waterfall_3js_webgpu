import { audioModule } from '@waterfallsim/sdk/audio/module'
import { PadPlayer, padSoundsFor, padStrikePatch } from '@waterfallmusic/sdk/devices/legowelt-pads'
import { padsFor, padSettings, response, sameWarp } from '@waterfallmusic/sdk/devices/pad-voice'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { musicOutput, openPreview, refillPreview } from '@waterfallmusic/sdk/output'
import { openOutput, speakerReady } from '@waterfallsim/studio/scene/audio-output'

// The fallback starts the first block immediately. Allow its next refill
// to wait up to 45 ms, including time spent painting the pad.
const blockLength = 0.008
const refillDelay = 0.045
// A missing speaker can leave resume() pending indefinitely.
const startupTimeout = 5000
const queueLimit = 128
// Leave 6 dB before the limiter for two full-strength hits or a hard pan.
// Only previews use this trim. Playback and exports keep their mix levels.
const previewGain = 0.5

type Light = (pad: number, slice: number) => void
type Reply =
  | { type: 'light'; rev: number; pad: number; slice: number; turn: number }
  | { type: 'ack' | 'idle'; rev: number }

function disconnect(node: AudioWorkletNode) {
  node.onprocessorerror = null
  node.port.onmessage = null
  node.port.postMessage({ type: 'stop' })
  node.port.close()
  node.disconnect()
}

// A module can load successfully but fail in the processor constructor.
// Until it answers, the original gestures remain available to the block player.
async function padNode(
  ctx: AudioContext,
  root: number,
  turns: Uint32Array,
  loaded: Promise<boolean>,
  active: () => boolean,
) {
  let node: AudioWorkletNode | undefined
  let waiting = true
  let timer: number | undefined
  const start = async () => {
    if (!(await loaded) || !waiting || !active()) return false
    const live = new AudioWorkletNode(ctx, 'music-pad', {
      numberOfInputs: 0,
      outputChannelCount: [2],
      processorOptions: { root, turns, gain: previewGain },
    })
    node = live
    return new Promise<boolean>(resolve => {
      live.onprocessorerror = () => resolve(false)
      live.port.onmessage = ({ data }) => {
        if (data.type === 'ready') resolve(true)
      }
      live.connect(ctx.destination)
    })
  }
  try {
    const timeout = new Promise<boolean>(done => {
      timer = window.setTimeout(() => done(false), 150)
    })
    if ((await Promise.race([start(), timeout])) && active()) return node
  } catch {
    // Hosts may reject construction or connection after accepting the module.
  } finally {
    waiting = false
    window.clearTimeout(timer)
  }
  if (node) disconnect(node)
}

// For dry audition the worklet keeps playing while the
// page draws. Hosts without it use short blocks of the same player.
export class PadInput {
  private context?: AudioContext
  private events?: EventTarget
  private player?: PadPlayer
  private node?: AudioWorkletNode
  private readonly sent = new Set<number>()
  private readonly lights = new Map<number, Light>()
  private revision = 0
  private idle?: number
  private unavailable = false
  // Convert timestamps recorded before the speaker opened to its audio clock.
  private offset = 0
  private readonly timing = new Map<number, { settings: Patch; tempo: number }>()
  private readonly struck = new Set<number>()
  // A slow series of presses still cycles through the slices, even when
  // each sound finishes and gives back its audio context between strikes.
  private readonly turns = new Uint32Array(16)
  private next = 0
  private readonly queued = new Map<AudioBufferSourceNode, number>()
  // While the speaker or processor starts, keep the rhythm and hold
  // duration of each gesture. A new live strike supersedes waiting hits.
  private opening = false
  private deadline?: number
  private readonly stateChanged = () => {
    if (this.context?.state === 'closed') this.stop()
  }
  private readonly waiting = new Set<{
    id: string
    at: number
    strike: boolean
    play: (at?: number) => void
  }>()
  // How far that replay is, on the same clock.
  private replayed = 0
  // Strikes that no block has yet. A quick tap still sounds for one of them.
  private readonly fresh = new Set<string>()
  // The strikes that are held down. Each has a name of its own, so the release of an
  // earlier one that still waits never ends the next one on the same key.
  private held = new Map<string, { id: string; late: boolean }>()
  private strikes = 0

  private listen(node: AudioWorkletNode) {
    this.node = node
    node.onprocessorerror = () => {
      if (this.node !== node) return
      // Never replay a possibly audible strike after a processor fault.
      // The next strike uses the block player.
      this.unavailable = true
      this.close()
    }
    node.port.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (this.node !== node) return
      if (data.type === 'light') {
        this.turns[data.pad] = data.turn
        this.lights.get(data.rev)?.(data.pad, data.slice)
      } else if (data.type === 'ack') this.lights.delete(data.rev)
      else if (data.rev && data.rev === this.revision) {
        // Reuse the loaded kit between hits. A later strike owns the output.
        window.clearTimeout(this.idle)
        this.idle = window.setTimeout(() => {
          if (this.node === node && data.rev === this.revision) this.close()
        }, 1000)
      }
    }
  }

  private async open(ctx: AudioContext, root: number, active: () => boolean) {
    const source =
      !this.unavailable &&
      ctx.audioWorklet &&
      typeof AudioWorkletNode !== 'undefined' &&
      typeof document !== 'undefined' &&
      document.getElementById?.('music-pad-processor')?.textContent
    this.opening = !!musicOutput.value.speaker || !!source
    // Resume inside the original gesture. Load in parallel with speaker selection.
    const output = openOutput(ctx, active)
    const loaded =
      source &&
      audioModule(() => source)(ctx).then(
        () => true,
        () => false,
      )
    await output
    if (!active()) return
    if (loaded) {
      const node = await padNode(ctx, root, this.turns, loaded, active)
      if (!active()) {
        if (node) disconnect(node)
        return
      }
      if (node) this.listen(node)
      else this.unavailable = true
      // The listener might have switched outputs again during installation.
      await speakerReady(ctx)
      if (!active()) return
    }
    window.clearTimeout(this.deadline)
    delete this.deadline
    if (!this.opening) return
    this.opening = false
    const [first] = this.waiting
    this.replayed = first!.at
    if (!this.node) return this.fill()
    this.offset = ctx.currentTime - this.replayed / 1000
    for (const event of this.waiting) event.play(event.at)
    this.waiting.clear()
    for (const [pad, { settings, tempo }] of this.timing) this.warpNow(pad, settings, tempo)
  }

  private when(stamp?: number) {
    const now = this.context!.currentTime
    return stamp === undefined ? now : Math.max(now, this.offset + stamp / 1000)
  }

  down(face: Face, note: number, velocity: number, key: string, light: Light) {
    if (!face.audition || typeof AudioContext === 'undefined') return
    // A rejected hit must not open the speaker, occupy the replay queue
    // or start the free LFO clock in either preview path.
    const layers = padsFor(face.patch, note)
    if (!layers.some(pad => response(padSettings(face.patch, pad), velocity))) return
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
      this.player = new PadPlayer(ctx.sampleRate, face.audition.root, this.turns, previewGain)
      this.next = ctx.currentTime
      void this.open(ctx, face.audition.root, active).catch(() => {
        if (active()) this.stop()
      })
      if (!active()) return
    }
    // Bound pending gestures while allowing every accepted key its release.
    if ((this.opening && this.waiting.size >= queueLimit) || this.lights.size >= queueLimit) return
    const player = this.player!
    const late = this.opening
    const id = this.held.get(key)?.id ?? String(++this.strikes)
    this.held.set(key, { id, late })
    for (const pad of layers) this.struck.add(pad)
    let heard = false
    const play = (stamp?: number) => {
      if (this.node) {
        window.clearTimeout(this.idle)
        delete this.idle
        if (!late) this.timing.clear()
        const rev = ++this.revision
        this.lights.set(rev, light)
        this.node.port.postMessage({
          type: 'down',
          key: id,
          rev,
          at: this.when(stamp),
          scheduled: late,
          note,
          velocity,
          tempo: face.tempo,
          patch: padStrikePatch(face.patch, note),
          sounds: padSoundsFor(face.patch, note, this.sent),
        })
        return
      }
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
    if (this.node) return
    if (heard) for (const old of this.waiting) if (old.strike) this.waiting.delete(old)
    this.fill()
  }

  up(key: string) {
    const { player } = this
    const strike = this.held.get(key)
    this.held.delete(key)
    if (!player || !strike) return
    const { id, late } = strike
    const play = (stamp?: number) => {
      if (this.node)
        this.node.port.postMessage({ type: 'up', key: id, rev: ++this.revision, at: this.when(stamp) })
      else player.up(id)
    }
    if (this.node && !this.opening) return play(late ? performance.now() : undefined)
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

  // A layered note or an earlier held key can still be running behind the
  // selected pad. Its tempo and any restored markers belong to its own reader.
  retimeOthers(selected: number, before: Face, next: Face) {
    if (before.tempo === next.tempo && before.patch === next.patch) return
    for (const pad of this.struck) {
      if (pad === selected) continue
      const settings = padSettings(next.patch, pad)
      if (before.tempo !== next.tempo || !sameWarp(padSettings(before.patch, pad), settings))
        this.warp(pad, settings, next.tempo)
    }
  }
  warp(pad: number, settings: Patch, tempo: number) {
    if (!this.player || this.idle !== undefined) return
    // The panel also paints on a new slice or beat. Send only changes.
    const old = this.timing.get(pad)
    if (old?.tempo === tempo && Object.keys(settings).every(key => settings[key] === old.settings[key]))
      return
    this.timing.set(pad, { settings, tempo })
    if (this.node && !this.opening) this.warpNow(pad, settings, tempo)
  }

  private warpNow(pad: number, settings: Patch, tempo: number) {
    this.node!.port.postMessage({ type: 'warp', pad, settings, tempo, rev: ++this.revision, at: this.when() })
  }

  private fill() {
    const ctx = this.context!
    const frames = Math.round(ctx.sampleRate * blockLength)
    const seconds = frames / ctx.sampleRate
    const next = refillPreview(ctx, seconds, refillDelay, this.queued, this.next, () => {
      // Between two strikes that wait there can be silence.
      const more = [...this.waiting].some(({ strike }) => strike)
      this.replay()
      this.replayed += seconds * 1000
      const player = this.player
      if (this.context !== ctx || !player) return
      if (!player.sounding && !more) return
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
      return source
    })
    if (this.context !== ctx) return
    this.next = next
    if (!this.queued.size) this.close()
  }

  readonly stop = () => {
    this.unavailable = false
    this.turns.fill(0)
    this.close()
  }
  private close() {
    this.events?.removeEventListener('stop-preview', this.stop)
    window.clearTimeout(this.deadline)
    delete this.deadline
    window.clearTimeout(this.idle)
    delete this.idle
    if (this.node) disconnect(this.node)
    delete this.node
    this.lights.clear()
    this.sent.clear()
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
    this.struck.clear()
    this.fresh.clear()
    this.held.clear()
    delete this.events
    delete this.player
    delete this.context
  }
}
