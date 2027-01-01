import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/scene-search'
      export { appDirectory, findApps, savedApps } from './packages/waterfall-core/src/ui/app-directory'
      export { appNotes } from './packages/waterfall-core/src/ui/app-notes'
      export * from './packages/waterfall-core/src/sim/scene-finder'
      export * from './packages/waterfall-core/src/sim/tour-search'
      export * from './packages/waterfall-core/src/ui/catalog'
      export { tours } from './packages/waterfall-core/src/sim/tours'
      export { preset, presets, presetView, defaults, materializeFrame } from './packages/waterfall-core/src/sim/settings'
      export { sceneTags } from './packages/waterfall-core/src/sim/tags'
      export { loadStars, toggleStar } from './packages/waterfall-core/src/ui/library-controls'
      export { PinController } from './packages/waterfall-core/src/ui/pins'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  platform: 'node',
  format: 'esm',
  write: false,
})
/** Each number is a copy of the app that has not searched yet. */
function load(copy = 0) {
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}#${copy}`)
}
const {
  appDirectory, findApps, savedApps, appNotes,
  preset,
  presets,
  defaults,
  presetView,
  materializeFrame,
  sceneCatalog,
  sceneFilter,
  sceneFacets,
  sceneSections,
  similarScenes,
  savedSceneNames,
  toggleChoice,
  sceneTags,
  settingTags,
  tagKey,
  toggleTag,
  searchTours,
  tours,
  sceneStarsKey, loadStars, toggleStar, PinController,
} = await load()

test('sparse startup views read the same settings as all editable scenes', () => {
  const keys = Object.keys(defaults)
  for (const [i, scene] of presets.entries()) {
    const view = presetView(i)
    const full = preset(i)
    assert.ok(Object.keys(view).length < keys.length, scene.name)
    assert.equal(Object.keys(full).length, keys.length, scene.name)
    assert.deepEqual(materializeFrame(view), full, scene.name)
    assert.notEqual(view.routes, full.routes)
    assert.equal(Object.getPrototypeOf(full), Object.prototype)
    assert.equal(sceneCatalog()[i].liquid, full.liquid)
    assert.equal(sceneCatalog()[i].gravity, full.gravity)
  }
})

const names = (query) => sceneCatalog().filter(sceneFilter(query)).map(({ name }) => name)
const shows = (query) => searchTours(tours, query).map(({ name }) => name)

test('scene and tour filters use the local names and both parts of a location', () => {
  for (const [query, scene] of [
    ['#niagara-river', 'Niagara · Horseshoe Falls'], ['Onguiaahra', 'Niagara · Horseshoe Falls'],
    ['mosi oa tunya', 'Victoria Falls'], ['Syuungwe na mutitima', 'Victoria Falls'],
    ['#brazil #argentina', 'Iguazú Falls'], ['#hot-spring', 'Steam in the Cedars'],
    ['Hot Springs', 'Yellowstone · Sky Vent'], ['#southern-lights', 'Antarctica · The Black Lead'],
    ['Multnomah Creek', 'Multnomah Falls'], ['Latourell Creek', 'Latourell Falls'],
  ]) assert.ok(names(query).includes(scene), query)
  assert.ok(!names('#northern-lights').includes('Antarctica · The Black Lead'))
  assert.ok(names('#northern-lights').includes('The Field Without Us'))
  assert.deepEqual(names('#north-carolina #dupont'), ['Bridal Veil Falls', 'High Falls', 'Triple Falls', 'Hooker Falls'])
  assert.deepEqual(names('#north-carolina #blue-ridge-parkway'), ['Linville Falls', 'Crabtree Falls'])
  assert.ok(shows('#qualla-boundary').includes('North Carolina Waterfalls'))
  assert.ok(shows('#hot-spring').includes('Water study'))
  assert.ok(shows('#mosi-oa-tunya').includes('Twenty falls'))
})

test('scene filters distinguish visible subjects from dormant controls and collection themes', () => {
  for (const [query, scene] of [
    ['#deer #wildlife', 'Still Deciding About You'], ['#manta-rays #glow', 'The Bottomless Deep End'],
    ['#crystals #moon', 'The Blue Inheritance'], ['#fire', 'Last Watch'],
    ['#multiple-suns', 'The Apricot Sea'], ['#monochrome', 'A Quiet Appetite'],
    ['#sandstone #colonnade', 'The Sunken Forum'], ['#ripples', 'Nothing but Rings'],
    ['#timelapse', 'The River Stops'], ['#music', 'Too Close to Call It a Moon'],
    ['#checkerball', 'After the Test Card'], ['#oscilloscope', 'We Interrupt This River'],
    ['#tesseract', 'Three Windows Past Midnight'], ['#checkerboard', 'Nine Hours per Frame'],
  ]) assert.ok(names(query).includes(scene), query)
  for (const [query, scene] of [
    ['#reef', 'The Other Side of the Lilies'], ['#rowing-boat', 'The Oldest Jellyfish'],
    ['#dye', 'Rinse Until Blue'], ['#flare', 'The Two Operators'], ['#campfire', 'Last Watch'],
    ['#windows-95', 'Somebody Left the Lights On'], ['#checkerball', 'Nine Hours per Frame'],
    ['#tesseract', 'We Interrupt This River'], ['#colour-bars', 'We Interrupt This River'],
  ]) assert.ok(!names(query).includes(scene), query)
  const wall = { ...defaults, hypercube: 1, crtCount: 3, crtFeed: 100, crtPower: 1, crtScope: 100 }
  assert.ok(!settingTags(wall).includes('tesseract'))
  assert.ok(settingTags({ ...wall, crtFeed: 99 }).includes('tesseract'))
  assert.ok(!settingTags({ ...wall, crtPower: 0 }).includes('oscilloscope'))
  assert.ok(!settingTags({ ...defaults, iceGrowth: 1, airTemp: 0 }).includes('timelapse'))
  assert.ok(!settingTags({ ...defaults, fish: 2, seaGlow: 0 }).includes('bioluminescence'))
  assert.ok(shows('#apollo-8').includes('Twelve Reels Home'))
  assert.ok(!names('#apollo-8').includes('Blue Sky, Moon Still Up'))
})

test('Follow the Water tags use the channel and entrance resolved for each shot', () => {
  const stops = tours.find(t => t.name === 'Follow the Water').cues.map(c => c.scene)
  assert.deepEqual(names('#waterway #tiled-canal'), stops.slice(0, 3))
  assert.deepEqual(names('#waterway #liminal-corridor'), stops.slice(3))
  assert.deepEqual(names('#waterway #roman-arch'), stops.slice(1, 4))
  assert.deepEqual(names('#waterway #steel-floodgate'), stops.slice(4))
  assert.ok(!settingTags({ ...defaults, riverEnabled: false, waterwaySource: 'Tiled canal' }).includes('Tiled canal'))
})

test('the Pacific beaches can be found by place and by the surf on a custom coast', () => {
  for (const [place, title] of [['Torrey Pines', 'Torrey Pines Falls'], ['Del Mar', 'Del Mar at Low Tide'],
    ['Encinitas', 'Moonlight Beach Break'], ['La Jolla Shores', 'La Jolla Shores']]) {
    assert.ok(names(place).includes(title), place)
    assert.ok(names('#ocean #beach').includes(title), title)
  }
  assert.ok(shows('Pacific').includes('Where the Falls Meet the Pacific'))
  const s = { ...preset(0), region: 'Lake cliff', beachWidth: 5, oceanSwell: .25 }
  for (const tag of ['coast', 'breakers']) {
    assert.ok(settingTags(s).includes(tag))
    assert.ok(!settingTags({ ...s, cityBasin: 1 }).includes(tag))
  }
})

test('the same spelling variants find Synesthesia in both libraries', () => {
  const series = tours.find(t => t.name === 'Synesthesia').cues.map(c => c.scene)
  for (const query of ['synesthesia', 'synethesia', 'synaesthesia']) {
    assert.deepEqual(names(query), series)
    assert.equal(shows(query)[0], 'Synesthesia')
  }
  assert.equal(shows('color sidechain')[0], 'Synesthesia')
  assert.deepEqual(names('#color-sidechain'), series)
  assert.deepEqual(names('#synesthesia #trigger'), ['Through the Spokes'])
})

test('every preset has searchable labels and resolves by title without changing its gallery ID', () => {
  assert.equal(sceneCatalog().length, presets.length)
  const titles = new Set(presets.map(({ name }) => name))
  for (const key of Object.keys(sceneTags)) assert.ok(titles.has(key), key)
  for (const [index, scene] of sceneCatalog().entries()) {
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
  assert.ok(names('rain #night').includes('The Drowned Arcade'))
  assert.ok(names('#water-wheel #jetty').includes('The Mill Without a Key'))
  assert.ok(names('#growth #vines').includes('The Sunken Forum'))
  assert.ok(names('#growth #foxfire').includes('Cubensis Cathedral'))
  assert.ok(names('#electronica #100bpm').includes('300% Electronica'))
  assert.ok(names('#reverse #plasma').includes('The Floor Drops Out'))
  assert.ok(!names('#fire').includes('Firefly Garden'))
  assert.ok(names('#blue-hour').includes('Ember Grotto'))
  assert.ok(names('after dark').includes('Breakfast at 3 AM'))
  assert.ok(names('osrs').includes('The Ferryman’s Toll'))
  assert.equal(names('').length, presets.length)
})

test('WRLDS search finds the form and finish visible in the scene', () => {
  assert.deepEqual(names('jade loggia'), ['Towers on 28.8'])
  assert.deepEqual(names('#vrml #copper #beacon'), ['The Windmill Demo'])
  assert.deepEqual(names('#vrml #cobalt #beacon'), ['Low Battery, High Water'])
  assert.ok(names('#arcade #marble').includes('Nine Hours per Frame'))
  assert.ok(names('#doorway #wrlds-wrl').includes('Annex D'))
  assert.deepEqual(names('#delta #aircraft'), ['Space Two'])
  assert.deepEqual(names('#saucer #chrome'), ['Somebody Left the Lights On'])
  assert.ok(!names('#saucer').includes('Space Two'))
  const unpainted = { ...defaults, vrTemple: 1, vrTempleFinish: 2, vrInlay: 0 }
  assert.ok(!settingTags(unpainted).includes('Jade'))
  assert.ok(!settingTags({ ...unpainted, vrInlay: 100, vrTemple: 0 }).includes('Jade'))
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
  for (const query of ['tiered pool', 'upper pool', 'plunge pool']) {
    assert.ok(names(query).includes('Multnomah Falls'))
    assert.ok(names(query).includes('Closed Until the Thaw'))
  }
  assert.ok(names("elmer's glue").includes('Porcelain Thread'))
  assert.ok(names('marijuana #cannabis').includes('Hemp Garden'))
  assert.deepEqual(names('#hemp-forest #sativa'), ['Sativa at Sundown'])
  assert.deepEqual(names('#hemp #indica'), ['Indica in the Mist'])
  assert.deepEqual(names('#northern-lights #trichomes'), ['Northern Lights in Bloom'])
  assert.equal(names('#hemp-forest #resin').length, 6)
  assert.ok(names('#water-wheel #forge').includes('The Drowned Forge'))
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
    ['#water-wheel #jetty', 'Disk Two'],
    ['Legowelt', 'Night Glass FM'],
    ['#field-recorder #scene-ir', 'Night Glass FM'],
    ['Below the pier', 'Night Glass FM'],
    ['F.S.O.L.', 'Environments'],
    ['F.S.O.M.', 'Future Sound of Manchester'],
    ['#Manchester #live-grains', 'Future Sound of Manchester'],
    ['Brin Eo', 'Neon Current'],
    ['Perihelion', 'Neon Current'],
    ['#future-sound-of-london', 'Environments'],
    ['#Julia', 'Fractal Fever'],
    ['Air 10000 Hz Legend', 'Reverse Label'],
    ['Metalheadz', 'Reverse Label'],
    ['Deluxe Paint', 'Reverse Label'],
    ['#double-rainbow', 'After Rain'],
    ['#sidechain #bass', 'Music in Three Colours'],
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
  assert.ok(shows('FSOL').includes('Future Sound of Manchester'))
})

test('search still finds the scenes of a retired tour and any shows that play them', () => {
  assert.ok(names('#matrix').includes('Green Screen at the End of the World'))
  assert.ok(!shows('#matrix').includes('After Hours'))
  assert.ok(names('Elden Ring').includes('A Crown for the Deep'))
  assert.ok(names('Moonfall').includes('The Drowned Choir'))
  assert.ok(shows('Moonfall').includes('Macro Sessions'))
  assert.ok(!shows('Moonfall').includes('Moonfall'))
})

test('both search indexes can be built in small steps, so the first letter has nothing left to read', async () => {
  // Count every look at a shot, or at the name and options of a setting.
  const counted = async (copy) => {
    const app = await load(copy)
    const looks = { shots: 0, settings: 0 }
    const watch = (object, key, kind) => {
      const value = object[key]
      Object.defineProperty(object, key, { configurable: true, enumerable: true, get() {
        looks[kind]++
        return value
      } })
    }
    for (const tour of app.tours) for (const cue of tour.cues) watch(cue, 'scene', 'shots')
    for (const key of Object.keys(app.choices)) watch(app.choices, key, 'settings')
    const during = (kind, work) => {
      looks[kind] = 0
      const result = work()
      return [looks[kind], result]
    }
    return { app, during }
  }
  const steps = async (copy, kind, step, search, after) => {
    const { app, during } = await counted(copy)
    let more = true
    let most = 0
    let taken = 0
    for (; more && taken < after; taken++) {
      const [looks, left] = during(kind, () => app[step]?.() ?? false)
      more = left
      most = Math.max(most, looks)
    }
    const [looks, found] = during(kind, () => search(app))
    return { taken, most, looks, found }
  }
  const kinds = [
    ['shots', 'indexNextShot', (app) => app.searchTours(app.tours, 'n').map(({ name }) => name)],
    ['settings', 'indexNextSetting', (app) => app.searchSettings('w', app.defaults)],
  ]
  let copy = 1
  for (const [kind, step, search] of kinds) {
    const whole = await steps(copy++, kind, step, search, 0)
    assert.ok(whole.looks > 50, `${whole.looks} looks at the ${kind} without any steps`)
    const all = await steps(copy++, kind, step, search, Infinity)
    assert.equal(all.looks, 0, `looks at the ${kind} for the first letter, after ${all.taken} steps`)
    assert.ok(all.most < 10, `${all.most} looks at the ${kind} in one step`)
    // Someone may type before the steps are through.
    const some = await steps(copy++, kind, step, search, presets.length + 100)
    assert.deepEqual(all.found, whole.found, kind)
    assert.deepEqual(some.found, whole.found, kind)
  }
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
  assert.equal(sceneFilter('#julia')(sceneCatalog()[0]), false)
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
  assert.ok(settingTags({ ...basic, lattice: 1 }).includes('screensaver'))
  assert.ok(settingTags({ ...basic, lattice: 1 }).includes('vector tunnel'))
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

test('filter rows allow alternatives, intersect each other and keep all other rows in the counts', () => {
  const material = sceneSections().find((g) => g.title === 'Material')
  const keys = new Set(sceneSections().flatMap((g) => g.options.map((o) => o.key)))
  assert.equal(
    keys.size,
    sceneSections().reduce((n, g) => n + g.options.length, 0),
  )
  assert.ok(keys.size >= 90)
  assert.ok(material.options.some((o) => o.key === '#spheres'))
  for (const key of keys)
    assert.ok(
      sceneCatalog().some((s) => s.hashtags.has(key)),
      key,
    )
  const selected = new Set(['#spheres', '#mercury', '#night', '#sunset', '#drone'])
  const dry = sceneFacets(selected)
  const match = (s, except) =>
    [['#spheres', '#mercury'], ['#night', '#sunset'], ['#drone']].every(
      (row, i) => except === i || row.some((k) => s.hashtags.has(k)),
    )
  const candidates = sceneCatalog().filter(sceneFilter('a'))
  assert.deepEqual(
    candidates.filter(dry.matches).map((s) => s.name),
    candidates.filter((s) => match(s, -1)).map((s) => s.name),
  )
  const count = dry.counts(candidates)
  for (const [i, title] of ['Material', 'Light', 'Sound'].entries()) {
    for (const { key } of sceneSections().find((g) => g.title === title).options)
      assert.equal(count.get(key), candidates.filter((s) => match(s, i) && s.hashtags.has(key)).length, key)
  }
  const empty = sceneFacets(new Set()).counts([])
  assert.ok([...empty.values()].every((x) => x === 0))
  assert.ok(toggleChoice(selected, '#night').size < selected.size)
  assert.ok(selected.has('#night'))
})

test('all scene suggestions have real shared reasons, finite scores and stable ties without the seed', () => {
  assert.deepEqual(similarScenes(-1), [])
  const highlights = new Map([
    ['Lunar Falls', '#space'],
    ['Ember Grotto', '#cave'],
    ['First Draw', '#maple-syrup'],
    ['Rain on the Desktop', '#screensaver'],
  ])
  for (const scene of sceneCatalog()) {
    const result = similarScenes(scene.index)
    assert.equal(result.length, 24)
    assert.equal(new Set(result.map((r) => r.scene.index)).size, result.length)
    assert.equal(result, similarScenes(scene.index))
    if (highlights.has(scene.name))
      assert.ok(result[0].scene.hashtags.has(highlights.get(scene.name)), scene.name)
    for (const [i, item] of result.entries()) {
      assert.notEqual(item.scene.index, scene.index)
      assert.ok(Number.isFinite(item.score) && item.score > 0)
      if (i) assert.ok(result[i - 1].score >= item.score)
      assert.ok(item.reasons.length > 0 && item.reasons.length <= 3)
      for (const name of item.reasons) {
        assert.ok(scene.hashtags.has(tagKey(name)), name)
        assert.ok(item.scene.hashtags.has(tagKey(name)), name)
      }
    }
  }
})

test('local favorites use titles, discard unknown scenes and tolerate broken storage', () => {
  for (const invalid of ['[invalid', null, '{}', 'false', '["deleted",{},false]'])
    assert.equal(savedSceneNames(invalid).size, 0)
  assert.deepEqual(
    [...savedSceneNames('["Lunar Falls","removed","Lunar Falls","Ember Grotto"]')],
    ['Lunar Falls', 'Ember Grotto'],
  )
  assert.deepEqual(
    [...savedSceneNames('["100% Electronica","300% Electronica"]')],
    ['300% Electronica'],
  )
  // A star for a scene that was taken out says nothing about the one that opens instead.
  assert.equal(savedSceneNames('["The Bronze Meridian"]').size, 0)
})
test('sphere search finds real active drops and the short tour', () => {
  assert.ok(names('#spheres').length >= 8)
  assert.deepEqual(
    names('#spheres'),
    sceneCatalog().filter((s) => preset(s.index).orbCount >= 0.5).map((s) => s.name),
  )
  assert.ok(shows('#spheres').includes('Weightless Records'))
})

test('all Apps have a field guide entry, a unique stable identity and three searchable keywords', () => {
  const { ids } = findApps()
  const names = Object.keys(appDirectory)
  assert.deepEqual(ids.toSorted(), names.toSorted())
  assert.deepEqual(Object.keys(appNotes).sort(), names.toSorted())
  assert.equal(new Set(ids.map(id => appNotes[id].lore)).size, ids.length)
  for (const id of ids) {
    const name = appDirectory[id].title
    const { tags, use, lore } = appNotes[id]
    assert.equal(new Set(tags).size, 3, name)
    assert.ok(use.length > 24 && use.length < 100 && lore.length > 20 && lore.length < 100, name)
    assert.deepEqual(findApps(name).ids, [id], name)
    for (const tag of tags) assert.ok(findApps('#' + tag).ids.includes(id), id + ' ' + tag)
  }
})

test('Apps and scenes share exact hashtags, accent folding and multiword searches', () => {
  assert.deepEqual(findApps('#educational').ids, ['encascada'])
  assert.deepEqual(findApps('education').groups, [[{ label: 'Educational', ids: ['encascada'] }]])
  assert.ok(!findApps('#system').ids.includes('encascada'))
  assert.ok(!('calculator' in appDirectory))
  assert.deepEqual(findApps('waterfall calculator').ids, ['encascada'])
  assert.equal(appDirectory.encascada.group, 'Educational')
  assert.deepEqual(findApps('#editors').groups, [[{ label: 'Editors', ids: ['timeline'] }]])
  assert.equal(appDirectory.timeline.group, 'Editors')
  assert.ok(findApps('#video').ids.includes('timeline'), 'keep the video search tag')
  assert.deepEqual(findApps('#timekeeping').groups, [[{ label: 'Timekeeping', ids: ['orbita'] }]])
  assert.deepEqual(findApps('brin eo #audio').ids, ['brin'])
  assert.deepEqual(findApps('#fire #audio').ids, ['fire'])
  assert.deepEqual(findApps('#light #fire').ids, ['campfire'])
  assert.deepEqual(findApps('#water #stone').ids, ['skip'])
  assert.deepEqual(findApps('spin #tool').ids, ['skip'])
  assert.deepEqual(findApps('fire #fir').ids, [])
  assert.deepEqual(findApps('∞').ids, ['infinity'])
  assert.deepEqual(findApps('slow motion #tool').ids, ['speed'])
  const racks = findApps('eurorack')
  assert.deepEqual(racks.ids, ['videorack', 'lfo'])
  assert.equal(racks.keyword, 'lfo')
  assert.equal(findApps('eurorack', new Set(['videorack'])).keyword, 'videorack')
  assert.deepEqual(findApps('video eurorack').ids, ['videorack'])
})

test('Everyday words find the Apps that do the job', () => {
  for (const [words, ids] of Object.entries({
    music: 'drums infinity agate tekher synth steel didgeridoo bells rainmaker sankyoku chant choir drone brin carrier wf2080 panford',
    drums: 'drums infinity agate tekher', beats: 'drums infinity tekher', singing: 'chant choir', relax: 'drone brin falls',
    'time of day': 'orrery suno', stars: 'orrery skybox', night: 'moonbeamz orrery', lights: 'suno moonbeamz beamz',
    wind: 'forecast', thunder: 'forecast', smoke: 'campfire dryft', volcano: 'caldera', trees: 'growroom', plants: 'growroom opium',
    building: 'wrlds hall', throw: 'splash skip drop', waterfall: 'designer whitewater', width: 'designer',
    brightness: 'color', contrast: 'color darkroom', 'black and white': 'darkroom', vintage: 'darkroom philter', 'depth of field': 'lens',
    painting: 'textures', trippy: 'julia demo', animation: 'grip timeline', faster: 'speed',
    automation: 'lfo sensor input', equalizer: 'mixer', lag: 'widget', 'dark mode': 'interface', preferences: 'interface',
  })) {
    const found = findApps(words).ids
    for (const id of ids.split(' ')) assert.ok(found.includes(id), `${words} should find ${id}`)
  }
})

test('Apps favorites keep catalog order, ignore invalid ids, and narrow every keyword search', () => {
  for (const raw of [null, '', 'broken', '{}', '[1,null,true,{},"unknown","constructor","__proto__"]'])
    assert.equal(savedApps(raw).size, 0)
  const saved = savedApps('["skip","fire","skip","designer","missing"]')
  assert.deepEqual(findApps('', saved).ids, ['designer','skip','fire'])
  assert.deepEqual(findApps('#water', saved).ids, ['designer','skip'])
  assert.deepEqual(findApps('#water', new Set()).ids, [])
})

test('favorites and pinned settings from another tab are kept', (t) => {
  const stored = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => stored.get(key) ?? null, setItem: (key, text) => stored.set(key, text) },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const list = (key) => JSON.parse(stored.get(key))
  for (const [key, decode, [ours, theirs]] of [
    ['waterfallsim.app-stars.v1', savedApps, ['agate', 'skip']],
    [sceneStarsKey, savedSceneNames, [presets[0].name, presets[1].name]],
  ]) {
    let saved = loadStars(key, decode)
    stored.set(key, JSON.stringify([theirs]))
    saved = toggleStar(key, saved, ours, decode)
    assert.deepEqual(list(key), [theirs, ours])
    toggleStar(key, saved, ours, decode)
    assert.deepEqual(list(key), [theirs])
  }
  const panel = Object.assign(new EventTarget(), {
    addController() {},
    hasAttribute: () => false,
    pin(detail) { this.dispatchEvent(new CustomEvent('pin-setting', { detail })) },
  })
  const pins = new PinController(panel)
  pins.hostConnected()
  t.after(() => pins.hostDisconnected())
  stored.set('cascade.pins.v1', '["flow"]')
  panel.pin('gravity')
  assert.deepEqual(list('cascade.pins.v1'), ['flow', 'gravity'])
  panel.pin('gravity')
  assert.deepEqual(list('cascade.pins.v1'), ['flow'])
})
