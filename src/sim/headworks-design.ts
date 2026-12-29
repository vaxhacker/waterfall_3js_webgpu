import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const works = defineDials({
  worksGate: [1.65, 'Gate opening', 0, 2.2, 0.01, 'm',
    'Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode.'],
  worksSpeed: [1.65, 'Gate travel', 0.02, 4, 0.01, 'm/s',
    'Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it.'],
  worksWidth: [6.2, 'Clear width', 0.3, 12, 0.05, 'm',
    'Total clear width of the opening across the intake. A broader gate passes more water at the same head.'],
  worksCd: [0.63, 'Discharge coefficient', 0.35, 0.9, 0.01, '',
    'Scale the flow through a submerged gate opening to account for contraction and entrance losses.'],
  worksArea: [44, 'Reservoir area', 8, 650, 1, 'm²',
    'Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes.'],
  worksCrest: [1.42, 'Spill crest', 0.25, 2.1, 0.01, 'm',
    'Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut.'],
  worksSpill: [0, 'Spillway width', 0, 24, 0.1, 'm',
    'Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass.'],
  worksBasin: [82, 'Basin area', 12, 950, 1, 'm²',
    'Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise.'],
  worksSill: [0.08, 'Outlet sill', 0, 1.3, 0.01, 'm',
    'Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently.'],
  worksOutlet: [15, 'Outlet width', 0, 42, 0.1, 'm',
    'Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks.'],
})
export const headworksDefaults = { ...works.defaults, worksEnabled: false, worksDivider: true }
export const headworksKeys = ['worksEnabled', 'worksDivider', ...Object.keys(works.controls)] as const

// Limits are the superstructure opening and the existing flood bands.
// Normal river depth belongs to the bed geometry, independent of gate motion.
export const reservoirLimit = 2.2
export const nominalHead = 1
export const basinLimit = 1.4
export const maxDischarge = 24

export function worksRunning(s: Pick<Settings, 'worksEnabled' | 'fallDirection'>) {
  return s.worksEnabled && s.fallDirection > 0
}

function program(name: string, description: string, valves: Partial<typeof works.defaults>) {
  return { name, description, patch: { ...works.defaults, worksEnabled: true, worksDivider: false, worksSpeed: .48, worksGate: .61, ...valves } }
}

export const hydraulicPrograms = [
  {
    name: 'Rijn · flow divider',
    description: 'Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.',
    patch: { ...headworksDefaults, worksEnabled: true },
  },
  program('Lek · level control', 'A balanced gate near the normal head at a supply of 10.5 m³/s.', {}),
  program('Zeeland · storm barrier', 'Lower the barrier, store the inflow and let the spillway catch the rising water.', {
    worksGate: 0, worksSpeed: .24, worksCrest: 1.32, worksSpill: 18, worksArea: 62, worksBasin: 130,
  }),
  program('IJssel · flood release', 'Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.', {
    worksGate: 1.72, worksWidth: 11, worksSpeed: 2.8, worksArea: 81, worksBasin: 35, worksSill: .25, worksOutlet: 6,
  }),
  program('Maas · millrace', 'A narrow high-speed sluice and shallow receiving basin.', {
    worksGate: .39, worksSpeed: .65, worksWidth: 3.7, worksCd: .69, worksCrest: 1.15,
    worksSpill: 11, worksArea: 16, worksBasin: 19, worksSill: .04, worksOutlet: 31,
  }),
  program('Markermeer · quiet storage', 'A broad upstream buffer and a long, slow tail after a gate movement.', {
    worksGate: .48, worksSpeed: .08, worksWidth: 7.5, worksCrest: 1.72,
    worksArea: 255, worksBasin: 440, worksSill: .14, worksOutlet: 17,
  }),
  program('Rotterdam · isolation', 'Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.', {
    worksGate: 0, worksSpeed: 2.6, worksSpill: 0, worksCrest: 2, worksArea: 30, worksSill: 0, worksOutlet: 24,
  }),
] as const

/** Specific discharge over a level broad crest at critical depth. */
export function weirFlow(width: number, head: number, gravity: number) {
  // At depth y, the available speed is √(2g(H − y)). Maximising squared flow per
  // metre means maximising y²(H − y), whose interior peak is at 2H/3. There v =
  // √(gy), so doubling head multiplies discharge by √8.
  return width * Math.sqrt(gravity) * (2 * Math.max(0, head) / 3) ** 1.5
}

// Qgate/Qfree = 3√3 Cd a/(2H). Use the lower capacity, with a C¹
// quadratic shoulder around equality. A direct H/a crossfade could
// reduce the discharge as the operator lifted the blade.
const band = .08
const crest = 1 + band
const coefficient = 1.5 * Math.sqrt(3)

function capacityRatio(lift: number, cd: number) {
  const k = coefficient * cd
  if (lift <= .5 || k >= crest) return lift * k
  // Entrance losses cease to limit a clear crest. Relax low coefficients
  // over the upper half of travel without introducing a jump at a = H.
  const t = 2 * lift - 1
  return lift * (k + (crest - k) * t * t * (3 - 2 * t))
}

export function gateFlow(head: number, opening: number, width: number, cd: number, gravity: number) {
  if (opening <= 0 || head <= 0) return 0
  const free = weirFlow(width, head, gravity)
  if (opening >= head) return free
  const r = capacityRatio(opening / head, cd)
  if (r >= crest) return free
  if (r <= 1 - band) return free * r
  // In units of free flow the slope here is (crest − r)/(2 × band). It falls from
  // 1 at r = .92 to 0 at 1.08, joining the two limits smoothly. At equal
  // capacities r = 1 the rounded corner passes 98% of free flow.
  return free * (1 - (crest - r) ** 2 / (4 * band))
}

export function gateRegime(head: number, opening: number, cd: number) {
  if (!opening) return 'Closed'
  if (!head) return 'Dry'
  if (opening >= head) return 'Free crest'
  const lift = opening / head
  const r = capacityRatio(lift, cd)
  if (r >= crest) return 'Free crest'
  return r > 1 - band || (lift > .5 && coefficient * cd < crest) ? 'Transition' : 'Sluice'
}
