import { svg } from 'lit'
import { orreryPrograms } from '../sim/orrery-programs'
import { alignMoon } from '../sim/orrery'
import { planetarium, planetariumRecipes } from '../sim/planetarium'
import type { Settings } from '../sim/settings'
import type { Body } from '../sim/sky-edit'
import { placementPrograms } from '../sim/skybox-programs'
import { sunRecipes, suns } from '../sim/suns'
import type { Field } from './fields'
import type { Recipe, Recipes } from './preset-picker'
import { diamond } from './round-parts'
import type { Bank, Entry } from './setting-bank'

/** Where each deeper setting of the Orrery lives. Mechanics moves a body,
 * Light holds its face and its light. One key has one place for a body and
 * a kind of motion. */
const entry = (key: Field, label: string, note: string, face?: Entry['face']): Entry => ({ key, label, note, face })
const list = (recipes: Recipes<Settings>): readonly Recipe[] => Array.isArray(recipes) ? recipes as readonly Recipe[]
  : Object.entries(recipes as Record<string, Partial<Settings>>).map(([name, patch]) => ({ name, patch }))

const phase = (value: number) => {
  const k = Math.cos(value * Math.PI / 180), r = 30.8
  return svg`<circle r="31" fill="#c4d8e7" stroke="url(#metal)"/><path transform=${value > 0 ? 'scale(-1 1)' : 'scale(1)'} fill="#08121f"
    d=${`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(k * r).toFixed(2)} ${r} 0 0 ${k < 0 ? 1 : 0} 0 ${-r}Z`}/>`
}
const radius = (_: number, position: number) => {
  const r = 5 + Math.sqrt(position) * 27
  return svg`<circle r=${r.toFixed(2)} fill="url(#sapphire)" stroke="#ebc987" stroke-width="1.1"/>
    ${[-1, 1].map(k => svg`<path d=${`M${(k * r).toFixed(2)}-18V18`} stroke="#ebc987" stroke-width="1.25"/><path d=${diamond(3, 3, k * (r + 2))} fill="#fff3d5"/>`)}`
}
const shape = (_: number, position: number) => {
  const ry = 31 * (1 - .24 * position)
  return svg`<ellipse rx="31" ry=${ry.toFixed(2)} fill="#1a3044" stroke="#ebc987" stroke-width="1.5"/>
    <ellipse rx="31" ry=${(ry * .29).toFixed(2)} fill="none" stroke="#c0cfda"/><path d="M0-35V35" stroke="#c0cfda" stroke-width=".8" stroke-dasharray="2 4"/>`
}
const water = (_: number, position: number) => {
  const h = 13 - 29 * position
  return svg`${[0, 1, 2].map(i => svg`<path d=${`M-29 ${(h + 6 * i).toFixed(1)}q7-7 14 0t14 0t14 0t14 0`} fill="none" stroke=${i ? '#92dcef' : '#ebc987'} stroke-width="1.4"/>`)}`
}

const observer: readonly Bank[] = [
  { title: 'Where you stand', entries: [entry('orreryLatitude', 'Latitude', 'Pole to pole'), entry('orreryBearing', 'North', 'Turns the whole sky'), entry('orreryHour', 'Meridian', 'Local hour on day zero')] },
  { title: 'Axial tilt', entries: [entry('orreryTilt', 'Axial tilt', 'Sets the seasons')] },
]
export const clockwork: readonly Bank[] = [
  { title: 'Clockwork', entries: [entry('orreryDay', 'Day', 'Model days'), entry('orrerySpin', 'Spin', 'Turns per model day'), entry('orreryTide', 'Tide', 'Peak height in the pool', water)] },
]

const path = (body: 'Moon' | 'Planet'): readonly Bank[] => [
  { title: 'Orbit', entries: [entry(`orrery${body}Period`, 'Period', 'Model days per turn'), entry(`orrery${body}Radius`, 'Radius', 'Apparent disc size', radius),
    entry(`orrery${body}Mean`, 'Angle', 'Position on its path')] },
  { title: 'Orbit shape', entries: [entry(`orrery${body}Ecc`, 'Eccentric', 'Zero is a circle'), entry(`orrery${body}Inclination`, 'Tilt', 'Against the yearly plane'),
    entry(`orrery${body}Node`, 'Node', 'Where it climbs through')] },
  { title: 'Closest point', entries: [entry(`orrery${body}Peri`, 'Periapsis', 'From the node'),
    ...body === 'Planet' ? [entry('orrerySolar', 'Solar orbit', 'Around the Sun instead of you')] : []] },
]
const align: Bank = { title: 'Move Moon to', note: 'Sets the angle and node', recipes: ([['New moon', 0, 'the Sun for a possible eclipse'], ['Half moon', 90, 'first quarter'],
  ['Full moon', 180, 'opposition for a possible lunar eclipse']] as const).map(([name, , target]) => ({
    name, patch: {}, matches: () => false, description: `Set the Moon’s angle and ascending node to ${target}. Use orbital phases and keep the clock speed.`,
  })) }

/** The Moon’s aligner needs the present moment, so it is made on the spot. */
const aligner = (seconds: () => number): Bank => ({ ...align, recipes: align.recipes!.map((recipe, i) => ({
  ...recipe, resolve: (s: Settings) => ({ ...alignMoon(s, seconds(), i * 90), orreryPhaseLock: false }),
})) })

export function mechanics(body: Body, s: Settings, seconds: () => number): readonly Bank[] {
  const orbit = s.orreryEnabled, held = !orbit || s.orreryPhaseLock
  const more = orbit ? observer : []
  switch (body) {
    case 'sun': return orbit ? [{ title: 'Orbit', entries: [entry('orrerySun', 'Radius', 'Apparent disc size', radius), entry('orrerySeason', 'Season', 'Place in the year'),
      entry('orreryYear', 'Year', 'Model days per year')] }, ...more]
      : [{ title: 'Disc', entries: [entry('sunRadius', 'Radius', 'Apparent disc size', radius)] },
        { title: 'Placements', note: 'Bearing, height and size', recipes: list(placementPrograms) }]
    case 'moon': return [...orbit ? path('Moon') : [{ title: 'Place', entries: [entry('moon', 'Radius', 'Apparent disc size', radius), entry('moonSpeed', 'Drift', 'Degrees per second')] }],
      { title: 'Lunar phase', entries: [...orbit ? [entry('orreryPhaseLock', 'By hand', 'Hold the phase yourself')] : [],
        ...held ? [entry('moonPhase', 'Phase', '0° is fully lit', phase), entry('worldSunHeight', orbit ? 'Sun lat.' : 'Sun latitude', 'Tips the light')]
          : [entry('orreryShadow', 'Shadow', 'Of your world at eclipse', radius)]] },
      ...orbit ? [aligner(seconds)] : [], ...more]
    case 'planet': return [...orbit ? path('Planet') : [{ title: 'Place', entries: [entry('planet', 'Radius', 'Apparent disc size', radius), entry('orbitSpeed', 'Drift', 'Degrees per second')] }],
      { title: 'Phase & spin', entries: [...held ? [entry('planetPhase', 'Phase', '0° is fully lit', phase)] : [], entry('rotation', 'Spin', 'Degrees per second'),
        entry('worldFlattening', 'Shape', '0 is spherical', shape)] }, ...more]
    case 'lunar': return [{ title: 'Place', entries: [entry('lunarRadius', 'Radius', 'Apparent disc size', radius), entry('lunarPhase', 'Phase', '0° is fully lit', phase), entry('lunarRoll', 'Roll', 'Turns its face')] },
      { title: 'Tracking', entries: [entry('orreryLunarTrack', 'Tracking', '1 follows the sky')] }, ...more]
    default: return [{ title: 'Place', entries: [entry(`sun${body}Size`, 'Radius', 'Apparent disc size', radius), entry(`sun${body}Track`, 'Tracking', '1 follows the sky')] }, ...more]
  }
}

/** Brightness and shafts of the moonlight belong together and stand on
 * their own, so they can move to another instrument as one piece. */
const moonlight: Bank = { title: 'Moonlight', entries: [entry('moonLight', 'Light', 'On the falls'), entry('moonShafts', 'Beams', 'Shafts through the mist')] }

const omitAir = ['aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds'] as const
// A globe preset should resize the globe that is in use. Preserve the
// independent panorama and any stored manual positions during playback.
const orbitalPlanets: readonly Recipe[] = Object.entries(planetariumRecipes).map(([name, { planet, ...surface }]) => ({ name, patch: { ...surface, orreryPlanetRadius: planet } }))

export function light(body: Body, s: Settings): { title: string, note: string, banks: readonly Bank[] } | undefined {
  switch (body) {
    case 'moon': return { title: 'Moonlight', note: 'Light, face & craters', banks: [moonlight,
      { title: 'Moon style', entries: [entry('moonType', 'Moon style', 'Its surface')] },
      { title: 'Surface', entries: [entry('craters', 'Craters', 'Depth of relief'), entry('moonClearance', 'Clearance', 'Clear sky around it')] }] }
    case 'lunar': return { title: 'Glow', note: 'Light, corona & craters', banks: [
      { title: 'Glow', entries: [entry('lunarPower', 'Power', 'Brightness of the disc'), entry('lunarHalo', 'Corona', 'Light around it'), entry('lunarSpill', 'Spill', 'Light on the falls')] },
      { title: 'Color', entries: [entry('lunarHue', 'Hue', 'Color of its light'), entry('lunarAsh', 'Earthshine', 'Light on the dark side')] },
      { title: 'Surface', entries: [entry('lunarRelief', 'Relief', 'Depth of craters'), entry('lunarCloud', 'Clouds', 'Passing in front')] }] }
    case 'planet': return { title: 'Surface & air', note: 'Globe & rings', banks: [
      { title: 'Planet style', entries: [entry('planetType', 'Planet style', 'Its surface')] },
      { title: 'Planet presets', note: 'Surface, air and rings', recipes: s.orreryEnabled ? orbitalPlanets : list(planetariumRecipes), base: planetarium.defaults, preserve: omitAir },
      { title: 'Surface light', entries: [entry('worldPower', 'Power', 'Brightness of the globe'), entry('planetLight', 'Bounce', 'Light on the falls'), entry('worldNight', 'Night', 'Glow of the dark side')] },
      { title: 'Surface color', entries: [entry('worldHue', 'Hue', 'Color of the tint'), entry('worldTint', 'Tint', 'Strength of the tint')] },
      { title: 'Globe', entries: [entry('earthLongitude', 'Longitude', 'Meridian facing you'), entry('earthTilt', 'Pole', 'Lean of the axis')] },
      { title: 'Earth', entries: [entry('earthClouds', 'Clouds', 'Cover on Earth'), entry('earthLights', 'Cities', 'Lights at night')] },
      { title: 'Atmosphere', entries: [entry('limbPower', 'Glow', 'Light at the edge'), entry('limbHue', 'Hue', 'Color of the air'), entry('limbWidth', 'Depth', 'Height of the air')] },
      { title: 'Twilight', entries: [entry('limbSunset', 'Twilight', 'Warm band at the edge')] },
      { title: 'Clouds', entries: [entry('cloudCover', 'Cover', 'Upper clouds'), entry('cloudHue', 'Hue', 'Color of the clouds'), entry('cloudScale', 'Scale', 'Size of the pattern')] },
      { title: 'Winds', entries: [entry('cloudSpeed', 'Winds', 'Degrees per second'), entry('zonalBands', 'Bands', 'Belts around the globe')] },
      { title: 'Rings', entries: [entry('rings', 'Opacity', 'Zero hides them'), entry('ringTilt', 'Tilt', 'Lean of the rings'), entry('ringPitch', 'Opening', 'Seen from above or below')] },
      { title: 'Ring dust', entries: [entry('ringSpan', 'Extent', 'Width of the rings'), entry('ringHue', 'Hue', 'Color of the dust'), entry('ringShade', 'Shadow', 'On the globe')] },
      { title: 'Cyclone', entries: [entry('stormEye', 'Radius', 'Zero removes it'), entry('stormLongitude', 'Longitude', 'Along the globe'), entry('stormLatitude', 'Latitude', 'Above the equator')] }] }
    case 'B':
    case 'C': return { title: 'Star light', note: 'Power, corona & color', banks: [
      { title: 'Star light', entries: [entry(`sun${body}Power`, 'Power', 'Brightness of the disc'), entry(`sun${body}Spill`, 'Spill', 'Light on the falls'), entry(`sun${body}Halo`, 'Corona', 'Light around it')] },
      { title: 'Star color', entries: [entry(`sun${body}Hue`, 'Hue', 'Color of the star'), entry(`sun${body}Tint`, 'Tint', 'Strength of the color')] },
      { title: 'Sun presets', note: 'Both companion suns', recipes: list(sunRecipes), base: suns.defaults }] }
    default: return undefined
  }
}

/** How fast a day passes, and whole orbits to step into. */
export const paces = [
  { name: 'Day cycle', rate: .0005, note: '33 m 20 s' }, { name: 'Slow orbit', rate: .002, note: '8 m 20 s' }, { name: 'Time lapse', rate: .02, note: '50 s' },
] as const
export { orreryPrograms }

/** The bank and tab that hold a key, or nothing. */
export function findKey(banks: readonly Bank[], key: Field) {
  const bank = banks.findIndex(({ entries }) => entries?.some(item => item.key === key))
  return bank < 0 ? undefined : bank
}
