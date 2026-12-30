import { midiProcessor } from '@waterfallmusic/sdk/midi-effects'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { id, channels, padSound } from '@waterfallmusic/sdk/devices/legowelt-pads'
import {
  padsFor,
  padSettings,
  plain,
  strike,
  type PadMessage,
  type PadStart,
} from '@waterfallmusic/sdk/devices/pad-voice'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const modules = new WeakMap<BaseAudioContext, Promise<void>>()
function prepare(ctx: BaseAudioContext) {
  let result = modules.get(ctx)
  if (!result) {
    const text = document.getElementById('legowelt-engine')?.textContent
    // A standalone desk may have a file: origin. Use an inline module
    // there so the worklet loader never has to fetch a blob from file:.
    const url = text ? 'data:text/javascript;charset=utf-8,' + encodeURIComponent(text) : 'pad-worklet.js'
    result = ctx.audioWorklet.addModule(url).catch(error => {
      modules.delete(ctx)
      throw error
    })
    modules.set(ctx, result)
  }
  return result
}

type Light = (ch: number, note: number, vel: number, slice: number, error?: string) => void
type Playing = {
  channel: number
  note: number
  port: number
  key: string
  preset: number
  group: number
  route: string
  send: (m: PadMessage) => void
  stop: () => void
}

// Monitor the mixer's existing input. The raw key remains the release identity
// even if the strip's MIDI processing changes while the finger is held.
export function connectPads(
  shell: HTMLElement,
  inputs: MidiInputs,
  transport: MusicTransport,
  signal: AbortSignal,
) {
  const { project } = transport
  const { sequence } = project
  let idle: AudioContext | undefined
  const voices = new Set<Playing>()
  const turns = new Map<number, number>()
  const lamps = new Set<Light>()
  const expressions = new Map<string, { wheel: number; pressure: number; bend: number }>()
  shell.addEventListener(
    'kit-monitor',
    e => {
      const { light, life } = (e as CustomEvent<{ light: Light; life: AbortSignal }>).detail
      lamps.add(light)
      life.addEventListener('abort', () => lamps.delete(light), { once: true })
    },
    { signal },
  )
  function current(channel: number) {
    const strip = sequence.channel(channel)
    if (strip.mute || (!strip.solo && channelNumbers.some(n => sequence.channel(n).solo))) return
    const chain = sequence.chain(channel)
    if (chain.bypassed.includes(id) || !chain.order.includes(id)) return
    const patch = chain.patches?.[id] ?? { preset: 0 }
    return { strip, chain, patch, route: project.destination(channel, 'Synth') }
  }
  function play(channel: number, note: number, velocity: number, key: string, port = 0) {
    if (!velocity) {
      for (const v of voices) if (v.key === key) v.send({ type: 'up' })
      return
    }
    const state = current(channel)
    if (!state) return
    const { patch, chain } = state
    if (port) {
      const incoming = midiProcessor(chain, sequence.seconds)({ start: 0, end: 0.1, note, velocity })
      if (!incoming) return
      note = incoming.note
      velocity = incoming.velocity
    }
    for (const pad of padsFor(patch, note)) trigger(state, channel, pad, note, velocity, key, port)
  }
  function trigger(
    state: NonNullable<ReturnType<typeof current>>,
    channel: number,
    pad: number,
    input: number,
    velocity: number,
    key: string,
    port: number,
  ) {
    const { strip, patch, route } = state
    const preset = patch.preset!
    const note = 36 + pad
    const sound = padSound(preset, note)
    if (!sound) return
    const slot = 16 * preset + note - 36
    const p = padSettings(patch, slot)
    const turnId = channel * 48 + slot
    const turn = turns.get(turnId) ?? 0
    const chosen = strike(p, velocity, turn)
    if (!chosen.velocity) return
    const target = transport.playing ? project.audio.input(route) : undefined
    if (transport.playing && !target) return
    if (!target && !idle) idle = new AudioContext()
    const ctx = target?.context ?? idle!
    if (idle && ctx === idle && idle.state === 'suspended') void idle.resume()
    turns.set(turnId, turn + 1)
    for (const light of lamps) light(channel, note, velocity, chosen.slice)
    const group = p.group!
    const same = []
    for (const v of voices)
      if (v.channel === channel) {
        if ((group && v.group === group) || (v.key === key && v.note === note && p.play !== 0)) v.stop()
        else if (v.note === note) same.push(v)
      }
    while (same.length >= p.voices!) same.shift()!.stop()
    const gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    gain.gain.value = (strip.volume * strip.expression) / 127 ** 2
    pan.pan.value = (strip.pan - 64) / (strip.pan < 64 ? 64 : 63)
    gain.connect(pan).connect(target ?? ctx.destination)
    let source: AudioBufferSourceNode | undefined
    let node: AudioWorkletNode | undefined
    const queue: PadMessage[] = []
    const done = () => {
      if (!voices.delete(voice)) return
      source?.disconnect()
      node?.disconnect()
      node?.port.close()
      gain.disconnect()
      pan.disconnect()
    }
    const voice: Playing = {
      channel,
      note,
      port,
      key,
      preset,
      group,
      route,
      send(m) {
        if (node) node.port.postMessage(m)
        else if (!source) queue.push(m)
      },
      stop() {
        if (source) source.stop()
        if (node) node.port.postMessage({ type: 'stop' })
        else done()
      },
    }
    voices.add(voice)
    if (plain(p)) {
      source = ctx.createBufferSource()
      source.buffer = sound
      gain.gain.value *= velocity / 127
      source.connect(gain)
      source.onended = done
      source.start()
      return
    }
    const opts: PadStart = {
      audio: channels(sound),
      patch: p,
      note: input,
      velocity,
      turn,
      tempo: sequence.tempo,
      root: project.receiver.tuning,
    }
    const expression = expressions.get(port + '/' + channel)
    if (expression) queue.push({ type: 'expression', ...expression })
    void Promise.resolve()
      .then(() => prepare(ctx))
      .then(() => {
        if (!voices.has(voice)) return
        node = new AudioWorkletNode(ctx, 'legowelt-strike', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [2],
          processorOptions: opts,
        })
        node.port.onmessage = done
        node.onprocessorerror = () => {
          done()
          for (const light of lamps) light(channel, note, 0, 0, 'Audio processor stopped')
        }
        node.connect(gain)
        for (const m of queue) node.port.postMessage(m)
        queue.length = 0
      })
      .catch(() => {
        done()
        for (const light of lamps) light(channel, note, 0, 0, 'Pad audio unavailable')
      })
  }
  shell.addEventListener(
    'kit-strike',
    e => {
      const { channel, note, velocity, key } = (e as CustomEvent).detail
      play(channel, note, velocity ?? 110, 'touch:' + channel + ':' + key)
    },
    { signal },
  )
  const disconnect = inputs.monitor((sample, port) => {
    const [, , part, action] = sample?.source.split(':') ?? []
    const ch = Number(part)
    if (!sample || action === 'cc120' || action === 'cc123') {
      for (const v of voices) if ((!port || port === v.port) && (!ch || ch === v.channel)) v.stop()
      for (const k of expressions.keys())
        if ((!port || k.startsWith(port + '/')) && (!ch || k.endsWith('/' + ch))) expressions.delete(k)
      return
    }
    if (!action || !ch) return
    if (action.startsWith('note')) {
      play(ch, Number(action.slice(4)), Math.round(127 * sample.level), sample.source, port)
      return
    }
    const k = port + '/' + ch
    const value = expressions.get(k) ?? { wheel: 0, pressure: 0, bend: 0 }
    if (action === 'cc1') value.wheel = 100 * sample.level
    else if (action === 'pressure') value.pressure = sample.level
    else if (action.startsWith('bend')) value.bend = (action === 'bend+' ? 100 : -100) * sample.level
    else if (!action.startsWith('poly')) return
    expressions.set(k, value)
    for (const v of voices)
      if (v.port === port && v.channel === ch) {
        if (action.startsWith('poly') && v.key !== sample.source.replace('poly', 'note')) continue
        v.send({
          type: 'expression',
          ...value,
          pressure: action.startsWith('poly') ? sample.level : value.pressure,
        })
      }
  })
  project.addEventListener(
    'change',
    () => {
      for (const v of voices) {
        const next = current(v.channel)
        if (!next || v.preset !== next.patch.preset || next.route !== v.route) v.stop()
        else
          v.send({
            type: 'update',
            patch: padSettings(next.patch, v.preset * 16 + v.note - 36),
            tempo: sequence.tempo,
          })
      }
    },
    { signal },
  )
  const stop = () => {
    for (const v of voices) v.stop()
    if (idle) void idle.close()
    idle = undefined
    turns.clear()
  }
  transport.addEventListener('change', stop, { signal })
  signal.addEventListener(
    'abort',
    () => {
      disconnect()
      lamps.clear()
      stop()
    },
    { once: true },
  )
}
