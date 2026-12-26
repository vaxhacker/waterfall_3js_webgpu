import type { Settings } from '../settings/settings'

/** The outermost active structure chooses the landscape. A gallery can
 * contain a Riveria pool. Bypassing it hands control back to the pool. */
export function sceneBase(s: Settings, pool = s.resortEnabled) {
  if (!s.hallBypass && s.hallBays > 0) return s.hallCut >= 2 ? 'gallery' : 'landscape'
  return pool && s.resortReplace ? 'pool' : 'landscape'
}
