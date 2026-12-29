import { darkroomKeys } from '@waterfallsim/studio/scene/darkroom-programs'
import { lensKeys } from '@waterfallsim/studio/scene/lens'
import { activeProfile, activeFilter } from '@waterfallsim/studio/scene/lens-profiles'
import { philterKeys, displayActive } from '@waterfallsim/studio/scene/philter'
import { textureIds } from '@waterfallsim/studio/scene/settings'
import { textureKeys } from '@waterfallsim/studio/scene/texture-programs'
import { sendKey } from '@waterfallsim/studio/scene/zone-effects'
import { zones } from '@waterfallsim/studio/scene/zones'
import { gripKeys } from '@waterfallsim/studio/ui/motion-layout'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const imageApps = [
  defineApp({
    id: 'lens',
    group: 'Video',
    element: 'lens-controls',
    keys: lensKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'readTargetDistance', 'watchVideo'],
    active: (s) =>
      activeProfile(s) !== 'Original' ||
      activeFilter(s) !== 'None' ||
      s.lensMm ||
      s.followFocus ||
      (s.aperture && textureIds.indexOf(s.look) >= 2)
        ? 'Lens'
        : '',
  }),
  defineApp({
    id: 'grip',
    group: 'Video',
    element: 'grip-hand',
    keys: gripKeys,
    needs: ['windowLive', 'windowRig'],
    active: (s) => (s.diveEnabled ? 'Waterline' : s.path !== 'Manual' ? s.path : s.breath ? 'Sway' : ''),
  }),
  defineApp({
    id: 'textures',
    group: 'Video',
    element: 'texture-studio',
    keys: textureKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'watchVideo'],
    active: (s) => s.look,
  }),
  defineApp({
    id: 'darkroom',
    group: 'Video',
    element: 'darkroom-studio',
    keys: darkroomKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => {
      if (s.filmBypass || !s.filmWet) return ''
      if (s.grain || s.contrast !== 1 || s.localContrast || (s.stock !== 'Neutral' && s.filmMix)) return 'Film'
      return s.halation && zones.some((z) => s[sendKey('halation', z)]) ? 'Halation' : ''
    },
  }),
  defineApp({
    id: 'philter',
    group: 'Video',
    element: 'philter-studio',
    keys: philterKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (displayActive(s) ? s.filter : ''),
  }),
] as const
