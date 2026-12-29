import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { logger } from '@waterfallsim/studio/scene/event-log'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { StreamPicture, type PictureLayer } from '@waterfallsim/studio/ui/stream-picture'
import { IngestRefusal, lost, publish, twitchIngest, type Uplink } from '@waterfallsim/studio/ui/whip'

const log = logger('ON AIR')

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
  private checked: number | undefined
  private waiting = 0
  /** Pictures are leaving. */
  flowing = false
  /** Pictures have left at some time in this call. */
  worked = false
  /** Most pictures are being dropped, as on a busy computer or a slow upload. */
  struggling = false
  /** Why it is not working, after giving it time to recover. */
  stuck: 'sending' | 'silence' | 'stats' | undefined

  /** No answer from getStats is different from a report of zero frames.
   * Give a slow call time, but never start a second poll alongside it. */
  check(at: number) {
    if (this.checked !== undefined) this.waiting += Math.max(0, Math.min(at - this.checked, 1000))
    this.checked = at
    if (this.waiting > 10_000) this.stuck = 'stats'
    return this.stuck
  }

  look(now: StreamSample, waitingForGraphics = false) {
    this.waiting = 0
    const { last } = this
    this.last = now
    if (waitingForGraphics) {
      // Both the scene and capture surfaces were lost. No pictures are
      // being offered to this peer, so leave its working audio intact.
      this.flowing = false
      this.flowed = now.at
      this.answered = undefined
      this.stuck = undefined
      return
    }
    if (!last) {
      this.flowed = now.at
      this.worked = now.sent > 0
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
  let worker: Worker | undefined, timer: number | undefined, stopped = false
  // A browser can refuse a worker synchronously or when loading its script.
  const fallback = () => {
    if (stopped || timer !== undefined) return
    worker?.terminate()
    timer = window.setInterval(tick, ms)
  }
  // A worker can keep firing while the page is blocked. Offer at most
  // one pending tick instead of replaying stale draws when it resumes.
  const code = `let pending = false
    onmessage = () => { pending = false }
    setInterval(() => {
      if (pending) return
      pending = true
      postMessage(0)
    }, ${ms})`
  try {
    const address = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    try {
      worker = new Worker(address)
      worker.onmessage = () => {
        if (stopped || timer !== undefined) return
        // Allow the next tick to arrive while this frame is being drawn.
        worker?.postMessage(0)
        tick()
      }
      worker.onerror = fallback
    } finally {
      URL.revokeObjectURL(address)
    }
  } catch {
    fallback()
  }
  return () => {
    stopped = true
    worker?.terminate()
    clearInterval(timer)
  }
}

const pause = (seconds: number, signal: AbortSignal) => new Promise<void>(resolve => {
  const done = () => {
    cancel()
    signal.removeEventListener('abort', done)
    resolve()
  }
  const cancel = steadyTimer(seconds * 1000, done)
  signal.addEventListener('abort', done)
  if (signal.aborted) done()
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
  /** Undefined links the stream to the speaker fader. */
  streamLevel: number | undefined
  speakersMuted = false
  get speakersOn() { return this.audio().enabled && !this.speakersMuted }
  setStreamLevel(value: number | undefined) {
    if (value !== undefined && !Number.isFinite(value)) return
    this.streamLevel = value === undefined ? undefined : Math.max(0, Math.min(100, value))
    if (value === undefined) this.linkSpeakers()
    else this.startMix()
    this.syncSound()
    this.changed()
  }
  /** The mixer's master power still controls the whole engine. */
  mixChanged() {
    if (!this.active) return
    if (!this.audio().enabled) this.speakersMuted = false
    this.syncSound()
    this.changed()
  }
  toggleSpeakers() {
    if (!this.active || this.streamLevel === undefined || !this.audio().enabled) return false
    this.speakersMuted = !this.speakersMuted
    this.syncSound()
    this.changed()
    return true
  }
  /** Only an explicit unmuted stream level may start a silent monitor.
   * Make the speaker branch quiet before the mix can play its first frame. */
  private startMix() {
    const run = this.run, audio = this.audio()
    if (!run || !this.sound || !this.streamLevel || this.speakersMuted || audio.state !== 'off' || !this.canStartMix()) return
    this.speakersMuted = true
    void audio.resume().then(() => {
      if (this.run === run) this.mixChanged()
    }, () => {
      if (this.run !== run || !this.speakersMuted) return
      this.speakersMuted = false
      this.note('The mix could not start. Try enabling sound again.')
    })
    audio.routeStream(this.streamLevel, true)
  }
  private linkSpeakers() {
    const audio = this.audio()
    if (this.speakersMuted) audio.mute()
    audio.routeStream?.(undefined, this.speakersMuted)
    this.speakersMuted = false
  }
  since = 0
  reading: StreamReading | undefined
  /** The last stream ended by itself, unseen. `message` says why. */
  failed = false
  private health = new StreamHealth()
  private stall: AbortController | undefined
  /** The simulator is rebuilding the picture. The call and its clock continue. */
  recovering = false
  private missedPicture: number | undefined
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
  private measuring: Uplink | undefined
  private readonly requestingKeyFrame = new WeakSet<RTCRtpSender>()
  private video: MediaStreamTrack | undefined
  private context: AudioContext | undefined
  private silence: MediaStreamTrack | undefined
  private tap: { track: MediaStreamTrack; detach(): void; peak: (() => number) | undefined; output: unknown } | undefined
  private replacing: RTCRtpSender | undefined
  private soundMissingSince: number | undefined
  private captureRetry: { output: unknown; at: number; delay: number } | undefined
  private tab: { stream: MediaStream; video: HTMLVideoElement } | undefined
  private stopTimer: (() => void) | undefined
  private noteTimer: ReturnType<typeof setTimeout> | undefined
  private lock: WakeLockSentinel | undefined
  private counted = { bytes: 0, at: 0, keys: 0, keyAt: 0 }

  constructor(private readonly audio: () => FallsAudio, private readonly canStartMix = () => true) { super() }

  /** Made when ON AIR first opens. Most visits never need it. */
  get picture() {
    if (!this.frame) {
      this.frame = new StreamPicture()
      this.frame.layer = this.layer
      this.frame.restored = () => this.refresh()
    }
    return this.frame
  }
  /** What viewers of the scene see over it. "With the UI" shows it already. */
  layer: PictureLayer | undefined
  /** It looks different now. A paused scene draws no picture by itself. Tells
   * whether the picture is up to date. */
  readonly layerMoved = () => this.view !== 'scene' || !this.active && !this.previewing || !this.frame || this.hold()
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
  get onAir() { return this.state === 'live' && !this.recovering && this.health.flowing && !this.health.stuck }
  get active() { return this.state !== 'idle' }
  /** Viewers are watching the scene itself, so menus should not freeze it. */
  get showingScene() { return this.active && this.view === 'scene' }
  /** The window shows the outgoing picture before the stream starts. */
  get previewing() { return this.watched }
  set previewing(on: boolean) {
    const changed = on !== this.watched
    this.watched = on
    if (on) this.refresh()
    if (changed) this.changed()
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
    clearTimeout(this.noteTimer)
    this.noteTimer = setTimeout(() => {
      if (this.state !== 'live' || this.message !== message) return
      this.message = ''
      this.changed()
    }, 8000)
  }

  /** A bad capture frame must not take down the simulator's render loop. */
  private copy(source: HTMLCanvasElement | HTMLVideoElement, size: { width: number; height: number }, whole = false) {
    if (this.recovering) return
    try {
      // Wake the monitor once on the first usable frame, never on every paint.
      const waiting = this.picture.blank
      if (this.picture.draw(source, size, whole, this.previewing)) {
        this.missedPicture = undefined
        if (waiting && !this.picture.blank) this.changed()
      } else if (this.missedPicture !== undefined) this.refresh()
    } catch {
      this.missed()
    }
  }
  private hold() {
    try {
      return this.picture.hold()
    } catch {
      this.missed()
      return true
    }
  }
  private missed() {
    if (this.missedPicture === undefined) {
      log.warn('Could not copy the picture. Trying again')
      this.missedPicture = performance.now()
    }
    if (this.run && !this.recovering && performance.now() - this.missedPicture > 10_000)
      this.finish(this.run, 'The browser could not capture the picture. Try streaming again.')
    else this.refresh()
  }
  readonly drawScene = (canvas: HTMLCanvasElement) => {
    if (this.view === 'scene' && (this.active || this.previewing)) this.copy(canvas, canvas)
  }
  sceneRecovering(recovering: boolean) {
    this.recovering = recovering
    this.missedPicture = undefined
    if (!recovering && (this.active || this.previewing)) this.refresh()
    this.changed()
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
    if (sound) this.startMix()
    this.syncSound()
    this.changed()
  }
  /** Switch what viewers see without restarting the stream. Before a stream
   * it is only a choice, and the browser asks when the stream starts. */
  async setView(view: StreamView) {
    if (view === this.view) return
    const run = this.run
    if (view === 'window' && run) {
      const shared = await this.shareTab()
      if (run !== this.run) return
      if (!shared) return this.note(this.message)
    }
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
    if (this.recovering || (this.view === 'scene' && this.picture.blank)) {
      this.message = 'There is no picture yet. Wait for the scene to appear.'
      return this.changed()
    }
    const run = new AbortController()
    this.run = run
    this.failed = false
    this.state = 'connecting'
    this.message = ''
    this.changed()
    try {
      // This context only supplies a silent track. A suspended context may
      // never answer resume(), and should not hold up the picture.
      const context = new AudioContext({ latencyHint: 'playback' })
      this.context = context
      void context.resume().catch(() => {})
      this.startMix()
      if (this.view === 'window' && !await this.shareTab()) return this.finish(run, this.message)
      if (run.signal.aborted) return
      this.silence = context.createMediaStreamDestination().stream.getAudioTracks()[0]
      if (!this.silence) return this.finish(run, 'The browser could not open the sound track. Try streaming again.')
      // Keep checking the call even when ordinary page timers are throttled.
      let measured = 0
      const background = this.picture.background
      this.stopTimer = steadyTimer(background ? 1000 / streamSizes[this.size].fps : 500, () => {
        if (background) this.drawHidden()
        this.hold()
        const now = performance.now()
        if (now - measured < 500 || run.signal.aborted) return
        measured = now
        this.tick()
      })
      addEventListener('beforeunload', this.warn)
      document.addEventListener('visibilitychange', this.follow)
      this.follow()
      this.refresh()
      await this.keepUp(url, key, run)
    } catch {
      this.finish(run, 'The browser could not start the stream. Check that audio and video capture are available and try again.')
    }
  }

  /** The failure has been seen, so its mark can go. */
  dismiss() {
    this.failed = false
    this.changed()
  }

  /** Only the scene survived a browser crash. A new stream needs a click. */
  interrupted() {
    this.failed = true
    this.message = 'Scene restored. The stream stopped. Open ON AIR to start it again.'
    this.changed()
  }

  stop() {
    if (this.run) this.finish(this.run, '')
  }
  /** The scene cannot draw any more. Do not leave viewers on its last picture. */
  sceneLost() {
    this.recovering = false
    if (this.run) this.finish(this.run, 'The graphics stopped working, so the stream has ended. Reload the page to stream again.')
  }

  private async keepUp(url: string, key: string, run: AbortController) {
    const { signal } = run, { bitrate, fps } = streamSizes[this.size]
    // Until video has got through once, a failure is about the key, the address
    // or this computer, and somebody is there to read it. After that the stream
    // is left alone all night, so it goes on until Stop.
    let misses = 0, stalls = 0, reached = false, proven = false
    while (!signal.aborted) {
      let trouble = `The connection to ${this.address === undefined ? 'Twitch' : 'your server'} dropped.`, advice = '', up = 0
      try {
        if (this.video?.readyState === 'ended' || this.picture.broken) this.releaseVideo()
        this.video ??= this.picture.track()
        const video = this.video
        video.contentHint = 'motion'
        this.syncSound()
        const audio = this.tap?.track ?? this.silence!
        const uplink = await publish({ url, service: this.service, key, video, audio, bitrate, fps, signal })
        if (signal.aborted) {
          uplink.peer.close()
          return
        }
        this.uplink = uplink
        // The sound may have been switched while the call was being set up.
        this.syncSound()
        this.counted = { bytes: 0, at: 0, keys: 0, keyAt: 0 }
        this.health = new StreamHealth()
        this.resetMix()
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
        if (signal.aborted) return
        this.stall = undefined
        uplink.peer.close()
        proven ||= this.health.worked
        if (stall.signal.aborted) {
          // Reusing an ended track or a failed writer would make every
          // subsequent connection send nothing too.
          if (this.health.stuck === 'sending') this.releaseVideo()
          stalls = performance.now() - up > 60_000 ? 1 : stalls + 1
          trouble = this.health.stuck === 'stats' ? 'The browser stopped reporting on the stream.'
            : this.health.stuck === 'silence' ? `${this.service} stopped receiving the video.`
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
      this.measuring = undefined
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

  private releaseVideo() {
    if (this.video) this.picture.release(this.video)
    this.video = undefined
  }
  private finish(run: AbortController, message: string) {
    if (run !== this.run) return
    this.run = undefined
    run.abort()
    this.uplink?.peer.close()
    this.uplink = undefined
    this.measuring = undefined
    removeEventListener('beforeunload', this.warn)
    document.removeEventListener('visibilitychange', this.follow)
    this.stopTimer?.()
    this.stopTimer = undefined
    clearTimeout(this.noteTimer)
    this.releaseVideo()
    void this.lock?.release().catch(() => {})
    this.lock = undefined
    this.releaseTab()
    this.releaseSound()
    this.linkSpeakers()
    this.resetMix()
    this.replacing = undefined
    this.soundMissingSince = undefined
    this.captureRetry = undefined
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
    if (!wanted || this.streamLevel === 0) this.resetMix()
    if (audio.enabled) audio.routeStream?.(this.streamLevel, this.speakersMuted)
    const output = audio.output, now = performance.now()
    if (this.tap && (!wanted || this.tap.output !== output || this.badTap())) this.releaseSound()
    // An immediately dead track can otherwise allocate a destination and
    // two analysers every half second all night. A new mixer tries at once.
    if (this.tap || !wanted || this.streamLevel === 0 || this.captureRetry?.output !== output) this.captureRetry = undefined
    if (wanted && !this.tap && this.streamLevel !== 0 && now >= (this.captureRetry?.at ?? 0)) {
      const delay = Math.min(10_000, 2 * (this.captureRetry?.delay ?? 250))
      this.captureRetry = { output, at: now + delay, delay }
      try {
        const capture = audio.capture(true)
        if (capture) {
          this.tap = { ...capture, output }
          if (this.badTap()) this.releaseSound()
        }
      } catch {
        // The audio graph can disappear between checking it and taking the tap.
      }
      if (!this.tap && this.soundMissingSince === undefined) log.warn('The sound track stopped. Sending silence while it restarts')
    }
    const sender = this.uplink?.audio, track = this.tap?.track ?? this.silence
    const waiting = wanted && this.streamLevel !== 0 && (!this.tap || sender && sender.track !== track)
    this.soundMissingSince = waiting ? this.soundMissingSince ?? now : undefined
    if (!sender || !track || sender.track === track || this.replacing === sender) return
    // A failed replacement leaves sender.track unchanged. Retry on the
    // next tick, keeping at most one operation in flight per peer.
    this.replacing = sender
    const done = () => {
      if (sender !== this.replacing) return
      this.replacing = undefined
      if (this.tap && sender.track === this.tap.track) this.soundMissingSince = undefined
    }
    void sender.replaceTrack(track).then(done, done)
  }
  private badTap() {
    return this.tap?.track.readyState === 'ended' || this.tap?.track.enabled === false
  }
  private releaseSound() {
    try { this.tap?.detach() } catch { /* The old output may have closed. */ }
    this.tap?.track.stop()
    this.tap = undefined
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
      if (this.view === 'window') this.copy(video, { width: video.videoWidth, height: video.videoHeight }, true)
      video.requestVideoFrameCallback(copy)
    }
    // The browser has its own Stop sharing button. Stay live without the UI.
    track.addEventListener('ended', () => {
      if (this.tab !== tab) return
      this.releaseTab()
      this.view = 'scene'
      this.refresh()
      this.note('Tab sharing ended. Viewers now see the scene only.')
    })
    try {
      video.requestVideoFrameCallback(copy)
      await video.play()
      return this.tab === tab
    } catch {
      if (this.tab === tab) {
        this.releaseTab()
        this.message = 'The shared tab could not play. Choose Scene only or try sharing again.'
      }
      return false
    }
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
    if (this.recovering && this.state === 'live')
      return this.frame?.blank ? 'Restoring graphics. Waiting for a new picture.' : 'Restoring graphics. Holding the last picture.'
    if (this.message || !this.active) return this.message
    if (this.state !== 'live') return 'Connecting…'
    if (!this.onAir) return 'Connected. Waiting for the video to get through…'
    if (!this.sound) return `Sending to ${this.service}. Stream audio is muted.`
    if (this.streamLevel === 0) return `Sending to ${this.service}. Stream volume is zero.`
    if (!this.audio().enabled) return !this.canStartMix()
      ? 'WaterfallSim sound is off while the microphone is selected.'
      : `Sending to ${this.service}. WaterfallSim sound is off.`
    if (this.uplink && !this.uplink.acceptsSound) return `Live without sound. ${this.service} declined the audio track.`
    if (this.quiet >= 10 || this.soundMissingSince !== undefined && performance.now() - this.soundMissingSince >= 10_000)
      return 'Live without sound. Check the stream audio or reconnect.'
    if (this.quiet >= 5 || this.soundMissingSince !== undefined)
      return 'Live without sound. Trying to restore the simulator mix.'
    if (this.health.struggling) return 'Live, but choppy. This computer or the upload cannot keep up. A smaller size may help.'
    return this.address === undefined ? 'Sending to Twitch. Viewers are a few seconds behind.' : 'Sending to your server.'
  }

  private readonly tick = () => {
    this.syncSound()
    const uplink = this.uplink
    if (!uplink) return
    if (this.picture.broken || this.video?.readyState === 'ended' || this.health.check(performance.now())) return this.stall?.abort()
    if (this.measuring === uplink) return
    this.measuring = uplink
    const finished = () => { if (uplink === this.measuring) this.measuring = undefined }
    void this.measure(uplink).then(finished, finished)
  }
  // Count only reports made while the mixer itself is audible. A quiet
  // scene, pause or intentional mute must never cause a track replacement.
  private previousMix: { track: MediaStreamTrack; packets: number | undefined; energy: number | undefined } | undefined
  private quiet = 0
  audioLevel: number | undefined
  private resetMix() {
    this.previousMix = undefined
    this.quiet = 0
    this.audioLevel = undefined
  }
  private checkMix(uplink: Uplink, report: RTCStatsReport) {
    const tap = this.tap
    if (!tap || this.streamLevel === 0 || !uplink.acceptsSound) return this.resetMix()
    const { track } = tap
    this.audioLevel = undefined
    if (uplink.audio.track !== track) return
    let packets: number | undefined, energy: number | undefined
    report.forEach((item) => {
      if (item.kind !== 'audio') return
      if (item.type === 'outbound-rtp') packets = item.packetsSent
      if (item.type === 'media-source' && (!item.trackIdentifier || item.trackIdentifier === track.id)) {
        energy = item.totalAudioEnergy
        this.audioLevel = item.audioLevel
      }
    })
    // Packet and energy counters belong to one track. Establish a new baseline after a
    // swap. A flat counter is actionable only if the local mixer tap shows sound that
    // should be reaching the sender.
    const last = this.previousMix
    this.previousMix = { track, packets, energy }
    if (last?.track !== track) return
    // Chrome can retain the last loud sample after the sender stops.
    const stalled = track.muted || packets !== undefined && packets === last.packets
    if (stalled) this.audioLevel = 0
    const flat = stalled || energy !== undefined && energy === last.energy && !(this.audioLevel && this.audioLevel > .001)
    if (!flat || !((tap.peak?.() ?? 0) > .001)) {
      this.quiet = 0
      return
    }
    // One repair per outage. Preserve video even if the receiver cannot hear us.
    if (this.quiet < 10) this.quiet++
    if (this.quiet === 5) {
      log.warn('Audio stopped while the mix was playing. Replacing its track')
      this.releaseSound()
      this.syncSound()
    }
  }
  private async measure(uplink: Uplink) {
    const report = await uplink.peer.getStats()
    if (uplink !== this.uplink) return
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
      this.health.look({ at: now, made: this.picture.made, sent: sent.framesSent ?? 0, heard }, this.recovering && this.picture.blank)
      // A stale or closed audio graph must not starve the video watchdog.
      try { this.checkMix(uplink, report) } catch { this.previousMix = undefined }
      this.changed()
      if (this.health.stuck) return this.stall?.abort()
    } else this.counted = { ...was, keys, keyAt }
    // Viewers can join only at a key frame. Ask when the service has not.
    if (now - keyAt > 1900 && !this.requestingKeyFrame.has(uplink.video)) {
      this.counted.keyAt = now
      void this.requestKeyFrame(uplink.video)
    }
  }
  // An encoder hint may never settle. Keep measuring both tracks while
  // it is pending, with at most one request on each sender.
  private async requestKeyFrame(video: RTCRtpSender) {
    this.requestingKeyFrame.add(video)
    try {
      const send = video.setParameters.bind(video) as (
        parameters: RTCRtpSendParameters, options: { encodingOptions: { keyFrame: boolean }[] }) => Promise<void>
      await send(video.getParameters(), { encodingOptions: [{ keyFrame: true }] })
    } catch {
      // The next keyframe can still come from the encoder itself.
    } finally {
      this.requestingKeyFrame.delete(video)
    }
  }
}

/** Redraws a Lit element when the stream changes. */
export class BroadcastWatch implements ReactiveController {
  private watched: Broadcast | undefined
  constructor(
    host: ReactiveControllerHost,
    private readonly read: () => Broadcast | undefined,
    private readonly refresh: () => void = () => host.requestUpdate(),
  ) {
    host.addController(this)
  }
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
