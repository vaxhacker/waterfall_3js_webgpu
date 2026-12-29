// The desk owns the clips, transport and device. The SDK owns each EQ.
import { createEqualizer, eqPlan, outputEQDefaults, type OutputEQSettings } from '@waterfallsim/sdk/audio/eq'
import { masterDelay } from '@waterfallsim/sdk/audio/mastering'
import { atAudioTime } from '@waterfallsim/sdk/audio/nodes'

interface Strip {
  load: number
  settings: OutputEQSettings
  volume: number
  pan: number
  buffer?: AudioBuffer
}

const newStrip = (): Strip => ({ load: 0, settings: outputEQDefaults, volume: 0.5, pan: 0 })
const strips = [newStrip(), newStrip()] as const
let device: AudioContext | undefined
export function playbackContext() {
  return device
}
let cancelEnd: (() => void) | undefined
let startTime = 0
let revision = 0
const voices = new Map<Strip, ReturnType<typeof connect>>()

function connect(ctx: BaseAudioContext, strip: Strip, buffer: AudioBuffer) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const eq = createEqualizer(ctx, 'audio')
  const fader = ctx.createGain()
  const pan = ctx.createStereoPanner()
  pan.channelCountMode = 'explicit'
  pan.pan.value = strip.pan
  eq.update(strip.settings)
  fader.gain.value = strip.volume
  source.connect(eq.input)
  eq.output.connect(pan).connect(fader).connect(ctx.destination)
  return {
    source,
    seconds: eq.seconds,
    update() {
      const before = eq.seconds
      eq.update(strip.settings)
      pan.pan.setTargetAtTime(strip.pan, ctx.currentTime, 0.008)
      fader.gain.setTargetAtTime(strip.volume, ctx.currentTime, 0.008)
      return before !== eq.seconds
    },
    release() {
      source.disconnect()
      eq.disconnect()
      pan.disconnect()
      fader.disconnect()
    },
  }
}

export function setStrip(
  track: 0 | 1,
  settings: OutputEQSettings,
  level: number,
  pan: number,
  muted: boolean,
) {
  const strip = strips[track]
  const volume = muted ? 0 : level
  if (strip.volume === volume && strip.pan === pan && strip.settings === settings) return
  strip.settings = settings
  strip.volume = volume
  strip.pan = pan
  return voices.get(strip)?.update()
}

// The preview is the peak across channels in each time bin, before processing.
// Build it once per decode, outside the render and playback loops.
function waveform(buffer: AudioBuffer) {
  const bins = 320
  const samples = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
  let path = ''
  for (let i = 0; i < bins; i++) {
    const left = Math.floor((i * buffer.length) / bins)
    const right = Math.ceil(((i + 1) * buffer.length) / bins)
    let peak = 0
    for (const channel of samples) {
      for (let j = left; j < right; j++) peak = Math.max(peak, Math.abs(channel[j]!))
    }
    const height = Math.max(1, Math.min(48, Math.round(peak * 48)))
    path += `M${i + 0.5} ${50 - height}v${height * 2}`
  }
  return path
}

export async function loadClip(track: 0 | 1, file: File) {
  const strip = strips[track]
  const request = ++strip.load
  // Decoding a file never opens the output device.
  const decoder = new OfflineAudioContext(2, 1, 48000)
  const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
  if (request !== strip.load) throw Error('Clip selection changed')
  return loadBuffer(track, buffer)
}

export function clipBuffer(track: 0 | 1) {
  return strips[track].buffer
}

export function loadBuffer(track: 0 | 1, buffer: AudioBuffer) {
  const strip = strips[track]
  strip.load++
  const path = waveform(buffer)
  stop()
  strip.buffer = buffer
  return { duration: buffer.duration, path }
}

export function clearClip(track: 0 | 1) {
  const strip = strips[track]
  strip.load++
  delete strip.buffer
}

export function elapsed() {
  return device && voices.size ? Math.max(0, device.currentTime - startTime) : 0
}

export function stop() {
  revision++
  cancelEnd?.()
  cancelEnd = undefined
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

export async function play(offset: number, ended: () => void) {
  stop()
  if (!strips.some(strip => strip.buffer && strip.buffer.duration > offset))
    throw Error('No audio after the cursor')
  const request = revision
  const ctx = new AudioContext({ sampleRate: 48000 })
  device = ctx
  try {
    await ctx.resume()
    if (revision !== request) return
    for (const strip of strips) {
      if (!strip.buffer || strip.buffer.duration <= offset) continue
      voices.set(strip, connect(ctx, strip, strip.buffer))
    }
    // The cursor follows the audible signal. Start slower processors first
    // and keep them connected until the last sample reaches the output.
    const tracks = [...voices.values()]
    startTime = ctx.currentTime + 0.05 + Math.max(...tracks.map(track => track.seconds))
    for (const track of tracks) track.source.start(startTime - track.seconds, offset)
    const duration = Math.max(...tracks.map(track => track.source.buffer!.duration))
    cancelEnd = atAudioTime(ctx, startTime + duration - offset, () => {
      if (request !== revision) return
      cancelEnd = undefined
      stop()
      ended()
    })
  } catch (error) {
    if (request !== revision) return
    stop()
    throw error
  }
}

// Use exactly the same connections as playback. Capture strip values at the
// start, so an edit while encoding cannot change half the exported file.
export async function mixdown() {
  const frames = Math.max(...strips.map(strip => strip.buffer?.length ?? 0))
  if (!frames) throw Error('Load an audio file first')
  // OfflineAudioContext needs its final length before the first node exists.
  const lead = Math.max(
    ...strips.map(strip => {
      if (!strip.buffer) return 0
      const plan = eqPlan('audio', strip.settings)
      return plan.wet ? masterDelay(48000, plan.engine, plan.oversample) : 0
    }),
  )
  const ctx = new OfflineAudioContext(2, frames + lead, 48000)
  const tracks = strips.flatMap(strip => (strip.buffer ? [connect(ctx, strip, strip.buffer)] : []))
  try {
    for (const track of tracks) track.source.start(lead / ctx.sampleRate - track.seconds)
    return wave(await ctx.startRendering(), lead)
  } finally {
    for (const track of tracks) track.release()
  }
}

// Stereo 16-bit PCM. Keep the levels as mixed, clamping peaks to full scale.
function wave(buffer: AudioBuffer, lead: number) {
  let clipped = false
  const bytes = (buffer.length - lead) * 4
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
    const input = buffer.getChannelData(channel).subarray(lead)
    let offset = 44 + 2 * channel
    for (const value of input) {
      if (value > 1 || value < -1) clipped = true
      view.setInt16(offset, Math.max(-32768, Math.min(32767, Math.round(value * 32768))), true)
      offset += 4
    }
  }
  return { blob: new Blob([view], { type: 'audio/wav' }), clipped }
}
