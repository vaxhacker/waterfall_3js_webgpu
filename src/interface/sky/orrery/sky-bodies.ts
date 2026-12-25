import { bodyIds, type Body } from '../../../simulation/sky/orrery/sky-edit'
import type { Settings } from '../../../simulation/settings/settings'
import { orreryDefaults } from '../../../simulation/sky/orrery/orrery'
import { planetarium } from '../../../simulation/sky/orrery/planetarium'
import { suns } from '../../../simulation/sky/sun/suns'
import { veil } from '../../../simulation/sky/veil'
import { solarPlacement } from '../../../simulation/sky/skybox/skybox-programs'
import type { Field } from '../../settings/fields'

export const greatMoonKeys = Object.keys(veil.defaults).filter(key=>key.startsWith('lunar')) as (keyof typeof veil.defaults)[]
export const skyBodies = {
  sun: [...solarPlacement, 'orreryYear', 'orrerySun'],
  B: Object.keys(suns.defaults).filter(key=>key.startsWith('sunB')),
  C: Object.keys(suns.defaults).filter(key=>key.startsWith('sunC')),
  planet: ['planetType','planet','longitude','latitude','rotation','earthLongitude','earthTilt','earthClouds',
    'planetPhase','rings','ringTilt','orbitSpeed','planetLight','orrerySolar', ...Object.keys(planetarium.defaults)
      .filter(key=>!['aerialHaze','hazeHue','hazeAltitude','hazeClouds','moonClearance'].includes(key))],
  moon: ['moonType','moon','moonX','moonY','moonPhase','moonSpeed','craters','moonClearance','orreryShadow','orreryTide'],
  lunar: [...greatMoonKeys, 'orreryLunarTrack'],
}
export { bearings, bodyIds, type Body } from '../../../simulation/sky/orrery/sky-edit'
export const orreryKeys = [...new Set([...Object.keys(orreryDefaults), ...Object.values(skyBodies).flat()])] as Field[]

export function bodyFor(key:string):Body | undefined {
  if (key.startsWith('orreryMoon')) return 'moon'
  if (key.startsWith('orreryPlanet')) return 'planet'
  return bodyIds.find(body=>(skyBodies[body] as string[]).includes(key))
}
export function bodyStates(s:Settings) {
  return {
    sun: {name:'Sun', visible:s.sunlight>0},
    B: {name:'Second sun', visible:s.sunBPower>0},
    C: {name:'Third sun', visible:s.sunCPower>0},
    planet: {name:'Planet · '+s.planetType, visible: (s.orreryEnabled?s.orreryPlanetRadius:s.planet)>0},
    moon: {name:'Moon · '+s.moonType, visible:(s.orreryEnabled?s.orreryMoonRadius:s.moon)>0},
    lunar: {name:'Great moon', visible:s.lunarRadius>0}
  }
}
export function leadBody(s:Settings): Body {
  const states=bodyStates(s)
  return (['planet','moon','lunar','B','C'] as const).find(body=>states[body].visible) ?? 'sun'
}
