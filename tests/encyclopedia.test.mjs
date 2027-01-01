import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  // The pictures on the scale page ask whether the reader wants motion.
  banner: { js: 'const matchMedia = () => ({ matches: true, addEventListener() {} })' },
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/encyclopedia/entry'
      export * from './packages/waterfall-core/src/encyclopedia/index'
      export { contents, topics, places } from './packages/waterfall-core/src/encyclopedia/contents'
      export { find, fold, letterOf } from './packages/waterfall-core/src/encyclopedia/search'
      export { written, earth } from './packages/waterfall-core/src/encyclopedia/timeline'
      export { coasts } from './packages/waterfall-core/src/encyclopedia/land'
      export { workedFor, leapOf } from './packages/waterfall-core/src/encyclopedia/worked'
      export { controls, presets } from './packages/waterfall-core/src/sim/settings'
      export { appDirectory } from './packages/waterfall-core/src/ui/app-directory'
      export { splitLinks, plainText } from './packages/waterfall-core/src/ui/reference/links'
      export { Trail } from './packages/waterfall-core/src/ui/reference/trail'
      export { spread } from './packages/waterfall-core/src/ui/reference/time-lanes'
      export { project, mapWidth, mapHeight } from './packages/waterfall-core/src/ui/reference/robinson'
      export { ScalePage } from './packages/waterfall-core/src/ui/encascada/scale-page'
      export { TrackBar } from './packages/waterfall-core/src/ui/reference/track-bar'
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
  entries, falls, entryOf, isFall, low, high, feet, sayLength, sayFlow, sayFigure,
  subjects, regions, diagrams, formulaNames,
  contents, topics, places, find, fold, letterOf, written, earth, coasts, workedFor, leapOf,
  controls, presets, appDirectory, splitLinks, plainText, Trail, spread, project, mapWidth, mapHeight, ScalePage, TrackBar,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const sections = (entry) => [...entry.text, ...(entry.technical ?? [])]
const paragraphs = (entry) => [entry.summary, ...sections(entry).flatMap(({ text }) => text), ...Object.values(entry.notes ?? {})]
const links = (entry) => paragraphs(entry).flatMap(splitLinks).filter((part) => typeof part !== 'string')
const scenes = new Set(presets.map(({ name }) => name))
const apps = new Set(Object.keys(appDirectory))

test('every article is complete and has a name of its own', () => {
  assert.equal(new Set(entries.map(({ id }) => id)).size, entries.length)
  assert.equal(new Set(entries.map(({ title }) => title)).size, entries.length)
  for (const entry of entries) {
    const { id } = entry
    assert.match(id, /^[a-z]+(-[a-z]+)*$/, id)
    assert.ok(entry.subject in subjects, id)
    assert.ok(entry.summary.length >= 30 && entry.summary.length <= 130, `${id}: summary of ${entry.summary.length}`)
    assert.ok(entry.text.length >= (isFall(entry) ? 2 : 3), `${id}: ${entry.text.length} sections`)
    for (const { title, text, formula } of sections(entry)) {
      assert.ok(title && text.length, `${id}: ${title}`)
      assert.ok(!formula || formulaNames.includes(formula), `${id}: ${formula}`)
      for (const words of text) assert.equal(words, words.trim(), id)
    }
    assert.equal(new Set(sections(entry).map(({ title }) => title)).size, sections(entry).length, `${id}: two sections share a title`)
    if (!isFall(entry)) assert.ok(entry.diagram || entry.scenes?.length, `${id}: nothing to look at`)
  }
  for (const subject of Object.keys(subjects)) assert.ok(entries.some((entry) => entry.subject === subject), subject)
  for (const name of formulaNames) assert.ok(entries.some((entry) => sections(entry).some(({ formula }) => formula === name)), `no article sets out ${name}`)
})

test('the formula above a sum is the one the sum uses', () => {
  const freeFall = (meters) => Math.sqrt(2 * 9.81 * meters)
  const steady = (millimeters) => 9.65 - 10.3 * Math.exp(-0.6 * millimeters)
  for (const [id, title, formula, speed, said] of [
    ['horizontal-falls', 'Four meters of sea', 'free-fall', freeFall(4), '8.9 m/s'],
    ['venta', 'A jump of two meters', 'free-fall', freeFall(2), '6.3 m/s'],
    ['lobe', 'A plunge pool that breathes', 'free-fall', freeFall(20), '71 km/h'],
    ['takakkaw', 'Can water bounce that far?', 'free-fall', freeFall(27), '23 m/s'],
    ['helmcken', 'The weight of a bus', 'free-fall', freeFall(60), '34 m/s'],
    ['kegon', 'What one slab weighs', 'free-fall', freeFall(97), '157 km/h'],
    ['bridalveil', 'How far a breeze carries it', 'drop-speed', steady(1), '4 m/s'],
    // These two work with pushes and weights, and no formula in the book is about those.
    ['cano-cristales', 'Glued on'],
    ['svartifoss', 'A hanging column'],
  ]) {
    const section = sections(entryOf(id)).find((one) => one.title === title)
    assert.equal(section?.formula, formula, `${id}: ${title}`)
    if (!said) continue
    const [figure, unit] = said.split(' ')
    const digits = figure.split('.')[1]?.length ?? 0
    assert.equal((unit === 'km/h' ? speed * 3.6 : speed).toFixed(digits), figure, id)
    assert.ok(section.text.join(' ').includes(said), `${id}: ${said}`)
  }
})

test('every link leads somewhere', () => {
  const reached = new Set()
  for (const entry of entries) {
    for (const { words, target } of links(entry)) {
      const at = target.indexOf(':')
      const [kind, name] = at < 0 ? ['entry', target] : [target.slice(0, at), target.slice(at + 1)]
      const known = {
        entry: () => entryOf(name),
        scene: () => scenes.has(name),
        app: () => apps.has(name),
        control: () => name in controls,
        diagram: () => name in diagrams,
      }[kind]
      assert.ok(known?.(), `${entry.id}: ${words} leads to ${target}`)
      if (kind === 'entry') {
        assert.notEqual(name, entry.id, `${entry.id} leads to itself`)
        reached.add(name)
      }
    }
    for (const id of entry.see) {
      assert.ok(entryOf(id), `${entry.id}: see ${id}`)
      reached.add(id)
    }
    assert.ok(entry.see.length >= 3 && new Set(entry.see).size === entry.see.length && !entry.see.includes(entry.id), `${entry.id}: see also`)
    for (const scene of entry.scenes ?? []) assert.ok(scenes.has(scene), `${entry.id}: no scene ${scene}`)
    // A link that was typed wrongly would be read out as text.
    for (const words of paragraphs(entry)) assert.doesNotMatch(plainText(words), /[[\]]|\]\(|https?:/, entry.id)
  }
  for (const { id } of entries) assert.ok(reached.has(id), `nothing leads to ${id}`)
})

test('sunlight lessons connect the optics experiments, scene controls and reading list', () => {
  const lessons = ['sun-shafts', 'reflected-light', 'water-glitter', 'rendering-light'].map(entryOf)
  assert.equal(new Set(lessons.flatMap(article => article.sources.map(source => source.url))).size, 22)
  assert.deepEqual(lessons.slice(0, 2).map(article => article.diagram), ['haze', 'reflection'])
  for (const query of ['caustics', 'Fresnel', 'pollen', 'god rays']) {
    assert.ok(find(entries, query).some(article => lessons.includes(article)), query)
  }
})

test('Modeling groups the experiments and connects them to field observations', () => {
  const [chapter] = contents('', 'modeling')
  assert.equal(chapter.title, 'Modeling')
  const lessons = chapter.articles
  assert.equal(lessons[0].id, 'model-scale')
  assert.equal(lessons.length, 10)
  for (const entry of lessons) {
    assert.ok(entry.technical?.length, entry.id)
    assert.ok(entry.see.some(id => entryOf(id).subject === 'modeling'), entry.id)
  }
  for (const [query, id] of [
    ['scale model', 'model-scale'], ['Froude', 'model-scale'], ['photographs', 'two-views'],
    ['Euler', 'time-steps'], ['calibration', 'checking-models'], ['air fraction', 'air-fraction'],
  ]) assert.ok(find(lessons, query).includes(entryOf(id)), query)
  for (const fall of ['multnomah', 'victoria', 'iguazu', 'gullfoss']) {
    assert.ok(links(entryOf(fall)).some(({ target }) => entryOf(target)?.subject === 'modeling'), fall)
  }
})

test('every article names its sources', () => {
  for (const { id, sources } of entries) {
    assert.ok(sources.length >= 2, `${id}: ${sources.length} sources`)
    assert.equal(new Set(sources.map(({ url }) => url)).size, sources.length, `${id}: a source twice`)
    assert.ok(new Set(sources.map(({ publisher }) => publisher)).size >= 2, `${id}: one publisher`)
    for (const { title, publisher, url } of sources) {
      assert.ok(title && publisher, `${id}: ${url}`)
      const { protocol, host } = new URL(url)
      assert.ok(/^https?:$/.test(protocol) && host.includes('.'), `${id}: ${url}`)
      assert.doesNotMatch(host, /wikipedia|encarta/, id)
    }
  }
})

// The two groups of real falls, from the first name to the last: their places in the list move
// when a scene is added or taken out before them.
const scenesOfRealFalls = () => {
  const names = presets.map(({ name }) => name)
  return [['Niagara · Horseshoe Falls', 'Latourell Falls'], ['Iguazú Falls', 'Shoshone Falls']]
    .flatMap(([first, last]) => names.slice(names.indexOf(first), names.indexOf(last) + 1))
}

test('each scene of a real fall belongs to its article', () => {
  const real = scenesOfRealFalls()
  assert.equal(real.length, 20)
  for (const name of real) {
    const owners = falls.filter((fall) => fall.scenes?.[0] === name)
    assert.equal(owners.length, 1, name)
    // The article has to say that the scene is not the place.
    assert.match(paragraphs(owners[0]).join(' '), /scene/i, name)
  }
})

test('figures are in range and agree with one another', () => {
  const limits = { height: [2, 4000], drop: [2, 3600], width: [1, 11000], flow: [0.05, 5e6] }
  for (const fall of falls) {
    for (const [name, [least, most]] of Object.entries(limits)) {
      const figure = fall[name]
      if (figure === undefined) continue
      assert.ok(low(figure) >= least && high(figure) <= most, `${fall.id}: ${name} ${figure}`)
      assert.ok(low(figure) <= high(figure), `${fall.id}: ${name}`)
      if (typeof figure !== 'number') assert.ok(low(figure) < high(figure) && fall.notes?.[name], `${fall.id}: ${name} is a range without a reason`)
    }
    if (fall.drop !== undefined && fall.height !== undefined) assert.ok(high(fall.drop) <= high(fall.height), `${fall.id}: one drop taller than the whole`)
    // No survey of Blood Falls was found, and none of Guaíra that agrees with
    // another. Every other fall has a size.
    assert.ok(['height', 'width', 'flow'].some((name) => fall[name] !== undefined) || ['blood-falls', 'guaira'].includes(fall.id), `${fall.id}: no figure`)
    assert.ok(fall.region in regions && fall.place && fall.river && fall.kind, fall.id)
    // The atlas opens at one place at a time.
    for (const other of falls) if (other !== fall) assert.ok(Math.hypot(fall.at[0] - other.at[0], fall.at[1] - other.at[1]) > 0.005, `${fall.id} and ${other.id}`)
  }
  assert.equal(sayLength(51), '51 m (167 ft)')
  assert.equal(sayLength([807, 979]), '807–979 m (2,650–3,210 ft)')
  // A source that measured in feet is quoted in its own feet.
  assert.equal(sayLength(feet(442)), '135 m (442 ft)')
  assert.equal(sayLength([feet(2425), 746]), '739–746 m (2,425–2,450 ft)')
  assert.equal(sayLength([6, 8]), '6–8 m (20–26 ft)')
  assert.equal(sayFigure(feet(442), 'm'), '135 m')
  assert.equal(sayFlow(100), '100 m³/s (3,530 cu ft/s)')
  assert.equal(sayFigure([19, 19], 'm'), '19 m')
})

/** Whether a place lies inside any coastline, by counting crossings. */
function onLand(lat, lon) {
  let inside = false
  for (const ring of coasts()) {
    let within = false
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const [x0, y0, x1, y1] = [ring[i], ring[i + 1], ring[j], ring[j + 1]]
      if (y0 > lat !== y1 > lat && lon < ((x1 - x0) * (lat - y0)) / (y1 - y0) + x0) within = !within
    }
    if (within) inside = !inside
  }
  return inside
}
test('falls stand on the right part of the map', () => {
  const boxes = {
    'north-america': [15, 72, -170, -52], 'south-america': [-56, 13, -82, -34], europe: [35, 72, -25, 40], africa: [-35, 38, -18, 52],
    asia: [-11, 78, 26, 180], oceania: [-48, 0, 110, 180], antarctica: [-90, -60, -180, 180], sea: [-90, 90, -180, 180],
  }
  for (const { id, region, at: [lat, lon] } of falls) {
    const [south, north, west, east] = boxes[region]
    assert.ok(lat > south && lat < north && lon > west && lon < east, `${id}: ${lat}, ${lon} is not in ${regions[region]}`)
    if (region === 'sea') assert.ok(!onLand(lat, lon), `${id} is on land`)
    // The coast is drawn to a tenth of a degree, and the ice edge not at all.
    else if (region !== 'antarctica') assert.ok([0, 0.3, -0.3].some((dy) => [0, 0.3, -0.3].some((dx) => onLand(lat + dy, lon + dx))), `${id} is in the sea`)
  }
  assert.deepEqual(project(0, 0).map(Math.abs), [0, 0])
  assert.ok(Math.abs(project(180, 0)[0] - mapWidth / 2) < 1e-9)
  assert.ok(Math.abs(project(0, 90)[1] + mapHeight / 2) < 1e-9)
  // Robinson's table puts 38° north between its rows for 35 and 40.
  assert.ok(project(-100, 38)[1] < project(-100, 35)[1] && project(-100, 38)[1] > project(-100, 40)[1])
})

test('dates on the timeline are told in their articles', () => {
  for (const [name, list] of Object.entries({ written, earth })) {
    for (const [i, { entry, when, at, title }] of list.entries()) {
      const article = entryOf(entry)
      assert.ok(article, title)
      if (i) assert.ok(name === 'written' ? list[i - 1].at <= at : list[i - 1].at >= at, `${title} is out of order`)
      assert.ok(title.length <= 40, title)
      const told = plainText([article.title, ...sections(article).map((part) => part.title), ...paragraphs(article)].join(' '))
      if (name === 'written') {
        const year = when.match(/\d{4}/)[0]
        assert.equal(Math.floor(at), Number(year), title)
        assert.ok(told.includes(year), `${entry} does not mention ${year}`)
      }
    }
  }
})

test('the timeline does not settle what the article leaves open', () => {
  assert.match(paragraphs(entryOf('iguazu')).join(' '), /How long they took is not settled.*20,000 years.*about a million/)
  assert.match(earth.find(({ entry }) => entry === 'iguazu').when, /20,000 or a million/)
})

test('search finds falls by any name, place or word', () => {
  const first = (query) => find(entries, query)[0]?.id
  for (const [query, id] of Object.entries({
    Niagara: 'niagara', niagra: undefined, 'mosi-oa-tunya': 'victoria', 'Mosi oa Tunya': 'victoria', kerepakupai: 'angel', kabalega: 'murchison',
    stanley: 'boyoma', pohono: 'bridalveil', cholok: 'yosemite', wyam: 'celilo', iguacu: 'iguazu', 'Iguaçu': 'iguazu', skogafoss: 'skogafoss',
    'ban gioc': 'ban-gioc-detian', 'Bản Giốc': 'ban-gioc-detian', patshishetshuanau: 'churchill', 'kayik tuwak': 'kaieteur', 'plunge pool': 'plunge-pool',
    'horseshoe falls': 'niagara', voringsfossen: 'voringsfossen', 'spray bow': 'spray-bow',
    hydropower: 'hydropower', discharge: 'discharge', freezing: 'freezing', retreat: 'retreat', seasons: 'seasons', measuring: 'measuring',
  })) assert.equal(first(query), id, query)
  // The words of a link find the article it leads to.
  for (const [query, id] of [['measuring a waterfall', 'measuring'], ['moonbow', 'spray-bow']])
    assert.ok(find(entries, query).some((entry) => entry.id === id), query)
  // The rock and the kind of fall are facts of an article, too.
  assert.ok(find(entries, 'dolerite').some(({ id }) => id === 'high-force'))
  assert.ok(find(entries, 'granite').filter(isFall).length >= 5)
  assert.equal(fold('Næss'), fold('Naess'))
  assert.ok(find(entries, 'canadian falls').some(({ id }) => id === 'shoshone'))
  assert.ok(find(entries, 'Iceland').filter(isFall).length >= 5)
  assert.ok(find(entries, 'basalt', { subject: 'falls' }).every(isFall))
  assert.deepEqual(find(entries, '', { region: 'antarctica' }).map(({ id }) => id), ['blood-falls', 'nansen'])
  assert.ok(find(entries, '', { media: 'diagram' }).every(({ diagram }) => diagram))
  assert.ok(find(entries, '', { media: 'scene' }).every(({ scenes: list }) => list.length))
  assert.equal(find(entries, '').length, entries.length)
  assert.equal(letterOf(entryOf('angel')), 'A')
  for (const entry of entries) assert.match(letterOf(entry), /^[A-Z]$/, entry.title)
  const letters = entries.map(letterOf)
  assert.deepEqual(letters, letters.toSorted(), 'the list and its letters are in one order')
})

test('two articles give the same account of the ledge at Kegon Falls', () => {
  const told = (id) => paragraphs(entryOf(id)).map(plainText).join(' ')
  for (const id of ['retreat', 'kegon']) assert.match(told(id), /Since then it has struck a ledge (about )?halfway down/, id)
  assert.doesNotMatch(told('kegon'), /97 m in one/)
})

test('sums are worked for falls that drop, and only for them', () => {
  const text = (id) => workedFor(entryOf(id))?.text.join(' ')
  assert.match(text('niagara'), /51–54 m in 3\.2–3\.3 seconds and land at 32–33 m\/s/)
  assert.match(text('kaieteur'), /226 m in 6\.8 seconds and land at 67 m\/s/)
  assert.match(text('shomyo'), /126 m in 5\.1 seconds and land at 50 m\/s, or 179 km\/h/)
  assert.match(text('krimml'), /At 5\.6 m³\/s the water carries 7\.7 MW down/)
  for (const id of ['blood-falls', 'denmark-strait', 'dry-falls', 'boyoma', 'churchill', 'guaira']) assert.equal(text(id), undefined, id)
  for (const fall of falls) {
    const drop = leapOf(fall)
    if (drop !== undefined) assert.ok(high(drop) <= high(fall.height ?? drop), fall.id)
    // Ten thousand kilowatts would mean that the two ends of a range are far apart.
    assert.doesNotMatch(text(fall.id) ?? '', /\d\d,\d{3} kW/, fall.id)
  }
})

test('the slider of the scale chart is marked with the values it sets', () => {
  /** What a page hands to the one element of a kind in its template. */
  const handed = (template, tag) => {
    const { strings, values } = template
    if (!strings) return Array.isArray(template) ? template.map((one) => handed(one, tag)).find(Boolean) : undefined
    const from = strings.findIndex((text) => text.includes(`<${tag}`))
    if (from < 0) return values.map((value) => value && typeof value === 'object' ? handed(value, tag) : undefined).find(Boolean)
    const names = strings.slice(from).map((text) => text.match(/[.@]?(\w+)=$/)?.[1])
    return Object.fromEntries(names.slice(0, names.indexOf('adjust') + 1).map((name, i) => [name, values[from + i]]))
  }
  const page = new ScalePage()
  for (const measure of ['height', 'width', 'flow']) {
    page.stop = { screen: 'scale', measure }
    const { adjust, ...given } = handed(page.render(), 'track-bar')
    const bar = Object.assign(new TrackBar(), given)
    assert.ok(bar.marks.length >= 3 && bar.marks[0].at === bar.min && bar.marks.at(-1).at === bar.max, `${measure}: from one end to the other`)
    for (const { at, label } of bar.marks) {
      // Put the slider on the mark and read what the chart is set to.
      page.dispatchEvent = ({ detail }) => { page.stop = { ...page.stop, ...detail } }
      adjust({ detail: at })
      const set = handed(page.render(), 'track-bar').text
      const value = (text) => Number(text.replaceAll(',', '').match(/^\d+/)[0])
      assert.ok(Math.abs(value(label) / value(set) - 1) < 0.08, `${measure}: the mark ${label} sets ${set}`)
    }
  }
})
test('the way back remembers each stop', () => {
  const trail = new Trail({ screen: 'home' }, 3)
  assert.equal(trail.behind, undefined)
  trail.mark(40)
  trail.go({ screen: 'find' })
  trail.amend({ query: 'ice' })
  trail.go({ screen: 'article', id: 'freezing' })
  trail.back()
  assert.deepEqual(trail.current, { screen: 'find', query: 'ice' })
  assert.deepEqual(trail.ahead, { screen: 'article', id: 'freezing' })
  trail.back()
  trail.back()
  assert.equal(trail.scroll, 40)
  trail.go({ screen: 'atlas' })
  assert.equal(trail.ahead, undefined)
  for (const id of ['niagara', 'angel', 'jog']) trail.go({ screen: 'article', id })
  trail.back()
  trail.back()
  trail.back()
  assert.equal(trail.current.id, 'niagara', 'the oldest stops are let go')
  assert.equal(trail.behind, undefined)
})

test('grouped Contents partitions all articles, preserving the author and regional reading orders', () => {
  const groups = contents()
  const ordered = groups.flatMap(group => group.articles)
  assert.equal(ordered.length, entries.length)
  assert.deepEqual(new Set(ordered), new Set(entries))
  assert.deepEqual(groups.map(group => group.title), [...topics.filter(id => id !== 'falls').map(id => subjects[id].title), ...Object.values(regions)])
  assert.equal(ordered[0].id, 'falling')
  assert.deepEqual(contents('', '', '', 'alphabetical')[0].articles, entries)
  for (const scope of [...topics, ...places]) {
    const match = entries.filter(entry => entry.subject === scope || entry.region === scope)
    for (const media of ['', 'diagram', 'scene']) {
      const filtered = match.filter(e => !media || (media === 'diagram' ? e.diagram : e.scenes?.length))
      assert.deepEqual(contents('', scope, media, 'alphabetical').flatMap(g => g.articles), filtered)
      assert.deepEqual(new Set(contents('', scope, media).flatMap(g => g.articles)), new Set(filtered))
    }
  }
})

test('every article stands once in Contents and once under A–Z, and its own title and names find it', () => {
  const once = (list, entry) => list.filter((other) => other.id === entry.id).length === 1
  const [grouped, alphabet] = [contents().flatMap((group) => group.articles), contents('', '', '', 'alphabetical').flatMap((group) => group.articles)]
  const told = new Map()
  for (const entry of entries) {
    assert.ok(once(grouped, entry), `${entry.id} in Contents`)
    assert.ok(once(alphabet, entry), `${entry.id} under A–Z`)
    const found = contents(entry.title).flatMap((group) => group.articles)
    assert.equal(found[0].id, entry.id, `a search for “${entry.title}” begins with ${found[0].id}`)
    assert.ok(once(found, entry), `${entry.id} in the search`)
    for (const name of (entry.names ?? '').split(/[;,()]/).map((words) => words.trim()).filter(Boolean)) {
      assert.ok(once(find(entries, name), entry), `“${name}” does not find ${entry.id}`)
    }
    // An article joined twice under two ids would still have the same text.
    for (const words of entry.text.flatMap(({ text }) => text).filter(({ length }) => length > 80)) {
      assert.ok(!told.has(words), `${entry.id} repeats a paragraph of ${told.get(words)}`)
      told.set(words, entry.id)
    }
  }
})

test('search returns the best article first even when its place is far down the index', () => {
  for (const query of ['Mosi oa Tunya', 'bow', 'Vøringsfossen', 'Guyana', 'basalt']) {
    assert.deepEqual(contents(query).flatMap(group => group.articles), find(entries, query))
  }
  assert.equal(contents('mosi oa tunya')[0].articles[0].id, 'victoria')
  assert.deepEqual(contents('mosi oa tunya', 'europe'), [])
  assert.deepEqual(contents('xylophone'), [])
})

test('the guides give the numbers of articles that the book has', async () => {
  const of = (...ids) => entries.filter(({ subject }) => ids.includes(subject)).length
  const [all, real, river, work, lava] = [entries.length, falls.length, of('rivers'), of('water', 'rock'), of('lava')]
  const inScenes = falls.filter(({ scenes: list }) => list?.length && scenesOfRealFalls().includes(list[0])).length
  for (const [file, ...words] of [
    ['WATERFALLSIM.md', `${all} articles cover ${real} real falls`],
    ['docs/FEATURES.md', `${real} real falls`, `${river} articles on rivers and cascades`, `${work} articles on how waterfalls form and work and ${lava} on magma and lava`],
    ['docs/ENCASCADA.md', `${all} articles. ${real} are about waterfalls`, `${river} follow rivers and cascades`, `${work} tell how falls work`, `${lava} are about magma and lava`, `${of('modeling')} explore modeling`],
    ['docs/GUIDE.md', `${real - inScenes} more waterfalls`],
  ]) {
    const text = await readFile(file, 'utf8')
    for (const part of words) assert.ok(text.includes(part), `${file} does not say “${part}”`)
  }
})

test('the timeline opens up where dates crowd and nowhere else', () => {
  const room = { card: 162, rows: 5 }
  const quiet = [0, 0.2, 0.5, 0.9].map((at) => ({ at }))
  assert.deepEqual(spread(quiet, 1000, room).places, [0, 200, 500, 900])
  // Eight cards in one month, long after the first.
  const crowded = [{ at: 0 }, { at: 0.5 }, ...Array.from({ length: 8 }, () => ({ at: 0.8 })), { at: 0.9 }]
  const { places, lanes, placeOf, length } = spread(crowded, 1000, room)
  assert.equal(places[1], 500, 'nothing moves before the crowd')
  assert.ok(length < 1400, `${length} px`)
  assert.ok(Math.max(...lanes) < room.rows)
  for (let i = 0; i < places.length; i++) {
    if (i) assert.ok(places[i] >= places[i - 1], 'in order')
    for (let j = 0; j < i; j++) assert.ok(lanes[i] !== lanes[j] || places[i] - places[j] >= room.card - 0.01, 'no card covers another')
  }
  let before = -Infinity
  for (let at = 0; at <= 1; at += 0.01) {
    assert.ok(placeOf(at) >= before, 'the ruler never runs backward')
    before = placeOf(at)
  }
  for (const list of [written, earth]) assert.equal(new Set(list.map(({ entry, at }) => `${entry}-${at}`)).size, list.length, 'a card twice')
})

test('the river reading path follows measured flow through the brink and into the pool', () => {
  const river = contents('', 'rivers').flatMap(group => group.articles)
  for (const query of ['hydraulic jump', 'drawdown', 'meniscus', 'longitudinal dispersion', 'Taylor–Culick', 'foam rafts']) {
    assert.ok(river.includes(find(entries, query)[0]), query)
  }
  for (const entry of river) {
    assert.ok(entry.technical?.length)
    assert.ok(links(entry).every(link => !link.target.includes(':')), entry.id)
  }
  const sums = (id) => entryOf(id).technical.flatMap(section => section.text).join(' ')
  const q = 4 / 3.9
  const speed = q / (0.715 * Math.cbrt(q ** 2 / 9.81))
  assert.ok(sums('brink').includes(`${(speed * Math.sqrt(2 * 6.4 / 9.81)).toFixed(2)} m`))
  const second = 0.1 * (Math.sqrt(1 + 8 * 4 ** 2 / (9.81 * 0.2)) - 1)
  assert.ok(sums('hydraulic-jump').includes(`${second.toFixed(3)} m`))
  assert.ok(sums('thinning-sheet').includes(`${(1000 * 0.096 / 2.25).toFixed(1)} mm`))
  assert.ok(sums('ribbons').includes(`${Math.sqrt(2 * 0.073 / (1000 * 0.001)).toFixed(2)} m/s`))
})
