import { earlierScenes } from '@waterfallsim/studio/scene/earlier-scenes'
import { previousMixes } from '@waterfallsim/studio/scene/mix-120'
import type { MacroLook } from '@waterfallsim/studio/scene/macro-look'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Two releases can write the exact same compressed link for different
// scenes. Only use these omissions when the sender supplies the release.
// Group by the last release to omit a set of values. Keep literal numbers
// here so that a future factory preset cannot change a recovered link.
export type LinkScenes = ReadonlyMap<string, Partial<Settings>>
type Scenes = Record<string, Partial<Settings>>
// These scenes changed their automatic panel design in 1.10. An edited
// link omitted the design unless its author chose a different one.
const earlyPanels: Record<string, MacroLook> = {
  'Lantern Hollow': { wallpaper: 'Lava', control: 'Light ring', label: 'Print' },
  'Saddle of Stars': { wallpaper: 'Graphite', control: 'Light ring', label: 'Print' },
  'Lissajous Falls': { wallpaper: 'Champagne', control: 'Machined knob', label: 'Engraved' },
  'π = 4': { wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print' },
  'Negative Time': { wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print' },
  'River Glass': { wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print' },
  'Terminal Velocity': { wallpaper: 'Graphite', control: 'Light ring', label: 'Print' },
  'Single Thread': { wallpaper: 'Champagne', control: 'Machined knob', label: 'Engraved' },
}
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
function add(versions: string[], scenes: Scenes, panels?: Record<string, MacroLook>) {
  // An explicitly dated edit omitted its original sends, tone and routes.
  // Keep those values without bringing back the retired processor. Undated
  // links use the current mix. Explicit edits win in restorePatch.
  const table = new Map(Object.entries(previousMixes))
  for (const [name, patch] of Object.entries(scenes))
    table.set(name, { ...table.get(name), ...patch })
  // River Glass also has version-specific lighting. Keep both omissions.
  for (const [scene, macroLook] of Object.entries(panels ?? {}))
    table.set(scene, { ...table.get(scene), macroLook })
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
}, earlyPanels)
add(['1.8.0', '1.8.1'], { ...through18, ...depth }, earlyPanels)
add(['1.9.0'], { ...through19, ...depth }, earlyPanels)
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

add(['1.13.0', '1.14.0', '1.14.1', '1.14.2', '1.14.3', '1.15.0',
  '1.16.0', '1.17.0', '1.18.0', '1.19.0', '1.20.0', '1.21.0', '1.22.0'], {})

export const linkScenes = (version: string) => releases.get(version)
