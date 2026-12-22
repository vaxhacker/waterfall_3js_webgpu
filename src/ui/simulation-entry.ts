import { worksRunning } from '../sim/headworks-design'
import { excavated } from '../sim/liminal'
import type { Settings } from '../sim/settings'
import { stationRoof } from '../sim/station'
import { settingLabel } from './catalog'
import type { Field } from './fields'

/** What cuts the roof off the power station, or the landscape without one. */
function roofGate(s: Settings): { focus: Field; hint: string } {
  if (s.region !== 'Power station') return { focus: 'region', hint: 'Choose the Power station landscape' }
  const cut = (['citySluice', 'cityBasin'] as const).find((key) => s[key] > 0) ??
    (s.resortEnabled ? 'resortEnabled' : excavated(s) ? 'hallCut' : 'machineCut')
  return { focus: cut, hint: `${settingLabel(cut)} removes the station roof here. Turn it off` }
}

/** The control to show for a setting in Simulation. While another setting
 * takes it out of play, that one is the way in, and the hint says why. */
export function simulationEntry(key: Field, s: Settings): { focus: Field; hint?: string } {
  if (key !== 'floodEnabled' && key.startsWith('flood') && !worksRunning(s) && !s.floodEnabled && !s.hardFloor)
    return { focus: 'floodEnabled', hint: `Turn on ${settingLabel('floodEnabled')} to set ${settingLabel(key)}.` }
  if ((key === 'roofWorkers' || key === 'roofInterval') && !stationRoof(s)) {
    const { focus, hint } = roofGate(s)
    return { focus, hint: `${hint} to set ${settingLabel(key)}.` }
  }
  return { focus: key }
}
