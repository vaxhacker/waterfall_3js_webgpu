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
  padCard,
  preparedBuffer,
  preparedSample,
  sampleDial,
} from '@waterfallmusic/sdk/constellation/legowelt'
import type { Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { bufferNotes, strikeStore } from '@waterfallmusic/sdk/constellation/voices'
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

/** Seconds of a whole pad. */
function padSeconds(kit: number, pad: number) {
  if (!kit) return 1
  const { signal, rate } = preparedSample(padCard(16 * (kit - 1) + pad))
  return signal.length / rate
}

/** Sim uses a fixed phrase with an internal voice. The Music adapter uses
 * the same generator with the host clip length and normal MIDI routing. */
export function pulseInstrument(
  pattern: { device: PulsePattern; generate: PulseGenerator },
  sound: 'drums' | 'keys',
  length: number,
): Module {
  const drums = sound === 'drums'
  const pads = strikeStore(8 * 2 ** 20)
  const spec = pattern.device
  return {
    ...spec,
    midi: true,
    sustains: !drums,
    dials: [
      ...(drums ? kitDials('Synth drums', kitNames) : [sampleDial()]),
      ...spec.dials.map(d => (spec.inputOnly?.includes(d.key) ? { ...d, hidden: true } : d)),
    ],
    presets: drums ? kitPrograms(spec.presets, kitNames) : spec.presets,
    create(ctx, output): Processor {
      // Pattern strikes in one step can start at different audio-clock times (seconds).
      const playing = new Map<AudioBufferSourceNode, number>()
      const notes = bufferNotes(ctx, output)
      function voice(
        p: Patch,
        time: number,
        seconds: number,
        velocity: number,
        { pad = 0, hz = 0, key = false },
      ) {
        const gain = ctx.createGain(),
          source = ctx.createBufferSource()
        if (drums) {
          const { sampleRate } = ctx
          const kit = p.voiceKit!
          const render = () => {
            const length = key ? seconds : Math.min(seconds, 1)
            const buffer = ctx.createBuffer(1, Math.ceil(sampleRate * length), sampleRate)
            addPulseDrum(buffer.getChannelData(0), sampleRate, 0, kit, pad, 1, 0, seconds)
            return buffer
          }
          // Keys play a pad at its full length, so the next hit can reuse it.
          source.buffer = key ? pads.get([sampleRate, kit, pad].join(), render) : render()
        } else {
          const card = p.sourceCard!
          source.buffer = preparedBuffer(ctx, card)
          const ratio = hz / (440 * 2 ** ((preparedSample(card).root - 69) / 12))
          source.playbackRate.value = key ? ratio : Math.max(0.01, Math.min(16, ratio))
        }
        const peak = ((drums ? 0.52 : 0.4) * velocity) / 127
        gain.gain.setValueAtTime(peak, time)
        gain.gain.setValueAtTime(peak, time + Math.max(0, seconds - 0.008))
        gain.gain.linearRampToValueAtTime(0, time + seconds)
        return { source, gain }
      }
      function strike(
        p: Patch,
        time: number,
        seconds: number,
        velocity: number,
        sound: { pad: number; hz: number },
      ) {
        const { source, gain } = voice(p, time, seconds, velocity, sound)
        source.connect(gain)
        gain.connect(output)
        playing.set(source, time)
        source.onended = () => {
          playing.delete(source)
          source.disconnect()
          gain.disconnect()
        }
        source.start(time)
        source.stop(time + seconds)
      }
      function pulse(p: Patch, frame: Frame) {
        // The key pattern follows the complete song unless the user asks
        // for a restart on every musical bar. Drum banks own fixed phrases.
        const bar = !drums && p.reset === 1
        const span = drums ? length : ((bar ? frame.barSteps : frame.loopSteps) ?? length)
        const step = frame.step % span
        for (const hit of pattern.generate(bar ? { ...p, reset: 0 } : p, span)) {
          if (Math.floor(hit.at) !== step) continue
          const time = frame.time + (hit.at - step) * frame.seconds
          const seconds = Math.max(0.002, hit.length * frame.seconds)
          strike(p, time, seconds, hit.velocity, {
            pad: hit.padOverride ?? drumPad(hit.note),
            hz: frame.root * 2 ** ((hit.note - 60) / 12),
          })
        }
      }
      return {
        update() {},
        /** Drums play the pad of the key to its end. Keys send the note through
         * the cycles at this step and hold it until its note-off, unless the
         * duration cycle sets a length. Note 45 is the shared root. */
        trigger(p, { step, time, seconds, root, barSteps, loopSteps }, note, velocity, duration = seconds) {
          if (!Number.isInteger(note) || note < 0 || note > 127) return
          if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
          if (drums) {
            const pad = drumPad(note)
            const seconds = padSeconds(p.voiceKit!, pad)
            const { source, gain } = voice(p, time, seconds, 127, { pad, key: true })
            return notes.play(source, { at: time, seconds, velocity }, gain)
          }
          const span = (p.reset === 1 ? barSteps : loopSteps) ?? length
          const input = [{ at: step % span, note, velocity, length: duration / seconds }]
          const patch = { ...p, advance: 1, reset: p.reset === 1 ? 0 : p.reset! }
          for (const hit of pattern.generate(patch, Number.MAX_SAFE_INTEGER, input)) {
            const hz = root * 2 ** ((hit.note - 45) / 12)
            const length = Math.max(0.01, hit.length * seconds)
            const { source, gain } = voice(p, time, length, 127, { hz, key: true })
            notes.play(source, { at: time, seconds: length, velocity: hit.velocity }, gain)
          }
        },
        recall(now) {
          notes.recall(now)
          for (const [source, time] of playing) {
            // Match the host’s nanosecond tolerance for equivalent clock sums.
            if (time < now - 1e-9) continue
            source.stop()
            source.disconnect()
            playing.delete(source)
          }
        },
        pulse,
        close() {
          for (const voice of playing.keys()) {
            voice.stop()
            voice.disconnect()
          }
          playing.clear()
          notes.close()
        },
      }
    },
  }
}
