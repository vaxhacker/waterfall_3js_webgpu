import type { ReactiveControllerHost } from 'lit'
import { concertA, followConcertA, setConcertA } from '@waterfallsim/studio/scene/concert-pitch'

const preference = 'cascade.concert-a.v1'
try {
  setConcertA(Number(localStorage.getItem(preference)))
} catch { /* In a private window the tuning can still change for this session. */ }

export function saveTuning(hz: number) {
  setConcertA(hz)
  try {
    localStorage.setItem(preference, String(concertA))
  } catch { /* Storage may be unavailable. */ }
}

export function watchTuning(panel: ReactiveControllerHost) {
  let stop: (() => void) | undefined
  panel.addController({
    hostConnected() { stop = followConcertA(() => panel.requestUpdate()) },
    hostDisconnected() { stop?.() },
  })
  return () => concertA
}
