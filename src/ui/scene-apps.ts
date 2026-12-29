import { keysOf, emitter, writer } from '../sim/picture-devices'
import { slabKeys } from '../sim/monolith'
import { altarKeys } from '../sim/altar'
import { hallKeys } from '../sim/hall-programs'
import { moonbeamKeys } from '../sim/moonlight'
import { lichenGrows, mossGrows } from '../sim/moss'
import { moteKeys, moteLayers } from '../sim/mote-layers'
import { moteCounts } from '../sim/motes'
import { forecastKeys } from '../sim/regional-weather'
import { skyboxKeys, sunoKeys } from '../sim/skybox-programs'
import { campfireKeys } from './campfire-design'
import { destination } from '../sim/modulation'
import { growroomKeys } from './growroom-settings'
import { hushKeys } from './hush-settings'
import { beamKeys } from './lighting'
import { oldGrowthKeys } from './old-growth-settings'
import { peltKeys } from './pelt-settings'
import { orreryKeys } from './sky-bodies'
import { tinselKeys } from './tinsel-settings'
import { worldKeys, modelIds, modelKeys } from './wrlds-settings'
import { defineApp } from './app-definition'
import { opiumApp } from './opium-app'
import { frondzApp } from './frondz-app'
import { openWideApp } from './open-wide-app'
import { shroomzApp } from './shroomz-app'
import { cliffzApp } from './cliffz-app'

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
  },
  {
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
