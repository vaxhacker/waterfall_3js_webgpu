import { keysOf, emitter, writer } from '@waterfallsim/studio/scene/picture-devices'
import { slabKeys } from '@waterfallsim/studio/scene/monolith'
import { altarKeys } from '@waterfallsim/studio/scene/altar'
import { hallKeys } from '@waterfallsim/studio/scene/hall-programs'
import { moonbeamKeys } from '@waterfallsim/studio/scene/moonlight'
import { lichenGrows, mossGrows } from '@waterfallsim/studio/scene/moss'
import { moteKeys, moteLayers } from '@waterfallsim/studio/scene/mote-layers'
import { moteCounts } from '@waterfallsim/studio/scene/motes'
import { forecastKeys } from '@waterfallsim/studio/scene/regional-weather'
import { skyboxKeys, sunoKeys } from '@waterfallsim/studio/scene/skybox-programs'
import { campfireKeys } from '@waterfallsim/studio/ui/campfire-design'
import { destination } from '@waterfallsim/studio/scene/modulation'
import { growroomKeys } from '@waterfallsim/studio/ui/growroom-settings'
import { hushKeys } from '@waterfallsim/studio/ui/hush-settings'
import { beamKeys } from '@waterfallsim/studio/ui/lighting'
import { oldGrowthKeys } from '@waterfallsim/studio/ui/old-growth-settings'
import { peltKeys } from '@waterfallsim/studio/ui/pelt-settings'
import { orreryKeys } from '@waterfallsim/studio/ui/sky-bodies'
import { tinselKeys } from '@waterfallsim/studio/ui/tinsel-settings'
import { worldKeys, modelIds, modelKeys } from '@waterfallsim/studio/ui/wrlds-settings'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { opiumApp } from '@waterfallsim/studio/ui/opium-app'
import { pineKeys } from '@waterfallsim/studio/ui/treez-settings'
import { frondzApp } from '@waterfallsim/studio/ui/frondz-app'
import { openWideApp } from '@waterfallsim/studio/ui/open-wide-app'
import { shroomzApp } from '@waterfallsim/studio/ui/shroomz-app'
import { cliffzApp } from '@waterfallsim/studio/ui/cliffz-app'

export const sceneApps = [
  defineApp({
    id: 'boulder',
    group: 'World',
    element: 'boulder-studio',
    keys: ['rocks'],
    needs: ['live', 'sceneName', 'running', 'preview', 'readTerrain', 'readTransit'],
  }),
  defineApp({
    id: 'growroom',
    group: 'World',
    element: 'growroom-studio',
    keys: growroomKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => (!s.foliage ? '' : s.hemp ? s.hempForm : s.shrubs || s.grass || s.foreground ? 'Banks' : ''),
  }),
  opiumApp,
  frondzApp,
  defineApp({
    id: 'treez',
    group: 'World',
    element: 'treez-studio',
    windowLayout: 'illustrated',
    opaque: true,
    keys: pineKeys,
    needs: ['live', 'watchVideo', 'preview'],
    active: (s) => s.foliage && s.pines && s.palms < 16 ? 'Pines' : '',
  }),
  openWideApp,
  shroomzApp,
  cliffzApp,
  defineApp({
    id: 'entrances',
    group: 'World',
    element: 'entrances-studio',
    opaque: true,
    keys: ['waterwayEntry'],
    needs: ['live'],
    active: (s) => s.waterwayEntry === 'Match' ? '' : s.waterwayEntry,
  }),
  defineApp({
    id: 'oldgrowth',
    windowLayout: 'illustrated',
    group: 'World',
    element: 'old-growth-studio',
    keys: oldGrowthKeys,
    needs: ['live', 'running', 'watchVideo', 'preview'],
    active: (s) => (!s.redwoods ? '' : s.redwoodKind === 'Giant sequoia' ? 'Sequoias' : 'Redwoods'),
  }),
  defineApp({
    id: 'pelt',
    windowLayout: 'illustrated',
    group: 'World',
    element: 'pelt-studio',
    opaque: true,
    keys: peltKeys,
    needs: ['scene', 'origin', 'live', 'running', 'watchVideo'],
    active: (s) => [mossGrows(s) && 'Moss', lichenGrows(s) && 'Lichen'].filter(Boolean).join(' + '),
  }),
  defineApp({
    id: 'hush',
    group: 'World',
    element: 'hush-studio',
    opaque: true,
    keys: hushKeys,
    needs: ['live', 'running', 'watchVideo', 'preview', 'readTerrain', 'readLand'],
    active: (s) => (s.deer ? 'Deer' : ''),
  }),
  defineApp({
    id: 'felis',
    group: 'World',
    element: 'felis-studio',
    opaque: true,
    keys: [],
    needs: ['preview'],
  }),
  defineApp({
    id: 'heydude',
    group: 'World',
    element: 'heydude-studio',
    opaque: true,
    keys: ['horses'],
    needs: ['preview', 'readTerrain', 'readLand'],
    active: (s) => (s.horses ? 'Horses' : ''),
  }),
  defineApp({
    id: 'tinsel',
    group: 'World',
    element: 'tinsel-studio',
    opaque: true,
    keys: tinselKeys,
    needs: ['live', 'running', 'watchVideo', 'preview', 'readTerrain', 'readLand'],
    active: (s) => (s.xmasTrees ? 'Christmas trees' : ''),
  }),
  defineApp({
    id: 'campfire',
    group: 'World',
    element: 'campfire-studio',
    keys: campfireKeys,
    needs: ['live', 'doused', 'preview'],
    active: (s) => (s.fire ? 'Campfire' : ''),
  }),
  defineApp({
    id: 'dryft',
    group: 'World',
    element: 'dryft-studio',
    keys: [...moteKeys, ...keysOf(emitter)],
    needs: ['live', 'running', 'readTime', 'readTransit', 'readQuench', 'readMotes', 'preview', 'rig'],
    active: (s) => {
      const layers = Number(!!s.emitCount) + moteCounts(s).slice(0, moteLayers.length).filter(Boolean).length
      return layers ? (layers === 1 ? '1 layer' : `${layers} layers`) : ''
    },
  }),
  defineApp({
    id: 'altar',
    group: 'World',
    element: 'altar-studio',
    keys: [...altarKeys, ...slabKeys],
    needs: ['live', 'running', 'readTime'],
    active: (s) => (!s.altar ? '' : s.sigil ? s.altarMark : s.altarForm),
  }),
  defineApp({
    id: 'beamz',
    group: 'Sky',
    element: 'beamz-studio',
    keys: beamKeys,
    needs: ['live', 'windowRunning', 'readTime', 'windowRig', 'readTransit', 'watchVideo', 'readClock'],
    active: (s) => {
      const lamps = +!!s.keyPower + +!!s.fillPower + +!!s.rimPower
      return lamps ? (lamps === 1 ? '1 lamp' : `${lamps} lamps`) : ''
    },
  }),
  defineApp({
    id: 'wrlds',
    group: 'World',
    element: 'wrlds-studio',
    opaque: true,
    keys: worldKeys,
    needs: ['live', 'running', 'readTime', 'readSails', 'preview'],
    active: (s) =>
      modelIds
        .filter((model) => s[modelKeys[model]] > 0)
        .map((model) => destination(modelKeys[model]))
        .join(' + '),
  }),
  defineApp({
    id: 'orrery',
    group: 'Sky',
    element: 'orrery-studio',
    keys: orreryKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'windowRig', 'watchVideo'],
    active: (s) => (s.orreryEnabled ? 'Orbital motion' : ''),
  }),
  defineApp({
    id: 'suno',
    group: 'Sky',
    element: 'suno-studio',
    keys: sunoKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => (s.sunlight ? s.sky : ''),
  }),
  defineApp({
    id: 'moonbeamz',
    group: 'Sky',
    element: 'moonbeamz-studio',
    revealFocus: true,
    keys: moonbeamKeys,
    needs: ['live', 'windowRig', 'running', 'readTime', 'watchVideo'],
    active: (s) =>
      (s.orreryEnabled ? s.orreryMoonRadius : s.moon) && s.moonLight ? (s.moonShafts ? 'Moon beams' : 'Moonlight') : '',
  }),
  defineApp({
    id: 'forecast',
    group: 'Sky',
    element: 'local-forecast',
    keys: forecastKeys,
    needs: ['live', 'running', 'readTime', 'readPaces', 'sceneName'],
    active: (s) => (s.weather !== 'Clear' && s.rain ? s.weather : s.lightning ? 'Lightning' : ''),
  }),
  defineApp({
    id: 'skybox',
    group: 'Sky',
    element: 'skybox-studio',
    keys: skyboxKeys,
    needs: ['scene', 'live', 'running', 'watchSky'],
    active: (s) => (s.backdrop === 'Landscape' ? '' : s.backdrop),
  }),
  defineApp({
    id: 'hall',
    group: 'Video',
    element: 'hall-studio',
    keys: hallKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.hallBypass && s.hallBays > 0 ? 'Gallery' : ''),
  }),
  defineApp({
    id: 'lightwriter',
    group: 'World',
    element: 'light-writer',
    keys: keysOf(writer),
    needs: ['scene', 'live', 'watchVideo'],
    active: s => s.penLight ? 'Ribbon' : '',
  }),
] as const
