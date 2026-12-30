import { midiProcessor } from '@waterfallmusic/sdk/midi-effects'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { id, isHat, padSound } from '@waterfallmusic/sdk/devices/legowelt-pads'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

// The desk owns one input subscription even if the rack is closed. No MIDI
// ports are opened here. Tapping a pad never starts or stops the song.
export function connectPads(
  shell: HTMLElement,
  inputs: MidiInputs,
  transport: MusicTransport,
  signal: AbortSignal,
) {
  const { project } = transport
  const { sequence } = project
  let idle: AudioContext | undefined
  const voices = new Set<{
    source: AudioBufferSourceNode
    channel: number
    preset: number
    hat: boolean
    port: number
    route: string
  }>()
  function current(channel: number) {
    const strip = sequence.channel(channel)
    if (strip.mute || (!strip.solo && channelNumbers.some(n => sequence.channel(n).solo))) return
    const chain = sequence.chain(channel)
    if (chain.bypassed.includes(id) || !chain.order.includes(id)) return
    const preset = chain.patches?.[id]?.preset ?? 0
    return { strip, chain, preset, route: project.destination(channel, 'Synth') }
  }
  function hit(channel: number, note: number, velocity: number, port = 0) {
    const state = current(channel)
    if (!state || !velocity) return
    const { strip, preset, route, chain } = state
    if (port) {
      const input = midiProcessor(chain, sequence.seconds)({ start: 0, end: 0.1, note, velocity })
      if (!input) return
      note = input.note
      velocity = input.velocity
    }
    const sound = padSound(preset, note)
    if (!sound || !velocity) return
    const target = transport.playing ? project.audio.input(route) : undefined
    if (transport.playing && !target) return
    if (!target && !idle) idle = new AudioContext()
    const ctx = target?.context ?? idle!
    if (idle && ctx === idle && idle.state === 'suspended') void idle.resume()
    const source = ctx.createBufferSource()
    source.buffer = sound
    const gain = ctx.createGain()
    gain.gain.value = (velocity * strip.volume * strip.expression) / 127 ** 3
    const pan = ctx.createStereoPanner()
    pan.pan.value = (strip.pan - 64) / (strip.pan < 64 ? 64 : 63)
    source
      .connect(gain)
      .connect(pan)
      .connect(target ?? ctx.destination)
    const voice = { source, channel, preset, route, hat: isHat(note), port }
    if (voice.hat) for (const other of voices) if (other.channel === channel && other.hat) other.source.stop()
    voices.add(voice)
    source.onended = () => {
      voices.delete(voice)
      source.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
    source.start()
  }
  shell.addEventListener(
    'kit-strike',
    e => {
      const { channel, note } = (e as CustomEvent).detail
      hit(channel, note, 110)
    },
    { signal },
  )
  const disconnect = inputs.monitor((sample, port) => {
    if (!sample || /:(cc120|cc123)$/.test(sample.source)) {
      const ch = sample && Number(sample.source.split(':')[2])
      for (const v of voices) if ((!port || port === v.port) && (!ch || ch === v.channel)) v.source.stop()
      return
    }
    const match = sample.source.match(/^midi:\d+:(\d+):note(\d+)$/)
    if (match && sample.level > 0)
      hit(Number(match[1]), Number(match[2]), Math.round(sample.level * 127), port)
  })
  project.addEventListener(
    'change',
    () => {
      for (const v of voices) {
        const state = current(v.channel)
        if (!state || state.preset !== v.preset || state.route !== v.route) v.source.stop()
      }
    },
    { signal },
  )
  const stop = () => {
    for (const v of voices) v.source.stop()
    if (idle) void idle.close()
    idle = undefined
  }
  transport.addEventListener('change', stop, { signal })
  signal.addEventListener(
    'abort',
    () => {
      disconnect()
      stop()
    },
    { once: true },
  )
}
