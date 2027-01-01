import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { saturation, waterFilm } from '@waterfallsim/studio/scene/decompression'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { cliffSurface, coast, lakeCliff, lakeLand } from '@waterfallsim/studio/scene/lake-cliff'
import { excavated } from '@waterfallsim/studio/scene/liminal'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { stationRoof } from '@waterfallsim/studio/scene/station'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { checkerBank } from '@waterfallsim/studio/ui/checker'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { growthBank } from '@waterfallsim/studio/ui/growth'
import { instrumentFor } from '@waterfallsim/studio/ui/instrument-catalog'
import { inExplorer } from '@waterfallsim/studio/ui/paths'

const either = (field: Field, ...fields: Field[]) => fields.includes(field)
const waterline = ['floodEnabled', 'floodBase', 'floodPulse', 'floodPeriod', 'floodHold'] satisfies Field[]
const climbing: readonly Field[] = (growthBank.groups ?? []).filter(({ title }) => title.includes('vines')).flatMap(({ fields }) => fields)
const ball: readonly Field[] = [...checkerBank.fields.filter((key) => key !== 'checkerBall' && key !== 'checkerFloor'), ...checkerBank.groups[0]!.fields]
const board: readonly Field[] = checkerBank.groups[1]!.fields

/** The choice that takes a setting out of play, and what to do with it. */
function gate(key: Field, s: Settings): readonly [Field, string] | undefined {
  const on = (field: Field) => [field, `Turn on ${settingLabel(field)}`] as const
  const off = (field: Field) => [field, `Turn off ${settingLabel(field)}`] as const
  if (key === 'sugar' && s.liquid !== 'Kool-Aid') return ['liquid', 'Choose Kool-Aid']
  if (key === 'warp' && (s.space === 'Gorge' || s.space === 'Orbit')) return ['space', 'Choose another space']
  if (key === 'highlights' && !s.hdr) return on('hdr')
  if (either(key, 'floorDrain', 'floorRelief', 'floorErosion') && !s.hardFloor) return on('hardFloor')
  if (key === 'depth' && s.hardFloor) return off('hardFloor')
  if (key in lakeCliff.defaults || key in cliffSurface.defaults || key in coast.defaults) {
    if (s.region !== 'Lake cliff') return ['region', 'Choose the Lake cliff landscape']
    const base = sceneBase(s)
    if (base === 'gallery') return ['hallCut', 'Leave the landscape in place']
    if (base === 'pool') return off('resortEnabled')
    if (!lakeLand(s)) {
      const cut = s.cityBasin > 0 ? 'cityBasin' : s.citySluice > 0 ? 'citySluice' : 'machineCut'
      return [cut, `Set ${settingLabel(cut)} to zero`]
    }
    if (key === 'oceanSwell' && s.hardFloor) return off('hardFloor')
    if (key === 'oceanSwell' && !s.ripple) return ['ripple', 'Raise Ripple strength']
  }
  if (key.startsWith('flood')) {
    if (s.hardFloor) return off('hardFloor')
    if (worksRunning(s) && either(key, ...waterline)) return ['worksEnabled', 'HEADWORKS sets the waterline. Turn off HEADWORKS']
    if (!worksRunning(s) && !s.floodEnabled && key !== 'floodEnabled') return on('floodEnabled')
  }
  if (ball.includes(key) && !s.checkerBall) return on('checkerBall')
  if (board.includes(key) && !s.checkerFloor) return on('checkerFloor')
  if (either(key, 'jetTemp', 'skinDepth', 'escapeRate')) {
    if (!waterFilm(s)) return s.freeze >= 100 ? ['freeze', `Lower ${settingLabel('freeze')}`] : ['liquid', 'Choose Water']
    if (s.gasPressure >= saturation(50)) return ['gasPressure', `Lower ${settingLabel('gasPressure')} below 12,350 Pa`]
  }
  if (lakeLand(s) && climbing.includes(key)) return ['region', 'Nothing climbs on a lake cliff. Choose another landscape']
  if (gorgeLand(s) && climbing.includes(key)) return ['region', 'Nothing climbs in the Basalt gorge. Choose another landscape']
  if (either(key, 'roofWorkers', 'roofInterval') && !stationRoof(s)) {
    if (s.region !== 'Power station') return ['region', 'Choose the Power station landscape']
    const cut = (['citySluice', 'cityBasin'] as const).find((field) => s[field] > 0) ??
      (s.resortEnabled ? 'resortEnabled' : excavated(s) ? 'hallCut' : 'machineCut')
    return [cut, `${settingLabel(cut)} removes the station roof here. Turn it off`]
  }
  return
}

/** The control to show for a setting in Explorer. While another setting
 * takes it out of play, that one is the way in, and the hint says why. */
export function settingEntry(key: Field, s: Settings): { focus: Field; hint?: string } {
  const found = gate(key, s)
  if (found) return { focus: found[0], hint: `${found[1]} to set ${settingLabel(key)}.` }
  return { focus: key }
}

/** The app that has taken over a setting of the scene, and holds the choice
 * that gives it back. */
export function takenOver(key: Field, s: Settings) {
  if (!inExplorer(key)) return
  const { focus } = settingEntry(key, s)
  // World mirrors the room and pool switches. Their editors still own them.
  if (either(focus, 'resortEnabled', 'hallCut')) return instrumentFor(focus, s)
  return inExplorer(focus) ? undefined : instrumentFor(focus, s)
}

/** Whether a switch that only Explorer has, such as Hard floor, keeps a
 * setting idle. The way in is then there, not in the app that owns it. */
export function heldInExplorer(key: Field, s: Settings) {
  if (!inExplorer(key)) return false
  const { focus } = settingEntry(key, s)
  return focus !== key && inExplorer(focus) && !instrumentFor(focus, s)
}
