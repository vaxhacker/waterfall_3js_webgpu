import { amplitudeDb, dbAmplitude } from '@waterfallsim/sdk/audio/decibels'
import { tabAudio, tabFailure } from '@waterfallsim/studio/scene/sidechain-capture'
import { MusicSensors, silence } from '@phosphor/sdk/music'

const boostKey = 'phosphor.tabBoost.v1'
export const maxBoost = 42
const checkedBoost = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(maxBoost, Math.round(n))) : 0)

function waveform(buffer: AudioBuffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
  let path = ''
  for (let i = 0; i < 240; i++) {
    const start = Math.floor((i * buffer.length) / 240)
    const end = Math.ceil(((i + 1) * buffer.length) / 240)
    let peak = 0
    for (const channel of channels) {
      for (let j = start; j < end; j++) peak = Math.max(peak, Math.abs(channel[j]!))
    }
    const size = Math.max(1, Math.round(Math.sqrt(peak) * 18))
    path += 'M' + (i * 3 + 1) + ' ' + (20 - size) + 'v' + 2 * size
  }
  return path
}

/** One device clock. Only player actions own the source, gain and transport.
 * The drawing receives only a snapshot of the music from a passive monitor. */
export class Player {
  private context?: AudioContext | undefined
  private gain?: GainNode | undefined
  private tap?: MusicSensors | undefined
  private source?: AudioBufferSourceNode | undefined
  private buffer?: AudioBuffer
  private pending?: MediaStream | undefined
  private shared?:
    | { stream: MediaStream; source: MediaStreamAudioSourceNode; sensors: MusicSensors }
    | undefined
  picking = false
  get listening() {
    return !!this.shared
  }
  private ticket = 0
  private revision = 0
  private offset = 0
  private origin = 0
  busy = false
  starting = false
  error = ''
  name = 'Afterglow'
  demo = true
  path = ''
  repeat = true
  volume = 65
  private tabBoost = 0
  constructor(private update: () => void) {
    try {
      this.tabBoost = checkedBoost(Number(localStorage.getItem(boostKey)))
    } catch {
      /* Session-only when storage is blocked. */
    }
  }
  get boost() {
    return this.tabBoost
  }
  set boost(value: number) {
    this.tabBoost = checkedBoost(value)
    try {
      localStorage.setItem(boostKey, String(this.tabBoost))
    } catch {
      /* The slider still works. */
    }
    this.update()
  }
  get inputDb() {
    return amplitudeDb(this.context?.state === 'running' ? (this.shared?.sensors.peak ?? 0) : 0)
  }
  get duration() {
    return this.buffer?.duration ?? 0
  }
  get playing() {
    return !!this.source
  }
  get position() {
    if (!this.source) return this.offset
    const now = Math.max(0, this.context!.currentTime - this.origin)
    return this.repeat ? now % this.duration : Math.min(now, this.duration)
  }
  private device() {
    if (!this.context) {
      const ctx = new AudioContext()
      this.context = ctx
      this.gain = ctx.createGain()
      // The local gain normally inherits its source channel count. Render
      // mono into both speakers before the existing stereo meter taps it.
      this.gain.channelCountMode = 'explicit'
      this.gain.channelCount = 2
      this.gain.gain.value = this.volume / 100
      this.gain.connect(ctx.destination)
      this.tap = new MusicSensors(ctx, this.gain)
    }
    return this.context
  }
  // The tab is a separate monitor. The local playback gain is the only
  // optional broadcast input, and its output tap is owned by this session.
  output(sound: boolean) {
    const context = this.device()
    const gain = this.gain!
    const out = context.createMediaStreamDestination()
    const track = out.stream.getAudioTracks()[0]!
    if (sound) gain.connect(out)
    return {
      track,
      ready: context.resume(),
      close: () => {
        track.stop()
        if (sound && this.gain === gain) gain.disconnect(out)
      },
    }
  }
  async share() {
    if (this.picking || this.busy) return
    if (this.listening) {
      this.unshare()
      return
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      this.error = 'Tab audio needs a desktop browser with tab sharing. You can still load a file.'
      this.update()
      return
    }
    this.error = ''
    this.picking = true
    const request = ++this.ticket
    this.update()
    try {
      const ctx = this.device()
      // Both requests run inside the button gesture. Only a successful
      // handoff interrupts the local cue. Never monitor the tab to speakers.
      const resumed = ctx.resume().then(
        () => true,
        () => false,
      )
      const stream = await tabAudio(navigator.mediaDevices)
      if (request !== this.ticket) {
        for (const track of stream.getTracks()) track.stop()
        return
      }
      // A folded window must release the grant even if resume never settles.
      this.pending = stream
      if (!(await resumed) || request !== this.ticket || !stream.active) throw Error('Tab sharing ended')
      const source = ctx.createMediaStreamSource(stream)
      const sensors = new MusicSensors(ctx, source)
      this.stop(this.position)
      this.shared = { stream, source, sensors }
      this.pending = undefined
      stream.getAudioTracks()[0]!.addEventListener(
        'ended',
        () => {
          if (this.shared?.stream === stream) this.unshare()
        },
        { once: true },
      )
    } catch (error) {
      if (request === this.ticket) this.error = tabFailure(error)
    } finally {
      if (request === this.ticket) {
        this.releasePending()
        this.picking = false
        this.update()
      }
    }
  }
  private releasePending() {
    if (!this.pending) return
    for (const track of this.pending.getTracks()) track.stop()
    this.pending = undefined
  }
  unshare() {
    if (this.picking) {
      this.picking = false
      this.ticket++
      this.releasePending()
    }
    const shared = this.shared
    this.shared = undefined
    if (shared) {
      shared.sensors.close()
      shared.source.disconnect()
      for (const track of shared.stream.getTracks()) track.stop()
    }
    this.update()
  }
  async load(file?: File) {
    if (this.picking || this.listening) return
    const request = ++this.ticket
    this.busy = true
    this.error = ''
    this.update()
    try {
      const bytes = file
        ? await file.arrayBuffer()
        : Uint8Array.from(atob(document.getElementById('afterglow')!.textContent!.trim()), c =>
            c.charCodeAt(0),
          ).buffer
      if (request !== this.ticket) return
      const decoder = new OfflineAudioContext(2, 1, 48000)
      const buffer = await decoder.decodeAudioData(bytes)
      if (request !== this.ticket) return
      const path = waveform(buffer)
      this.stop(0)
      this.buffer = buffer
      this.path = path
      this.name = file?.name ?? 'Afterglow'
      this.demo = !file
    } catch {
      if (request === this.ticket) this.error = 'Cannot read that recording. Try WAV or MP3.'
    } finally {
      if (request === this.ticket) {
        this.busy = false
        this.update()
      }
    }
  }
  private stop(at: number) {
    ++this.revision
    this.starting = false
    if (this.source) {
      this.source.onended = null
      this.source.stop()
      this.source.disconnect()
      this.source = undefined
    }
    this.offset = at
    this.tap?.reset()
  }
  private start() {
    const ctx = this.context!
    const voice = ctx.createBufferSource()
    voice.buffer = this.buffer!
    voice.loop = this.repeat
    voice.connect(this.gain!)
    voice.onended = () => {
      if (this.source !== voice) return
      this.stop(0)
      this.update()
    }
    this.source = voice
    const at = ctx.currentTime
    this.tap?.reset()
    this.origin = at - this.offset
    voice.start(at, this.offset)
  }
  async toggle() {
    if (this.listening || this.picking) return
    if (this.playing || this.starting) {
      this.stop(this.position)
      this.update()
      return
    }
    if (!this.buffer) return
    const revision = ++this.revision
    this.starting = true
    this.error = ''
    this.update()
    try {
      await this.device().resume()
      if (revision !== this.revision) return
      if (this.offset >= this.duration) this.offset = 0
      this.start()
    } catch {
      if (revision !== this.revision) return
      this.close()
      this.error = 'Audio output unavailable. Press Play to retry.'
    } finally {
      if (revision === this.revision) this.starting = false
      this.update()
    }
  }
  seek(seconds: number) {
    if (this.listening) return
    const live = this.playing
    this.stop(Math.max(0, Math.min(seconds, this.duration)))
    if (live && (this.offset < this.duration || this.repeat)) {
      if (this.offset === this.duration) this.offset = 0
      this.start()
    }
    this.update()
  }
  loop() {
    // Rebase the cursor before changing the wrap policy after several laps.
    const at = this.position
    this.repeat = !this.repeat
    if (this.source) {
      this.source.loop = this.repeat
      this.origin = this.context!.currentTime - at
    }
    this.update()
  }
  level(value: number) {
    this.volume = value
    this.gain?.gain.setTargetAtTime(value / 100, this.context!.currentTime, 0.01)
    this.update()
  }
  read(trace = false) {
    if (this.shared)
      return this.context?.state === 'running'
        ? this.shared.sensors.read(trace, dbAmplitude(this.tabBoost))
        : silence()
    if (!this.playing || !this.tap || this.context?.state !== 'running') return silence()
    const levels = this.tap.read(trace)
    return this.volume ? levels : silence()
  }
  close() {
    this.busy = false
    this.unshare()
    ++this.ticket
    this.stop(this.position)
    this.tap?.close()
    this.tap = undefined
    this.gain?.disconnect()
    this.gain = undefined
    void this.context?.close()
    this.context = undefined
  }
}
