import { MeterSession } from '@waterfallsim/studio/audio/meter-session'
import type { MeterId } from '@waterfallsim/studio/scene/mixer'
import { observeMeter, previewWeight } from '@waterfallsim/studio/scene/meter-tap'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { MeterSettings } from '@waterfallsim/studio/ui/meter-settings'

export type MonitorAudio = Pick<FallsAudio, 'scopeTap' | 'state'>
const sessions = new WeakMap<MonitorAudio, MeterMonitor>()

// Explicitly opting into background measurement lets the same session
// survive closing the editor. No popups, views or listening routes survive.
export function resumeMonitor(audio: MonitorAudio | undefined, source: MeterId, config: MeterSettings) {
  const prior = audio && sessions.get(audio)
  if (prior) {
    sessions.delete(audio)
    window.clearInterval(prior.background)
    return prior
  }
  return new MeterMonitor(audio,source,config)
}

export class MeterMonitor {
  session = new MeterSession()
  process = true
  marking = false
  background = 0
  tap: AudioNode | undefined
  state = 'Audio off'
  private previous: AudioNode | undefined
  private detach: (() => void) | undefined
  private restore: (() => void) | undefined
  private playing = false
  private failed = false
  constructor(readonly audio: MonitorAudio | undefined, public source: MeterId, public config: MeterSettings) {}

  get listening() { return !!this.restore }
  stopPreview() {
    this.restore?.()
    this.restore = undefined
  }
  listen() {
    if (this.restore) this.stopPreview()
    else if (this.source === 'Master' && this.tap && this.audio?.scopeTap('Master') === this.tap) {
      this.restore = previewWeight(this.tap,this.config.weight)
    }
  }
  reset() {
    this.disconnect()
    this.session = new MeterSession()
    this.previous = undefined
    this.failed = false
    this.marking = false
  }
  private disconnect() {
    this.stopPreview()
    this.detach?.()
    this.detach = undefined
    this.tap = undefined
  }
  close() {
    this.stopPreview()
    this.marking = false
    if (!this.config.keep || !this.audio || this.audio.state === 'off') {
      this.disconnect()
      return
    }
    const audio = this.audio
    sessions.set(audio,this)
    this.background = window.setInterval(() => {
      if (audio.state === 'off' || audio.state === 'closed') {
        this.disconnect()
        sessions.delete(audio)
        window.clearInterval(this.background)
      } else this.sync(audio.state === 'running',true)
    },200)
  }
  sync(playing: boolean, audible: boolean) {
    const live = audible && this.audio?.state === 'running'
    const active = live && (playing || !this.config.autoStop)
    if (playing && !this.playing && this.config.resetOnPlay) this.reset()
    this.playing = playing
    const tap = active ? this.audio?.scopeTap(this.source) : undefined
    if (!tap) {
      this.disconnect()
      this.state = !audible || !this.audio || this.audio.state === 'off' ? 'Audio off' :
        !live || !playing ? 'Paused' : 'No signal'
      return
    }
    if (this.previous && tap !== this.previous) this.reset()
    if (this.failed || tap === this.tap) return
    this.previous = this.tap = tap
    this.state = 'Connecting'
    this.detach = observeMeter(tap,this.config,block => {
      if (tap !== this.tap) return
      this.state = block.rawPeak < 1e-7 ? 'Silent' : 'Live'
      this.session.push(block,this.config,this.process,this.marking)
    },() => {
      this.disconnect()
      this.failed = true
      this.state = 'Meter unavailable'
    })
  }
}
