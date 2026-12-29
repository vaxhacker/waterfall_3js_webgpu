import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

/** Across and half width are thousandths of the channel. Back is in cm,
 * height is a percentage of the cut and yaw is in degrees. */
export interface LipRock {
  across: number
  back: number
  height: number
  width: number
  yaw: number
}
function layout(...rows: [number, number, number, number, number][]): readonly LipRock[] {
  return rows.map(([across, back, height, width, yaw]) => ({ across, back, height, width, yaw }))
}

export const lipLayouts = {
  'Left shelf': layout(
    [-324, 18, 100, 146, 152], [-409, 45, 87, 86, 50], [184, 48, 100, 86, 247],
    [267, 8, 62, 49, 117], [-165, 90, 32, 80, 45], [355, 137, 64, 69, 78],
  ),
  'Split chute': layout(
    [30, 34, 97, 155, 335], [-312, 82, 33, 91, 64], [91, 90, 67, 83, 202],
    [300, 6, 37, 74, 99], [-135, 137, 29, 72, 155], [382, 51, 84, 110, 174],
  ),
  'Scattered stones': layout(
    [294, 142, 58, 106, 76], [-126, 72, 73, 64, 34], [-352, 103, 76, 106, 178],
    [393, 18, 96, 73, 270], [-267, 12, 34, 69, 159], [110, 43, 85, 96, 145],
  ),
}
const original = lipLayouts['Left shelf']
export const lipStoneCount = original.length
export const maxBack = 170

export const brinkDepth = 60
const bank = 495, minGap = 110

/** Open spans in the last 60 cm. Include the full footprint even when
 * the master dial has lowered the waterline cut. */
function* openings(plan: readonly LipRock[], except = -1) {
  let edge = -500
  const front = plan.filter((r, i) => i !== except && r.back <= brinkDepth && r.height)
    .sort((a, b) => a.across - a.width - (b.across - b.width))
  for (const r of front) {
    if (r.across - r.width > edge) yield [edge, r.across - r.width] as const
    edge = Math.max(edge, r.across + r.width)
  }
  if (edge < 500) yield [edge, 500] as const
}

export function lipGap(plan: readonly LipRock[]) {
  let gap = 0
  for (const [left, right] of openings(plan)) gap = Math.max(gap, right - left)
  return gap
}

/** Bank limits for this centre and the inclusive range that would close
 * every remaining chute. Each gap survives if either side keeps minGap. */
export function lipPlacement(plan: readonly LipRock[], i: number) {
  const rock = plan[i]
  if (!rock) throw new RangeError('Select a rock in the lip plan')
  const { width, height } = rock, limit = bank - width
  let first = -limit, last = limit
  for (const [left, right] of openings(plan, i)) {
    if (right - left < minGap) continue
    first = Math.max(first, right - minGap - width + 1)
    last = Math.min(last, left + minGap + width - 1)
  }
  return { limit, blocked: height && first <= last ? { first, last } : undefined }
}

function encode(plan: readonly LipRock[]) {
  return '1' + plan.map(r => [r.across + 500, r.back, r.height, r.width, r.yaw].map(writeLetters).join('')).join('')
}
const start = encode(original)
export function writeLipPlan(plan: readonly LipRock[]) {
  const text = encode(plan)
  return text === start ? '' : text
}

export const lipPresets = Object.entries(lipLayouts).map(([name, plan]) => ({ name, text: writeLipPlan(plan) }))
export const lipName = (text: unknown) => lipPresets.find(p => p.text === text)?.name ?? 'Custom'

/** Keep the whole cut between the banks. A wider cut can move its centre
 * toward midstream. Refuse to close the last chute, even for an instant mid-drag. */
export function adjustLip(plan: readonly LipRock[], i: number, patch: Partial<LipRock>) {
  const next = { ...plan[i]!, ...patch }
  next.width = Math.max(20, Math.min(160, Math.round(next.width)))
  next.height = Math.max(0, Math.min(120, Math.round(next.height)))
  next.yaw = Math.max(0, Math.min(359, Math.round(next.yaw)))
  const limit = bank - next.width
  next.across = Math.max(-limit, Math.min(limit, Math.round(next.across)))
  next.back = Math.max(0, Math.min(maxBack, Math.round(next.back)))
  const changed = plan.map((rock, index) => index === i ? next : rock)
  return lipGap(changed) >= minGap ? writeLipPlan(changed) : undefined
}

/** Links, files and the editor share one canonical, bounded representation. */
export function readLipPlan(text: unknown): readonly LipRock[] {
  if (text === '') return original
  if (typeof text !== 'string' || text.length !== 1 + lipStoneCount * 10) throw Error('Invalid lip layout')
  const plan = original.map((_, i) => {
    const get = (offset: number) => readLetters(text, 1 + i * 10 + offset)
    const across = get(0) - 500, back = get(2), height = get(4), width = get(6), yaw = get(8)
    if (width < 20 || width > 160 || Math.abs(across) + width > bank ||
        back < 0 || back > maxBack || height < 0 || height > 120 || yaw < 0 || yaw > 359)
      throw Error('Invalid lip rock')
    return { across, back, height, width, yaw }
  })
  if (writeLipPlan(plan) !== text || lipGap(plan) < minGap) throw Error('Invalid lip layout')
  return plan
}

export const lipDesignSettings = settingGroup({
  lock: 'Falls & river',
  words: 'lip designer rapids whitewater rocks chute shelf scattered stones smart placement',
  texts: { lipPlan: ['', 'Open Rapids in Waterfall Designer. Choose a layout or use Smart placement to fit the channel. Drag individual rocks to fine-tune the flow.', readLipPlan] },
  dials: defineDials({
    lipFoam: [100, 'Lip foam', 0, 200, 1, '%',
      'Change only the whitewater that breaks around lip rocks. The river and the pool keep their foam.'],
  }),
})
