import type { Settings } from '@waterfallsim/studio/scene/settings'

// The opening gorge pipelines only need to know whether the machines remove the land.
export function machinePresent(s: Settings) {
  return (
    s.machineHoist > 0 ||
    s.machinePylons > 0 ||
    s.machineHull > 0 ||
    Math.max(
      s.machineRibs,
      s.machineArms,
      s.machineBays,
      s.machineCrew,
      s.machineLab,
      s.machineCables,
      s.machineWeld,
      s.machineCranes,
    ) >= 0.5
  )
}
export function machineExcavated(s: Settings) {
  return s.machineCut > 0 && machinePresent(s)
}
