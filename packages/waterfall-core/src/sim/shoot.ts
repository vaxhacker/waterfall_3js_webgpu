import { audioPresets } from '@waterfallsim/studio/scene/audio-design'
import { withLiquid } from '@waterfallsim/studio/scene/liquids'
import { once } from '@waterfallsim/studio/scene/once'
import type { ReelScene } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'

// A shot resolves to the same flat control values as a hand-built scene.
// Only timing and transitions belong to the player.
type Patch = Partial<Settings>

/** Save connections the way the editor does. A mapped range always states its
 * strength, and a connection a shot switches off leaves nothing behind. */
export function tidyRoutes<T extends Patch>(s: T): T {
  return s.routes ? tidy({ ...s }) : s
}

function tidy<T extends Patch>(s: T): T {
  if (!s.routes) return s
  const routes: Partial<Record<string, number>> = s.routes
  const live = <V>(bank: object | undefined) => {
    const kept: Record<string, Record<string, V>> = {}
    for (const [key, slots] of Object.entries(bank ?? {})) {
      const on = Object.entries<V>(slots).filter(([bit]) => (routes[key] ?? 0) & Number(bit))
      if (on.length) kept[key] = Object.fromEntries(on)
    }
    return kept
  }
  const routeRanges = live(s.routeRanges)
  const routeAmounts = live<number>(s.routeAmounts)
  for (const [key, slots] of Object.entries(routeRanges))
    for (const bit of Object.keys(slots)) routeAmounts[key] = { [bit]: 1, ...routeAmounts[key] }
  const chainLanes = Object.fromEntries(
    Object.entries(s.chainLanes ?? {}).filter(([key]) => (routes[key] ?? 0) & 16),
  )
  return Object.assign(s, { routeRanges, routeAmounts, chainLanes })
}

export function shoot(base: Patch, tags: string[]) {
  return (
    name: string,
    description: string,
    note: string,
    sound: keyof typeof audioPresets,
    patch: Patch,
    exit: SlideOptions,
    labels: string[] = [],
  ): ReelScene => {
    const material = patch.liquid ?? base.liquid ?? 'Water'
    const options = once(() => tidy({
      ...audioPresets[sound],
      tempo: audioPresets[sound].audioTempo,
      ...withLiquid(material),
      look: 'Ultra photorealistic',
      intro: 0,
      zoomRise: 0,
      foreground: 0,
      leafFall: 0,
      path: 'Drift',
      drift: 0.14,
      push: 0.05,
      aperture: 0,
      ...base,
      ...patch,
    }))
    return {
      name,
      description,
      note,
      tags: [...tags, ...labels],
      exit,
      get options() {
        return options()
      },
    }
  }
}

export const dissolve = (hold: number, seconds = 3, swirl = 0): SlideOptions => ({
  mode: 'Soft morph',
  hold,
  in: seconds * 0.5,
  out: seconds * 0.5,
  feather: 100,
  warp: 6,
  swirl,
})
export const cascade = (hold: number, seconds = 3, warp = 27, swirl = 0): SlideOptions => ({
  mode: 'Cascade morph',
  hold,
  in: seconds * 0.55,
  out: seconds * 0.45,
  feather: 87,
  warp,
  swirl,
  stagger: 48,
})
