import type { Settings } from '../settings/settings'

/** The moment of a scene that its library picture shows. */
export const stillTime = (s: Settings) => (s.lightning ? 0.032 : 3.17)
