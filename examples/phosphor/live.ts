import { html, nothing } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { fullSweep, SweepClock } from '@waterfallsim/studio/scene/sweep'
import { fitPicture, StreamPicture } from '@waterfallsim/studio/ui/stream-picture'
import { streamSizes } from '@waterfallsim/studio/ui/broadcast'
import { publish, lost, twitchIngest } from '@waterfallsim/studio/ui/whip'
import type { Player } from '@phosphor/sdk/player'

type Feed = { element: HTMLVideoElement; name: string; stream?: MediaStream; url?: string }
function release(feed: Feed | undefined) {
  if (!feed) return
  for (const track of feed.stream?.getTracks() ?? []) track.stop()
  feed.element.pause()
  feed.element.srcObject = null
  feed.element.removeAttribute('src')
  feed.element.load()
  if (feed.url) URL.revokeObjectURL(feed.url)
}

// The file or live feed is a picture input only. Keep the old feed on
// screen until its replacement has decoded and started playing.
export class VideoInput {
  feed: Feed | undefined
  pending: Feed | undefined
  /** Release the mix slider before the panel removes it. */
  endMix: (() => void) | undefined
  private sweep: SweepClock | undefined
  private snapshot = document.createElement('canvas')
  private fresh = false
  message = ''
  mix = 62
  revision = 0
  constructor(private refresh: () => void) {}
  private reset() {
    if (!this.feed) this.endMix?.()
    this.sweep = undefined
    this.snapshot.width = this.snapshot.height = 0
    this.fresh = false
    this.revision++
    this.refresh()
  }
  stop() {
    const { feed, pending } = this
    this.pending = this.feed = undefined
    release(pending)
    release(feed)
    this.message = ''
    this.reset()
  }
  /** One feed ended by itself. Its replacement, or the picture on screen, stays. */
  private drop(feed: Feed) {
    release(feed)
    if (this.pending === feed) {
      this.pending = undefined
      this.refresh()
    } else if (this.feed === feed) {
      this.feed = undefined
      this.reset()
    }
  }
  async open(source: File | 'Camera' | 'Tab') {
    const video = document.createElement('video')
    video.muted = video.playsInline = video.loop = true
    const next: Feed = { element: video, name: typeof source === 'string' ? source : source.name }
    release(this.pending)
    this.pending = next
    this.message = ''
    this.refresh()
    let timer: number | undefined
    try {
      if (typeof source === 'string') {
        const preferences = {
          video: { displaySurface: 'browser' },
          audio: false,
          selfBrowserSurface: 'exclude',
          monitorTypeSurfaces: 'exclude',
          systemAudio: 'exclude',
          surfaceSwitching: 'exclude',
        } as const
        const stream =
          source === 'Camera'
            ? await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
            : await navigator.mediaDevices.getDisplayMedia(preferences)
        if (this.pending !== next) {
          for (const t of stream.getTracks()) t.stop()
          return
        }
        next.stream = stream
        const [picture] = stream.getVideoTracks()
        const kind = picture?.getSettings().displaySurface
        if (!picture || picture.readyState === 'ended' || (source === 'Tab' && kind !== 'browser'))
          throw Error()
        for (const t of stream.getTracks()) if (t !== picture) t.stop()
        picture.addEventListener(
          'ended',
          () => {
            this.drop(next)
          },
          { once: true },
        )
        video.srcObject = stream
      } else {
        next.url = URL.createObjectURL(source)
        video.src = next.url
      }
      await Promise.race([
        video.play(),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(() => reject(Error()), 15000)
        }),
      ])
      if (this.pending !== next) return
      if (!video.videoWidth || !video.videoHeight) throw Error()
      const previous = this.feed
      this.pending = undefined
      this.feed = next
      release(previous)
      video.addEventListener(
        'error',
        () => {
          this.drop(next)
        },
        { once: true },
      )
      this.reset()
    } catch {
      if (this.pending !== next) return
      this.pending = undefined
      release(next)
      this.message =
        source === 'Camera'
          ? 'Camera unavailable or permission declined.'
          : source === 'Tab'
            ? 'Choose a browser tab to bring its picture into the mix.'
            : 'Cannot play that clip. Try a WebM or MP4 file.'
      this.refresh()
    } finally {
      clearTimeout(timer)
    }
  }
  setMix(v: number) {
    this.sweep = undefined
    if (this.mix !== 0 && v === 0) this.revision++
    this.mix = v
    this.refresh()
  }
  // Use the Studio fader clock for a single pass to the opposite side.
  fade() {
    this.sweep = new SweepClock({ ...fullSweep, pattern: 'Pendulum' }, 2, this.mix / 100)
    this.refresh()
  }
  draw(ctx: CanvasRenderingContext2D, dt: number) {
    if (!this.feed) return
    if (this.sweep && dt > 0) {
      const back = this.sweep.backward
      const value = this.sweep.advance(dt)
      if (this.sweep.backward !== back) this.setMix(back ? 0 : 100)
      else {
        this.mix = value * 100
        this.refresh()
      }
    }
    if (!this.mix) return
    const v = this.feed.element
    const { canvas } = ctx
    if (!this.fresh || this.snapshot.width !== canvas.width || this.snapshot.height !== canvas.height) {
      this.snapshot.width = canvas.width
      this.snapshot.height = canvas.height
      this.fresh = false
    }
    if ((dt > 0 || !this.fresh) && v.readyState >= 2 && v.videoWidth && v.videoHeight) {
      const { from, to } = fitPicture({ width: v.videoWidth, height: v.videoHeight }, canvas)
      const paper = this.snapshot.getContext('2d', { alpha: false })!
      paper.fillStyle = '#000'
      paper.fillRect(0, 0, canvas.width, canvas.height)
      paper.drawImage(v, ...from, ...to)
      this.fresh = true
    }
    if (this.fresh) {
      ctx.globalAlpha = this.mix * 0.01
      ctx.drawImage(this.snapshot, 0, 0)
      ctx.globalAlpha = 1
    }
  }
  panel(blend = (n: number) => this.setMix(n)) {
    const load = (e: Event) => {
      const picker = e.currentTarget as HTMLInputElement
      const file = picker.files?.[0]
      if (file) void this.open(file)
      picker.value = ''
    }
    return html`<section class="feed">
      <strong>Video input</strong>
      <div class="source-buttons">
        <input id="clip" hidden type="file" accept="video/*" @change=${load}>
        <button ?disabled=${!!this.pending} @click=${(e: Event) => (e.currentTarget as HTMLElement).parentElement!.querySelector('input')!.click()}>Load video</button>
        <button ?disabled=${!!this.pending} @click=${() => this.open('Camera')}>Camera</button>
        <button ?disabled=${!!this.pending} @click=${() => this.open('Tab')}>Tab video</button>
      </div>
      ${this.message ? html`<p role="status">${this.message}</p>` : nothing}
      ${
        this.feed || this.pending
          ? html`
        <div class="video-line"><b>${this.pending ? 'Opening…' : this.feed?.name}</b>
        <button @click=${() => this.stop()}>Stop video</button></div>`
          : nothing
      }
      ${
        this.feed
          ? html`<div class="video-line">
        <span>Video mix</span>
        ${rangeInput({ label: 'Video mix', tip: 'From sculpture to video, before all effects', min: 0, max: 100, step: 1, unit: '%', value: Math.round(this.mix), change: blend })}
        <button @click=${() => this.fade()}>Fade</button></div>`
          : nothing
      }
      <p class="help">Video is silent. Fractals and effects process the mix.</p>
    </section>`
  }
}

// Use the same outgoing frame and WHIP client as Studio ON AIR. Only
// the stage and an explicitly selected local player bus can leave.
export class Output {
  private session: AbortController | undefined
  private picture: StreamPicture | undefined
  message = ''
  connected = false
  get active() {
    return !!this.session
  }
  constructor(
    private player: Player,
    private stage: () => HTMLCanvasElement,
    private refresh: () => void,
  ) {}
  draw() {
    if (!this.picture) return
    const canvas = this.stage()
    try {
      this.picture.draw(canvas, canvas)
    } catch {
      this.message = 'Picture capture stopped.'
      this.stop()
    }
  }
  stop() {
    this.session?.abort()
    this.session = undefined
    this.picture = undefined
    this.connected = false
    this.refresh()
  }
  private async start(key: string, sound: boolean) {
    if (this.active || !key) return
    const session = new AbortController()
    this.session = session
    const { signal } = session
    this.message = ''
    this.refresh()
    try {
      const picture = new StreamPicture()
      this.picture = picture
      const size = streamSizes['720p30']
      picture.resize(size)
      picture.fps = size.fps
      picture.restored = this.refresh
      const video = picture.track()
      signal.addEventListener('abort', () => picture.release(video), { once: true })
      const bus = this.player.output(sound)
      signal.addEventListener('abort', bus.close, { once: true })
      this.draw()
      signal.throwIfAborted()
      const timer = window.setInterval(() => {
        try {
          if (picture.broken || video.readyState === 'ended') throw Error()
          picture.hold()
        } catch {
          this.message = 'Picture capture stopped.'
          this.stop()
        }
      }, 400)
      signal.addEventListener('abort', () => clearInterval(timer), { once: true })
      await bus.ready
      signal.throwIfAborted()
      const link = await publish({
        url: twitchIngest,
        service: 'Twitch',
        key,
        video,
        audio: bus.track,
        bitrate: size.bitrate,
        fps: size.fps,
        signal,
      })
      if (signal.aborted) {
        link.peer.close()
        return
      }
      signal.addEventListener('abort', () => link.peer.close(), { once: true })
      this.connected = true
      this.refresh()
      await lost(link.peer, signal)
      if (!signal.aborted) this.message = 'The Twitch connection ended.'
    } catch {
      if (!signal.aborted)
        this.message =
          'Could not connect. Check your stream key and browser support, or use OBS Window Capture.'
    } finally {
      if (this.session === session) this.stop()
    }
  }
  panel() {
    const start = (e: Event) => {
      const root = (e.currentTarget as HTMLElement).closest('details')!
      const field = root.querySelector<HTMLInputElement>('[type=password]')!
      const sound = root.querySelector<HTMLInputElement>('[type=checkbox]')!
      if (!field.value.trim()) {
        field.focus()
        return
      }
      const key = field.value.trim()
      field.value = ''
      void this.start(key, sound.checked)
      sound.checked = false
    }
    return html`<details class="outgoing"><summary>Twitch output</summary>
      <p class="help">Experimental · 720p30. Only the picture goes live unless you include local playback. This includes any video visible on stage.</p>
      ${
        this.active
          ? html`<p>${this.connected ? 'Connected to Twitch' : 'Connecting…'}</p>`
          : html`
      <input type="password" placeholder="Twitch stream key" aria-label="Twitch stream key" autocomplete="off" spellcheck="false">
      <label><input type="checkbox"> Include local player audio</label>
      <button @click=${start}>Go live on Twitch</button>`
      }
      ${this.message ? html`<p role="status">${this.message}</p>` : nothing}
    </details>`
  }
}
