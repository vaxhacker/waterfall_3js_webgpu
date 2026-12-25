import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { FallsAudio } from '../../../simulation/sound/sound'
import { StreamPicture, type PictureLayer } from './stream-picture'
import { IngestRefusal, lost, publish, twitchIngest, type Uplink } from './whip'

/** Close to Twitch's advice. It tops out at 6 Mb/s with the sound included. */
export const streamSizes = {
  '720p30': { label: '720p · 30 fps', width: 1280, height: 720, fps: 30, bitrate: 4_000_000 },
  '720p60': { label: '720p · 60 fps', width: 1280, height: 720, fps: 60, bitrate: 4_500_000 },
  '1080p30': { label: '1080p · 30 fps', width: 1920, height: 1080, fps: 30, bitrate: 4_500_000 },
  '1080p60': { label: '1080p · 60 fps', width: 1920, height: 1080, fps: 60, bitrate: 5_600_000 },
} as const
export type StreamSize = keyof typeof streamSizes
export type StreamView = 'scene' | 'window'
export type StreamState = 'idle' | 'connecting' | 'live' | 'retrying'

export interface StreamReading { kbps: number; fps: number; dropped: number }

/** What one look at the call found. Counts run from the start of the call. */
export interface StreamSample { at: number; made: number; sent: number; heard: number | undefined }

/** An open connection does not mean that video arrives. This follows whether
 * pictures leave and whether the other end still reports on them. */
export class StreamHealth {
  private last: StreamSample | undefined
  private flowed = 0
  private answered: number | undefined
  /** Pictures are leaving. */
  flowing = false
  /** Pictures have left at some time in this call. */
  worked = false
  /** Most pictures are being dropped, as on a busy computer or a slow upload. */
  struggling = false
  /** Why it is not working, after giving it time to recover. */
  stuck: 'sending' | 'silence' | undefined

  look(now: StreamSample) {
    const { last } = this
    this.last = now
    if (!last) {
      this.flowed = now.at
      return
    }
    // The page itself was frozen, as while a heavy scene loads. That time says
    // nothing about the stream, so it counts against neither end.
    const frozen = now.at - last.at - 2500
    if (frozen > 0) {
      this.flowed += frozen
      if (this.answered !== undefined) this.answered += frozen
    }
    const made = now.made - last.made, sent = now.sent - last.sent
    // A choppy stream is still a stream. Only one that sends nothing is dead.
    const moved = sent > 0
    // A paused scene makes two pictures a second, so compare, never count.
    this.struggling = made > 4 && sent < made * .5
    if (moved) {
      this.flowed = now.at
      this.worked = true
    }
    this.flowing = moved || this.flowing && now.at - this.flowed < 2500
    if (now.heard !== last.heard) this.answered = now.at
    this.stuck = now.at - this.flowed > 10_000 ? 'sending'
      // Not every service sends reports. Miss them only once there were some.
      : this.answered !== undefined && now.at - this.answered > 10_000 ? 'silence' : undefined
  }
}

const longestWait = 30
/** Seconds before the next call. A short gap mends at once, and a night
 * without a connection costs two calls a minute. */
export const retryWait = (misses: number) => Math.min(longestWait, 2 ** misses)

/** Page timers slow to a crawl when a page is hidden, some to once a minute.
 * A worker's do not. */
function steadyTimer(ms: number, tick: () => void) {
  const address = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms})`], { type: 'text/javascript' }))
  const worker = new Worker(address)
  URL.revokeObjectURL(address)
  worker.onmessage = tick
  return () => worker.terminate()
}

const pause = (seconds: number, signal: AbortSignal) => new Promise<void>(resolve => {
  const done = () => {
    cancel()
    signal.removeEventListener('abort', done)
    resolve()
  }
  const cancel = steadyTimer(seconds * 1000, done)
  signal.addEventListener('abort', done)
})

/** Browsers let a secure page call only secure addresses, or this computer. */
export function streamAddress(text: string) {
  const address = URL.parse(text.trim())
  if (!address) return
  const here = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(address.hostname)
  return address.protocol === 'https:' || address.protocol === 'http:' && here ? address.href : undefined
}

/** One outgoing stream. It belongs to the app rather than to a window, so
 * closing the window leaves it running. Nothing starts it but `start`. */
export class Broadcast extends EventTarget {
  private frame: StreamPicture | undefined
  state: StreamState = 'idle'
  message = ''
  view: StreamView = 'scene'
  size: StreamSize = '720p30'
  sound = true
  since = 0
  reading: StreamReading | undefined
  /** The last stream ended by itself, unseen. `message` says why. */
  failed = false
  private health = new StreamHealth()
  private stall: AbortController | undefined
  /** Where a WHIP server takes the stream. Empty means Twitch. */
  address: string | undefined
  /** Ask the simulator for a picture. A paused scene draws none by itself. */
  refresh = () => {}
  /** Move the simulator on by one picture if the browser is not painting. */
  drawHidden = () => {}
  private watched = false

  /** Kept in memory for this visit, so a second start asks for nothing. */
  private key = ''
  private run: AbortController | undefined
  private uplink: Uplink | undefined
  private context: AudioContext | undefined
  private silence: MediaStreamTrack | undefined
  private tap: { track: MediaStreamTrack; detach(): void; output: unknown } | undefined
  private tab: { stream: MediaStream; video: HTMLVideoElement } | undefined
  private timer = 0
  private stopHidden: (() => void) | undefined
  private lock: WakeLockSentinel | undefined
  private counted = { bytes: 0, at: 0, keys: 0, keyAt: 0 }

  constructor(private readonly audio: () => FallsAudio) { super() }

  /** Made when ON AIR first opens. Most visits never need it. */
  get picture() {
    if (!this.frame) {
      this.frame = new StreamPicture()
      this.frame.layer = this.layer
    }
    return this.frame
  }
  /** What viewers of the scene see over it. "With the UI" shows it already. */
  layer: PictureLayer | undefined
  /** It looks different now. A paused scene draws no picture by itself. Tells
   * whether the picture is up to date. */
  readonly layerMoved = () => this.view !== 'scene' || !this.active && !this.previewing || !this.frame || this.frame.hold()
  /** Where the stream goes. Nothing while the address has a mistake. */
  get url() { return this.address === undefined ? twitchIngest : streamAddress(this.address) }
  get service() { return this.address === undefined ? 'Twitch' : 'Your server' }
  /** A key belongs to one service. Never carry it to the next. */
  setAddress(address: string | undefined) {
    if (this.active || address === this.address) return
    this.address = address
    this.key = ''
    this.message = ''
    this.changed()
  }
  /** Video is getting through, which is more than being connected. */
  get onAir() { return this.state === 'live' && this.health.flowing && !this.health.stuck }
  get active() { return this.state !== 'idle' }
  /** Viewers are watching the scene itself, so menus should not freeze it. */
  get showingScene() { return this.active && this.view === 'scene' }
  /** The window shows the outgoing picture before the stream starts. */
  get previewing() { return this.watched }
  set previewing(on: boolean) {
    this.watched = on
    if (on) this.refresh()
  }
  /** A key was pasted earlier in this visit. */
  get remembers() { return !!this.key }
  /** Only Chromium can offer the current tab by itself. */
  readonly canShowWindow = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia && 'CropTarget' in globalThis

  private changed() { this.dispatchEvent(new Event('change')) }
  /** Say something in passing. While live, the news must come back after it. */
  private note(message: string) {
    this.message = message
    this.changed()
    setTimeout(() => {
      if (this.state !== 'live' || this.message !== message) return
      this.message = ''
      this.changed()
    }, 8000)
  }

  /** Called with every picture the simulator draws. */
  readonly drawScene = (canvas: HTMLCanvasElement) => {
    if (this.view === 'scene' && (this.active || this.previewing)) this.picture.draw(canvas, canvas)
  }

  setSize(size: StreamSize) {
    if (this.active) return
    this.size = size
    this.picture.resize(streamSizes[size])
    this.picture.fps = streamSizes[size].fps
    this.refresh()
    this.changed()
  }
  setSound(sound: boolean) {
    this.sound = sound
    this.syncSound()
    this.changed()
  }
  /** Switch what viewers see without restarting the stream. Before a stream
   * it is only a choice, and the browser asks when the stream starts. */
  async setView(view: StreamView) {
    if (view === this.view) return
    if (view === 'window' && this.active && !await this.shareTab()) return this.note(this.message)
    this.view = view
    if (view === 'scene') {
      this.releaseTab()
      this.refresh()
    }
    this.message = ''
    this.changed()
  }

  /** Takes a stream key, or uses the one from earlier in this visit. */
  async start(pasted: string) {
    if (this.active) return
    const key = pasted.trim() || this.key
    const { url } = this
    if (!url || !(this.address === undefined ? /^live_[\x21-\x7e]+$/ : /^[\x21-\x7e]*$/).test(key)) {
      this.message = !url ? 'Enter an address that starts with https://, or http://localhost for this computer.'
        : this.address === undefined ? 'Paste your Twitch stream key first. It starts with live_.' : 'This key has characters that cannot be sent.'
      return this.changed()
    }
    // The field is already empty. Only a refusal makes anyone paste again.
    this.key = key
    if (this.view === 'scene' && this.picture.blank) {
      this.message = 'There is no picture yet. Wait for the scene to appear.'
      return this.changed()
    }
    const run = new AbortController()
    this.run = run
    this.failed = false
    this.state = 'connecting'
    this.message = ''
    this.changed()
    // Ask while the click still counts as the person's own action.
    const context = new AudioContext({ latencyHint: 'playback' })
    this.context = context
    const resumed = context.resume()
    if (this.view === 'window' && !await this.shareTab()) return this.finish(run, this.message)
    await resumed.catch(() => {})
    if (run.signal.aborted) return
    this.silence = context.createMediaStreamDestination().stream.getAudioTracks()[0]!
    const video = this.picture.track()
    video.contentHint = 'motion'
    run.signal.addEventListener('abort', () => this.picture.release(video))
    this.timer = window.setInterval(this.tick, 500)
    // Always on: a covered window does not say that it is hidden.
    if (this.picture.background) this.stopHidden = steadyTimer(1000 / streamSizes[this.size].fps, () => {
      this.drawHidden()
      this.picture.hold()
    })
    addEventListener('beforeunload', this.warn)
    document.addEventListener('visibilitychange', this.follow)
    this.follow()
    this.refresh()
    await this.keepUp(url, key, video, run)
  }

  /** The failure has been seen, so its mark can go. */
  dismiss() {
    this.failed = false
    this.changed()
  }

  stop() {
    if (this.run) this.finish(this.run, '')
  }
  /** The scene cannot draw any more. Do not leave viewers on its last picture. */
  sceneLost() {
    if (this.run) this.finish(this.run, 'The graphics stopped working, so the stream has ended. Reload the page to stream again.')
  }

  private async keepUp(url: string, key: string, video: MediaStreamTrack, run: AbortController) {
    const { signal } = run, { bitrate, fps } = streamSizes[this.size]
    // Until video has got through once, a failure is about the key, the address
    // or this computer, and somebody is there to read it. After that the stream
    // is left alone all night, so it goes on until Stop.
    let misses = 0, stalls = 0, reached = false, proven = false
    while (!signal.aborted) {
      let trouble = `The connection to ${this.address === undefined ? 'Twitch' : 'your server'} dropped.`, advice = '', up = 0
      try {
        this.syncSound()
        const audio = this.tap?.track ?? this.silence!
        const uplink = await publish({ url, service: this.service, key, video, audio, bitrate, fps, signal })
        if (signal.aborted) {
          uplink.peer.close()
          return
        }
        this.uplink = uplink
        // The sound may have been switched while the call was being set up.
        void uplink.audio.replaceTrack(this.tap?.track ?? this.silence!).catch(() => {})
        this.counted = { bytes: 0, at: 0, keys: 0, keyAt: 0 }
        this.health = new StreamHealth()
        if (!reached) this.since = Date.now()
        reached = true
        up = performance.now()
        this.state = 'live'
        this.message = ''
        this.changed()
        // Ends every wait on this call with it. A closed peer reports nothing, so
        // one that is still listened to would stay in memory all night.
        const stall = new AbortController()
        this.stall = stall
        await lost(uplink.peer, AbortSignal.any([signal, stall.signal]))
        this.stall = undefined
        uplink.peer.close()
        proven ||= this.health.worked
        if (stall.signal.aborted) {
          stalls = performance.now() - up > 60_000 ? 1 : stalls + 1
          trouble = this.health.stuck === 'silence' ? `${this.service} stopped receiving the video.`
            : `Connected to ${this.service}, but the video is not getting through.`
          if (stalls > 1) advice = streamSizes[this.size].height === 720 && fps === 30 ? 'Your upload may be too slow, or this computer too busy.'
            : proven ? 'If this goes on, stop and try 720p at 30 fps.' : 'Try 720p at 30 fps.'
        } else stalls = 0
      } catch (error) {
        if (signal.aborted) return
        if (error instanceof Error) trouble = error.message
        if (error instanceof IngestRefusal) {
          // A key that has already worked may be refused while the service is
          // still closing the last connection.
          if (!reached) this.key = ''
          else trouble = `${this.service} refused the stream key.`
          if (misses > 2) advice = 'If you have changed the key, stop and paste the new one.'
        }
      }
      if (signal.aborted) return
      this.uplink = undefined
      this.reading = undefined
      if (!proven && (!reached || misses)) return this.finish(run, [trouble, advice].filter(Boolean).join(' '))
      if (up && performance.now() - up > 30_000) misses = 0
      const wait = retryWait(misses++)
      this.state = 'retrying'
      this.message = [trouble, wait < longestWait ? 'Reconnecting…' : `Trying again every ${longestWait} seconds until you stop.`, advice].filter(Boolean).join(' ')
      this.changed()
      await pause(wait, signal)
    }
  }

  private finish(run: AbortController, message: string) {
    if (run !== this.run) return
    this.run = undefined
    run.abort()
    this.uplink?.peer.close()
    this.uplink = undefined
    clearInterval(this.timer)
    removeEventListener('beforeunload', this.warn)
    document.removeEventListener('visibilitychange', this.follow)
    this.stopHidden?.()
    this.stopHidden = undefined
    void this.lock?.release().catch(() => {})
    this.lock = undefined
    this.releaseTab()
    this.tap?.detach()
    this.tap?.track.stop()
    this.tap = undefined
    this.silence?.stop()
    this.silence = undefined
    void this.context?.close().catch(() => {})
    this.context = undefined
    this.reading = undefined
    this.stall = undefined
    // Trouble before it was up shows in the window, if that is still open.
    this.failed = !!message && (this.state !== 'connecting' || !this.watched)
    this.state = 'idle'
    this.message = message
    this.changed()
    if (this.failed) this.dispatchEvent(new CustomEvent('failed', { detail: message }))
  }

  /** The simulator's mix only. No microphone and no other tab. */
  private syncSound() {
    if (!this.active) return
    const audio = this.audio(), wanted = this.sound && audio.enabled
    if (wanted ? this.tap?.output === audio.output : !this.tap) return
    this.tap?.detach()
    this.tap?.track.stop()
    this.tap = undefined
    const capture = wanted ? audio.capture() : undefined
    if (capture) this.tap = { ...capture, output: audio.output }
    if (this.silence) void this.uplink?.audio.replaceTrack(this.tap?.track ?? this.silence).catch(() => {})
  }

  private async shareTab() {
    const run = this.run
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: streamSizes[this.size].fps } }, audio: false,
        preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', monitorTypeSurfaces: 'exclude',
      } as DisplayMediaStreamOptions)
    } catch {
      if (run === this.run) this.message = 'The tab was not shared, so viewers cannot see the UI.'
      return false
    }
    const [track] = stream.getVideoTracks()
    if (run !== this.run) {
      for (const item of stream.getTracks()) item.stop()
      return false
    }
    if (!track || track.getSettings().displaySurface !== 'browser') {
      for (const item of stream.getTracks()) item.stop()
      this.message = 'Choose this tab to show the UI. Windows and screens stay private.'
      return false
    }
    this.releaseTab()
    const video = document.createElement('video')
    video.muted = true
    video.srcObject = stream
    const tab = { stream, video }
    this.tab = tab
    const copy = () => {
      if (this.tab !== tab) return
      if (this.view === 'window') this.picture.draw(video, { width: video.videoWidth, height: video.videoHeight }, true)
      video.requestVideoFrameCallback(copy)
    }
    video.requestVideoFrameCallback(copy)
    // The browser has its own Stop sharing button. Stay live without the UI.
    track.addEventListener('ended', () => {
      if (this.tab !== tab) return
      this.releaseTab()
      this.view = 'scene'
      this.refresh()
      this.note('Tab sharing ended. Viewers now see the scene only.')
    })
    await video.play().catch(() => {})
    return true
  }
  private releaseTab() {
    const tab = this.tab
    this.tab = undefined
    if (!tab) return
    for (const track of tab.stream.getTracks()) track.stop()
    tab.video.srcObject = null
  }

  private readonly warn = (event: BeforeUnloadEvent) => event.preventDefault()
  private readonly follow = () => {
    this.stayAwake()
  }
  /** A sleeping computer would end the stream. */
  private stayAwake() {
    if (document.hidden || !navigator.wakeLock) return
    const run = this.run
    navigator.wakeLock.request('screen').then(lock => {
      if (run && run === this.run) this.lock = lock
      else void lock.release()
    }, () => {})
  }

  /** One line on how it is going, for the window and the light. */
  get status() {
    if (this.message || !this.active) return this.message
    if (this.state !== 'live') return 'Connecting…'
    if (!this.onAir) return 'Connected. Waiting for the video to get through…'
    if (this.health.struggling) return 'Live, but choppy. This computer or the upload cannot keep up. A smaller size may help.'
    return this.address === undefined ? 'Sending to Twitch. Viewers are a few seconds behind.' : 'Sending to your server.'
  }

  private readonly tick = () => {
    this.picture.hold()
    this.syncSound()
    void this.measure()
  }
  private async measure() {
    const uplink = this.uplink
    if (!uplink) return
    const report = await uplink.peer.getStats().catch(() => undefined)
    if (!report || uplink !== this.uplink) return
    let sent: Partial<RTCOutboundRtpStreamStats> = {}, source: { frames?: number } | undefined, heard: number | undefined
    report.forEach((item: { type: string; kind?: string; timestamp: number }) => {
      if (item.kind !== 'video') return
      if (item.type === 'outbound-rtp') sent = item as RTCOutboundRtpStreamStats
      if (item.type === 'remote-inbound-rtp') heard = item.timestamp
      if (item.type === 'media-source') source = item as { frames?: number }
    })
    // A service can take the call and turn the video down. Then nothing is sent.
    const now = performance.now(), was = this.counted
    const keys = sent.keyFramesEncoded ?? 0
    const keyAt = keys !== was.keys || !was.keyAt ? now : was.keyAt
    if (now - was.at >= 1000) {
      const bytes = sent.bytesSent ?? 0
      if (was.at) this.reading = {
        kbps: Math.max(0, Math.round((bytes - was.bytes) * 8 / (now - was.at))),
        fps: Math.round(sent.framesPerSecond ?? 0),
        dropped: Math.max(0, (source?.frames ?? 0) - (sent.framesEncoded ?? 0)),
      }
      this.counted = { bytes, at: now, keys, keyAt }
      this.health.look({ at: now, made: this.picture.made, sent: sent.framesSent ?? 0, heard })
      this.changed()
      if (this.health.stuck) return this.stall?.abort()
    } else this.counted = { ...was, keys, keyAt }
    // Viewers can join only at a key frame. Ask when the service has not.
    if (now - keyAt > 1900) {
      this.counted.keyAt = now
      const send = uplink.video.setParameters.bind(uplink.video) as (
        parameters: RTCRtpSendParameters, options: { encodingOptions: { keyFrame: boolean }[] }) => Promise<void>
      await send(uplink.video.getParameters(), { encodingOptions: [{ keyFrame: true }] }).catch(() => {})
    }
  }
}

/** Redraws a Lit element when the stream changes. */
export class BroadcastWatch implements ReactiveController {
  private watched: Broadcast | undefined
  constructor(private readonly host: ReactiveControllerHost, private readonly read: () => Broadcast | undefined) {
    host.addController(this)
  }
  private readonly refresh = () => this.host.requestUpdate()
  private follow(next: Broadcast | undefined) {
    if (next === this.watched) return
    this.watched?.removeEventListener('change', this.refresh)
    this.watched = next
    next?.addEventListener('change', this.refresh)
  }
  hostConnected() { this.follow(this.read()) }
  hostUpdate() { this.follow(this.read()) }
  hostDisconnected() { this.follow(undefined) }
}
