import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The moment of a scene that its library picture shows. */
export const stillTime = (s: Settings, opening = 3.17) => (s.lightning ? 0.032 : opening)
