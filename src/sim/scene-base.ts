import type { Settings } from '@waterfallsim/studio/scene/settings'

export function galleryOn(s: Settings) {
  return !s.hallBypass && s.hallBays > 0
}

/** The outermost active structure chooses the landscape. A gallery can
 * contain a Riveria pool. Bypassing it hands control back to the pool. */
export function sceneBase(s: Settings, pool = s.resortEnabled) {
  if (galleryOn(s)) return s.hallCut >= 2 ? 'gallery' : 'landscape'
  return pool && s.resortReplace ? 'pool' : 'landscape'
}
