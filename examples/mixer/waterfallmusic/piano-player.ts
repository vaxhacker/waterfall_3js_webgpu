import { players } from '@waterfallmusic/sdk/channel-title'
import { keyRack } from '@waterfallmusic/sdk/constellation/scheduler'
import { renderKey } from '@waterfallmusic/sdk/devices/audio'
import { gateEnvelope } from '@waterfallmusic/sdk/gates'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

// A live note has no known duration. For a sustained rendered voice, join
// the tail before its release back into itself, never looping the attack.
// Only use this on a private key buffer, never a scheduled part or a sample.
function sustain(player: AudioBufferSourceNode, buffer: AudioBuffer, from: number, until: number) {
  const end = Math.min(buffer.length, Math.floor(until * buffer.sampleRate))
  const span = end - Math.ceil(from * buffer.sampleRate)
  if (span < 128) return
  const stop = end - Math.min(Math.floor(span / 5), Math.floor(buffer.sampleRate * 0.08))
  const start = stop - Math.min(Math.floor(span / 3), Math.floor(buffer.sampleRate * 0.45))
  const join = Math.min(Math.floor(span / 10), Math.floor(buffer.sampleRate * 0.025))
  for (let side = 0; side < buffer.numberOfChannels; side++) {
    const samples = buffer.getChannelData(side)
    for (let i = 0; i < join; i++) {
      const a = stop - join + i
      const b = start - join + i
      samples[a] = samples[a]! + (samples[b]! - samples[a]!) * (i / join)
    }
  }
  player.loopStart = start / buffer.sampleRate
  player.loopEnd = stop / buffer.sampleRate
  player.loop = true
}

interface Press {
  channel: number
  note: number
  input: Map<number, readonly { note: number; at: number; length: number }[]>
  start: number
  clock?: AudioContext
  release(): void
}

/** Live presses belong to the desk, separate from its clock and saved performance.
 * Each touch gets its own release, including two fingers on the same pitch. */
export class PianoPlayer extends EventTarget {
  private keys = new Set<Press>()
  private opening: Promise<void> | undefined
  private retire: number | undefined
  constructor(private transport: MusicTransport) {
    super()
  }
  get active() {
    return !!this.keys.size
  }
  private changed() {
    this.dispatchEvent(new Event('change'))
  }
  /** Monitor the key itself and the live input from earlier tracks. */
  read(channel: number, input: Set<number>, played: Set<number>) {
    const { sequence } = this.transport.project
    for (const key of this.keys) {
      const now = key.clock?.currentTime ?? performance.now() / 1000
      if (key.channel === channel) played.add(key.note)
      const tick = ((now - key.start) * sequence.tempo) / 15
      for (const hit of key.input.get(channel) ?? [])
        if (tick >= hit.at && (tick < hit.at + hit.length || hit.at + hit.length >= sequence.length))
          input.add(hit.note)
    }
  }
  press(channel: number, note: number, velocity = 100) {
    const { project, starting } = this.transport
    const { sequence } = project
    const score = !starting && sequence.pianoVoice(channel, note, velocity)
    if (!score) return () => {}
    const input = new Map<number, ReturnType<StepSequence['score']>['notes']>()
    const targets: number[] = []
    for (const n of project.tracks.midi) {
      if (!score.channelAudible(n)) continue
      const chain = sequence.chainLayout(n)
      if (n !== channel && chain.order.includes('piano') && !chain.bypassed.includes('piano'))
        input.set(n, score.score(n, 'piano').notes)
      if (
        project.destination(n) &&
        players(project, n, chain, true).some(p => !p.bypassed) &&
        score.score(n).notes.length
      )
        targets.push(n)
    }
    let end: (() => void) | undefined
    const key: Press = {
      note,
      channel,
      input,
      start: performance.now() / 1000,
      release: () => {
        if (!this.keys.delete(key)) return
        end?.()
        this.changed()
        if (this.active || this.transport.playing || this.transport.starting || !this.retireAudio) return
        this.retire = window.setTimeout(() => this.closeOutput(), 350)
      },
    }
    this.keys.add(key)
    this.changed()
    if (targets.length) {
      clearTimeout(this.retire)
      void this.sound(key, score, targets)
        .then(stop => {
          if (this.keys.has(key)) end = stop
          else stop?.()
        })
        .catch(error => {
          key.release()
          this.transport.error = (error as Error).message
          this.transport.dispatchEvent(new Event('change'))
        })
    }
    return key.release
  }
  private retireAudio = false
  private closeOutput() {
    clearTimeout(this.retire)
    if (this.retireAudio && !this.transport.playing && !this.transport.starting)
      this.transport.project.audio.close()
    this.retireAudio = false
    this.opening = undefined
  }
  stop() {
    for (const key of this.keys) key.release()
    this.closeOutput()
  }
  private async sound(key: Press, score: StepSequence, targets: number[]) {
    const { project } = this.transport
    const { audio } = project
    if (!this.transport.playing) {
      if (!this.opening) {
        this.retireAudio = !audio.enabled
        this.opening = audio.resume()
      }
      await this.opening
      if (!this.keys.has(key)) return
      project.update(this.transport.position, 0)
    }
    const ctx = audio.context
    if (!ctx) return
    const parts = targets.flatMap(n => renderKey(project, score, n))
    const outputs = new Map<number, GainNode>()
    const players: AudioBufferSourceNode[] = []
    const cleanup: (() => void)[] = []
    const dispose = () => {
      for (const close of cleanup) close()
      for (const output of outputs.values()) output.disconnect()
    }
    try {
      for (const n of targets) {
        const bus = project.destination(n)
        const destination = bus && audio.input(bus)
        if (destination) {
          const gate = ctx.createGain()
          gate.connect(destination)
          outputs.set(n, gate)
        }
      }
      const start = ctx.currentTime
      key.clock = ctx
      key.start = start
      for (const { channel, source, buffer } of parts) {
        const output = outputs.get(channel)
        if (!output) continue
        const player = ctx.createBufferSource()
        const hits = score.score(channel).notes
        const last = hits.at(-1)
        if (last && last.at + last.length >= score.length && hits[0]?.at === last.at && source !== 'Grains')
          sustain(player, buffer, (last.at * 15) / score.tempo, score.seconds)
        player.buffer = buffer
        player.connect(output)
        player.start(start)
        players.push(player)
      }
      for (const [bus, n] of project.gateRouting()) {
        const output = outputs.get(n)
        const strip = audio.input(bus)
        const input = strip && project.instruments.keyInput(strip)
        if (!input || !output) continue
        const gate = ctx.createGain()
        const pan = ctx.createStereoPanner()
        const value = score.channel(n).pan
        pan.pan.value = (value - 64) / (value < 64 ? 64 : 63)
        for (const edge of gateEnvelope(n, score.messages()))
          if (edge.seconds < score.seconds) gate.gain.setValueAtTime(edge.level, start + edge.seconds)
        input.connect(gate).connect(pan).connect(output)
        cleanup.push(() => input.disconnect(gate))
      }
      const rack = keyRack(project, score, ctx, outputs, start)
      if (rack) cleanup.push(rack)
      this.changed()
      return () => {
        const now = ctx.currentTime
        const off = now + 0.008
        for (const output of outputs.values()) {
          output.gain.setValueAtTime(1, now)
          output.gain.linearRampToValueAtTime(0, off)
        }
        for (const player of players) player.stop(off)
        window.setTimeout(dispose, 25)
      }
    } catch (error) {
      dispose()
      throw error
    }
  }
}
