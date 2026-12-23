import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { eventLog, type Level } from '../sim/event-log'
import type { StreamState } from './broadcast'

/** What the log follows in the app. */
export interface WatchedState {
  /** The first picture has been drawn. */
  readonly ready: boolean
  readonly adapter: string
  readonly scene: string | undefined
  readonly tour: string | undefined
  readonly mix: boolean
  readonly sound: string
  /** The step of Auto fit, or undefined with fixed limits. */
  readonly fit: number | undefined
  readonly stream: StreamState
}

const sounds: Record<string, [Level, string]> = {
  running: ['Information', 'Sound on'],
  off: ['Information', 'Sound off'],
  suspended: ['Information', 'Sound is waiting'],
  interrupted: ['Warning', 'The system interrupted the sound'],
}
const streams: Record<StreamState, [Level, string]> = {
  connecting: ['Information', 'Connecting'],
  live: ['Information', 'Live'],
  retrying: ['Warning', 'The connection broke. Reconnecting'],
  idle: ['Information', 'Stream ended'],
}

/** Compares the app after each update and logs what is different, so the
 * places that change it need no code for the log. */
export class EventWatch implements ReactiveController {
  private seen: WatchedState | undefined
  private readonly steps: { readonly label: string; readonly at: number }[] = []

  constructor(host: ReactiveControllerHost, private readonly read: () => WatchedState, private readonly log = eventLog) {
    host.addController(this)
  }
  /** A step of the start, told together once the picture is there. */
  starting(label: string, at = performance.now()) {
    if (this.steps.at(-1)?.label !== label) this.steps.push({ label, at })
  }
  /** Graphics stopped, before or after the first picture. */
  failed(reason: string) {
    const { ready, adapter } = this.read()
    this.log.add('Error', 'Graphics', reason, [adapter, ready ? '' : this.timing()].filter(Boolean).join('\n'))
  }
  private timing(end = performance.now()) {
    return this.steps.map(({ label, at }, i) => `${label}: ${((this.steps[i + 1]?.at ?? end) - at).toFixed(0)} ms`).join('\n')
  }
  hostUpdated() {
    const now = this.read(), was = this.seen
    if (!now.ready) return
    this.seen = now
    if (!was) {
      const end = performance.now()
      this.log.add('Information', 'Graphics', `First picture after ${(end / 1000).toFixed(1)} s`, `${now.adapter}\n${this.timing(end)}`)
    }
    if (now.tour !== was?.tour) {
      if (was?.tour) this.log.add('Information', 'Tour', `Left ${was.tour}`)
      if (now.tour) this.log.add('Information', 'Tour', `Started ${now.tour}`)
    }
    if (now.mix !== !!was?.mix) this.log.add('Information', 'Scene', now.mix ? 'Started an A/B mix' : 'Ended the A/B mix')
    if (now.scene && now.scene !== was?.scene) this.log.add('Information', 'Scene', `Opened ${now.scene}`)
    if (!was) return
    const sound = now.sound === was.sound ? undefined : sounds[now.sound]
    if (sound) this.log.add(sound[0], 'Sound', sound[1])
    if (now.fit !== undefined && was.fit !== undefined && now.fit !== was.fit)
      this.log.add('Information', 'Performance', now.fit < was.fit ? 'Auto fit lowered the quality' : 'Auto fit raised the quality', `Step ${was.fit + 1} to ${now.fit + 1}`)
    if (now.stream !== was.stream) this.log.add(streams[now.stream][0], 'ON AIR', streams[now.stream][1])
  }
}
