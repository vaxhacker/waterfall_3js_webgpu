/**
 * A short tone that slides to its pitch and dies away. Drums, bells and drops
 * of water are made of it, and share the few outputs that it keeps for reuse.
 */
import { noteOutputs } from './note-output'
import type { VoiceNodes } from './voice'

export type StruckTone = ReturnType<typeof struckTones>

export function struckTones(nodes: VoiceNodes) {
  const { ctx } = nodes
  const tone = noteOutputs(nodes)

  return (
    bus: AudioNode,
    time: number,
    start: number,
    end: number,
    duration: number,
    level: number,
    x = 0,
  ) => {
    const o = ctx.createOscillator()
    const amp = tone(o, bus, time + duration, x)
    o.frequency.setValueAtTime(start, time)
    o.frequency.exponentialRampToValueAtTime(end, time + duration * 0.55)
    amp.setValueAtTime(0, time)
    amp.linearRampToValueAtTime(level, time + 0.003)
    amp.exponentialRampToValueAtTime(0.0001, time + duration)
    o.start(time)
    o.stop(time + duration)
  }
}
