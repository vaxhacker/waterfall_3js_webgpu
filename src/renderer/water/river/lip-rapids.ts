import { lipDraft } from '../../../simulation/water/river/channel'
import { lipSites, lipStoneCount, type LipSite } from '../../../simulation/water/river/lip-rapids'
import type { RockPose } from '../../../simulation/land/rocks/placed-rocks'
import { rockMesh } from '../../../simulation/land/rocks/rock-shapes'
import type { Settings } from '../../../simulation/settings/settings'
import { PlacedStones, standRocks } from '../../land/rocks/placed-rocks'

// Measure each rotated cut once. The meshes are centred on their unturned
// bounding boxes, so their half heights are independent of yaw.
const cuts = new Map<string, readonly [number, number, number]>()
function cut({ shape, yaw }: LipSite) {
  const key = shape + yaw, had = cuts.get(key)
  if (had) return had
  const { vertices } = rockMesh(shape), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180)
  let wide = 0, high = 0, deep = 0
  for (let i = 0; i < vertices.length; i += 8) {
    const x = vertices[i]!, z = vertices[i + 2]!
    wide = Math.max(wide, Math.abs(c * x + s * z))
    high = Math.max(high, vertices[i + 1]!)
    deep = Math.max(deep, Math.abs(c * z - s * x))
  }
  const result = [wide, high, deep] as const
  cuts.set(key, result)
  return result
}

function lipPose(site: LipSite, draft: number): RockPose {
  const { shape, x, y, z, yaw, top, wide, deep } = site
  const [w, h, d] = cut(site)
  const root = Math.max(.43, deep * 1.35, draft + .16)
  return { shape, material: 'Slate', yaw, x, y: y + (top - root) / 2, z, size: 1,
    form: [wide / w, (top + root) / (2 * h), deep / d] }
}

export const noLipStones = new Float32Array(lipStoneCount * 4)

/** The river's boulders share the bank material and stay out of the pool's
 * height field. Their six places don't consume any of Boulder's eight. */
export class LipStones extends PlacedStones {
  readonly footprints = new Float32Array(noLipStones.length)
  private key = ''
  update(s: Settings) {
    const draft = lipDraft(s)
    const key = [s.lipRocks, s.lip, s.waterfallShape, s.fallStrength, s.riverEnabled, s.riverGrade,
      s.riverWidth, s.riverLength, s.meander, s.riverDepth, draft].join('/')
    if (key === this.key) return
    this.key = key
    const sites = lipSites(s)
    const poses = sites.map((site, i) => {
      this.footprints.set([site.u, site.d, site.lane, site.deep], 4 * i)
      // The river bed deepens behind the sill. Extend the foot into it.
      const t = site.d / 2.9
      return lipPose(site, s.riverEnabled ? draft + (s.riverDepth - draft) * t * t * (3 - 2 * t) : .28)
    })
    this.place(...standRocks(poses))
  }
}
