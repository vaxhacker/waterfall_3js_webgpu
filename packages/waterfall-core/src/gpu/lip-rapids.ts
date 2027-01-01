import { lipDraft } from '@waterfallsim/studio/scene/channel'
import { lipCut } from '@waterfallsim/studio/scene/lip-cut'
import { lipStoneCount } from '@waterfallsim/studio/scene/lip-plan'
import { lipSites, type LipSite } from '@waterfallsim/studio/scene/lip-rapids'
import type { RockPose } from '@waterfallsim/studio/scene/placed-rocks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { PlacedStones, standRocks } from '@waterfallsim/studio/graphics/placed-rocks'

function lipPose(site: LipSite, draft: number): RockPose {
  const { shape, x, y, z, yaw, top, wide, deep } = site
  const { wide: w, high: h, deep: d } = lipCut(site)
  const root = Math.max(0.43, deep * 1.35, draft + 0.16)
  return {
    shape,
    material: 'Slate',
    yaw,
    x,
    y: y + (top - root) / 2,
    z,
    size: 1,
    form: [wide / w, (top + root) / (2 * h), deep / d],
  }
}

export const noLipStones = new Float32Array(lipStoneCount * 8)

/** The river's boulders share the bank material and stay out of the pool's
 * height field. Their six places don't consume any of Boulder's eight. */
export class LipStones extends PlacedStones {
  readonly footprints = new Float32Array(noLipStones.length)
  private key = ''
  update(s: Settings) {
    const draft = lipDraft(s)
    const key = [
      s.lipRocks,
      s.lipPlan,
      s.lip,
      s.waterfallShape,
      s.fallStrength,
      s.riverEnabled,
      s.riverGrade,
      s.riverWidth,
      s.riverLength,
      s.meander,
      s.riverDepth,
      draft,
    ].join('/')
    if (key === this.key) return
    this.key = key
    const sites = lipSites(s)
    this.footprints.fill(0)
    const poses = sites.map((site, i) => {
      const { peak, skew } = lipCut(site)
      this.footprints.set([site.u, site.d, site.lane, site.deep, site.top, ...peak, skew], 8 * i)
      // The river bed deepens behind the sill. Extend the foot into it.
      const t = site.d / 2.9
      return lipPose(site, s.riverEnabled ? draft + (s.riverDepth - draft) * t * t * (3 - 2 * t) : 0.28)
    })
    const [shapes, instances] = standRocks(poses)
    sites.forEach(({ slot }, i) => {
      // Mark lip stones for sill wetting. Keep the scan phase tied to
      // the slot so hiding a rock cannot repaint its neighbours.
      instances[16 * i + 13] = -2
      instances[16 * i + 15] = 1.7 + slot
    })
    this.place(shapes, instances)
  }
}
