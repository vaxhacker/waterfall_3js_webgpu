import type { PulseGenerator, PulsePattern } from '@waterfallmusic/sdk/constellation/parameters'
import { preparedBuffer, preparedSample, sampleDial } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { bufferNotes } from '@waterfallmusic/sdk/constellation/voices'
export type { Pulse } from '@waterfallmusic/sdk/constellation/parameters'

/** Play the Note Water Motel cycles through a sampled instrument. */
export function pulseInstrument(
  pattern: { device: PulsePattern; generate: PulseGenerator },
  length: number,
): Module {
  const spec = pattern.device
  return {
    ...spec,
    midi: true,
    sustains: true,
    help: 'Play or draw MIDI notes on this track. Four independent cycles shift pitch, set duration, accent and mute notes. Zero duration keeps the original gate.',
    dials: [
      sampleDial(),
      ...spec.dials.map(d => (spec.inputOnly?.includes(d.key) ? { ...d, hidden: true } : d)),
    ],
    create(ctx, output): Processor {
      // Pattern strikes in one step can start at different audio-clock times (seconds).
      const playing = new Map<AudioBufferSourceNode, number>()
      const notes = bufferNotes(ctx, output)
      function voice(p: Patch, time: number, seconds: number, velocity: number, hz: number, key = false) {
        const gain = ctx.createGain(),
          source = ctx.createBufferSource()
        const card = p.sourceCard!
        source.buffer = preparedBuffer(ctx, card)
        const ratio = hz / (440 * 2 ** ((preparedSample(card).root - 69) / 12))
        source.playbackRate.value = key ? ratio : Math.max(0.01, Math.min(16, ratio))
        const peak = (0.4 * velocity) / 127
        gain.gain.setValueAtTime(peak, time)
        gain.gain.setValueAtTime(peak, time + Math.max(0, seconds - 0.008))
        gain.gain.linearRampToValueAtTime(0, time + seconds)
        return { source, gain }
      }
      function strike(p: Patch, time: number, seconds: number, velocity: number, hz: number) {
        const { source, gain } = voice(p, time, seconds, velocity, hz)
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
        // for a restart on every musical bar.
        const bar = p.reset === 1
        const span = (bar ? frame.barSteps : frame.loopSteps) ?? length
        const step = frame.step % span
        for (const hit of pattern.generate(bar ? { ...p, reset: 0 } : p, span)) {
          if (Math.floor(hit.at) !== step) continue
          const time = frame.time + (hit.at - step) * frame.seconds
          const seconds = Math.max(0.002, hit.length * frame.seconds)
          strike(p, time, seconds, hit.velocity, frame.root * 2 ** ((hit.note - 60) / 12))
        }
      }
      return {
        update() {},
        /** The cycles at this step process each MIDI key. The duration cycle
         * can override its note-off. Note 45 is the shared root. */
        trigger(p, { step, time, seconds, root, barSteps, loopSteps }, note, velocity, duration = seconds) {
          if (!Number.isInteger(note) || note < 0 || note > 127) return
          if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
          const span = (p.reset === 1 ? barSteps : loopSteps) ?? length
          const input = [{ at: step % span, note, velocity, length: duration / seconds }]
          const patch = { ...p, advance: 1, reset: p.reset === 1 ? 0 : p.reset! }
          for (const hit of pattern.generate(patch, Number.MAX_SAFE_INTEGER, input)) {
            const hz = root * 2 ** ((hit.note - 45) / 12)
            const length = Math.max(0.01, hit.length * seconds)
            const { source, gain } = voice(p, time, length, 127, hz, true)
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
