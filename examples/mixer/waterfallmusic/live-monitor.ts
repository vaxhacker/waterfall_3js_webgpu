import { readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { movingEQCandidates } from '@waterfallsim/studio/scene/insert-path'
import type { MusicProject } from '@waterfallmusic/sdk/project'

export interface LiveMonitor {
  readonly ctx: AudioContext
  /** Reacquire after an Audio To change. The caller owns its notes and MIDI gain and pan. */
  input(channel: number): GainNode | undefined
  close(): void
}

function listen(project: MusicProject, ctx: AudioContext, release?: () => void): LiveMonitor {
  const { audio, scene } = project
  let closed = false
  return {
    ctx,
    input(channel) {
      if (
        closed ||
        audio.context !== ctx ||
        scene !== project.scene ||
        !project.tracks.midi.includes(channel)
      )
        return undefined
      const bus = project.destination(channel)
      return bus ? audio.input(bus) : undefined
    },
    close() {
      if (closed) return
      closed = true
      release?.()
    },
  }
}

// Only a stopped mixer belongs to the monitor. During playback a controller
// borrows the transport's inlets and can never shut down the output.
const parked = new WeakMap<MusicProject, ParkedMixer>()

class ParkedMixer {
  private users = 0
  private opened = false
  private readonly scene: object
  private readonly ctx: AudioContext | undefined
  readonly ready: Promise<void>
  constructor(private readonly project: MusicProject) {
    this.scene = project.scene
    parked.set(project, this)
    // Resume in the gesture. FallsAudio creates the device synchronously,
    // even if the speaker or a processor will take time to become ready.
    const opening = project.audio.resume()
    this.ctx = project.audio.context
    this.ready = opening
      .then(() => this.prepare())
      .catch(error => {
        this.close()
        throw error
      })
  }
  private current() {
    return (
      parked.get(this.project) === this &&
      this.project.scene === this.scene &&
      this.project.audio.context === this.ctx
    )
  }
  private async prepare() {
    const { project, ctx } = this
    if (!ctx || !this.current()) throw Error('Live mixer closed during startup')
    await speakerReady(ctx)
    await readyToMove(ctx, () =>
      this.current() ? movingEQCandidates(project.playbackFrame(project.readTime())) : [],
    )
    if (!this.current() || project.audio.state !== 'running') throw Error('Live mixer is unavailable')
    this.refresh()
    this.opened = true
    project.addEventListener('change', this.refresh)
    project.addEventListener('tracks', this.checkScene)
    project.dispatchEvent(new Event('live-monitor'))
  }
  private readonly checkScene = () => {
    if (!this.current()) this.close()
  }
  private readonly refresh = () => {
    if (!this.current()) return this.close()
    // The same scheduled mix frame as Play, at a fixed song position.
    // No score, gates, sequencer or timer. The studio's own generators
    // stay disconnected by InstrumentInputs.patch until Play.
    const time = this.project.readTime()
    this.project.audio.updateScene(false, this.project.playbackFrame(time), time)
  }
  get active() {
    return this.opened && this.current() && this.project.audio.state === 'running'
  }
  hold() {
    if (!this.ctx || !this.active) return undefined
    this.users++
    return listen(this.project, this.ctx, () => {
      if (--this.users === 0) this.close()
    })
  }
  close() {
    if (parked.get(this.project) !== this) return
    parked.delete(this.project)
    this.project.removeEventListener('change', this.refresh)
    this.project.removeEventListener('tracks', this.checkScene)
    if (this.ctx && this.project.audio.context === this.ctx) this.project.audio.close()
    if (this.opened) this.project.dispatchEvent(new Event('live-monitor'))
  }
}

/** Open the project mixer on the first controller gesture, sharing even a cold start. */
export async function openLiveMonitor(project: MusicProject): Promise<LiveMonitor> {
  const { audio } = project
  let mixer = parked.get(project)
  if (!mixer) {
    if (audio.state === 'running' && audio.context) {
      // The device can be open while Play is still preparing the first deck.
      const strip = project.tracks.audio[0]
      if (strip && !audio.input(strip)) throw Error('Wait for the mixer inputs to be ready')
      return listen(project, audio.context)
    }
    if (audio.state !== 'off') throw Error('Wait for the mixer output to be ready')
    mixer = new ParkedMixer(project)
  }
  await mixer.ready
  const monitor = mixer.hold()
  if (!monitor) throw Error('Live mixer closed during startup')
  return monitor
}

/** The transport clock stays parked even though the strip meters are live. */
export function monitoringLive(project: MusicProject) {
  return !!parked.get(project)?.active
}

/** Play takes ownership before it resumes audio, including during a pending open. */
export function closeLiveMonitor(project: MusicProject) {
  parked.get(project)?.close()
}
