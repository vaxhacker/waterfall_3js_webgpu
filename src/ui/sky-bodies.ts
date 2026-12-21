import type { Settings } from '../sim/settings'
import { orreryDefaults } from '../sim/orrery'
import { planetarium } from '../sim/planetarium'
import { suns } from '../sim/suns'
import { veil } from '../sim/veil'
import type { Field } from './fields'

export const greatMoonKeys = Object.keys(veil.defaults).filter(key=>key.startsWith('lunar')) as (keyof typeof veil.defaults)[]
export const skyBodies = {
  sun: ['sunlight','sun','elevation','sunRadius','sunHalo','orreryYear','orrerySun'],
  B: Object.keys(suns.defaults).filter(key=>key.startsWith('sunB')),
  C: Object.keys(suns.defaults).filter(key=>key.startsWith('sunC')),
  planet: ['planetType','planet','longitude','latitude','rotation','earthLongitude','earthTilt','earthClouds',
    'planetPhase','rings','ringTilt','orbitSpeed','planetLight','orrerySolar', ...Object.keys(planetarium.defaults)
      .filter(key=>!['aerialHaze','hazeHue','hazeAltitude','hazeClouds','moonClearance'].includes(key))],
  moon: ['moonType','moon','moonX','moonY','moonPhase','moonSpeed','craters','moonLight','moonClearance','orreryShadow','orreryTide'],
  lunar: [...greatMoonKeys, 'orreryLunarTrack'],
}
export const bodyIds = ['sun', 'B', 'C', 'planet', 'moon', 'lunar'] as const
export type Body = (typeof bodyIds)[number]
export const bearings = {sun:'sun',B:'sunBAzimuth',C:'sunCAzimuth',planet:'longitude',moon:'moonX',lunar:'lunarAzimuth'} as const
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
