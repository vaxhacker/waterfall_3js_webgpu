import { dropletKeys } from '@waterfallsim/studio/scene/drop-programs'
import { headworksKeys } from '@waterfallsim/studio/scene/headworks-design'
import { blendNames, shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { calderaFireKeys, calderaKeys, galliumKeys } from '@waterfallsim/studio/scene/material-studio'
import { mistfallDials } from '@waterfallsim/studio/scene/mistfall'
import { fallsLook } from '@waterfallsim/studio/scene/real-falls'
import { resortKeys } from '@waterfallsim/studio/scene/resort'
import { ripplezKeys } from '@waterfallsim/studio/scene/ripples'
import { syrupShare } from '@waterfallsim/studio/scene/syrup'
import { curtainKeys } from '@waterfallsim/studio/scene/whitewater'
import { designerKeys } from '@waterfallsim/studio/ui/designer-programs'
import { floodKeys } from '@waterfallsim/studio/ui/flood-cycle'
import { foamAppKeys } from '@waterfallsim/studio/ui/foam-settings'
import { icicleKeys } from '@waterfallsim/studio/ui/ice-forms'
import { liquidKeys, walkerKeys } from '@waterfallsim/studio/ui/liquid-programs'
import { chromaKeys } from '@waterfallsim/studio/ui/motion-layout'
import { riverKeys } from '@waterfallsim/studio/ui/river-settings'
import { sphereKeys } from '@waterfallsim/studio/ui/spheres-layout'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { underwaterApp } from '@waterfallsim/studio/ui/underwater-app'
import { fathomzApp } from '@waterfallsim/studio/ui/fathomz-app'
import { muddApp } from '@waterfallsim/studio/ui/mudd-app'
import { toxicApp } from '@waterfallsim/studio/ui/toxic-app'
import { debrisApp } from '@waterfallsim/studio/ui/debris-app'
import { hydroApp } from '@waterfallsim/studio/ui/hydro-app'
import { stokesKeys } from '@waterfallsim/studio/scene/stokes'
import { tensionApp } from '@waterfallsim/studio/ui/tension-app'

export const waterApps = [
  defineApp({
    id: 'designer',
    group: 'Water',
    element: 'waterfall-designer',
    keys: designerKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'readTransit'],
    active: (s) => (s.flow ? 'Water flow' : ''),
  }),
  defineApp({
    id: 'headworks',
    group: 'Water',
    element: 'headworks-studio',
    keys: headworksKeys,
    needs: ['live', 'running', 'preview'],
    active: (s) => (!s.worksEnabled ? '' : s.fallDirection <= 0 ? 'Held' : 'Gate control'),
  }),
  defineApp({
    id: 'flood',
    windowLayout: 'side',
    group: 'Water',
    element: 'flood-studio',
    opaque: true,
    keys: floodKeys,
    needs: ['live', 'running', 'readTime', 'windowRig', 'terrain', 'watchVideo', 'preview'],
    active: (s) => (s.floodEnabled && !s.hardFloor ? 'Flood cycle' : ''),
  }),
  defineApp({
    id: 'river',
    group: 'Water',
    element: 'upstream-river',
    keys: [...riverKeys, 'waterwaySource'],
    needs: ['live', 'preview'],
    active: (s) => (!s.riverEnabled ? '' : s.riverLinked ? 'River channel' : 'Independent river'),
  }),
  defineApp({
    id: 'whitewater',
    group: 'Water',
    element: 'whitewater-studio',
    keys: curtainKeys,
    needs: ['live', 'windowRunning', 'readTime', 'readTransit'],
    active: (s) => (s.flow ? 'Falling water' : ''),
  }),
  defineApp({
    id: 'stacks',
    group: 'Water',
    element: 'stacks-studio',
    opaque: true,
    keys: ['surgePattern'],
    needs: ['scene', 'live', 'sceneName', 'running', 'rig', 'watchVideo', 'readTurn', 'preview'],
    active: (s) => (['Surge', 'Kinds'].includes(fallsLook(s)) ? 'Surges' : ''),
  }),
  defineApp({
    id: 'foam',
    group: 'Water',
    element: 'foam-studio',
    opaque: true,
    keys: foamAppKeys,
    needs: ['live', 'windowRunning', 'readTime', 'preview'],
    active: (s) => (s.flow && s.foam ? 'Pool foam' : ''),
  }),
  defineApp({
    id: 'ripplez',
    group: 'Water',
    element: 'ripplez-studio',
    keys: ripplezKeys,
    needs: ['live', 'watchPool', 'preview'],
  }),
  defineApp({
    id: 'spheres',
    windowLayout: 'side',
    group: 'Water',
    element: 'spheres-studio',
    opaque: true,
    keys: sphereKeys,
    needs: ['live', 'running', 'windowRig', 'scene', 'prepareTerrain', 'readSpheres', 'preview'],
    active: (s) => (s.orbCount >= 0.5 ? 'Suspended spheres' : ''),
  }),
  defineApp({
    id: 'icicle',
    windowLayout: 'side',
    group: 'Water',
    element: 'icicle-studio',
    opaque: true,
    keys: icicleKeys,
    needs: ['live', 'running', 'readTime', 'preview'],
    active: (s) => (s.freeze > 0 ? 'Ice' : ''),
  }),
  underwaterApp,
  fathomzApp,
  muddApp,
  toxicApp,
  hydroApp,
  debrisApp,
  defineApp({
    id: 'stokes',
    group: 'Water',
    element: 'stokes-studio',
    keys: stokesKeys,
    needs: ['live', 'running', 'readTime', 'readTransit', 'terrain', 'preview'],
    opaque: true,
    active: s => stokesKeys.some(key => s[key] > 0) ? 'Current study' : '',
  }),
  tensionApp,
  defineApp({
    id: 'liquid',
    group: 'Water',
    element: 'liquid-mixer',
    keys: liquidKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => blendNames(s).join(' + '),
  }),
  defineApp({
    id: 'gallium',
    group: 'Water',
    element: 'gallium-studio',
    keys: [...galliumKeys.filter((k) => k.startsWith('metal')), 'metalTension'],
    needs: ['live', 'running', 'readTime', 'preview'],
    active: (s) => (shareOf(s, 'Liquid metal') > 0 ? 'Liquid metal' : ''),
  }),
  defineApp({
    id: 'caldera',
    group: 'Water',
    element: 'caldera-studio',
    keys: [...calderaKeys.filter((k) => k !== 'viscosity' && k !== 'fluidity'), ...calderaFireKeys, 'magmaViscosity'],
    needs: ['live', 'running', 'readTime', 'preview'],
    active: (s) => (shareOf(s, 'Magma') > 0 ? 'Magma' : ''),
  }),
  defineApp({
    id: 'walker',
    group: 'Water',
    element: 'walker-house',
    keys: walkerKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => (syrupShare(s) > 0 ? 'Syrup' : ''),
  }),
  defineApp({
    id: 'droplets',
    group: 'Water',
    element: 'droplet-studio',
    keys: dropletKeys,
    needs: ['scene', 'live', 'running', 'readTime'],
    active: (s) => (s.flow && s.spray ? 'Spray' : ''),
  }),
  defineApp({
    id: 'chroma',
    group: 'Water',
    element: 'chroma-flow',
    keys: chromaKeys,
    needs: ['windowLive', 'dye', 'traceRevision', 'running'],
    active: (s) => (s.dyeEnabled && s.riverEnabled ? (s.dyeHold ? 'Held print' : 'Dye') : ''),
  }),
  defineApp({
    id: 'resort',
    group: 'Water',
    element: 'resort-studio',
    keys: resortKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (s.resortEnabled ? 'Swimming pool' : ''),
  }),
  defineApp({
    id: 'farbank',
    group: 'Water',
    element: 'farbank-studio',
    keys: Object.keys(mistfallDials.defaults),
    needs: ['live'],
    opaque: true,
    active: (s) => s.mistfall > 0 ? 'Mistfall' : s.mistfallBankLeft || s.mistfallBankRight ? 'Bank mist' : '',
  }),
] as const
