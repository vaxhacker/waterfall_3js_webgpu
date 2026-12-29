import { keysOf, dub } from '../sim/picture-devices'
import { routeKeys } from '../sim/video-router'
import { bashKeys } from '../sim/bash-programs'
import { demoKeys, juliaKeys } from '../sim/post-programs'
import { saverKeys, hasSaver } from '../sim/saver-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { defineApp } from './app-definition'
import { videoRackApp } from './video-rack-app'
import { videoEffectsApp } from './video-effects-app'

export const videoApps = [
  defineApp({
    id: 'bash',
    group: 'Video',
    element: 'bash-studio',
    keys: bashKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.bashBypass && s.glitch && zones.some((z) => s[sendKey('glitch', z)]) ? 'Distortion' : ''),
  }),
  defineApp({
    id: 'demo',
    group: 'Video',
    element: 'scene-exe',
    keys: demoKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) =>
      !s.demoBypass && s.demo !== 'Off' && s.demoMix && zones.some((z) => s[sendKey('demoMix', z)]) ? s.demo : '',
  }),
  defineApp({
    id: 'julia',
    group: 'Video',
    element: 'julia-fracter',
    keys: juliaKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.juliaBypass && s.julia && zones.some((z) => s[sendKey('julia', z)]) ? 'Fractal orbit' : ''),
  }),
  defineApp({
    id: 'saver',
    group: 'Video',
    element: 'saver-studio',
    keys: saverKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.saverBypass && hasSaver(s) ? 'Screensaver layers' : ''),
  }),
  videoEffectsApp,
  videoRackApp,
  defineApp({
    id: 'router',
    group: 'Video',
    element: 'video-router',
    keys: [...routeKeys, 'routerBank'],
    needs: ['live', 'scene', 'watchVideo'],
    active: s => s.routerBypass ? 'Bypass' : s.routerRecall ? 'Memory' : s.routerProgram !== 5 || s.routerLever ? 'Live' : s.dubMix && !s.routerMute ? 'Tape' : '',
  }),
  defineApp({
    id: 'videodub',
    group: 'Video',
    element: 'video-dub',
    keys: keysOf(dub),
    needs: ['live', 'watchVideo'],
    active: s => s.dubMix ? s.dubFreeze ? 'Frozen' : 'Delay' : '',
  }),
] as const
