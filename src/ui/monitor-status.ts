import type { Bus } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import { channelStatus } from './channel-status'

/** Short master label for the spoken recording panels. */
export function monitorStatus(s: Settings, running: boolean, bus: Bus, name: string) {
  if (running && !s.audioLevel) return 'Master at zero'
  return channelStatus(s, running, bus, '', name)
}
