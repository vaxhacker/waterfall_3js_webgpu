import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// These belong to the displaced land, including its separate animated
// passes and sources of water. Leave the camera, sky, weather, main fall,
// water treatment and instruments on the authored scene.
const cleared = {
  region: 'Open highlands', shelter: 'Open bank', sideJets: 0, slideRun: 0,
  frontHeight: 0, mangroves: 0, mossCover: 0, lichen: 0, vineDrop: 0,
  foliage: false, palms: 0, redwoods: 0, poppies: 0, fungi: 0, tendrils: 0, spores: 0,
  rocks: '', deer: '', xmasTrees: '', fire: false, altar: false,
  cityBasin: 0, citySluice: 0, cityTowers: 0, cityWorks: 0, citySigns: 0, cityPipes: 0,
  outfallCount: 0, barrelCount: 0, oreForge: 0, maskScale: 0, palaceHeight: 0,
  signalTower: 0, tideWheel: 0, jetty: 0, skiff: 0,
  rainTemple: 0, twinShrines: 0, roundLookout: 0, stoneGateway: 0, courtWalls: 0,
  courtRing: 0, causeway: 0, chacMool: 0, relicGate: 0, relicBays: 0,
  relicIbis: 0, relicSteps: 0, relicGauge: 0, relicDial: 0,
  machineHoist: 0, machinePylons: 0, machineHull: 0,
  machineRibs: 0, machineArms: 0, machineBays: 0, machineCrew: 0,
  machineLab: 0, machineCables: 0, machineWeld: 0, machineCranes: 0,
} satisfies Partial<Settings>

const resolved = new WeakSet<Settings>()
/** Internal to drawing and simulation. Never write the displaced values
 * into a patch, saved scene or editor. */
export function sceneFrame(s: Settings) {
  if (sceneBase(s) === 'landscape' || resolved.has(s)) return s
  const frame = Object.assign(draftFrame(s), cleared)
  resolved.add(frame)
  return frame
}
