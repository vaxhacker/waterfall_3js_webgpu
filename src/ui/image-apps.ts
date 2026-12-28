import { keysOf, motion } from '../sim/picture-devices'
import { darkroomKeys } from '../sim/darkroom-programs'
import { lensKeys } from '../sim/lens'
import { activeProfile, activeFilter } from '../sim/lens-profiles'
import { philterKeys, displayActive } from '../sim/philter'
import { textureIds } from '../sim/settings'
import { textureKeys } from '../sim/texture-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { gripKeys } from './motion-layout'
import { defineApp } from './app-definition'

export const imageApps = [
  defineApp({
    id: 'lens',
    group: 'Video',
    element: 'lens-controls',
    keys: [...lensKeys, ...keysOf(motion)],
    needs: ['scene', 'live', 'running', 'readTime', 'readTargetDistance', 'watchVideo'],
    active: (s) =>
      s.lensMotion || s.lensDrag || s.lensRush || s.lensTwirl ||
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
    active: (s) => (s.diveEnabled ? 'Waterline' : s.path !== 'Manual' ? s.path : s.rigShake || s.rigBuzz || s.rigKick ? 'Shake' : s.breath ? 'Sway' : ''),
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
