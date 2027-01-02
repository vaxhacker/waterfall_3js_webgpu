import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { bufferedHost } from '@waterfallmusic/sdk/constellation/voices'
import { PadPlayer, padStrikeMessage } from '@waterfallmusic/sdk/devices/legowelt-pads'
import {
  acceptsStrike,
  padsFor,
  padSettings,
  sameWarp,
  warpSettings,
} from '@waterfallmusic/sdk/devices/pad-voice'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { closePreview, musicOutput, openPreview, refillPreview } from '@waterfallmusic/sdk/output'
import {
  onSpeakerFailure,
  openOutput,
  speakerFailure,
  speakerReady,
} from '@waterfallsim/studio/scene/audio-output'

// Block-only SDK hosts start the first block in this turn. Allow the next refill
// to wait up to 45 ms, including time spent painting the pad.
const blockLength = 0.008
const refillDelay = 0.045
// A missing speaker can leave resume() pending indefinitely.
const startupTimeout = 5000
const queueLimit = 128
// Leave 6 dB before the limiter for two full-strength hits or a hard pan.
// Only previews use this trim. Playback and exports keep their mix levels.
const previewGain = 0.5

type PadOutput = ReturnType<NonNullable<NonNullable<Face['audition']>['output']>>
// Multiple pad faces can now share one context. Register the processor once.
const loadPads = audioModule(() => document.getElementById('music-pad-processor')!.textContent!)
type Light = (pad: number, slice: number) => void
type Reply =
  | { type: 'error'; message: string }
  | { type: 'light'; rev: number; pad: number; slice: number; turn: number }
  | { type: 'ack' | 'idle'; rev: number }

function disconnect(node: AudioWorkletNode) {
  node.onprocessorerror = null
  node.port.onmessage = null
  node.port.onmessageerror = null
  try {
    node.port.postMessage({ type: 'stop' })
  } catch {
    // A broken port must not prevent disconnecting the speaker.
  }
  node.port.close()
  node.disconnect()
}

// A module can load successfully but fail in the processor constructor.
// Release the queued gestures only after a positive reply.
async function padNode(
  ctx: AudioContext,
  destination: AudioNode,
  gain: number,
  root: number,
  turns: Uint32Array,
  loaded: Promise<{ error: unknown } | undefined>,
  active: () => boolean,
) {
  // Loading, speaker selection and the processor's answer share the preview's
  // five-second deadline. The answer comes through the page, so a shorter limit
  // takes a busy page for a broken processor. The 30 s of the programs that a
  // whole song waits for are too long for a tap. WF-33 has five seconds too.
  const failure = await loaded
  if (!active()) return
  if (failure) throw Error('pad module load failed', { cause: failure.error })
  let node: AudioWorkletNode | undefined
  let timer: number | undefined
  const start = () => {
    const live = new AudioWorkletNode(ctx, 'music-pad', {
      numberOfInputs: 0,
      outputChannelCount: [2],
      processorOptions: { root, turns, gain },
    })
    node = live
    return new Promise<AudioWorkletNode>((resolve, reject) => {
      live.onprocessorerror = () => reject(Error('pad processor startup failed'))
      live.port.onmessageerror = () => reject(Error('unreadable pad startup reply'))
      live.port.onmessage = ({ data }) => {
        if (data.type === 'ready') resolve(live)
        else if (data.type === 'error') reject(Error(data.message))
      }
      live.connect(destination)
    })
  }
  try {
    const reply = start()
    // The deadline has reported it by then. This lets go of a processor that never answers.
    const timeout = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(Error('pad processor startup timed out')), startupTimeout)
    })
    const ready = await Promise.race([reply, timeout])
    if (ready && active()) {
      node = undefined
      return ready
    }
  } finally {
    window.clearTimeout(timer)
    if (node) disconnect(node)
  }
}

// For dry audition the worklet keeps playing while the
// page draws. A host that asks for it gets short blocks of the same player.
export class PadInput {
  private context?: AudioContext
  private desk?: PadOutput
  private destination?: AudioNode
  private events?: EventTarget
  private player?: PadPlayer
  private node?: AudioWorkletNode
  private readonly sent = new Set<number>()
  private readonly lights = new Map<number, Light>()
  private revision = 0
  private idle?: number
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
  private firstBlock = false
  private deadline?: number
  private releaseSpeaker?: () => void
  private readonly stateChanged = () => {
    // Buffered hosts can accept a strike before resume resolves. Only
    // mark the preview as started once it has a destination.
    const ctx = this.context
    if (ctx && (ctx.state === 'closed' || (!this.desk && this.destination && ctx.state !== 'running')))
      this.close()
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

  private fail(stage: string, cause?: unknown) {
    // Never replay a possibly audible strike after a processor fault.
    // Only a fresh press may open another processor.
    this.desk?.fail?.('Drumwelt · ' + stage)
    this.close()
    audioProcessorFailure('Drumwelt', stage, cause)
  }

  private send(message: unknown) {
    try {
      this.node!.port.postMessage(message)
    } catch (cause) {
      this.fail('pad command failed', cause)
    }
  }

  private listen(node: AudioWorkletNode) {
    this.node = node
    node.onprocessorerror = () => {
      if (this.node === node) this.fail('pad processor stopped')
    }
    node.port.onmessageerror = () => {
      if (this.node === node) this.fail('unreadable pad processor reply')
    }
    node.port.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (this.node !== node) return
      if (data.type === 'error') return this.fail(data.message)
      if (data.type === 'light') {
        this.turns[data.pad] = data.turn
        this.lights.get(data.rev)?.(data.pad, data.slice)
      } else if (data.type === 'ack') {
        if (this.lights.delete(data.rev) && this.deadline !== undefined) {
          window.clearTimeout(this.deadline)
          delete this.deadline
        }
      } else if (data.rev && data.rev === this.revision) {
        // Reuse the loaded kit between hits. A later strike owns the output.
        window.clearTimeout(this.idle)
        this.idle = window.setTimeout(() => {
          if (this.node === node && data.rev === this.revision) this.close()
        }, 1000)
      }
    }
  }

  private async open(ctx: AudioContext, root: number, active: () => boolean) {
    const page = typeof document === 'undefined' ? undefined : document
    const source = page?.getElementById?.('music-pad-processor')?.textContent
    // Blocks made on the page are a host's choice. They never stand in for a processor
    // that is missing.
    if (!source && !bufferedHost(ctx)) return this.fail('pad processor script missing')
    if (source && (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined'))
      return this.fail('pad processor needs AudioWorklet')
    this.opening = !!this.desk || !!musicOutput.value.speaker || !!source
    // Resume inside the original gesture. Load in parallel with speaker selection.
    const output = this.desk ? this.desk.ready : openOutput(ctx, active).then(() => ctx.destination)
    const loaded =
      source &&
      loadPads(ctx).then(
        () => undefined,
        (error: unknown) => ({ error }),
      )
    const destination = await output
    if (!active()) return
    this.destination = destination
    if (loaded) {
      let node: AudioWorkletNode | undefined
      try {
        node = await padNode(ctx, destination, this.desk ? 1 : previewGain, root, this.turns, loaded, active)
      } catch (cause) {
        if (active())
          this.fail('pad setup failed · ' + (cause instanceof Error ? cause.message : String(cause)), cause)
        return
      }
      if (!node) return
      if (!active()) {
        disconnect(node)
        return
      }
      this.listen(node)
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
    // A constructor can report ready even if the audio thread never
    // takes the first strike. Give it a fresh deadline after speaker setup.
    const live = this.node
    this.deadline = window.setTimeout(() => {
      if (this.node === live && this.deadline !== undefined) this.fail('pad first strike timed out')
    }, startupTimeout)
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
    if (!layers.some(pad => acceptsStrike(face.patch, pad, velocity))) return
    // The device's statechange event can arrive after this gesture.
    this.stateChanged()
    // The system can also stop the output of a desk. Strikes on a clock that stands
    // still would all sound at once when it goes on, so this one opens a new output.
    if (this.desk && this.destination && this.context!.state !== 'running') this.close()
    if (!this.context) {
      let ctx: AudioContext
      try {
        const desk = face.audition.output?.(this.stop)
        if (desk) {
          void desk.ready.catch(() => {})
          if (!desk.ctx) {
            desk.close()
            return this.fail('pad mixer unavailable')
          }
          this.desk = desk
          ctx = desk.ctx
        } else ctx = openPreview({ latencyHint: 'interactive' }, 'instrument')
      } catch {
        return
      }
      const desk = this.desk
      const active = () => this.context === ctx && this.desk === desk
      this.context = ctx
      // The pads have no status line of their own. Close the preview and say why.
      this.releaseSpeaker = onSpeakerFailure(ctx, () =>
        this.fail(speakerFailure(ctx) ?? 'speaker unavailable'),
      )
      ctx.addEventListener('error', this.stop)
      ctx.addEventListener('statechange', this.stateChanged)
      this.deadline = window.setTimeout(() => {
        if (active()) this.fail('pad preview startup timed out')
      }, startupTimeout)
      this.events = face.audition.events
      this.events.addEventListener('stop-preview', this.stop)
      this.player = new PadPlayer(ctx.sampleRate, face.audition.root, this.turns, this.desk ? 1 : previewGain)
      this.next = ctx.currentTime
      void this.open(ctx, face.audition.root, active).catch(cause => {
        if (active()) this.fail('pad output unavailable', cause)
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
        this.send({
          type: 'down',
          key: id,
          rev,
          at: this.when(stamp),
          scheduled: late,
          note,
          velocity,
          tempo: face.tempo,
          ...padStrikeMessage(face.patch, note, this.sent, velocity),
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
    try {
      play()
    } catch (cause) {
      return this.fail('pad strike failed', cause)
    }
    if (this.node || !this.context) return
    if (heard) for (const old of this.waiting) if (old.strike) this.waiting.delete(old)
    if (this.queued.size) return this.fill()
    if (this.firstBlock) return
    // Collect the entire chord before committing the first output buffer.
    // A stop or speaker change can retire this context during the same turn.
    this.firstBlock = true
    const ctx = this.context
    queueMicrotask(() => {
      if (this.context !== ctx) return
      this.firstBlock = false
      this.fill()
    })
  }

  up(key: string) {
    const { player } = this
    const strike = this.held.get(key)
    this.held.delete(key)
    if (!player || !strike) return
    const { id, late } = strike
    const play = (stamp?: number) => {
      if (this.node) this.send({ type: 'up', key: id, rev: ++this.revision, at: this.when(stamp) })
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
    if (old?.tempo === tempo && sameWarp(settings, old.settings)) return
    const timing = warpSettings(settings)
    this.timing.set(pad, { settings: timing, tempo })
    if (this.node && !this.opening) this.warpNow(pad, timing, tempo)
  }

  private warpNow(pad: number, settings: Patch, tempo: number) {
    this.send({ type: 'warp', pad, settings, tempo, rev: ++this.revision, at: this.when() })
  }

  private fill() {
    try {
      this.renderBlocks()
    } catch (cause) {
      this.fail('pad preview render failed', cause)
    }
  }

  private renderBlocks() {
    const ctx = this.context!
    const frames = Math.round(ctx.sampleRate * blockLength)
    const seconds = frames / ctx.sampleRate
    const next = refillPreview(ctx, seconds, refillDelay, this.queued, this.next, () => {
      // Between two strikes that wait there can be silence.
      let more = false
      for (const event of this.waiting) {
        if (event.strike) {
          more = true
          break
        }
      }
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
      source.connect(this.destination ?? ctx.destination)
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
      this.releaseSpeaker?.()
      delete this.releaseSpeaker
      ctx.removeEventListener('error', this.stop)
      ctx.removeEventListener('statechange', this.stateChanged)
      for (const source of this.queued.keys()) {
        source.onended = null
        source.disconnect()
      }
      if (this.desk) this.desk.close()
      else closePreview(ctx)
      delete this.desk
      delete this.destination
    }
    this.queued.clear()
    this.firstBlock = false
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
