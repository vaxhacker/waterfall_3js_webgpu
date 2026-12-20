import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/scene-search'
      export { searchTours } from './src/sim/tour-search'
      export { tours } from './src/sim/tours'
      export { preset, presets } from './src/sim/settings'
      export { sceneTags } from './src/sim/tags'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  platform: 'node',
  format: 'esm',
  write: false,
})
const {
  preset,
  presets,
  sceneCatalog,
  sceneFilter,
  sceneTags,
  settingTags,
  tagKey,
  toggleTag,
  searchTours,
  tours,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const names = (query) => sceneCatalog.filter(sceneFilter(query)).map(({ name }) => name)
const shows = (query) => searchTours(tours, query).map(({ name }) => name)

test('every preset has searchable labels and resolves by title without changing its gallery ID', () => {
  assert.equal(sceneCatalog.length, presets.length)
  const titles = new Set(presets.map(({ name }) => name))
  for (const key of Object.keys(sceneTags)) assert.ok(titles.has(key), key)
  for (const [index, scene] of sceneCatalog.entries()) {
    assert.equal(scene.name, presets[index].name)
    assert.ok(scene.tags.length > 0, scene.name)
    assert.deepEqual(names(scene.name), [scene.name])
    const keys = scene.tags.map(tagKey)
    assert.equal(new Set(keys).size, keys.length, scene.name)
    for (const key of keys) {
      assert.ok(key.length > 1)
      assert.ok(sceneFilter(key)(scene), `${scene.name} missing ${key}`)
    }
  }
})

test('preset search combines words and exact tags across case, accents, punctuation and camera settings', () => {
  assert.deepEqual(names('LUNAR falls'), ['Lunar Falls'])
  assert.ok(names('ferrymans toll').includes('The Ferryman’s Toll'))
  assert.ok(names('skogafoss iceland').includes('Skógafoss'))
  assert.ok(names('#ice #night cathedral').includes('Ice Cathedral'))
  assert.ok(names('85mm #fire').includes('Keeper of the Coals'))
  assert.ok(names('slow motion birds').includes('Scarlet in Profile'))
  assert.ok(names('rain #night').includes('Lantern Hollow'))
  assert.ok(names('#myst #water-wheel').includes('The Saltfern Mill'))
  assert.ok(names('#growth #vines').includes('The Sunken Forum'))
  assert.ok(names('#growth #foxfire').includes('Cubensis Cathedral'))
  assert.ok(names('#electronica #100bpm').includes('100% Electronica'))
  assert.ok(names('#reverse #plasma').includes('Negative Time'))
  assert.ok(!names('#fire').includes('Firefly Garden'))
  assert.ok(names('#blue-hour').includes('Ember Grotto'))
  assert.ok(names('after dark').includes('Breakfast at 3 AM'))
  assert.ok(names('osrs').includes('The Ferryman’s Toll'))
  assert.equal(names('').length, presets.length)
})

test('preset tag buttons intersect the typed query and remove only their own filter', () => {
  const query = toggleTag('winter #ice', 'Blue hour')
  assert.equal(query, 'winter #ice #blue-hour')
  assert.equal(toggleTag(query, 'Ice'), 'winter #blue-hour')
  assert.equal(toggleTag('#ICE #ice', 'ice'), '')
  assert.equal(toggleTag('#iceberg', 'ice'), '#iceberg #ice')
})

test('references and alternate spellings find the requested setting, location and musical style', () => {
  assert.deepEqual(names('portland #oregon'), ['Multnomah Falls', 'Latourell Falls'])
  assert.ok(names('Columbia River Gorge').includes('Multnomah Falls'))
  assert.ok(names("elmer's glue").includes('Porcelain Thread'))
  assert.ok(names('marijuana #cannabis').includes('Hemp Garden'))
  assert.ok(names('#myst #sleeper').includes('The Clockmaker’s Well'))
  assert.ok(names('classic #skybox').includes('Soft Reset'))
  assert.ok(names('nintendo 64').includes('Dial-Up Paradise'))
  assert.ok(names('#glare #flare').includes('The Aperture Opens'))
  assert.ok(names('#music #chant #Thai').includes('Lanterns after Rain'))
  assert.ok(names('#D.M.T. #carrier').includes('Prism Tide'))
  assert.ok(names('#big-beat #euclidean').includes('Into K-Space'))
  assert.deepEqual(names('K Space'), names('#k-space'))
})

test('tour search finds named inspirations and ranks dedicated shows before shared shots', () => {
  assert.deepEqual(searchTours(tours, ''), tours)
  for (const tour of tours) assert.equal(shows(tour.name)[0], tour.name)
  for (const [query, title] of [
    ['MYST', 'The Meridian Isles'],
    ['#myst #water-wheel', 'The Meridian Isles'],
    ['#myst clockmaker’s', 'The Meridian Isles'],
    ['F.S.O.L.', 'Environments'],
    ['#future-sound-of-london', 'Environments'],
    ['#Julia', 'Fractal Fever'],
    ['#glitch', 'Signal damage'],
    ['Androcell', 'Other Frequencies'],
    ['Infected Mushroom #the-other-side', 'Other Frequencies'],
    ['Adult Swim', 'Other Frequencies'],
    ['#chant Gregorian', 'Other Frequencies'],
    ['#K-space', 'Into K-Space'],
    ['#dmt #carrier', 'Divine Moment of Truth'],
    ['Boards of Canada', 'Committees of Manitoba'],
    ['Bastion', 'The Orchard Above the Storm'],
    ['Hotline Miami', 'Hotline Broward County'],
    ['#OSRS', 'The Bell of Briarfall'],
    ['Bản Giốc-Detian', 'Twenty falls'],
  ])
    assert.equal(shows(query)[0], title, query)
  assert.ok(shows('After Dark').includes('Midnight desktop'))
  assert.ok(shows('#matrix').includes('After Hours'))
})

test('saved tours match real cue overrides and require combined tags on a single shot', () => {
  const base = preset(0)
  const scene = presets[0].name
  const saved = {
    name: 'Environments',
    loop: false,
    cues: [
      { scene, settings: { ...base, fire: true, julia: 0 } },
      { scene, settings: { ...base, fire: false, julia: 0.72 } },
    ],
  }
  assert.deepEqual(searchTours([saved], 'environ #Julia'), [saved])
  assert.deepEqual(searchTours([saved], '#fire'), [saved])
  assert.deepEqual(searchTours([saved], '#fire #Julia'), [])
  assert.deepEqual(searchTours([saved], 'FSOL'), [])
  assert.equal(sceneFilter('#julia')(sceneCatalog[0]), false)
})

test('growth tags distinguish live foliage from dormant controls', () => {
  const bare = { ...preset(0), mossCover: 0, vineDensity: 0, vineDrop: 0, fungus: 0, growSeconds: 0 }
  for (const key of ['ivy', 'flowers', 'moss', 'foxfire', 'regrowth'])
    assert.ok(!settingTags(bare).includes(key), key)
  const grown = {
    ...bare,
    foliage: true,
    vineDrop: 0.3,
    vineFruit: 0.5,
    mossCover: 1.3,
    lichen: 0.2,
    fungus: 0.3,
    fungusGlow: 1,
    growSeconds: 20,
    growCycle: 1,
  }
  for (const key of ['ivy', 'hanging vines', 'flowers', 'moss', 'lichen', 'foxfire', 'regrowth'])
    assert.ok(settingTags(grown).includes(key), key)
  assert.ok(!settingTags({ ...grown, foliage: false }).includes('ivy'))
})

test('preset tags follow active controls and omit dormant planet, weather and liquid choices', () => {
  const basic = preset(0)
  const base = settingTags(basic)
  assert.ok(base.includes('Water'))
  assert.ok(settingTags({ ...basic, fallDirection: 0 }).includes('suspended'))
  assert.ok(settingTags({ ...basic, backdrop: 'Matrix rain' }).includes('terminal'))
  assert.ok(settingTags({ ...basic, pipes: 1 }).includes('screensaver'))
  assert.ok(settingTags({ ...basic, pipes: 1 }).includes('manifold'))
  const aquarium = settingTags({ ...basic, aquarium: 1 })
  for (const key of ['aquarium', 'underwater', 'fish', 'shoals']) assert.ok(aquarium.includes(key), key)
  for (const key of ['planet', basic.planetType, 'lightning', basic.liquidB, 'campfire', 'mushrooms'])
    assert.ok(!base.includes(key), key)
  const edited = settingTags({
    ...basic,
    planet: 12,
    planetType: 'Mars',
    liquidMix: 30,
    fire: true,
    lightning: 33,
    fungi: 5,
    fish: 7,
    lensMm: 85,
    whirlSpeed: -3,
    shutter: 0.15,
  })
  for (const key of [
    'planet',
    'Mars',
    'Honey',
    'campfire',
    'lightning',
    'mushrooms',
    'fish',
    '85mm',
    'telephoto',
    'whirlpool',
    'long exposure',
  ])
    assert.ok(edited.includes(key), key)
})
