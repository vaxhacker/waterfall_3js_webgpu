import { followReplay } from '@waterfallsim/studio/ui/replay-flow'
import { exportName } from '@waterfallsim/studio/app/brand'
import '@waterfallsim/studio/ui/progress'
import { LitElement, html, nothing } from 'lit'
import type { Lab } from '@waterfallsim/studio/runtime'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { ReplayBuffer, ReplayClock, replayFps, replaySeconds } from '@waterfallsim/studio/scene/replay'
import { startReplayAudio } from '@waterfallsim/studio/scene/replay-audio'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { action } from '@waterfallsim/studio/ui/shared'
import { icon } from '@waterfallsim/studio/ui/icons'
import { type MediaExport, MediaFile } from '@waterfallsim/studio/ui/media-export'
import dialogStyles from './styles/dialog.css'
import replayStyles from './styles/replay.css'

const log = logger('Capture')

interface Capture {
  encoder: VideoEncoder
  audio: ReturnType<typeof startReplayAudio>
  withSound: boolean
  stop: () => void
  buffer: ReplayBuffer
  width: number
  height: number
}

export class InstantReplay extends LitElement {
  static override styles = [...foundation, dialogStyles, replayStyles]
  private readonly supported =
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined' &&
    !!HTMLCanvasElement.prototype.captureStream &&
    !!HTMLVideoElement.prototype.requestVideoFrameCallback &&
    !!document.createElement('video').canPlayType('video/webm; codecs="vp8"')
  private lab?: Lab
  private canvas?: HTMLCanvasElement
  private capture: Capture | undefined
  private finishing = false
  private message = ''
  private filled = 0
  private clip: MediaFile | undefined
  private speed = 0.5
  private flow = false
  private stopFlow: (() => void) | undefined
  private updateFlow() {
    this.stopFlow?.()
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.replay-flow')
    this.stopFlow = this.flow && canvas && this.player && this.dialog.open ? followReplay(this.player,canvas) : undefined
  }
  private hasSound = false
  private previewMuted = true
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private get player() {
    return this.renderRoot.querySelector('video')
  }
  get armed() {
    return !!this.capture && !this.finishing
  }
  get reviewing() {
    return (!!this.clip || this.finishing) && this.dialog.open
  }
  get busy() {
    return !!this.capture || !!this.renderRoot?.querySelector('dialog[open]')
  }
  open(lab: Lab, canvas: HTMLCanvasElement) {
    if (this.finishing || this.dialog.open) return
    this.lab = lab
    this.canvas = canvas
    this.message = ''
    if (this.capture) {
      if (!this.capture.buffer.seconds) {
        lab.onNotice('Waiting for moving frames. Resume playback to fill the replay.')
        return
      }
      void this.retain(this.capture)
      return
    }
    this.requestUpdate()
    this.dialog.showModal()
    void this.updateComplete.then(() => this.updateFlow())
  }
  private changed() {
    this.requestUpdate()
    this.dispatchEvent(new CustomEvent('armed-change', { bubbles: true, composed: true, detail: this.armed }))
  }
  disarm() {
    const capture = this.capture
    if (!capture) return
    this.capture = undefined
    this.finishing = false
    capture.stop()
    capture.audio?.cancel()
    if (capture.encoder.state !== 'closed') capture.encoder.close()
    this.changed()
  }
  private fail(cause?: unknown) {
    this.disarm()
    if (!this.isConnected) return
    log.error('Instant replay stopped', cause)
    this.message = 'Replay capture failed. Try a smaller canvas or use video export.'
    this.requestUpdate()
    if (!this.dialog.open) this.dialog.showModal()
  }
  private arm() {
    const canvas = this.canvas!
    const lab = this.lab!
    if (!lab.ready) {
      this.message = 'Wait for the first frame before enabling replay.'
      this.requestUpdate()
      return
    }
    const scale = Math.min(
      1,
      1920 / Math.max(canvas.width, canvas.height),
      1080 / Math.min(canvas.width, canvas.height),
    )
    const width = Math.max(2, 2 * Math.round((canvas.width * scale) / 2))
    const height = Math.max(2, 2 * Math.round((canvas.height * scale) / 2))
    const clock = new ReplayClock()
    const withSound = lab.audio.enabled
    const audio = startReplayAudio(lab.audio, clock)
    const buffer = new ReplayBuffer(audio?.bytes)
    // A detached stream video provides frames as the canvas presents them.
    // This keeps capture out of the WebGPU render loop, even at low frame rates.
    const source = document.createElement('video')
    source.playsInline = source.muted = true
    let callback = 0
    const feed = lab.recordPicture?.(canvas)
    const stop = () => {
      feed?.close()
      audio?.stop()
      source.cancelVideoFrameCallback(callback)
      source.pause()
      const stream = source.srcObject as MediaStream | null
      for (const track of stream?.getTracks() ?? []) track.stop()
      source.srcObject = null
    }
    try {
      const encoder = new VideoEncoder({
        output: (chunk) => {
          buffer.push(chunk)
          const filled = Math.ceil(buffer.seconds * 4) / 4
          if (filled !== this.filled) {
            this.filled = filled
            this.requestUpdate()
          }
        },
        error: (error) => {
          if (this.capture?.encoder === encoder) this.fail(error)
        },
      })
      this.capture = { stop, encoder, audio, withSound, buffer, width, height }
      this.filled = 0
      encoder.configure({
        codec: 'vp8',
        width,
        height,
        framerate: replayFps,
        bitrate: Math.max(1e6, Math.round(width * height * 3.5)),
        latencyMode: 'realtime',
      })
      let lastKey = -Infinity
      const frame: VideoFrameRequestCallback = (_, metadata) => {
        if (this.capture?.encoder !== encoder || !this.armed) return
        try {
          // Never queue a backlog of full-size frames behind a slow encoder.
          const timestamp = encoder.encodeQueueSize < 2
            ? clock.frame(metadata.mediaTime, metadata.captureTime ?? metadata.presentationTime)
            : undefined
          if (timestamp !== undefined) {
            // WebCodecs uses microseconds. Request a keyframe every half second of
            // retained time so ReplayBuffer can drop old pictures in small,
            // independently decodable groups.
            const keyFrame = timestamp - lastKey >= 500_000
            const image = new VideoFrame(source, { timestamp })
            try {
              encoder.encode(image, { keyFrame })
              if (keyFrame) lastKey = timestamp
            } finally {
              image.close()
            }
          }
          callback = source.requestVideoFrameCallback(frame)
        } catch (error) {
          this.fail(error)
        }
      }
      const interrupted = () => {
        if (this.capture?.encoder === encoder && this.armed) this.fail()
      }
      const stream = (feed?.canvas ?? canvas).captureStream(replayFps)
      source.srcObject = stream
      stream.getVideoTracks()[0]?.addEventListener('ended', interrupted)
      callback = source.requestVideoFrameCallback(frame)
      void source.play().catch(interrupted)
      this.dialog.close()
      lab.invalidate()
      this.changed()
    } catch (error) {
      if (!this.capture) stop()
      this.fail(error)
    }
  }
  private async retain(capture: Capture) {
    this.lab!.keys.clear()
    this.finishing = true
    capture.stop()
    this.dialog.showModal()
    this.changed()
    // HTMLDialogElement queues its close event. Both native flushes may
    // resolve before it fires, especially for short clips.
    const cancelled = () => {
      if (this.capture !== capture) return true
      if (this.dialog.open) return false
      this.disarm()
      return true
    }
    try {
      // The last video chunks can evict an older keyframe and change both ends of the
      // retained interval. Finalize video before cutting the corresponding samples out
      // of the audio ring.
      await capture.encoder.flush()
      if (cancelled()) return
      const sound = await capture.audio?.encode(capture.buffer)
      if (cancelled()) return
      const result = capture.buffer.clip(capture.width, capture.height, sound)
      if (!result) throw Error()
      const clip = new MediaFile(result.file, exportName('webm', 'replay'), result.seconds)
      this.disarm()
      this.clearClip()
      this.hasSound = !!sound
      this.previewMuted = true
      log.info('Replay kept', `${result.seconds.toFixed(1)} s`)
      if (capture.withSound && !sound) log.warn('The replay has no sound')
      this.message = capture.withSound && !sound ? 'Replay audio was unavailable. The video is ready to save.' : ''
      this.clip = clip
      this.requestUpdate()
      await this.updateComplete
      if (this.dialog.open && this.player) {
        this.player.defaultPlaybackRate = this.player.playbackRate = this.speed
        this.updateFlow()
        void this.player.play().catch(() => this.requestUpdate())
      }
    } catch (error) {
      if (!cancelled()) this.fail(error)
    }
  }
  private clearClip() {
    this.stopFlow?.()
    this.stopFlow = undefined
    this.player?.pause()
    this.clip?.dispose()
    this.clip = undefined
  }
  private closePreview() {
    if (this.dialog.open) return
    if (this.finishing) this.disarm()
    this.stopFlow?.()
    this.stopFlow = undefined
    this.player?.pause()
    this.previewMuted = true
    this.requestUpdate()
    this.renderRoot.querySelector<MediaExport>('media-export')?.reset()
  }
  override disconnectedCallback() {
    this.disarm()
    this.clearClip()
    super.disconnectedCallback()
  }
  private play(restart = false) {
    const video = this.player!
    if (restart || video.ended) video.currentTime = 0
    if (video.paused || restart) void video.play().catch(() => this.requestUpdate())
    else video.pause()
  }
  private review(clip: MediaFile) {
    const video = this.player
    const paused = video?.paused ?? true
    const position = video?.currentTime ?? 0
    return html`
      <div class="replay-image">
      <video
        playsinline
        .muted=${this.previewMuted}
        aria-label="Retained waterfall replay"
        src=${clip.url}
        @timeupdate=${() => this.requestUpdate()}
        @play=${() => this.requestUpdate()}
        @pause=${() => this.requestUpdate()}
        @error=${() => {
          this.message = 'This preview could not play. Save the WebM to watch it in another player.'
          this.requestUpdate()
        }}
      ></video>
      <canvas hidden class="replay-flow" aria-hidden="true"></canvas>
      </div>
      <div class="transport">
        ${action(paused ? 'play' : 'pause', paused ? 'Play replay' : 'Pause replay', () => this.play())}
        <button
          class="square"
          aria-label="Restart replay"
          title="Restart replay"
          @click=${() => this.play(true)}
        >
          ${icon('reset', 19)}
        </button>
        ${this.hasSound
          ? action(this.previewMuted ? 'mute' : 'sound', this.previewMuted ? 'Unmute replay' : 'Mute replay', () => {
              this.previewMuted = !this.previewMuted
              this.requestUpdate()
            })
          : nothing}
        <input
          type="range"
          aria-label="Replay position"
          min="0"
          max=${clip.seconds}
          step="0.01"
          .value=${String(position)}
          aria-valuetext=${`${position.toFixed(2)} seconds`}
          @input=${(event: Event) => {
            this.player!.pause()
            this.player!.currentTime = (event.target as HTMLInputElement).valueAsNumber
            this.requestUpdate()
          }}
        />
        <span>${position.toFixed(1)} / ${clip.seconds.toFixed(1)} s</span>
        <select
          aria-label="Replay speed"
          @change=${(event: Event) => {
            this.speed = Number((event.target as HTMLSelectElement).value)
            this.player!.playbackRate = this.speed
            this.requestUpdate()
          }}
        >
          ${[0.25, 0.5, 1].map((n) => html`<option .selected=${n === this.speed} value=${n}>${n}×</option>`)}
        </select>
      </div>
      <label class="interpolate"><input type="checkbox" .checked=${this.flow} ?disabled=${this.speed >= 1}
        @change=${(event:Event) => {
          this.flow = (event.currentTarget as HTMLInputElement).checked
          this.updateFlow()
        }}/> Optical flow · smooth slow motion in preview</label>
      <small
        >${this.hasSound ? 'WebM with simulator sound' : 'Silent WebM'} · Saves at normal speed.
        GIF and animated PNG are silent. Your last replay stays here until you replace it or reload.</small
      >
      <media-export .source=${clip} label="replay"></media-export>
    `
  }
  protected override render() {
    const review = this.finishing ? undefined : this.clip
    return html`
      <dialog class="glass" aria-label="Instant replay" ?data-review=${!!review} @close=${this.closePreview}>
        <header>
          <h2>${icon('replay')} Instant replay</h2>
          ${action('close', 'Close instant replay', () => this.dialog.close())}
        </header>
        ${
          this.finishing
            ? html`<p role="status">Preparing replay…</p>`
            : html`
                ${
                  review
                    ? this.review(review)
                    : this.supported
                      ? html`<p>
                            Enable replay before the splash. Press <strong>U</strong> or choose
                            <strong>Replay last ${replaySeconds} s</strong> to watch it in slow motion.
                          </p>
                          <small
                            >Only the scene and simulator mix are captured. Turn sound on before enabling
                            replay to include it in supported WebM exports. GIF and animated PNG are silent.
                            Up to ${replaySeconds} seconds stay
                            in memory at up to 1080p and ${replayFps} fps. Holds over a second are shortened.
                            Keep this tab visible.</small
                          >`
                      : html`<p>
                          This browser needs WebCodecs with VP8 and canvas capture for instant replay. Try
                          video export instead.
                        </p>`
                }
                ${this.message ? html`<p role="status">${this.message}</p>` : nothing}
                <footer>
                  ${this.supported ? html`<button class=${review ? '' : 'primary'} @click=${this.arm}>Enable replay</button>` : nothing}
                  <button @click=${() => this.dialog.close()}>Back to live</button>
                </footer>
              `
        }
      </dialog>
      ${
        this.armed
          ? html`
              <div class="bar glass">
                <button
                  aria-label="Replay last ${replaySeconds} s"
                  aria-keyshortcuts="U"
                  title=${this.filled ? 'Watch in slow motion' : 'Resume the scene to fill the replay'}
                  @click=${() => this.open(this.lab!, this.canvas!)}
                  ?disabled=${!this.filled}
                >
                  ${icon('replay', 16)} Replay last ${replaySeconds} s
                </button>
                <flow-progress
                  label="Replay buffer"
                  .max=${replaySeconds}
                  .value=${this.filled}
                ></flow-progress>
                ${action('close', 'Turn off replay', () => this.disarm())}
              </div>
            `
          : nothing
      }
    `
  }
}
customElements.define('instant-replay', InstantReplay)
