import type { Settings } from '@waterfallsim/studio/scene/settings'

// The scene a frame or a copy was made from, before an LFO, a morph or a
// device limit changed any of its values. Boulders and shore life read it to
// stay put while the water moves. A frame finds its scene by its prototype,
// so only a full copy has to remember one. The terrain worker loads this file
// and not settings.ts, which holds every scene.
export const authored = new WeakMap<Settings, Settings>()
export function authoredSettings(s: Settings): Settings {
  for (;;) {
    const from = authored.get(s) ?? Object.getPrototypeOf(s) as Settings | null
    if (!from || from.lip === undefined) return s
    s = from
  }
}
