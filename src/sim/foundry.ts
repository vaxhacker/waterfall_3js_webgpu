import { defineDials } from './dials'
import type { Settings } from './settings'

export const foundry = defineDials({
  cityTowers: [
    0,
    'City towers',
    0,
    72,
    1,
    '',
    'Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline.',
  ],
  cityHeight: [
    1,
    'Tower height',
    0.3,
    2.5,
    0.01,
    '×',
    'Stretch the individual towers while keeping their feet on the same level.',
  ],
  cityLift: [
    0,
    'Floating foundations',
    0,
    32,
    0.1,
    'm',
    'Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank.',
  ],
  citySeed: [
    24,
    'District seed',
    0,
    999,
    1,
    '',
    'Rebuild the skyline with a different mix of heights, rooftops and illuminated facades.',
  ],
  citySpread: [
    1,
    'Tower spacing',
    0.6,
    2,
    0.01,
    '×',
    'Space out the buildings to reveal the sky or close up the streets between them.',
  ],
  cityWorks: [
    0,
    'Industrial quays',
    0,
    1.5,
    0.01,
    '×',
    'Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance.',
  ],
  citySluice: [
    0,
    'Sluice clearance',
    0,
    3,
    0.05,
    'm',
    'Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority.',
  ],
  cityExhaust: [
    0,
    'Stack vapor',
    0,
    600,
    1,
    '',
    'Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse.',
  ],
  cityChannel: [
    4.8,
    'Quay setback',
    3.3,
    8,
    0.05,
    'm',
    'Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls.',
  ],
  cityBridge: [
    0,
    'Skyway height',
    0,
    22,
    0.1,
    'm',
    'Suspend a rail viaduct between the outer towers. Zero removes the viaduct.',
  ],
  cityPipes: [
    0,
    'Pipe racks',
    0,
    4,
    1,
    '',
    'Install up to four rows of large conduits on the spillway with couplings and cross braces.',
  ],
  citySigns: [
    0,
    'Neon signs',
    0,
    8,
    1,
    '',
    'Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics.',
  ],
  citySetback: [
    0,
    'Skyline setback',
    0,
    30,
    0.1,
    'm',
    'Move the district farther behind the falls while keeping the near banks fixed.',
  ],
  neonHue: [
    187,
    'Neon hue',
    0,
    360,
    1,
    '°',
    'Choose the main color of the light strips, direction panels and reflected light.',
  ],
  neonAccent: [
    325,
    'Neon accent',
    0,
    360,
    1,
    '°',
    'Choose the contrasting color on the other bank, in the windows and on smaller signs.',
  ],
  neonPower: [
    1.8,
    'Neon radiance',
    0,
    8,
    0.01,
    '×',
    'Light the signs, glass tubes, marker lights and underside of the hovering platforms.',
  ],
  neonDrift: [
    0.61,
    'Sign animation',
    -3,
    3,
    0.01,
    '×',
    'Set the direction and speed of the moving light strips and graphics. Zero freezes them.',
  ],
  cityWindows: [
    0.58,
    'Occupied rooms',
    0,
    1,
    0.01,
    '',
    'Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light.',
  ],
  cityWindowPower: [
    1,
    'Window light',
    0,
    6,
    0.01,
    '×',
    'Brighten the occupied rooms without changing the neon signs.',
  ],
  citySpill: [
    1,
    'Neon spill',
    0,
    4,
    0.01,
    '×',
    'Reflect colored light from the installations on the water and wet surfaces.',
  ],
  cityBeacon: [
    1,
    'Tower beacons',
    0,
    5,
    0.01,
    '×',
    'Set the brightness of the blinking navigation lights on tall roofs.',
  ],
  cityFog: [
    0.45,
    'District haze',
    0,
    2,
    0.01,
    '×',
    'Soften distant towers and catch their lights in the damp air above the valley.',
  ],
  cityFogHue: [
    225,
    'District haze hue',
    0,
    360,
    1,
    '°',
    'Tint the air between the buildings and the far cloud banks.',
  ],
  cityTraffic: [
    0.48,
    'Skyway traffic',
    0,
    1,
    0.01,
    '',
    'Fill the suspended rail line with passing windows and marker lights.',
  ],
  cityMotion: [
    0.71,
    'Traffic speed',
    -3,
    3,
    0.01,
    '×',
    'Move the two trains in opposite directions. Negative speeds reverse their travel.',
  ],
  cityClouds: [
    0,
    'Cloud sea',
    0,
    2,
    0.01,
    '×',
    'Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds.',
  ],
  cityCloudHeight: [
    16,
    'Cloud deck altitude',
    -15,
    65,
    0.1,
    '°',
    'Raise the cloud tops in the sky until they envelop the lower floors.',
  ],
  cityCloudSpeed: [
    0.64,
    'Cloud movement',
    -3,
    3,
    0.01,
    '×',
    'Send the upper cloud layer sideways over a slower lower layer. Zero stops both.',
  ],
  cityCloudSize: [
    1,
    'Cloud bank size',
    0.2,
    4,
    0.01,
    '×',
    'Gather the cloud sea into larger towers of vapor.',
  ],
  outfallCount: [
    0,
    'Drain outlets',
    0,
    8,
    1,
    '',
    'Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool.',
  ],
  outfallWidth: [
    0.57,
    'Outlet diameter',
    0.15,
    1.4,
    0.01,
    'm',
    'Set the bore of the pipes and the width of each descending stream.',
  ],
  outfallHeight: [
    2.1,
    'Outlet height',
    0.65,
    14,
    0.05,
    'm',
    'Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks.',
  ],
  outfallFlow: [
    1,
    'Drain flow',
    0,
    2.5,
    0.01,
    '×',
    'Adjust the exit speed and thickness of the streams. Zero leaves dry pipes.',
  ],
  barrelCount: [
    0,
    'Oil drums',
    0,
    6,
    1,
    '',
    'Place open steel drums on solid landing stages. Each additional drum alternates between the two banks.',
  ],
  barrelScale: [
    1,
    'Drum scale',
    0.4,
    2,
    0.01,
    '×',
    'Resize the drums, their steel hoops and their landing stages together.',
  ],
  barrelX: [-0.72, 'Drum center X', -6, 6, 0.01, 'm', 'Slide both rows along the width of the channel.'],
  barrelSpread: [
    3.56,
    'Drum separation',
    0.7,
    8,
    0.01,
    'm',
    'Move both rows away from the center line or bring them closer to reach with a splash.',
  ],
  barrelZ: [
    2.35,
    'First drum Z',
    -1.5,
    8,
    0.01,
    'm',
    'Move the first pair of drums downstream. The other stages follow.',
  ],
  barrelSpacing: [
    1.86,
    'Drum spacing',
    1,
    4,
    0.01,
    'm',
    'Change the separation between landing stages along each bank.',
  ],
  barrelDeck: [
    0.54,
    'Drum platform height',
    0.16,
    4,
    0.01,
    'm',
    'Raise the landing stages and the drums above the pool.',
  ],
  barrelFlame: [
    1.12,
    'Drum flame height',
    0,
    3,
    0.01,
    'm',
    'Raise the visible flames above each open barrel. Zero leaves unlit drums.',
  ],
  barrelPower: [
    1,
    'Drum firelight',
    0,
    5,
    0.01,
    '×',
    'Set the radiance of the flames and the firelight reflected in the pool.',
  ],
  barrelHeat: [
    1880,
    'Drum temperature',
    1000,
    3300,
    10,
    'K',
    'Heat the flame core from dark orange through pale yellow to white.',
  ],
  barrelSmoke: [
    0.53,
    'Drum smoke',
    0,
    2,
    0.01,
    '×',
    'Thicken the plume of soot carried upward by each flame.',
  ],
  barrelSway: [
    0.76,
    'Drum fire turbulence',
    0,
    2,
    0.01,
    '×',
    'Break up the rising flame into twisting tongues and windblown wisps.',
  ],
  barrelSparks: [
    0.64,
    'Drum embers',
    0,
    2,
    0.01,
    '×',
    'Lift sparks above the rim and let them cool in the smoke.',
  ],
  cityRust: [
    0.52,
    'Steel corrosion',
    0,
    1,
    0.01,
    '',
    'Expose orange rust through the paint of each drum, railing and service pipe.',
  ],
  cityWeathering: [
    0.67,
    'Concrete wear',
    0,
    1,
    0.01,
    '',
    'Weather the casting seams, aggregate and water stains in the exposed quay walls.',
  ],
  cityGrime: [
    0.6,
    'Street grime',
    0,
    1,
    0.01,
    '',
    'Stain the painted metal and collect dirt under the platform lips.',
  ],
  cityPuddles: [
    0.73,
    'Rain polish',
    0,
    1,
    0.01,
    '',
    'Glaze the decks, signs and metalwork where rain or splashing water reaches them.',
  ],
  cityBasin: [
    0,
    'Suspended basin',
    0,
    8,
    0.1,
    'm',
    'Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways.',
  ],
  cityOpenSpan: [
    9,
    'Open span',
    4,
    19,
    0.1,
    'm',
    'Leave this much space between the piers of a suspended basin. The station, loading house and first row of towers move with the piers.',
  ],
  cityStop: [
    3,
    'Station stop',
    0,
    15,
    0.1,
    's',
    'Hold the freight lift or train at the platform of a suspended basin before it departs. Traffic speed controls travel between stops.',
  ],
})

export const foundryTerrain = [
  'cityTowers',
  'cityHeight',
  'cityLift',
  'citySeed',
  'citySpread',
  'cityWorks',
  'citySluice',
  'cityChannel',
  'cityBridge',
  'cityPipes',
  'citySigns',
  'citySetback',
  'cityBasin',
  'cityOpenSpan',
  'outfallCount',
  'outfallWidth',
  'outfallHeight',
  'barrelCount',
  'barrelScale',
  'barrelX',
  'barrelSpread',
  'barrelZ',
  'barrelSpacing',
  'barrelDeck',
] as const satisfies readonly (keyof typeof foundry.defaults)[]

export const foundryRecipes = {
  'Night shift': { cityTowers: 38, cityWorks: 1, cityPipes: 3, citySigns: 4, cityBridge: 10, barrelCount: 2 },
  'Drain field': {
    cityWorks: 0.7,
    citySluice: 1.2,
    cityExhaust: 142,
    cityPipes: 4,
    outfallCount: 6,
    outfallWidth: 0.72,
    outfallHeight: 3.4,
    outfallFlow: 1.44,
  },
  'Signal fire': {
    barrelCount: 3,
    barrelPower: 1.38,
    barrelScale: 1.28,
    barrelFlame: 1.53,
    barrelSpread: 2.84,
  },
  'High transit': {
    cityTowers: 59,
    cityLift: 10,
    cityHeight: 0.61,
    cityBridge: 13,
    cityTraffic: 0.8,
    cityClouds: 1.56,
    cityCloudHeight: 17,
    neonHue: 39,
    neonAccent: 182,
  },
  'Sky spillway': {
    cityTowers: 28,
    cityHeight: 0.62,
    cityLift: 12,
    cityClouds: 1.78,
    cityCloudHeight: 20,
    cityChannel: 5.6,
    outfallCount: 4,
    outfallHeight: 8.4,
    outfallWidth: 0.91,
  },
  'Cloud port': {
    cityBasin: 4.4,
    cityTowers: 24,
    cityChannel: 6.2,
    cityHeight: 0.72,
    cityLift: 6.4,
    cityClouds: 1.67,
    cityCloudHeight: 3.2,
    citySpread: 1.38,
    cityOpenSpan: 9.8,
    cityStop: 4,
  },
  Clear: {},
} satisfies Record<string, Partial<Settings>>

// The collision system, splash quenching, mesh builder and light sources
// all use this same center at the flat base of each drum.
export function barrelPositions(s: Settings) {
  return Array.from({ length: Math.round(s.barrelCount) }, (_, i) => ({
    x: s.barrelX + (i % 2 ? 1 : -1) * s.barrelSpread,
    y: s.barrelDeck,
    z: s.barrelZ + Math.floor(i / 2) * Math.max(s.barrelSpacing, 1.06 * s.barrelScale),
  }))
}

// Match the discharge speed and ballistic path in outfallVS. The mesh
// continues below the water to cover troughs, but the solver meets it at y=0.
export function outfallContacts(s: Settings) {
  if (s.outfallFlow <= 0 || !s.outfallCount) return []
  const duration = Math.sqrt((2 * (s.outfallHeight + 0.28)) / s.gravity)
  const speed = Math.min((s.cityChannel - 0.93) / duration, 0.42 + 1.37 * s.outfallFlow)
  const offset = s.cityChannel - 0.53 - speed * Math.sqrt((2 * s.outfallHeight) / s.gravity)
  return Array.from({ length: Math.round(s.outfallCount) }, (_, i) => ({
    x: -0.72 + (i % 2 ? 1 : -1) * offset,
    z: -0.27 + Math.floor(i / 2) * 2.18,
  }))
}

// The suspended terminal and ground sluice share the vehicle transforms.
export function sluice(s: Settings) {
  return !s.cityBasin && s.citySluice > 0
}

// Send one translation for the entire vehicle. The cab, windows, lights,
// reflection and shadow all come to rest on the same frame. Keep the dwell
// in real simulation seconds, independent of the speed during the run.
const noService = [0, 0, 0, 0] as const
export function skyService(s: Settings, time: number) {
  if (!s.cityBasin) {
    if (!sluice(s) || !s.cityBridge || !s.cityTraffic) return noService
    // Space trains according to traffic. Reset beyond the tunnel portals.
    const period = 86 + 124 * (1 - s.cityTraffic)
    const offset = (x: number) => Math.max(-42, Math.min(42, x - period * Math.floor(x / period + 0.5)))
    const travel = s.cityMotion * (time - 1.72)
    return [0, offset(period * 0.38 - 4.6 * travel), offset(0.9 + 3.7 * travel), 1] as const
  }
  const rail = s.cityBridge > 0
  const speed = Math.abs(s.cityMotion)
  const run = rail ? 8 : 6
  const cycle = run * 2 + speed * s.cityStop
  const clock = (time * s.cityMotion) % cycle
  const t = (clock + cycle) % cycle
  const arrival = Math.min(1, t / run)
  const departure = Math.max(0, (t - run - speed * s.cityStop) / run)
  const u = arrival - departure
  const lift = u * u * (3 - 2 * u)
  const train = -39 * (1 - arrival) ** 2 + 39 * departure ** 2
  // Keep every additional outlet inside the return wall.
  const front = Math.max(2.4 + s.cityBasin, Math.floor((s.outfallCount - 1) / 2) * 2.18 + 1.15)
  const running = rail && s.cityTraffic > 0
  return [front, rail ? 0 : lift, running ? train : 0, Number(running)] as const
}

export function foundryUniforms(s: Settings, fires?: ArrayLike<number>) {
  const rad = Math.PI / 180
  const data = [
    s.cityTowers,
    s.cityLift,
    s.cityWorks,
    s.cityChannel,
    s.cityBridge,
    s.cityPipes,
    s.citySigns,
    // Setback is baked into the skyline. Only the active gate clearance
    // is needed by the materials and the two stack plumes.
    sluice(s) ? s.citySluice : 0,
    s.neonHue * rad,
    s.neonAccent * rad,
    s.neonPower,
    s.neonDrift,
    s.cityWindows,
    s.cityWindowPower,
    s.citySpill,
    s.cityBeacon,
    s.cityFog,
    s.cityFogHue * rad,
    s.cityTraffic,
    s.cityMotion,
    s.cityClouds,
    s.cityCloudHeight * rad,
    s.cityCloudSpeed,
    s.cityCloudSize,
    s.outfallCount,
    s.outfallWidth,
    s.outfallHeight,
    s.outfallFlow,
    s.barrelCount,
    s.barrelScale,
    s.barrelFlame,
    s.barrelPower,
    s.barrelHeat,
    s.barrelSmoke,
    s.barrelSway,
    s.barrelSparks,
    s.cityRust,
    s.cityWeathering,
    s.cityGrime,
    s.cityPuddles,
  ]
  const drums = barrelPositions(s)
  for (let i = 0; i < 6; i++) {
    const drum = drums[i]
    if (drum) data.push(drum.x, drum.y, drum.z, Math.min(1, Math.max(0, fires?.[i] ?? 1)))
    else data.push(0, 0, 0, 0)
  }
  return data
}
