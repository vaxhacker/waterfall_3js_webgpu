import { diveDefaults } from '@waterfallsim/studio/scene/dive-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { matchesRecipe, type Recipe } from '@waterfallsim/studio/ui/recipes'

export const shotBase = { diveEnabled: false }
const overhead = { ...shotBase, path: 'Manual', roll: 0, inverted: false, intro: 0, breath: 0 } as const
const riverShot = (s: Settings) => ({
  ...overhead, frameRadius: 10, frameX: -.72, frameY: 6.48,
  frameZ: Math.max(-10, -3.26 - .23 * s.riverLength), frameYaw: 12, framePitch: 61,
})
export const moves: readonly Recipe[] = [
  { name: 'Locked tripod', patch: { ...overhead }, partial: true,
    description: 'Stop automatic movement and level the camera.' },
  { name: 'Floating head', patch: { path: 'Manual', intro: .43, settle: 3.2, breath: .6, breathPeriod: 9, rollArc: 1.1 },
    description: 'Soft continuous sway with a short entrance.' },
  { name: 'Survey', patch: { path: 'Drift', drift: .2, panArc: 20, tiltArc: 4, intro: .6, settle: 3, breath: 0 },
    description: 'Sweep twenty degrees to each side with a gentle lift.' },
  { name: 'Push in', patch: { path: 'Dolly', drift: .25, push: .31, intro: 0, breath: 0 },
    description: 'Roll in to 38% of the starting distance and return.' },
  { name: 'High jib', patch: { path: 'Crane', drift: .2, crane: 38, intro: 0, breath: 0 },
    description: 'Rise through a long arc above the target and ease down.' },
  { name: 'Slow orbit', patch: { path: 'Orbit', drift: .1, bankGuard: 100, bankSpace: .4, bankLookahead: 10, intro: 0, breath: 0 },
    description: 'Circle the target in just over a minute with bank clearance.' },
  { name: 'Waterline', patch: { ...diveDefaults, diveEnabled: true },
    description: 'Glide through the waterline and hold below the surface. Keep the current aim and motion path.' },
  { name: 'River view', patch: {}, resolve: riverShot, matches: s => matchesRecipe(s, riverShot(s)),
    description: 'Aim across the upper channel. The upstream river must be enabled to see water here.' },
  { name: 'Print view', patch: { ...overhead, frameRadius: 2.8, frameX: -.3, frameY: .15, frameZ: 2.55, frameYaw: 1, framePitch: 88 },
    description: 'Look down at the pool from 2.8 metres. Keep the current lens and focus.' },
]
