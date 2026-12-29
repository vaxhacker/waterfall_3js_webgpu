import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'

// These cameras move between the two falls in the compressed scene. Leave
// the weather, materials, water controls and time of day where the player put them.
function view(label: string, hint: string, frameRadius: number, frameYaw: number, framePitch: number,
  frameX: number, frameY: number, frameZ: number, fov: number) {
  const patch = {
    path: 'Manual', frameRadius, frameYaw, framePitch, frameX, frameY, frameZ,
    intro: 0, breath: 0, roll: 0, sensor: 24, profileBypass: true, macroRatio: 0,
    // The field dial stops at 25°. For a tighter angle use a physical lens.
    lensMm: fov < 25 ? Math.round(120 / Math.tan(fov * Math.PI / 360)) / 10 : 0,
    fov: Math.max(25, fov),
    followFocus: true, focus: frameRadius, focusPull: 0, aperture: 0,
  } as const satisfies Partial<Settings>
  return { label, hint, patch }
}

export const multnomahViews = {
  overlook: view('Overlook', 'Take in both falls from across the lower pool.', 12.75, 2.23, -7.9, -.57, 2.54, -.9, 31),
  tiers: view('Both tiers', 'Look down the full drop, from the high rim through the hanging pool to the lower basin.', 10.6, 6, 25, -.56, 2.86, .47, 46),
  upper: view('Upper fall', 'Follow the threads of white water as they strike the basalt.', 4, 10, -9, -.66, 4.23, -3, 34),
  basin: view('Upper pool', 'Follow the surge out of the plunge bowl and around the two rock shelves.', 3.2, -3, 27, -.53, 1.89, -.77, 49),
  outlet: view('Spillway', 'Look downstream as foam gathers into streaks and slips over the lower lip.', 2.65, 158, 38, -.57, 1.85, 1.21, 56),
  arch: view('Benson Bridge', 'Look up through the small arches beneath the deck.', 1.8, 5, -6, -.46, 2.34, 2.15, 29),
  deck: view('On the deck', 'Stand on the crossing with a view along both rails.', .74, 90, 5, -.74, 2.45, 2.15, 52),
  rail: view('Railing', 'Inspect the round concrete balusters and the surface of the parapet.', .5, 23, 4, -.395, 2.46, 2.23, 15),
  moss: view('Wet stone', 'Look for moss at the boundary between damp and dry rock.', 1.43, -14, 6, -1.14, 4.68, -3.14, 32),
  pool: view('Lower pool', 'Watch the short fall fan out and throw spray into the pool.', 4.1, -23, -6, -.48, 1.19, 2.15, 41),
}

const cut = { mode: 'Cut', hold: 7, in: 0, out: 0 } as const
const fade = { mode: 'Fade', hold: 10, in: .65, out: .65 } as const
const spring = { autumn: 6, leafFall: 0, flow: 13.5, mist: 13 }
const scene = 'Multnomah Falls'
export const multnomahCues: ReelCue[] = [
  { scene, ...fade },
  { scene, ...cut, patch: { ...multnomahViews.upper.patch, ...spring } },
  { scene, ...cut, patch: { ...multnomahViews.arch.patch, ...spring } },
  { scene, ...cut, patch: { ...multnomahViews.deck.patch, ...spring } },
  { scene, ...cut, patch: { ...multnomahViews.rail.patch, ...spring } },
  { scene, ...cut, patch: { ...multnomahViews.moss.patch, ...spring } },
  { scene, ...fade, patch: { ...multnomahViews.pool.patch, ...spring } },
  { scene: 'Closed Until the Thaw', ...fade },
]
