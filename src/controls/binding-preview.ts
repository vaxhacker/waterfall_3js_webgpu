import type { Settings } from '@waterfallsim/studio/scene/settings'
import { Router, type Route } from '@waterfallsim/studio/controls/bindings'
import { integer, sourceId, type Profile } from '@waterfallsim/studio/controls/profiles'

/** Run the same attack, threshold latch, curve and release as Test in
 * isolation. A constant input only needs one advance per envelope phase. */
export function previewBinding(profile: Profile, settings: Settings, args: {
  source?: unknown; level?: unknown; holdMs?: unknown; releaseMs?: unknown
}) {
  const source = sourceId(args.source)
  const level = integer(args.level, 'level', 0, 100)
  const holdMs = args.holdMs === undefined ? 4000 : integer(args.holdMs, 'holdMs', 0, 4000)
  const releaseMs = args.releaseMs === undefined ? undefined : integer(args.releaseMs, 'releaseMs', 0, 4000)
  const test = new Router(() => {})
  const links = profile.routes[source] ?? []
  test.routes = { [source]: links }
  test.test(true)
  test.tryInput(source, level / 100)
  test.advance(holdMs / 1000, settings, new Map())
  const percent = (link: Route) => Number((test.signal(link) * 100).toFixed(4))
  const readings = links.map(link => ({ link, held: percent(link) }))
  if (releaseMs !== undefined) {
    test.tryInput('', 0)
    test.advance(releaseMs / 1000, settings, new Map())
  }
  const outputs = readings.map(({ link, held }) => ({
    target: link.target, held, ...(releaseMs !== undefined && { released: percent(link) }),
  }))
  return { source, level, holdMs, releaseMs, outputs }
}
