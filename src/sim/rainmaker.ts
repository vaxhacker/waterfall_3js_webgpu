import type { VoiceBuilder } from '@waterfallsim/studio/scene/voice'
import { scheduleAhead } from '@waterfallsim/studio/scene/audio-playback'
import { pinColumns, type Bead } from '@waterfallsim/studio/scene/rainmaker-bed'
import { rainmakerKernel } from '@waterfallsim/studio/scene/rainmaker-kernel'

/** One short stereo buffer per scheduler call, never a Web Audio node per
 * impact. Keep enough motion history for the listener's side of lookahead. */
export const createRainmaker: VoiceBuilder = ({ ctx, lead, gain, set }, destination) => {
  const rate = ctx.sampleRate
  const { bed, render, frames, clear } = rainmakerKernel(rate)
  const left = new Float32Array(frames), right = new Float32Array(frames)
  const bus = gain(0)
  bus.connect(destination)
  const playing = new Set<AudioBufferSourceNode>()
  let stream: GainNode | undefined
  // At 48 kHz the bed advances in blocks of 384 samples. Covering 220 ms takes 28
  // complete blocks, or 224 ms. The six extra snapshots keep 48 ms behind the
  // scheduled run of blocks.
  const history = Math.ceil(scheduleAhead * rate / frames) + 6
  const snapshots = Array.from({ length: history }, () => ({
    time: -1, phase: 0, level: 0, moving: 0, points: [] as Bead[], lights: new Uint8Array(pinColumns * 9),
  }))
  let write = 0, next = 0, live = false, closed = false, restart = false

  function reset() {
    restart = false
    // Cutting an active block at the playhead would click even though
    // the strip itself fades. Keep the fade on the old stream so a quick
    // restart cannot reopen its queued buffers.
    if (stream) {
      set(stream.gain, 0, 0.003)
      const end = ctx.currentTime + lead + 0.03
      for (const source of playing) source.stop(end)
      stream = undefined
    }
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
      // Round the uncovered span up to whole blocks, then carry the surplus into
      // the next callback via next. At 44.1 kHz a block is 353 frames, so
      // advancing in nominal 8 ms steps would lose .2 frame per block.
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
        if (!stream) {
          stream = gain(1)
          stream.connect(bus)
        }
        source.connect(stream)
        playing.add(source)
        source.onended = () => playing.delete(source)
        source.start(next / rate)
      }
      // Even a block without impacts spends its frames. Its snapshots and the next
      // audible buffer must agree on the time.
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
