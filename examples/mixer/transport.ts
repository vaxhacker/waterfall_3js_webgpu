// The desk owns the clips, transport and device. The SDK owns each EQ.
import { createEqualizer, outputEQDefaults, type OutputEQSettings } from '@waterfallsim/sdk/audio/eq'

interface Strip {
  load: number
  settings: OutputEQSettings
  volume: number
  buffer?: AudioBuffer
}

const newStrip = (): Strip => ({ load: 0, settings: outputEQDefaults, volume: 0.5 })
const strips = [newStrip(), newStrip()] as const
let device: AudioContext | undefined
let revision = 0
const voices = new Map<Strip, ReturnType<typeof connect>>()

function connect(ctx: BaseAudioContext, strip: Strip, buffer: AudioBuffer) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const eq = createEqualizer(ctx, 'audio')
  const fader = ctx.createGain()
  eq.update(strip.settings)
  fader.gain.value = strip.volume
  source.connect(eq.input)
  eq.output.connect(fader).connect(ctx.destination)
  return {
    source,
    update() {
      eq.update(strip.settings)
      fader.gain.setTargetAtTime(strip.volume, ctx.currentTime, 0.008)
    },
    release() {
      source.onended = null
      source.disconnect()
      eq.disconnect()
      fader.disconnect()
    },
  }
}

export function setStrip(track: 0 | 1, settings: OutputEQSettings, level: number, muted: boolean) {
  const strip = strips[track]
  strip.settings = settings
  strip.volume = muted ? 0 : level
  voices.get(strip)?.update()
}

export async function loadClip(track: 0 | 1, file: File) {
  const strip = strips[track]
  const request = ++strip.load
  // Decoding a file never opens the output device.
  const decoder = new OfflineAudioContext(2, 1, 48000)
  const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
  if (request !== strip.load) throw Error('Clip selection changed')
  stop()
  strip.buffer = buffer
  return buffer.duration
}

export function stop() {
  revision++
  for (const voice of voices.values()) {
    voice.source.stop()
    voice.release()
  }
  voices.clear()
  if (device) {
    void device.close()
    device = undefined
  }
}

export async function play(ended: () => void) {
  stop()
  if (!strips.some(strip => strip.buffer)) throw Error('Load an audio file first')
  const request = revision
  const ctx = new AudioContext({ sampleRate: 48000 })
  device = ctx
  try {
    await ctx.resume()
    if (revision !== request) return
    for (const strip of strips) {
      if (!strip.buffer) continue
      const voice = connect(ctx, strip, strip.buffer)
      voices.set(strip, voice)
      voice.source.onended = () => {
        if (request !== revision) return
        voice.release()
        voices.delete(strip)
        if (!voices.size) {
          stop()
          ended()
        }
      }
    }
    // Schedule both sources against the same device clock.
    const start = ctx.currentTime + 0.05
    for (const voice of voices.values()) voice.source.start(start)
  } catch (error) {
    if (request !== revision) return
    stop()
    throw error
  }
}

window.addEventListener('pagehide', stop)

// Use exactly the same connections as playback. Capture strip values at the
// start, so an edit while encoding cannot change half the exported file.
export async function mixdown() {
  const frames = Math.max(...strips.map(strip => strip.buffer?.length ?? 0))
  if (!frames) throw Error('Load an audio file first')
  const ctx = new OfflineAudioContext(2, frames, 48000)
  const tracks = strips.flatMap(strip => strip.buffer ? [connect(ctx, strip, strip.buffer)] : [])
  try {
    for (const track of tracks) track.source.start(0)
    return wave(await ctx.startRendering())
  } finally {
    for (const track of tracks) track.release()
  }
}

// Stereo 16-bit PCM. Keep the levels as mixed, clamping peaks to full scale.
function wave(buffer: AudioBuffer) {
  const bytes = buffer.length * 4
  const view = new DataView(new ArrayBuffer(44 + bytes))
  function tag(at: number, name: string) {
    for (let i = 0; i < name.length; i++) view.setUint8(at + i, name.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, bytes, true)
  for (const channel of [0, 1]) {
    const input = buffer.getChannelData(channel)
    let offset = 44 + 2 * channel
    for (const value of input) {
      view.setInt16(offset, Math.max(-32768, Math.min(32767, Math.round(value * 32768))), true)
      offset += 4
    }
  }
  return new Blob([view], { type: 'audio/wav' })
}
