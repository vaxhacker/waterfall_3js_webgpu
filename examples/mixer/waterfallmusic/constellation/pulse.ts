import {
  drumPad,
  kitDials,
  kitPrograms,
  type PulseGenerator,
  type PulsePattern,
} from '@waterfallmusic/sdk/constellation/parameters'
import {
  addDrum,
  kitNames,
  preparedBuffer,
  preparedSample,
  sampleDial,
} from '@waterfallmusic/sdk/constellation/legowelt'
import type { Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
export type { Pulse } from '@waterfallmusic/sdk/constellation/parameters'

const tau = Math.PI * 2
/** Stereo renderers call this once per channel. Keep the noise sequence
 * identical so a centered stroke stays centered when folded to mono. */
export function addPulseDrum(
  out: Float32Array,
  rate: number,
  start: number,
  kit: number,
  pad: number,
  level: number,
  tune = 0,
  gate = Infinity,
) {
  if (kit) return addDrum(out, rate, start, kit, pad, level, tune, gate)
  if (!level || start < 0 || start >= out.length || !(gate > 0)) return
  const kick = pad === 0 || pad === 12
  const rim = pad === 3
  const snare = pad === 1 || pad === 2 || pad === 13
  const hat = pad >= 4 && pad <= 7
  const decay = kick ? 16 : snare ? 21 : rim ? 53 : hat ? (pad === 5 ? 18 : 73) : 13
  const count = Math.min(out.length - start, Math.ceil(Math.min(8 / decay, gate) * rate))
  const pitch = (kick ? 49 : rim ? 810 : snare ? 188 : 106 + (pad % 4) * 28) * 2 ** (tune / 12)
  let seed = 278631 + pad * 23,
    previous = 0
  for (let i = 0; i < count; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    const bright = noise - previous
    previous = noise
    const phase = tau * (t * pitch + (kick ? 1.75 : 0.29) * (1 - Math.exp(-t * 55)))
    const wave = hat
      ? bright * 0.22
      : kick
        ? Math.sin(phase) * 0.82 + noise * 0.21 * Math.exp(-t * 310)
        : snare
          ? Math.sin(phase) * 0.26 + noise * 0.45 + bright * 0.09
          : Math.sin(phase) * 0.38 + Math.sin(phase * 1.71) * 0.18 + bright * 0.1 * Math.exp(-t * 156)
    const fade = Math.min(1, (count - i) / (rate * 0.003))
    out[start + i] = out[start + i]! + wave * level * Math.exp(-t * decay) * fade
  }
}

/** Sim uses a fixed phrase with an internal voice. The Music adapter uses
 * the same generator with the host clip length and normal MIDI routing. */
export function pulseInstrument(
  pattern: { device: PulsePattern; generate: PulseGenerator },
  sound: 'drums' | 'keys',
  length: number,
): Module {
  const drums = sound === 'drums'
  const spec = pattern.device
  return {
    ...spec,
    dials: [
      ...(drums ? kitDials('Synth drums', kitNames) : [sampleDial()]),
      ...spec.dials.map(d => (spec.inputOnly?.includes(d.key) ? { ...d, hidden: true } : d)),
    ],
    presets: drums ? kitPrograms(spec.presets, kitNames) : spec.presets,
    create(ctx, output): Processor {
      const playing = new Set<AudioBufferSourceNode>()
      function pulse(p: Patch, frame: Frame) {
        const step = frame.step % length
        for (const hit of pattern.generate(p, length)) {
          if (Math.floor(hit.at) !== step) continue
          const time = frame.time + (hit.at - step) * frame.seconds
          const seconds = Math.max(0.002, hit.length * frame.seconds)
          const gain = ctx.createGain(),
            source = ctx.createBufferSource()
          if (drums) {
            const buffer = ctx.createBuffer(
              1,
              Math.ceil(ctx.sampleRate * Math.min(seconds, 1)),
              ctx.sampleRate,
            )
            const pad = hit.padOverride ?? drumPad(hit.note)
            addPulseDrum(buffer.getChannelData(0), ctx.sampleRate, 0, p.voiceKit ?? 0, pad, 1, 0, seconds)
            source.buffer = buffer
          } else {
            const card = p.sourceCard!
            source.buffer = preparedBuffer(ctx, card)
            const hz = frame.root * 2 ** ((hit.note - 60) / 12)
            const base = 440 * 2 ** ((preparedSample(card).root - 69) / 12)
            source.playbackRate.value = Math.max(0.01, Math.min(16, hz / base))
          }
          const peak = ((drums ? 0.52 : 0.4) * hit.velocity) / 127
          gain.gain.setValueAtTime(peak, time)
          gain.gain.setValueAtTime(peak, time + Math.max(0, seconds - 0.008))
          gain.gain.linearRampToValueAtTime(0, time + seconds)
          source.connect(gain)
          gain.connect(output)
          playing.add(source)
          source.onended = () => {
            playing.delete(source)
            source.disconnect()
            gain.disconnect()
          }
          source.start(time)
          source.stop(time + seconds)
        }
      }
      return {
        update() {},
        pulse,
        close() {
          for (const voice of playing) {
            voice.stop()
            voice.disconnect()
          }
          playing.clear()
        },
      }
    },
  }
}
