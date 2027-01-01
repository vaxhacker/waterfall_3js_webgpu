/**
 * How a hand moves the parts of the face in the OPEN WIDE window: what each
 * handle sets, and how far its settings move with it.
 */
import { faceParts, facePlace, type FaceLook, type FacePart } from '@waterfallsim/studio/graphics/face-view'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { snap } from '@waterfallsim/studio/ui/press-drag'

/** Where one unit of a setting takes its handle, in pixels right and down. */
export type Lever = readonly [across: number, down: number]

export interface Handle {
  readonly part: FacePart
  readonly name: string
  /** One or two settings. A direction of its own replaces the one that the
   * part has in the picture, where that would lead straight at the viewer. */
  readonly moves: Partial<Record<Parameter, Lever | 'as seen'>>
}
export const faceHandles: readonly Handle[] = [
  { part: 'crown', name: 'Brow height', moves: { maskCrane: 'as seen' } },
  { part: 'cheek', name: 'Cheek volume', moves: { maskCheeks: 'as seen' } },
  { part: 'socket', name: 'Eye size', moves: { maskEyes: 'as seen' } },
  { part: 'gaze', name: 'Divergence and stare', moves: { maskLook: 'as seen', maskPop: [0, 1] } },
  { part: 'tooth', name: 'Asymmetry and overbite', moves: { maskOdd: [1, 0], maskBite: 'as seen' } },
  { part: 'jaw', name: 'Jaw width and length', moves: { maskWidth: 'as seen', maskJaw: 'as seen' } },
]
/** A setting never runs through its whole range in fewer pixels than this. */
const shortest = 130

/** The levers of a handle right now, one for each of its settings. */
export function leversOf({ part, moves }: Handle, s: Settings, look: FaceLook, wide: number, high: number) {
  const place = (key: Parameter, value: number) => {
    const { x, y } = facePlace(faceParts(Object.create(s, { [key]: { value } }) as Settings)[part], look, wide / high)
    return [x * wide, y * high] as const
  }
  return Object.entries(moves).map(([name, move]): Lever => {
    const key = name as Parameter, [, min, max] = controls[key], range = max - min
    let across = 0, down = 0
    if (move === 'as seen') {
      const step = range / 100, from = place(key, Math.max(min, s[key] - step)), to = place(key, Math.min(max, s[key] + step))
      across = (to[0] - from[0]) / (2 * step)
      down = (to[1] - from[1]) / (2 * step)
    } else [across, down] = move
    const long = Math.hypot(across, down) || 1, least = Math.max(1, shortest / range / long)
    return [across * least, down * least]
  })
}

/** How much each lever has to move to bring a handle this far. */
export function pulled(levers: readonly Lever[], across: number, down: number): number[] {
  const [a, b] = levers
  if (!a) return []
  const along = (lever: Lever) => (across * lever[0] + down * lever[1]) / (lever[0] ** 2 + lever[1] ** 2 || 1)
  if (!b) return [along(a)]
  const turn = a[0] * b[1] - a[1] * b[0]
  // Two that point the same way can't be told apart, so each takes its share.
  // One that moves nothing right now stays where it is.
  if (Math.abs(turn) <= .3 * Math.hypot(...a) * Math.hypot(...b)) return [along(a), along(b)]
  return [(across * b[1] - down * b[0]) / turn, (a[0] * down - a[1] * across) / turn]
}

/** What a drag of a handle sets, from the settings that it started with. */
export function pullHandle(handle: Handle, start: Settings, levers: readonly Lever[], across: number, down: number) {
  const by = pulled(levers, across, down)
  return Object.fromEntries((Object.keys(handle.moves) as Parameter[]).map((key, i) => {
    const [, min, max, step] = controls[key]
    return [key, snap(start[key] + by[i]!, min, max, step)]
  })) as Partial<Settings>
}
