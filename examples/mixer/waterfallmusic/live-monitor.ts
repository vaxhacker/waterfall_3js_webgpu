import { readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { onSoundBreak } from '@waterfallsim/studio/scene/audio-lifecycle'
import { onSpeakerFailure, speakerFailure, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { movingEQCandidates } from '@waterfallsim/studio/scene/insert-path'
import { prepareLimiter } from '@waterfallsim/studio/scene/limiter'
import { longestGap } from '@waterfallmusic/sdk/constellation/inserts'
import type { FourInput } from '@waterfallmusic/sdk/four-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'

export interface LiveMonitor {
  readonly ctx: AudioContext
  /** Reacquire after an Audio To change. The caller owns its notes and MIDI gain and pan. */
  input(channel: number): GainNode | undefined
  check(): void
  /** The last sample of the take is here. What fails on the desk from now on, while
   * the take is converted to the rate of the tape, cannot cancel it. */
  captured(): void
  /** For the time after the last note. Every call tells whether its reverb or echo
   * goes on. Ask every 300 ms or sooner, so that no sound falls between two calls. */
  tail(): () => boolean
  close(): void
}

// The end of a tail follows the export. It is below −100 dBFS, which no file keeps.
const silence = 1e-5
// Milliseconds, a minute. A freeze, an endless echo and tape hiss never fall silent.
const longestTail = 60_000
// Frames, the most that an analyser keeps. 0.34 s at 96 kHz, the highest rate on offer.
const history = 32768

function listen(
  project: MusicProject,
  ctx: AudioContext,
  mixer?: ParkedMixer,
  take?: AbortController,
): LiveMonitor {
  const { audio, scene } = project
  let closed = false
  return {
    ctx,
    check() {
      if (!closed) mixer?.check()
    },
    captured() {
      if (closed) return
      mixer?.check()
      if (take) mixer?.keep(take)
    },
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
    // The transport alone ends an output that it owns.
    tail: () => mixer?.tail(ctx) ?? (() => false),
    close() {
      if (closed) return
      closed = true
      mixer?.release(take)
    },
  }
}

// Only a stopped mixer belongs to the monitor. During playback a controller
// borrows the transport's inlets and can never shut down the output.
const parked = new WeakMap<MusicProject, ParkedMixer>()

type Inputs = ReadonlyMap<FourInput, number>
interface Opening {
  signal?: AbortSignal | undefined
  inputs?: Inputs
}

/** Whether Main has sounded within the history. One analyser for each ear, because a
 * mono mix cancels a sound that is turned over on one side. The tap and both analysers
 * end with the mixer, which closes its device. */
function listenToMain(project: MusicProject, ctx: AudioContext) {
  // The tap comes last. If the device refuses an analyser, no tap is left on a mixer
  // that a take still holds open.
  const ears = ctx.createChannelSplitter(2)
  const meters = [0, 1].map(ear => {
    const meter = ctx.createAnalyser()
    meter.fftSize = history
    ears.connect(meter, ear)
    return meter
  })
  const samples = new Float32Array(history)
  const tap = project.audio.masterTap()
  if (!tap) throw Error('No Main output to listen to')
  tap.node.connect(ears)
  return () =>
    meters.some(meter => {
      meter.getFloatTimeDomainData(samples)
      return samples.some(sample => Math.abs(sample) >= silence)
    })
}

class ParkedMixer {
  private users = 0
  private readonly takes = new Map<AbortController, Inputs | undefined>()
  private fault: Error | undefined
  private opened = false
  private releaseSpeaker?: () => void
  private releaseBreak?: () => void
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
    // Play opens a device of its own, so this one never gets a song.
    if (this.ctx) project.inserts.clock(this.ctx).parked = true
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
    const settings = () => project.playbackFrame(project.readTime())
    /** Says whether anything had to load. */
    const loads = async () => {
      const moved = await readyToMove(ctx, () => (this.current() ? movingEQCandidates(settings()) : []))
      // A limiter that is on lets nothing through until its processor is there.
      // Switched off meanwhile, nothing needs it any more.
      const limiter = this.current() && prepareLimiter(ctx, settings())
      if (!limiter) return moved
      if (!(await limiter) && this.current() && settings().audioLimiterBypass < 0.5)
        throw Error('Limiter is unavailable on Master')
      return true
    }
    await loads()
    // The selected device can change while a processor loads, and a band or the
    // limiter can be switched on while the device changes. Open once both are done.
    do await speakerReady(ctx)
    while (await loads())
    if (!this.current() || project.audio.state !== 'running') throw Error('Live mixer is unavailable')
    this.releaseSpeaker = onSpeakerFailure(ctx, () => this.check())
    this.releaseBreak = onSoundBreak(ctx, this.restart)
    this.refresh()
    if (this.fault) throw this.fault
    if (!this.current()) throw Error('Live mixer closed during startup')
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
    // A scene update can remove the insert that failed.
    this.check()
    if (this.fault) return
    // The same scheduled mix frame as Play, at a fixed song position.
    // No score, gates, sequencer or timer. The studio's own generators
    // stay disconnected by InstrumentInputs.patch until Play.
    const time = this.project.readTime()
    this.project.audio.updateScene(false, this.project.playbackFrame(time), time)
    this.check()
  }
  // A value that is not a number has cost the mixer its decks. No frame comes here
  // to open new ones until somebody edits the song. A take holds that value and the
  // silence after it, which is a fault in the sound, so it is given up.
  private readonly restart = () => {
    this.abortTakes('Invalid sample in the mixer')
    this.refresh()
  }
  // Check on scene changes, recording pages and final delivery. Keep the
  // fault across close, when the audio device stops reporting its inserts.
  check() {
    if (!this.current() || this.fault || !this.ctx) return
    const { audio } = this.project
    const missing = audio.missing
    if (missing) this.fault = Error(missing.device + ' is unavailable on ' + missing.id)
    else if (audio.lost) this.fault = Error(speakerFailure(this.ctx) ?? 'Live output disconnected')
    if (!this.fault) return
    // Closing the device alone lets the recorder accept its earlier pages.
    this.abortTakes(this.fault.message)
    this.close()
  }
  keep(take: AbortController) {
    this.takes.delete(take)
  }
  abortTakes(reason: string, channels?: readonly number[]) {
    // A voice can feed multiple strips through MIDI routing, groups or sends.
    // Only inspect the graph on failure. Main and unknown paths stay protected.
    for (const [take, inputs] of this.takes) {
      if (inputs && !inputs.has('Master') && channels?.length) {
        const affected = channels.some(channel => {
          const bus = this.project.destination(channel)
          if (!bus) return true
          for (const target of inputs.keys()) {
            if (target !== 'Master' && (target === bus || this.project.reaches(bus, target))) return true
          }
          return false
        })
        if (!affected) continue
      }
      take.abort(reason)
    }
  }
  get active() {
    return this.opened && this.current() && this.project.audio.state === 'running'
  }
  /** The system has stopped the output of an open mixer, as a phone does for a call. Notes
   * on a clock that stands still would all sound at once when it goes on. A take stays. */
  get stopped() {
    return this.opened && !this.takes.size && this.ctx?.state !== 'running'
  }
  private sounding?: () => boolean
  tail(ctx: AudioContext) {
    // Echoes keep the time of the audio clock. A faulty device can stop that clock, so
    // the page counts the minute.
    const began = performance.now()
    // Seconds. As in the export, silence has to outlast the longest echo by a second. That
    // is 7 s for a dry desk. A BLKH0LE that waits 16 s makes it 23 s.
    const gap = longestGap(this.project.settings, this.project.inserts.order) + 1
    let heard = ctx.currentTime
    return () => {
      if (!this.active) return false
      this.sounding ??= listenToMain(this.project, ctx)
      const now = ctx.currentTime
      if (this.sounding()) heard = now
      return now - heard < gap && performance.now() - began < longestTail
    }
  }
  async hold(take?: AbortController, { signal = take?.signal, inputs }: Opening = {}) {
    // Pending controller gestures and takes share the same device. Cancelling
    // one waiter must not close it underneath another.
    this.users++
    if (take) this.takes.set(take, inputs)
    let cancelled = false
    let cancel: (() => void) | undefined
    try {
      if (signal) {
        const aborted = new Promise<never>((_, reject) => {
          cancel = () => {
            // Give the last waiter back immediately. An explicit retry in
            // this same gesture must not join the abandoned device.
            cancelled = true
            this.release(take)
            reject(signal.reason)
          }
          if (signal.aborted) cancel()
          else signal.addEventListener('abort', cancel, { once: true })
        })
        await Promise.race([this.ready, aborted])
        signal.throwIfAborted()
      } else await this.ready
      this.check()
      if (this.fault) throw this.fault
      if (!this.ctx || !this.active) throw Error('Live mixer closed during startup')
      return listen(this.project, this.ctx, this, take)
    } catch (error) {
      if (!cancelled) this.release(take)
      throw error
    } finally {
      if (cancel) signal?.removeEventListener('abort', cancel)
    }
  }
  release(take?: AbortController) {
    if (take) this.takes.delete(take)
    if (--this.users === 0) this.close()
  }
  close() {
    if (parked.get(this.project) !== this) return
    parked.delete(this.project)
    this.releaseSpeaker?.()
    this.releaseBreak?.()
    this.project.removeEventListener('change', this.refresh)
    this.project.removeEventListener('tracks', this.checkScene)
    if (this.ctx && this.project.audio.context === this.ctx) this.project.audio.close()
    if (this.opened) this.project.dispatchEvent(new Event('live-monitor'))
  }
}

/** Open the project mixer on the first controller gesture, sharing even a cold start. */
export async function openLiveMonitor(
  project: MusicProject,
  take?: AbortController,
  options?: Opening,
): Promise<LiveMonitor> {
  const signal = options?.signal ?? take?.signal
  signal?.throwIfAborted()
  const { audio } = project
  let mixer = parked.get(project)
  if (mixer?.stopped) {
    // Another player can still hold it. That one ends with the device.
    mixer.close()
    mixer = undefined
  }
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
  return mixer.hold(take, options)
}

/** A pad failure invalidates the live take, but other players can still
 * use the desk. Ignore reports from a retired output or the transport. */
export function failLiveTakes(
  project: MusicProject,
  ctx: AudioContext,
  reason: string,
  channels?: readonly number[],
) {
  if (project.audio.context === ctx) parked.get(project)?.abortTakes(reason, channels)
}

/** The transport clock stays parked even though the strip meters are live. */
export function monitoringLive(project: MusicProject) {
  return !!parked.get(project)?.active
}

/** Play takes ownership before it resumes audio, including during a pending open. */
export function closeLiveMonitor(project: MusicProject) {
  const mixer = parked.get(project)
  mixer?.check()
  mixer?.close()
}
