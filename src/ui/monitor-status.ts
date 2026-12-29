import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { stripStatus } from '@waterfallsim/studio/ui/open-strip'
import type { PanelOutput } from '@waterfallsim/studio/ui/panel-output'

export { stripStatus }

export function monitorStatus(s: Settings, running: boolean, bus: Bus, name: string, output: PanelOutput) {
  if (running && !output.destination) return output.notice
  return stripStatus(s, running, bus, name)
}
