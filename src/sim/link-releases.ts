import { earlierScenes } from './earlier-scenes'
import type { Settings } from './settings'

// Two releases can write the exact same compressed link for different
// scenes. Only use these omissions when the sender supplies the release.
// Group by the last release to omit a set of values. Keep literal numbers
// here so that a future factory preset cannot change a recovered link.
export type LinkScenes = ReadonlyMap<string, Partial<Settings>>
type Scenes = Record<string, Partial<Settings>>
const through19: Scenes = {
  Periapsis: { orbitSpeed: .32, moonPhase: 42 },
  'Steam in the Cedars': { framePitch: 7.3, crane: 13, ao: true },
  'Pocket Archipelago': { palette3Lightness: 35.29452527474302 },
  'Salt on the Needle': { palette1Saturation: 39.99870719222379, palette1Lightness: 9.804386176735967 },
}
const through18: Scenes = {
  ...through19,
  'Inside the Plume': {
    frameYaw: 18, framePitch: 7, frameX: .71, frameY: .96, sprayLight: 1.51, toeLift: 1.59, sprayGrain: .28,
    plumeDensity: .61, jetSun: 1, jetTail: .58, lensMm: 85, dropMin: 5, dropMax: 22, dropBias: 2, beads: .8,
    stretch: 2.05, aperture: 31, spray: 145, sun: 63, elevation: 38, mist: 22, exposure: -.55,
  },
  'Glass Harmonica': { fallDirection: 1, zoneSkyShift: 0, zoneSkyBrightness: -.44, skyYaw: 0 },
  'Milkweed at Noon': { fallDirection: 1, fallGap: -27, ripple: 61, normal: 68 },
  'Off Air at Dawn': { reach: 1 },
  'The Bell in the Leaf': {
    sprayThickness: 1, waterfallFoam: .81, crestClarity: .89, fallGrain: 1.14, fallBells: 1.21,
    airPath: .99, sideJets: .57, fallDirection: 1,
  },
}
const depth: Scenes = {
  'The Sunken Forum': { bloomReach: 60, sunRelief: 100, contactShade: 100, localContrast: 100 },
  'River Glass': { bloomReach: 50, sunRelief: 70, contactShade: 70, localContrast: 50 },
  'The Only Warm Thing': { bloomReach: 60, sunRelief: 60, contactShade: 100, localContrast: 100 },
}
const porcelain: Scenes = {
  'Porcelain Eddy': { frameRadius: 2.8, foamDrift: .8, dyeLead: 8, dyeVeins: 76, timeScale: .2, focus: 2.8 },
}
const ribbon = 'Ribbon Candy, Still Warm'
const releases = new Map<string, LinkScenes>()
function add(versions: string[], scenes: Scenes) {
  const table = new Map(Object.entries(scenes))
  for (const version of versions) releases.set(version, table)
}

add(['1.7.0'], {
  ...through18,
  'The Sunken Forum': { vibrance: 96 },
  'The Only Warm Thing': { vibrance: 96 },
  'Temple of Tides': { elevation: 38 },
  'Under the Ice Shelf': { fallGap: -27, skyYaw: 0 },
  'Sandstone Oasis': { mistRise: 1.5, skyYaw: 0, skyPower: .49, palmTwist: 26, palmLean: .31, elevation: 42 },
  'Magnetic Coast': { neonTrace: .72, neonAltitude: 23 },
  'Nine Tons on the One': { frameRadius: 8, frameX: .3, forgeRace: 1.14 },
  'A Quorum of Frogs': { fallDirection: 1, aperture: 17, ao: true },
})
add(['1.8.0', '1.8.1'], { ...through18, ...depth })
add(['1.9.0'], { ...through19, ...depth })
add(['1.10.0', '1.10.1', '1.10.2'], depth)
// Crisp borders itself could be edited to the other release's value.
add(['1.11.0', '1.11.1'], { ...porcelain, [ribbon]: { ...earlierScenes[ribbon] } })
add(['1.12.0', '1.12.1'], {
  ...porcelain,
  [ribbon]: {
    lip: .52, fallSpread: .32, dyeStation: 0, dyeWidth: 1.6, dyeSplit: 100, dyeVeins: 14, dyeSweep: 4,
    routeAmounts: { dyeSweep: { 1: .1 }, audioSteelBloom: { 4: .7 } },
  },
})

export const linkScenes = (version: string) => releases.get(version)
