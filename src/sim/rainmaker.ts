import type { VoiceBuilder } from './voice'
import { pinColumns, type Bead } from './rainmaker-bed'
import { rainmakerKernel } from './rainmaker-kernel'

/** One short stereo buffer per scheduler call, never a Web Audio node per
 * impact. Keep enough motion history for the listener's side of lookahead. */
export const createRainmaker: VoiceBuilder = ({ ctx, gain, set }, destination) => {
  const rate = ctx.sampleRate
  const { bed, render, frames, clear } = rainmakerKernel(rate)
  const left = new Float32Array(frames), right = new Float32Array(frames)
  const bus = gain(0)
  bus.connect(destination)
  const playing = new Set<AudioBufferSourceNode>()
  const snapshots = Array.from({ length: 24 }, () => ({
    time: -1, phase: 0, level: 0, moving: 0, points: [] as Bead[], lights: new Uint8Array(pinColumns * 9),
  }))
  let write = 0, next = 0, live = false, closed = false, restart = false

  function reset() {
    restart = false
    for (const source of playing) source.stop()
    playing.clear()
    for (const frame of snapshots) frame.time = -1
    next = 0
    clear()
  }

  function silence() {
    live = false
    set(bus.gain, 0, 0.006)
    reset()
  }

  return {
    update(s) {
      if (closed) return
      if (live && !s.audioRainmaker) restart = true
      live = s.audioRainmaker > 0
      set(bus.gain, s.audioRainmaker / 100, live ? 0.012 : 0.006)
    },
    schedule(s, now, horizon) {
      if (!live || !s.audioRainmaker) return
      if (restart) reset()
      next = Math.max(next, Math.round(now * rate))
      const length = Math.ceil((horizon * rate - next) / frames) * frames
      if (length <= 0) return
      let buffer: AudioBuffer | undefined
      for (let start = 0; start < length; start += frames) {
        const frame = snapshots[write]
        if (!frame) return
        frame.level = render(s, left, right, 0)
        frame.time = (next + start) / rate
        frame.phase = bed.angle
        frame.moving = bed.moving
        bed.copy(frame.points)
        frame.lights.set(bed.lights)
        if (frame.level) {
          buffer ??= ctx.createBuffer(2, length, rate)
          buffer.copyToChannel(left, 0, start)
          buffer.copyToChannel(right, 1, start)
        }
        write = (write + 1) % snapshots.length
      }
      if (buffer) {
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.connect(bus)
        playing.add(source)
        source.onended = () => playing.delete(source)
        source.start(next / rate)
      }
      next += length
    },
    read() {
      if (!live || restart) return
      const now = ctx.currentTime
      for (let i = 1; i <= snapshots.length; i++) {
        const frame = snapshots[(write + snapshots.length - i) % snapshots.length]
        if (frame && frame.time >= 0 && frame.time <= now) return frame
      }
      return undefined
    },
    silence,
    close() {
      if (closed) return
      silence()
      bus.disconnect()
      closed = true
    },
  }
}
