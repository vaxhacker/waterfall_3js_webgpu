import { songNodes } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { px19Target } from '@waterfallmusic/sdk/px19'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { settingEditor } from '@waterfallsim/studio/ui/catalog'

export interface Px19Target {
  key: Parameter
  label: string
  min: number
  max: number
  step: number
  unit: string
  value: number
}

/** Follow Explorer's installed owners, including fixed processors. A copied
 * effect or a chain patch without a Studio address cannot claim that address. */
export function px19Targets(project: MusicProject): Px19Target[] {
  const settings = project.settings
  const targets = new Map<Parameter, Px19Target>()
  const add = (key: unknown, label: string) => {
    if (!px19Target(key) || targets.has(key) || settingEditor(key).kind !== 'slider') return
    const [, min, max, step, unit] = controls[key]
    targets.set(key, { key, label, min, max, step, unit, value: settings[key] })
  }
  for (const strip of songNodes(project)) {
    if (strip.place === undefined) continue
    for (const owner of strip.children ?? []) {
      const device = owner.device?.entry.key
      if (device && device !== 'wf33' && !device.startsWith('studio:') && !device.startsWith('strip:'))
        continue
      const path = owner.id === strip.id + '/controls' ? strip.label : strip.label + ' › ' + owner.label
      for (const dial of owner.controls) add(dial.studioKey, path + ' › ' + dial.label)
    }
  }
  return [...targets.values()]
}
