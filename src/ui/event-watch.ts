import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { asText, eventLog, logger, type EventLog, type Level } from '@waterfallsim/studio/scene/event-log'
import type { StreamState } from '@waterfallsim/studio/ui/broadcast'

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
  /** What the stream says about it. */
  readonly streamNote: string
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
  private readonly graphics
  private readonly scene
  private readonly tour
  private readonly performance
  private readonly steps: { readonly label: string; readonly at: number }[] = []

  constructor(host: ReactiveControllerHost, private readonly read: () => WatchedState, private readonly log: EventLog = eventLog) {
    this.graphics = logger('Graphics', log)
    this.scene = logger('Scene', log)
    this.tour = logger('Tour', log)
    this.performance = logger('Performance', log)
    host.addController(this)
  }
  /** A step of the start, told together once the picture is there. */
  starting(label: string, at = performance.now()) {
    if (this.steps.at(-1)?.label !== label) this.steps.push({ label, at })
  }
  /** Graphics stopped, before or after the first picture. */
  failed(reason: string, cause?: unknown) {
    const { ready, adapter } = this.read()
    this.graphics.error(reason, [adapter, ready ? '' : this.timing(), cause instanceof Error ? asText(cause) : ''].filter(Boolean).join('\n'))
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
      this.graphics.info(`First picture after ${(end / 1000).toFixed(1)} s`, `${now.adapter}\n${this.timing(end)}`)
    }
    if (now.tour !== was?.tour) {
      if (was?.tour) this.tour.info(`Left ${was.tour}`)
      if (now.tour) this.tour.info(`Started ${now.tour}`)
    }
    if (now.mix !== !!was?.mix) this.scene.info(now.mix ? 'Started an A/B mix' : 'Ended the A/B mix')
    if (now.scene && now.scene !== was?.scene) this.scene.info(`Opened ${now.scene}`)
    if (!was) return
    const sound = now.sound === was.sound ? undefined : sounds[now.sound]
    if (sound) this.log.add({ level: sound[0], source: 'Sound', message: sound[1] })
    if (now.fit !== undefined && was.fit !== undefined && now.fit !== was.fit)
      this.performance.info(now.fit < was.fit ? 'Auto fit lowered the quality' : 'Auto fit raised the quality', `Step ${was.fit + 1} to ${now.fit + 1}`)
    if (now.stream !== was.stream) {
      const [level, message] = streams[now.stream]
      this.log.add({ level, source: 'ON AIR', message, detail: now.streamNote })
    }
  }
}
