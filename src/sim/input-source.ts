import { brand } from '@waterfallsim/studio/app/brand'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { tabAudio, tabFailure } from '@waterfallsim/studio/scene/sidechain-capture'
import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'

function micFailure(error: unknown) {
  const name = error && typeof error === 'object' && 'name' in error ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Microphone access is blocked. Open the site controls beside the address bar and allow or reset Microphone. Reload, then choose Connect mic. If still blocked, check microphone access for your browser in system settings.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No microphone found. Plug one in or select another input in your device settings, then choose Connect mic.'
    case 'NotReadableError':
    case 'AbortError':
      return 'The microphone could not start. Close other apps using it, check your input device, then choose Connect mic.'
    default:
      return 'Microphone unavailable. Check your browser and system microphone settings, then choose Connect mic.'
  }
}

export type Source = 'Mic' | 'Tab' | 'File' | 'Mix' | 'Water'
export type Request = Source | 'Example'

/** The raw tap is attached only while the input meter is visible. Keep
 * anti-phase signals and duplicate mono into both channels before metering. */
export function rawTap(source: AudioNode) {
  const ctx = source.context
  const tap = ctx.createGain()
  tap.channelCountMode = 'explicit'
  tap.channelCount = 2
  source.connect(tap)
  // At 48 kHz the requested 160 ms rounds up to 8192 frames (171 ms). Only the
  // newest 2048 frames (43 ms) enter RMS. An isolated full-scale click 100 ms ago
  // still gives peak 1 and RMS 0.
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, tap, 0.16)
  return {
    read() {
      let sum = 0, peak = 0
      if (ctx.state === 'running' || 'startRendering' in ctx) {
        for (const meter of meters) {
          meter.getFloatTimeDomainData(samples)
          for (let i = 0; i < samples.length; i++) {
            const value = samples[i]!
            if (i >= start) sum += value * value
            peak = Math.max(peak, Math.abs(value))
          }
        }
      }
      // Square the ears separately before averaging. Equal and opposite .25
      // samples on left and right give RMS .25 even though adding the channels
      // first would give silence.
      return { rms: Math.sqrt(sum / (2 * (samples.length - start))), peak }
    },
    close() {
      if (ctx.state !== 'closed') source.disconnect(tap)
      tap.disconnect()
      disconnect()
    },
  }
}

function example(ctx: AudioContext) {
  // A short bass pulse followed by two higher notes. The loop enters the
  // very same EQ, compressor, filters and split-band analysis as a file.
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate
    const age = t % 0.5
    const hz = [76, 560, 76, 4320][Math.floor(t * 2)]!
    samples[i] = 0.52 * Math.exp(-age * 12) * Math.sin(age * 2 * Math.PI * hz)
  }
  return buffer
}

class InputError extends Error {}

/** A request owns its own resources from the first synchronous gesture.
 * A stale grant closes only those resources. The Mix node is borrowed. */
export class InputSource {
  private clock?: AudioContext
  private media?: MediaStream
  private meter: ReturnType<typeof rawTap> | undefined
  private closed = false
  source: AudioNode | undefined
  label = ''
  device = ''

  constructor(readonly mode: Request, private readonly ended: () => void, private readonly refresh: () => void) {}

  /** What to tell the listener. The log gets the cause. */
  failure(error: unknown) {
    logger('Sound').warn(this.mode === 'Mic' ? 'The microphone did not connect' : this.mode === 'Tab' ? 'The tab sound did not connect' : 'A sound could not be opened', error)
    if (error instanceof InputError) return error.message
    if (this.mode === 'Mic') return micFailure(error)
    if (this.mode === 'Tab') return tabFailure(error)
    if (this.mode === 'File') return 'Could not open this audio file. Try an unprotected WAV or MP3 file.'
    return 'Could not open this source. Check playback and try again.'
  }

  async open(mix: () => AudioNode | undefined, file?: File, device = '') {
    const mode = this.mode
    if (mode === 'Water') {
      this.label = 'Water'
      return
    }
    if (mode === 'Mix') {
      const source = mix()
      if (!source) throw new InputError(`Enable ${brand.name} audio in Mixer first.`)
      this.source = source
      this.label = `${brand.name} mix`
      return
    }
    const api = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
    if (mode === 'Mic') {
      if (globalThis.isSecureContext === false)
        throw new InputError(`The microphone needs a secure page. Open ${brand.name} over HTTPS or on localhost, then choose Connect mic.`)
      if (!api?.getUserMedia)
        throw new InputError('This page cannot request a microphone. Use a browser with microphone support or choose Audio file.')
    }
    if (mode === 'Tab' && (globalThis.isSecureContext === false || !api?.getDisplayMedia))
      throw new InputError('Tab sharing needs HTTPS or localhost and a browser that supports screen sharing. Try a loopback input.')
    const ctx = new AudioContext()
    this.clock = ctx
    ctx.addEventListener?.('statechange', this.clockChanged)
    if (mode === 'Mic' || mode === 'Tab') {
      if (!api) throw new InputError('Media devices unavailable.')
      // Start both inside the initiating gesture. No await before the picker.
      const ready = ctx.resume().then(() => true, () => false)
      const stream = await (mode === 'Tab' ? tabAudio(api) : api.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          ...(device ? { deviceId: { exact: device } } : {}),
        },
      }))
      const tracks = stream.getTracks()
      if (this.closed) {
        for (const track of tracks) track.stop()
        return
      }
      this.media = stream
      for (const track of tracks) track.addEventListener('ended', this.ended, { once: true })
      if (!(await ready)) throw new InputError('Audio clock unavailable. Retry the connection.')
      if (this.closed) return
      if (!tracks.length || tracks.some(track => track.readyState === 'ended'))
        throw new InputError('Input disconnected. Reconnect the device and try again.')
      this.source = ctx.createMediaStreamSource(stream)
      if (mode === 'Mic') this.device = device || tracks[0]?.getSettings?.().deviceId || ''
      const kind = mode === 'Tab' ? 'Tab audio' : 'Microphone'
      this.label = tracks[0]?.label ? kind + ' · ' + tracks[0].label : kind
    } else {
      await ctx.resume()
      if (this.closed) return
      if (mode === 'File' && !file) throw new InputError('Choose an audio file.')
      const buffer = file ? await ctx.decodeAudioData(await file.arrayBuffer()) : example(ctx)
      if (this.closed) return
      const player = ctx.createBufferSource()
      player.buffer = buffer
      player.loop = true
      player.start()
      this.source = player
      this.label = file?.name ?? 'Example signal'
    }
  }
  private readonly clockChanged = () => {
    if (this.closed) return
    if (this.clock?.state === 'closed') this.ended()
    else this.refresh()
  }
  get suspended() {
    return this.clock && this.clock.state !== 'running' && !this.closed
  }
  resume() {
    return this.clock?.resume()
  }
  read() {
    if (!this.source || this.closed) return
    this.meter ??= rawTap(this.source)
    return this.meter.read()
  }
  releaseMeter() {
    this.meter?.close()
    this.meter = undefined
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.releaseMeter()
    for (const track of this.media?.getTracks() ?? []) {
      track.removeEventListener('ended', this.ended)
      track.stop()
    }
    this.clock?.removeEventListener?.('statechange', this.clockChanged)
    if (this.clock && this.clock.state !== 'closed') void this.clock.close()
  }
}
