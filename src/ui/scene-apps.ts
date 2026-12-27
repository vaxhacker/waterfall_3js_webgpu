import { slabKeys } from '../sim/monolith'
import { altarKeys } from '../sim/altar'
import { slabKeys } from '../sim/monolith'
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
    title: 'Boulder',
    group: 'World',
    heading: 'Scene',
    element: 'boulder-studio',
    keys: ['rocks'],
    needs: ['live', 'sceneName', 'running', 'preview', 'readTerrain', 'readTransit'],
    words:
      'boulder bouncer bounce rocks rock stone boulders obstacle object place base pool collision impact strike pile',
    glyph: 'M2 20l3-8 5-3 4 4 3-2 5 9zM10 9l1 6 3-2M12 1v5m4-4-1 5M8 2l1 4',
    tags: ['rocks', 'water', 'impact'],
    use: 'Drag up to eight boulders to the foot of the falls. Each finds its place, and neighbors step aside.',
    lore: 'The survey crew chalked a cross on every stone the river had moved by morning.',
  }),
  defineApp({
    id: 'growroom',
    title: 'Growroom',
    group: 'World',
    heading: 'Scene',
    element: 'growroom-studio',
    keys: growroomKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => (!s.foliage ? '' : s.hemp ? s.hempForm : s.shrubs || s.grass || s.foreground ? 'Banks' : ''),
    words:
      'vegetation greenhouse foliage plants hemp fan leaf leaves grass shrubs forest garden cannabis bank trees weed',
    glyph: 'M12 22v-5M12 17Q3 20 1 13q5 0 8 2Q3 10 4 5q6 4 7 9Q8 6 12 1q4 5 1 13 1-5 7-9 1 5-5 10 3-2 8-2-2 7-11 4Z',
    tags: ['nature', 'plants', 'growth'],
    use: 'Plant the banks, set the canopy and train vines up the scenery.',
    lore: 'A seed lodged in a drainpipe. By May the greenhouse had moved outside.',
  }),
  opiumApp,
  frondzApp,
  openWideApp,
  shroomzApp,
  cliffzApp,
  defineApp({
    id: 'oldgrowth',
    title: 'OLD GROWTH',
    group: 'World',
    heading: 'Scene',
    element: 'old-growth-studio',
    keys: oldGrowthKeys,
    needs: ['live', 'running', 'watchVideo', 'preview'],
    active: (s) => (!s.redwoods ? '' : s.redwoodKind === 'Giant sequoia' ? 'Sequoias' : 'Redwoods'),
    words:
      'old growth redwoods giant redwood sequoia sequoias big trees tall trees forest grove plants trunk bark log heartwood',
    glyph: 'M9 22q1.5-3 1.5-9V2h3v11q0 6 1.5 9M4 22h16M10.5 6 6 8M13.5 5l4.5 2M10.5 10l-3.5 1.5M13.5 9l3.5 1.5',
    tags: ['nature', 'trees', 'wind'],
    use: 'Grow giant redwoods around the falls. Drag the top of the tree to set the height.',
    lore: 'The survey crew ran out of tape at the first branch.',
  }),
  defineApp({
    id: 'pelt',
    title: 'MOSS',
    group: 'World',
    heading: 'Scene',
    element: 'pelt-studio',
    opaque: true,
    keys: peltKeys,
    needs: ['scene', 'origin', 'live', 'running', 'watchVideo'],
    active: (s) => [mossGrows(s) && 'Moss', lichenGrows(s) && 'Lichen'].filter(Boolean).join(' + '),
    words:
      'pelt moss mosses lichen lichens cushion fern sphagnum peat beard crust colony spores overgrowth green stone bark bryophyte placement tideline spray zone ledges walls',
    glyph:
      'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0M12 21.5V9M12 13q-4-.5-4.5-4.5 4 .3 4.5 4.5q.3-4.3 4.5-4.5-.4 4-4.5 4.5M12 17.5q-3-.3-3.5-3.3 3 .2 3.5 3.3 .3-3 3.5-3.3-.4 3-3.5 3.3',
    tags: ['nature', 'moss', 'growth'],
    use: 'Grow moss and lichen on the stone and look at them close by.',
    lore: 'The surveyor marked this rock in 1911. The mark is still under there.',
  }),
  defineApp({
    id: 'hush',
    title: 'HUSH',
    group: 'World',
    heading: 'Scene',
    element: 'hush-studio',
    opaque: true,
    keys: hushKeys,
    needs: ['live', 'running', 'watchVideo', 'preview', 'readTerrain', 'readLand'],
    active: (s) => (s.deer ? 'Deer' : ''),
    words:
      'deer buck stag hart doe hind fawn calf antlers velvet herd whitetail white-tailed red fallow roe animals wildlife watchfulness bank',
    glyph:
      'M9 12.5Q9 10 12 10t3 2.5l-1.3 7Q12 21 10.3 19.5ZM9 12.5 4.5 11Q5.5 14 9.2 14M15 12.5l4.5-1.5q-1 3-4.7 3M10.5 10Q6 8.5 6.5 3M8 7.3 9.5 4M13.5 10Q18 8.5 17.5 3M16 7.3 14.5 4',
    tags: ['nature', 'animals', 'deer'],
    use: 'Place deer on the map and choose a pose for each one.',
    lore: 'The night guard logged footsteps in the shallows. Four sets, all in pairs.',
  }),
  defineApp({
    id: 'tinsel',
    title: 'TINSEL',
    group: 'World',
    heading: 'Scene',
    element: 'tinsel-studio',
    opaque: true,
    keys: tinselKeys,
    needs: ['live', 'running', 'watchVideo', 'preview', 'readTerrain', 'readLand'],
    active: (s) => (s.xmasTrees ? 'Christmas trees' : ''),
    words:
      'christmas tree trees xmas noel tannenbaum weihnachten yule navidad holiday holidays fairy lights string lights baubles bauble ornaments ornament decorations garland beads ribbon star angel bow topper presents gifts toy train fir spruce snow santa advent december',
    glyph: 'M12 1.5V5M12 5 6.5 11H9L4.5 17H19.5L15 11H17.5ZM12 17v5M9 22h6',
    tags: ['nature', 'trees', 'christmas'],
    use: 'Put up to seven Christmas trees on the banks and dress them with lights, baubles and garlands.',
    lore: 'Strung up by the night shift in 1954. Nobody has found the plug.',
  }),
  defineApp({
    id: 'campfire',
    title: 'Campfire',
    group: 'World',
    heading: 'Scene',
    element: 'campfire-studio',
    keys: campfireKeys,
    needs: ['live', 'doused', 'preview'],
    active: (s) => (s.fire ? 'Campfire' : ''),
    words:
      'camp campfire scouting scout bonfire wood campsite visual fireplace embers warmth flames relight douse quench sparks smoke steam',
    glyph: 'M3 21l18-5M3 16l18 5M12 2C13 7 8 7 8 11c-1-1-2-2-2-4-3 5 0 8 6 8s8-5 4-10c0 3-1 4-2 4 0-3-1-5-2-7Z',
    tags: ['nature', 'fire', 'light'],
    use: 'Set the fire, shape the flames and tune the sparks, smoke and steam.',
    lore: 'Troop 32 earned its last badge drying socks in the spray.',
  }),
  defineApp({
    id: 'dryft',
    title: 'DRYFT',
    group: 'World',
    heading: 'Scene',
    element: 'dryft-studio',
    keys: moteKeys,
    needs: ['live', 'running', 'readTime', 'readTransit', 'readQuench', 'readMotes', 'preview', 'rig'],
    active: (s) => {
      const layers = moteCounts(s).slice(0, moteLayers.length).filter(Boolean).length
      return layers ? (layers === 1 ? '1 layer' : `${layers} layers`) : ''
    },
    words:
      'drift dryft cathedral light ether vat particles fog mist haze ash embers cinders pollen fireflies insects gnats glitter flakes motes dust atmosphere vapor vapour plume etherite smoke dusty foggy',
    glyph: 'M8 2h8M9 2v3Q4 8 4 13v8h16v-8q0-5-5-8V2M7 17q2.5-2.5 5 0t5 0M8 13h.1m4-3h.1m3 3h.1',
    tags: ['nature', 'fog', 'particles'],
    use: 'Mix fog, mist, ash, embers, pollen, fireflies and glitter in the ether vat.',
    lore: 'Bottled at the falls. The label says to keep the stopper in on windy days.',
  }),
  defineApp({
    id: 'altar',
    title: 'ALT4R',
    group: 'World',
    heading: 'Scene',
    element: 'altar-studio',
    keys: [...altarKeys, ...slabKeys],
    needs: ['live', 'running', 'readTime'],
    active: (s) => (!s.altar ? '' : s.sigil ? s.altarMark : s.altarForm),
    words: 'altar shrine ritual sigil seal star sculpture temple carving glyph standing stone gold pentagram statue satanic sabbath pagan wiccan santería santeria yemayá yemaya chacmool chac mool monolith slab 2001 candles offerings',
    glyph: 'M2 20h20M4 17h16M5 17V9h14v8M3 9V5h18v4M7 5V3h10v2m-8 8 3-3 3 3-3 3Z',
    tags: ['architecture', 'stone', 'light'],
    use: 'Turn a sculpture, carve a glowing seal or shape a Monolith and light its edges.',
    lore: 'The first rubbing came back blank. The second was still warm.',
  }),
  defineApp({
    id: 'beamz',
    title: 'Beamz',
    group: 'Sky',
    heading: 'Scene',
    element: 'beamz-studio',
    keys: beamKeys,
    needs: ['live', 'windowRunning', 'readTime', 'windowRig', 'readTransit', 'watchVideo', 'readClock'],
    active: (s) => {
      const lamps = +!!s.keyPower + +!!s.fillPower + +!!s.rimPower
      return lamps ? (lamps === 1 ? '1 lamp' : `${lamps} lamps`) : ''
    },
    words:
      'lighting beam key fill rim lamps strips fixtures studio backlit water backlighting haze fluorescent circuits mist flare dimmer color wheel temperature lights spotlight',
    glyph: 'M2 6l4-4 5 5-4 4zM9 12l5 10m-2-13 10 5M11 11l9 9M15 2v4m-2-2h4M4 14v4m-2-2h4',
    tags: ['light', 'lamps', 'waterfall'],
    use: 'Aim the light fixtures and set their colors, spread and flicker.',
    lore: 'Three waterproof lamps from the company night photography kit.',
  }),
  defineApp({
    id: 'wrlds',
    title: 'WRLDS.WRL',
    group: 'World',
    heading: 'Scene',
    element: 'wrlds-studio',
    opaque: true,
    keys: worldKeys,
    needs: ['live', 'running', 'readTime', 'readSails', 'preview'],
    active: (s) =>
      modelIds
        .filter((model) => s[modelKeys[model]] > 0)
        .map((model) => destination(modelKeys[model]))
        .join(' + '),
    words:
      'wrlds vrml wrl sgi irix cosmo siggraph materials finishes original marble jade cobalt obsidian copper chrome arcade arch doorway stairs delta aircraft loggia beacon virtual worlds models temple pavilion orb windmill mill sails jetty towers saucer spacecraft ufo sphere box 3d buildings houses',
    glyph: 'M12 2l8 4.5v11L12 22l-8-4.5v-11zM4 6.5l8 4.5 8-4.5M12 11v11',
    tags: ['vrml', 'models', '3d'],
    use: 'Pick a model, preview its finishes and place it beside the falls.',
    lore: 'Found on a tape marked “valley, do not touch”. Somebody had touched it.',
  }),
  defineApp({
    id: 'orrery',
    title: 'Orrery',
    group: 'Sky',
    heading: 'Scene',
    element: 'orrery-studio',
    keys: orreryKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'windowRig', 'watchVideo'],
    active: (s) => (s.orreryEnabled ? 'Orbital motion' : ''),
    words:
      'planet solar sun moon tide sky orbit position elevation bearing size radius eclipse moonlight antikythera space astronomy stars time of day night dawn dusk',
    glyph: 'M6 9a7 7 0 1 1 5 10M4 16C-5 20 9 8 17 6s6 2-3 7S1 20 2 17M6 5h.1',
    tags: ['sky', 'orbit', 'planets'],
    use: 'Position celestial bodies and set their paths through the sky.',
    lore: 'A brass observatory small enough to carry up the gorge.',
  }),
  defineApp({
    id: 'suno',
    title: 'SunO)))',
    group: 'Sky',
    heading: 'Scene',
    element: 'suno-studio',
    keys: sunoKeys,
    needs: ['live', 'running', 'readTime'],
    active: (s) => (s.sunlight ? s.sky : ''),
    words:
      'suno sun solar sunlight lighting lightmap light map shafts beams god rays volumetric columns shadows ambient sky fill starlight ice crystals halo sundogs pillars rainbow parhelion sunrise sunset morning time of day lights',
    glyph:
      'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M6 11v.3m4-.3v.3M6 14q2 2 4 0M8 2v2m0 16v2M1 5l1.5 1.5M1 19l1.5-1.5M15 7q4 5 0 10M18 4q7 8 0 16',
    tags: ['sky', 'light', 'sun'],
    use: 'Tune daylight, shadows, sun dogs and light through the spray.',
    lore: 'On a clear morning the canteen serves three little suns with breakfast.',
  }),
  defineApp({
    id: 'moonbeamz',
    title: 'Moonbeamz',
    group: 'Sky',
    heading: 'Scene',
    element: 'moonbeamz-studio',
    revealFocus: true,
    keys: moonbeamKeys,
    needs: ['live', 'windowRig', 'running', 'readTime', 'watchVideo'],
    active: (s) =>
      (s.orreryEnabled ? s.orreryMoonRadius : s.moon) && s.moonLight ? (s.moonShafts ? 'Moon beams' : 'Moonlight') : '',
    words:
      'moonbeams moonlight moonbow lunar optics silver glint reflection moonlit mist corona night telescope rainbow lights',
    glyph: 'M13 2a8 8 0 1 0 6 12A7 7 0 0 1 13 2ZM15 15l5 7M11 17l2 5M6 16l-2 6',
    tags: ['sky', 'light', 'moon'],
    use: 'Shape moonlight on the water, shafts in the mist, a lunar ring and the moonbow.',
    lore: 'Returned from the far side with a film canister nobody had loaded.',
  }),
  defineApp({
    id: 'forecast',
    title: 'Local Forecast',
    group: 'Sky',
    heading: 'Scene',
    element: 'local-forecast',
    keys: forecastKeys,
    needs: ['live', 'running', 'readTime', 'readPaces', 'sceneName'],
    active: (s) => (s.weather !== 'Clear' && s.rain ? s.weather : s.lightning ? 'Lightning' : ''),
    words:
      'weather storms rain hail snow blizzard drizzle crosswind gusts precipitation wetness mist lightning thunderstorm wind windy clouds winter',
    glyph: 'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 11.8 1A3.5 3.5 0 0 1 18 16H6ZM9 18l-1 3m5-3-1 3m5-3-1 3',
    tags: ['sky', 'weather', 'rain'],
    use: 'Choose a weather pattern and set the timing and strength of passing storms.',
    lore: 'Your local forecast, broadcast from a blue room above the falls.',
  }),
  defineApp({
    id: 'skybox',
    title: 'SKYYB0X1000',
    group: 'Sky',
    heading: 'Scene',
    element: 'skybox-studio',
    keys: skyboxKeys,
    needs: ['scene', 'live', 'running', 'watchSky'],
    active: (s) => (s.backdrop === 'Landscape' ? '' : s.backdrop),
    words:
      'sky landscape sunset galaxy panorama background horizon cloud haze backdrop digital stars milky way clouds sunrise dawn dusk night',
    glyph: 'M2 5h20v14H2zM2 15l6-5 5 5 4-3 5 4M16 8.5a1 1 0 1 1 0 .1',
    tags: ['sky', 'landscape', 'clouds'],
    use: 'Choose a panorama and set the horizon, cloud cover and atmosphere.',
    lore: 'The hillside rolls away to reveal a shelf of spare horizons.',
  }),
  defineApp({
    id: 'hall',
    title: 'Liminal Spaces',
    group: 'Video',
    heading: 'Scene',
    element: 'hall-studio',
    keys: hallKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.hallBypass && s.hallBays > 0 ? 'Gallery' : ''),
    words: 'architecture rooms liminal hallway backrooms buildings indoors',
    glyph: 'M3 21V3h18v18M3 3l6 5h6l6-5M3 21l6-5h6l6 5M9 8v8m6-8v8',
    tags: ['architecture', 'liminal', 'light'],
    use: 'Arrange corridors, openings and lights around the water.',
    lore: 'The directory lists a pool between floors six and seven.',
  }),
] as const
