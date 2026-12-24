import { saturation, waterFilm } from '../sim/decompression'
import { worksRunning } from '../sim/headworks-design'
import { hasLakeCliff } from '../sim/lake-cliff'
import { excavated } from '../sim/liminal'
import type { Settings } from '../sim/settings'
import { stationRoof } from '../sim/station'
import { settingLabel } from './catalog'
import { checkerBank } from './checker'
import type { Field } from './fields'
import { growthBank } from './growth'
import { instrumentFor } from './instrument-catalog'
import { inSimulation } from './paths'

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
  if (either(key, 'floorDrain', 'floorRelief') && !s.hardFloor) return on('hardFloor')
  if (key === 'depth' && s.hardFloor) return off('hardFloor')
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
  if (hasLakeCliff(s) && climbing.includes(key)) return ['region', 'Nothing climbs on a lake cliff. Choose another landscape']
  if (either(key, 'roofWorkers', 'roofInterval') && !stationRoof(s)) {
    if (s.region !== 'Power station') return ['region', 'Choose the Power station landscape']
    const cut = (['citySluice', 'cityBasin'] as const).find((field) => s[field] > 0) ??
      (s.resortEnabled ? 'resortEnabled' : excavated(s) ? 'hallCut' : 'machineCut')
    return [cut, `${settingLabel(cut)} removes the station roof here. Turn it off`]
  }
  return
}

/** The control to show for a setting in Simulation. While another setting
 * takes it out of play, that one is the way in, and the hint says why. */
export function simulationEntry(key: Field, s: Settings): { focus: Field; hint?: string } {
  const found = gate(key, s)
  if (found) return { focus: found[0], hint: `${found[1]} to set ${settingLabel(key)}.` }
  return { focus: key }
}

/** The app that has taken a Simulation setting over, and holds the choice
 * that gives it back. */
export function takenOver(key: Field, s: Settings) {
  if (!inSimulation(key)) return
  const { focus } = simulationEntry(key, s)
  return inSimulation(focus) ? undefined : instrumentFor(focus, s)
}

/** Whether a switch that only Simulation has, such as Hard floor, keeps a
 * setting idle. The way in is then there, not in the app that owns it. */
export function heldInSimulation(key: Field, s: Settings) {
  if (!inSimulation(key)) return false
  const { focus } = simulationEntry(key, s)
  return focus !== key && inSimulation(focus) && !instrumentFor(focus, s)
}
