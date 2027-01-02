import { openLiveMonitor, type LiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import { liveReason, renderLive } from '@waterfallmusic/sdk/live-render'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { routedOutput } from '@waterfallmusic/sdk/routed-output'

export type PlayerPort = number | `midi:${number}`
type Port = PlayerPort | undefined
type Motion = { bend: number; tone: number }
type Voice = {
  port: Port
  released: boolean
  ends: Set<() => void>
  moves: Set<(motion: Motion) => void>
  cancel: () => void
}

const neutral = { bend: 0, tone: 0 }
const silent = () => {}
const trim = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value || 0))

// Both the pad worklet and a rendered instrument enter before Audio To.
// The desk owns inserts, sends, Main, monitoring and the tape copies.
function channelInput(project: MusicProject, monitor: LiveMonitor, channel: number, retire: () => void) {
  const { ctx } = monitor
  const inlet = monitor.input(channel)
  if (!inlet) throw Error('No mixer input · check Audio To')
  const { sequence } = project
  const owner = project.trackId(channel)
  const level = ctx.createGain()
  const pan = ctx.createStereoPanner()
  const route = routedOutput(level.connect(pan), inlet)
  const update = (initial: boolean) => {
    if (!project.tracks.midi.includes(channel) || owner !== project.trackId(channel)) return retire()
    const part = sequence.channel(channel)
    const gain = sequence.channelAudible(channel) ? (part.volume * part.expression) / (127 * 127) : 0
    const position = (part.pan - 64) / (part.pan < 64 ? 64 : 63)
    if (initial) {
      level.gain.value = gain
      pan.pan.value = position
    } else {
      level.gain.setTargetAtTime(gain, ctx.currentTime, 0.003)
      pan.pan.setTargetAtTime(position, ctx.currentTime, 0.003)
    }
  }
  const mix = () => update(false)
  const move = () => route.move(monitor.input(channel))
  update(true)
  project.addEventListener('tracks', mix)
  project.addEventListener('audio-route', move)
  sequence.addEventListener('change', mix)
  return {
    input: level,
    close() {
      project.removeEventListener('tracks', mix)
      project.removeEventListener('audio-route', move)
      sequence.removeEventListener('change', mix)
      route.close()
      level.disconnect()
      pan.disconnect()
    },
  }
}

/** A device with its own real-time player keeps that player, including
 * choke groups, slice state and edits. It borrows only the desk inlet. */
export function padOutput(project: MusicProject, channel: number, stop: () => void) {
  const owner = project.trackId(channel)
  const opening = openLiveMonitor(project)
  const ctx = project.audio.context
  let closed = false
  let release = silent
  const ready = opening.then(monitor => {
    try {
      if (closed || monitor.ctx !== ctx || project.trackId(channel) !== owner)
        throw Error('Pad track changed')
      const path = channelInput(project, monitor, channel, stop)
      release = () => {
        path.close()
        monitor.close()
      }
      return path.input
    } catch (error) {
      monitor.close()
      throw error
    }
  })
  return {
    ctx,
    ready,
    close() {
      closed = true
      release()
    },
  }
}

class LiveInput extends EventTarget {
  private readonly voices = new Set<Voice>()
  private readonly motion = new Map<Port, Motion>()
  private monitor: LiveMonitor | undefined
  private idle: number | undefined
  private problem = ''

  constructor(private readonly project: MusicProject) {
    super()
  }

  get error() {
    return this.problem
  }

  private report(text: string) {
    if (this.problem === text) return
    this.problem = text
    this.dispatchEvent(new Event('change'))
  }

  reason(channel: number) {
    if (!this.project.tracks.midi.includes(channel)) return 'No MIDI track selected'
    return liveReason(this.project, channel)
  }

  expression(port: Port, bend: number, tone: number) {
    const change = { bend: trim(bend, 2), tone: trim(tone, 1) }
    if (bend || tone) this.motion.set(port, change)
    else this.motion.delete(port)
    for (const voice of this.voices) if (voice.port === port) for (const move of voice.moves) move(change)
  }

  private readonly closed = () => {
    if (this.monitor?.ctx.state === 'closed') this.stop()
  }

  private disconnect() {
    clearTimeout(this.idle)
    const monitor = this.monitor
    this.monitor = undefined
    monitor?.ctx.removeEventListener('statechange', this.closed)
    monitor?.close()
  }

  // A layout change can arrive after key-up but before a cold open
  // delivers the tap. Never cancel another player's pending unison.
  cancelPending(affected: (port: Port) => boolean) {
    for (const voice of this.voices) if (!voice.ends.size && affected(voice.port)) voice.cancel()
  }

  stop(port?: PlayerPort) {
    for (const voice of this.voices) if (port === undefined || voice.port === port) voice.cancel()
    if (port === undefined) this.motion.clear()
    else this.motion.delete(port)
    if (!this.voices.size) this.disconnect()
    this.report('')
  }

  press(channel: number, pitch: number, velocity: number, port?: PlayerPort) {
    const project = this.project
    const reason = this.reason(channel)
    if (
      reason ||
      !Number.isFinite(velocity) ||
      !Number.isInteger(pitch) ||
      pitch < 0 ||
      pitch > 127 ||
      !(velocity > 0)
    ) {
      this.report(reason)
      return silent
    }
    if (this.monitor && project.audio.context !== this.monitor.ctx) this.stop()
    clearTimeout(this.idle)
    if (this.voices.size >= 32) this.voices.values().next().value?.cancel()
    const owner = project.trackId(channel)
    const clean = new Set<() => void>()
    const cancel = () => {
      if (!this.voices.delete(voice)) return
      project.removeEventListener('tracks', check)
      for (const dispose of clean) dispose()
      clean.clear()
      voice.moves.clear()
      voice.ends.clear()
      // Leave space for send tails and the next gesture. Four has its own
      // hold on a stopped mixer for as long as a take is running.
      if (!this.voices.size) this.idle = window.setTimeout(() => this.disconnect(), 8000)
    }
    const check = () => {
      if (!project.tracks.midi.includes(channel) || project.trackId(channel) !== owner) cancel()
    }
    const voice: Voice = { port, released: false, ends: new Set(), moves: new Set(), cancel }
    this.voices.add(voice)
    project.addEventListener('tracks', check)
    const opening = this.monitor ? Promise.resolve(this.monitor) : openLiveMonitor(project)
    void opening
      .then(monitor => {
        if (!this.voices.has(voice)) {
          if (monitor !== this.monitor) monitor.close()
          return
        }
        if (!this.monitor) {
          this.monitor = monitor
          monitor.ctx.addEventListener('statechange', this.closed)
        } else if (this.monitor !== monitor) monitor.close()
        const current = this.monitor
        if (current.ctx !== monitor.ctx || current.ctx !== project.audio.context) return cancel()
        const unavailable = this.reason(channel)
        if (unavailable) throw Error(unavailable)
        const parts = renderLive(project, channel, pitch, Math.min(127, velocity), 2)
        if (!parts.length) return cancel()
        for (const part of parts) {
          const path = channelInput(project, current, part.channel, cancel)
          clean.add(path.close)
          const { ctx } = current
          const buffer = ctx.createBuffer(2, part.left.length, part.rate)
          buffer.getChannelData(0).set(part.left)
          buffer.getChannelData(1).set(part.right)
          const source = ctx.createBufferSource()
          source.buffer = buffer
          if (part.sustain) {
            source.loopStart = part.sustain.start
            source.loopEnd = part.sustain.end
            source.loop = true
          }
          const color = ctx.createBiquadFilter()
          color.type = 'highshelf'
          color.frequency.value = 1400
          const gate = ctx.createGain()
          source.connect(color).connect(gate).connect(path.input)
          const move = ({ bend, tone }: Motion) => {
            source.detune.setTargetAtTime(100 * bend, ctx.currentTime, 0.004)
            color.gain.setTargetAtTime(12 * tone, ctx.currentTime, 0.006)
          }
          voice.moves.add(move)
          const first = this.motion.get(port) ?? neutral
          source.detune.value = 100 * first.bend
          color.gain.value = 12 * first.tone
          const start = ctx.currentTime
          const release = () => {
            // Key-up can arrive in the same poll as down or during a cold open.
            const at = Math.max(start + 0.032, ctx.currentTime)
            gate.gain.setValueAtTime(1, at)
            gate.gain.linearRampToValueAtTime(0, at + 0.04)
            source.stop(at + 0.042)
          }
          voice.ends.add(release)
          source.onended = () => {
            voice.ends.delete(release)
            if (!voice.ends.size) cancel()
          }
          source.start(start)
          clean.add(() => {
            source.onended = null
            source.stop()
            source.disconnect()
            color.disconnect()
            gate.disconnect()
          })
          if (voice.released) release()
        }
        this.report('')
      })
      .catch(error => {
        if (!this.voices.has(voice)) return
        cancel()
        this.report(error instanceof Error ? error.message : 'Could not play this MIDI input')
      })
    return () => {
      if (voice.released) return
      voice.released = true
      for (const end of voice.ends) end()
    }
  }
}

const inputs = new WeakMap<MusicProject, LiveInput>()
export function liveInput(project: MusicProject) {
  let input = inputs.get(project)
  if (!input) {
    input = new LiveInput(project)
    inputs.set(project, input)
  }
  return input
}
