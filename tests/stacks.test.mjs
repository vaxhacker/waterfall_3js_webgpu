import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { designSurface } from './packages/waterfall-core/src/sim/designer-flow'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { inPicture } from './packages/waterfall-core/src/sim/scene-crop'
      export { lipLine, placeOnLip, pushWidth, surgeCrop, tapPush } from './packages/waterfall-core/src/sim/surge-view'
      export { fallsLook } from './packages/waterfall-core/src/sim/real-falls'
      export { realFallsBank } from './packages/waterfall-core/src/ui/real-falls'
      export { surgeStop } from './packages/waterfall-core/src/ui/surge-start'
      export { calmPace, surgeKinds, surgeSeconds, surgeShape } from './packages/waterfall-core/src/sim/surge-kinds'
      export { controls } from './packages/waterfall-core/src/sim/settings'
      export { regions } from './packages/waterfall-core/src/sim/setting-options'
      export { placeNames } from './packages/waterfall-core/src/ui/falls-names'
      export { calmPatch, calmShape, fallPatch, fullLip, kindPatch, likeWhich, namedFalls, roundPatch, shapePatch, surprisePatch } from './packages/waterfall-core/src/ui/surge-patches'
      export { surgeDrawings, surgeKeys } from './packages/waterfall-core/src/ui/surge-drawings'
      export { endsOf, shareOf, timeAt } from './packages/waterfall-core/src/ui/time-span'
      export { asTheyFall, freeMoment, joinPattern, layPattern, patterns, respace } from './packages/waterfall-core/src/ui/push-pattern'
      export { calmPattern, calmRepeat, patternLimit, patternPushes, readPattern, writePattern } from './packages/waterfall-core/src/sim/surge-pattern'
      export { Surges } from './packages/waterfall-core/src/sim/surges'
      export { word, wordWidth } from './packages/waterfall-core/src/ui/stacks-letters'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { settingPlace } from './packages/waterfall-core/src/ui/setting-place'
      export { findApps } from './packages/waterfall-core/src/ui/app-directory'
      export { StacksStudio } from './packages/waterfall-core/src/ui/stacks-studio'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'dataurl' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const tall = { ...m.defaults, freeze: 0, liquid: 'Water', look: 'Ultra photorealistic', region: 'Cedar ravine', ...m.realFallsBank.recipes['Tall and heavy'] }

test('one step brings the surges, whatever keeps them away', () => {
  assert.equal(m.surgeStop(tall), undefined)
  const scenes = {
    plain: { ...tall, realSurges: 0, realHeight: m.defaults.realHeight, realLight: 0, realCoarsen: 0, realGaps: 0, realClumps: 0 },
    'too small': { ...tall, realHeight: m.defaults.realHeight },
    frozen: { ...tall, freeze: 100 },
    drawn: { ...tall, look: 'Comic ink' },
    dry: { ...tall, flow: 0 },
    'dry behind the gate': { ...tall, worksEnabled: true, worksGate: 0, flow: 0 },
    reversed: { ...tall, fallDirection: -1 },
    lava: { ...tall, liquid: 'Magma' },
  }
  const said = new Set()
  for (const [name, s] of Object.entries(scenes)) {
    const stop = m.surgeStop(s)
    assert.ok(stop, name)
    assert.ok(stop.text.length < 44 && stop.label.length < 28, `${name} is said briefly`)
    said.add(stop.text)
    const fixed = { ...s, ...stop.patch }
    assert.equal(m.surgeStop(fixed), undefined, name)
    assert.equal(m.fallsLook(fixed), 'Surge', name)
  }
  assert.ok(said.size >= 7, 'each says what it is')
})

test('no landscape stands in the way, the power station included', () => {
  assert.ok(m.regions.includes('Power station'))
  for (const region of m.regions) {
    const s = { ...tall, region }
    assert.equal(m.surgeStop(s), undefined, region)
    assert.ok(m.fallsLook(s), region)
  }
})

test('a scene without the look gets the whole preset, and one with it keeps its own', () => {
  const recipe = m.realFallsBank.recipes['Tall and heavy']
  assert.deepEqual(m.surgeStop({ ...m.defaults, look: tall.look, region: tall.region }).patch, recipe)
  assert.deepEqual(m.surgeStop({ ...tall, realHeight: 140, realSurges: 0 }).patch, { realSurges: 1, realPace: 1 })
  // A small fall with a look of its own only grows.
  const own = { ...m.defaults, look: tall.look, region: tall.region, realHeight: 8, realLight: .5, realSurges: .3 }
  assert.deepEqual(m.surgeStop(own).patch, { realHeight: 60 })
  assert.deepEqual(m.surgeStop({ ...own, realSurges: 0 }).patch, { realHeight: 60, realSurges: 1, realPace: 1 })
  // A frozen drawing of a small fall needs two steps, and says so one by one.
  assert.deepEqual(m.surgeStop({ ...tall, freeze: 100 }).patch, { freeze: 0 })
})

test('what an LFO moves is not called stuck', () => {
  const quiet = { ...tall, realSurges: 0 }
  assert.ok(m.surgeStop(quiet, quiet))
  assert.equal(m.surgeStop({ ...quiet, routes: { realSurges: 1 } }, { ...quiet, realSurges: .6 }), undefined)
  assert.equal(m.surgeStop({ ...tall, routes: { flow: 1 } }, { ...tall, flow: 0 }), undefined, 'the flow swings through nothing')
  const dry = { ...tall, flow: 0, routes: { flow: 1 } }
  assert.ok(m.surgeStop(dry, dry).patch.flow > 0, 'and starts from nothing')
})

const glass = { width: 576, height: 560 }, free = { width: 512, height: 420 }
function view(s) {
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(16 / 9, 43, 0, s)
  rig.camera.updateMatrixWorld()
  const crop = m.surgeCrop(rig.camera, glass, free)
  return { camera: rig.camera, crop, line: m.lipLine(rig.camera, crop, glass, free, s) }
}

test('the lip stands near the top of the free face and the landing at its foot', () => {
  const { camera, crop, line } = view(tall)
  const { x, y } = line(0)
  assert.ok(Math.abs(x - free.width / 2) < 24, `lip in the middle, at ${x}`)
  assert.ok(y > 34 && y < 90, `lip near the top, at ${y}`)
  const foot = m.inPicture(camera, -.72, 0, -2.9)
  const at = ((foot.y - crop.y) / crop.height + .5) * glass.height
  assert.ok(at > free.height * .85 && at < glass.height, `landing at ${at}`)
})

test('a tap finds the place under it, and the marker is as wide as the push', () => {
  const { line } = view(tall)
  for (const across of [-1, -.5, 0, .32, 1]) assert.ok(Math.abs(m.placeOnLip(line, line(across).x) - across) < .021, String(across))
  assert.equal(m.placeOnLip(line, -900), -1)
  assert.equal(m.placeOnLip(line, 9000), 1)
  const wide = size => line(m.pushWidth(tall, size)).x - line(-m.pushWidth(tall, size)).x
  assert.ok(wide(1) > 40)
  assert.ok(wide(2) > 1.7 * wide(1), 'twice the size is about twice as wide')
  // The same push covers less of a wider lip.
  assert.ok(m.pushWidth({ ...tall, lip: 1.6 }, 1) < m.pushWidth({ ...tall, lip: .8 }, 1))
})

test('a tap sends a push of the size that the falls keep', () => {
  const at = (surgeKind, realHeight, surgeSize, more) => ({ ...tall, surgeKind, realHeight, surgeSize, ...more })
  for (const s of [at('Billows', 10, 2, { surgeEdge: 2, surgeWidth: 4 }), at('Billows', 20, 1.6), at('Billows', 200, .5), at('Tears', 10, 2), at('Rolls', 60, 1.4)]) {
    const { size, width } = m.tapPush(s), shown = new m.Surges().uniforms(s, 0, 0)[0], text = `${s.surgeKind} of ${s.realHeight} m`
    assert.equal(size, shown, `${text}: the surges have ${shown}`)
    assert.equal(width, m.pushWidth(s, size), text)
  }
  assert.ok(m.tapPush(at('Billows', 10, 2, { surgeEdge: 2, surgeWidth: 4 })).size < 1.6, 'smaller than it was asked for')
})

test('the marker stays on a narrow lip and on a small face', () => {
  const rig = new m.CameraRig()
  rig.frame(tall)
  rig.update(16 / 9, 43, 0, tall)
  rig.camera.updateMatrixWorld()
  const small = { width: 200, height: 190 }, room = { width: 140, height: 150 }
  const crop = m.surgeCrop(rig.camera, small, room)
  for (const [s, face, area, part] of [[tall, small, room, crop], [{ ...tall, lip: .2 }, glass, free, view(tall).crop]]) {
    const line = m.lipLine(rig.camera, part, face, area, s)
    const left = m.inPicture(rig.camera, -.72 - 1.7 * s.lip, 6.48, -3.26)
    const at = ((left.x - part.x) / part.width + .5) * face.width
    assert.ok(Math.abs(line(-1).x - at) < 6, `${line(-1).x} beside ${at}`)
    assert.ok(line(1).x - line(-1).x < 110)
  }
})

test('a camera that looks away still leaves a place to tap', () => {
  const rig = new m.CameraRig()
  rig.camera.position.set(0, 3, 9)
  rig.camera.lookAt(0, 3, 90)
  rig.camera.updateMatrixWorld()
  const line = m.lipLine(rig.camera, { x: .5, y: .5, width: 1, height: 1 }, glass, free, tall)
  assert.ok(line(-1).x > 0 && line(1).x < free.width)
  assert.equal(line(-1).y, line(1).y)
  assert.ok(Math.abs(m.placeOnLip(line, line(.4).x) - .4) < .011)
})

test('a curved brink bends the marker the way it bends the water', () => {
  const s = { ...tall, waterfallShape: 'Horseshoe', fallStrength: 100 }
  const straight = view(tall).line, bent = view(s).line
  assert.notEqual(bent(.9).x - bent(0).x, straight(.9).x - straight(0).x)
  assert.ok(m.designSurface(s, 1))
})

const plain = { ...m.defaults, freeze: 0, liquid: 'Water', look: 'Ultra photorealistic', region: 'Cedar ravine' }

test('a kind comes as its picture shows it, in one step', () => {
  const bent = { ...tall, surgeSize: 1.7, surgeRate: .4, surgeWidth: 3, surgeEdge: 0, surgeTail: 2, surgeBetween: .2, surgeBreak: .6, surgeSway: 1, realHeight: 140 }
  for (const kind of m.surgeKinds) {
    const next = { ...bent, ...m.kindPatch(bent, kind) }
    assert.equal(next.surgeKind, kind)
    assert.equal(next.realHeight, 140, 'the height stays')
    for (const key of m.surgeKeys) assert.equal(next[key], m.defaults[key], key)
    // A scene without surges gets them in the same step.
    const started = { ...plain, ...m.kindPatch(plain, kind) }
    assert.equal(m.surgeStop(started), undefined, kind)
    assert.equal(m.fallsLook(started), kind === m.surgeKinds[0] ? 'Surge' : 'Kinds')
  }
})

test('a real fall is a whole mix, and its name shows while the scene is like it', () => {
  assert.ok(m.namedFalls.every(({ name }) => !('surgeRound' in m.fallPatch(tall, name))), 'the pushes that come round stay as they are')
  const thin = m.namedFalls.filter(({ name }) => m.fallPatch({ ...tall, lip: 1 }, name).lip < 1).map(({ name }) => name)
  assert.deepEqual(thin, ['Upper Yosemite Fall', 'Staubbach Fall', 'Bridalveil Fall'])
  assert.equal(m.fallPatch({ ...tall, lip: .43 }, 'Victoria Falls', tall, .86).lip, .86, 'the next one has the width of the scene again')
  assert.equal(m.fallPatch({ ...tall, lip: .2 }, 'Staubbach Fall').lip, .2)
  // Chosen again after the window was closed, it is as wide as the first time.
  for (const name of thin) {
    let s = { ...tall, lip: .74 }
    for (let again = 0; again < 3; again++) s = { ...s, ...m.fallPatch(s, name, s, m.fullLip(s)) }
    assert.equal(s.lip, m.fallPatch({ ...tall, lip: .74 }, name).lip, name)
    assert.ok(Math.abs(m.fallPatch(s, 'Skógafoss', s, m.fullLip(s)).lip - .74) < .011, `the full width comes back after ${name}`)
  }
  assert.equal(m.fullLip({ ...tall, lip: 1.3 }), 1.3, 'other scenes have the width they show')
  assert.ok(m.namedFalls.length >= 6)
  for (const [i, { name, height }] of m.namedFalls.entries()) {
    assert.ok(!i || height <= m.namedFalls[i - 1].height, 'the tallest first')
    const next = { ...plain, realGlow: 1, surgeSway: 1, ...m.fallPatch(plain, name) }
    assert.equal(next.realHeight, height)
    assert.equal(m.surgeStop(next), undefined, name)
    assert.equal(m.likeWhich(next), name)
    assert.equal(m.likeWhich({ ...next, realHeight: height + 1 }), '')
    assert.equal(m.likeWhich({ ...next, surgeSize: .5 }), '')
  }
  assert.equal(m.likeWhich(plain), '')
})

test('a named fall keeps the width that was set in another window, and still widens again after a thin one', () => {
  const open = lip => {
    const app = new m.StacksStudio(), change = patch => { app.settings = { ...app.settings, ...patch } }
    app.requestUpdate = () => {}
    app.settings = { ...tall, lip }
    app.addEventListener('tune', ({ detail }) => change(detail))
    return { change, choose: name => { app.make({ detail: name }); return app.settings.lip } }
  }
  const { change, choose } = open(.74)
  assert.equal(choose('Skógafoss'), .74)
  change({ lip: 1.3 })
  assert.equal(choose('Victoria Falls'), 1.3)
  assert.equal(choose('Upper Yosemite Fall'), .65)
  change({ surgeSize: .5 })
  assert.equal(choose('Skógafoss'), 1.3, 'like no fall by name in between')
  choose('Upper Yosemite Fall')
  change({ lip: 1 })
  assert.equal(choose('Victoria Falls'), 1, 'set by hand while a thin fall was there')
  change({ lip: .65 })
  assert.equal(choose('Victoria Falls'), 1.3, 'undone back to the thin fall')
  // A window opened over a thin fall knows it by its name.
  const again = open(.37)
  again.change(m.fallPatch(tall, 'Upper Yosemite Fall', tall, .74))
  assert.equal(again.choose('Skógafoss'), .74)
  assert.equal(again.choose('Victoria Falls'), .74)
})

/** The most of it in percent, with room for what else adds to it. */
const calmest = { Billows: 15, Tears: 19 }, inCalm = (s, room = 0) => flicker(s) < (calmest[s.surgeKind] ?? 1) + .001 - room
/** Percent that flickers, by what was measured. */
function flicker({ surgeKind, surgeSize, surgeEdge, surgeWidth, surgeTail, realHeight }) {
  const size = Math.log(surgeSize), tail = Math.log(surgeTail), low = Math.log(realHeight / 60)
  if (surgeKind === 'Billows') return Math.exp(2.678 + .529 * size + .221 * (surgeEdge - 1) + .207 * Math.abs(Math.log(surgeWidth)) - (low < 0 ? .39 : .304) * low + (.684 - .41 * size) * tail)
  return surgeKind === 'Tears' ? Math.exp(2.121 + .731 * (size + Math.log(surgeWidth) / 2) - (low < 0 ? .38 : .256) * low - .799 * tail) : 0
}
const billows = { ...tall, ...m.kindPatch(tall, 'Billows') }, tears = { ...tall, ...m.kindPatch(tall, 'Tears') }

test('the longest tail of billows and the shortest of tears', () => {
  const tail = s => m.calmShape(s).surgeTail
  const most = [[{}, 1.04], [{ surgeBetween: 0 }, .63], [{ surgeBetween: .5 }, .84], [{ surgeBetween: 2 }, 1.04], [{ realHeight: 20 }, .56], [{ realHeight: 10 }, .38], [{ surgeEdge: 2 }, .76], [{ surgeSize: 1.5, surgeEdge: 2 }, .46], [{ surgeSize: 2, surgeEdge: 2 }, .3]]
  for (const [patch, value] of most) assert.ok(Math.abs(tail({ ...billows, surgeTail: 3, ...patch }) - value) < .011, `billows ${JSON.stringify(patch)}: ${tail({ ...billows, surgeTail: 3, ...patch })}`)
  const least = [[{}, .36], [{ surgeSize: 2 }, .67], [{ surgeSize: 2, surgeWidth: 2 }, .92], [{ surgeSize: 2, surgeWidth: 4 }, 1.27], [{ realHeight: 10 }, .84]]
  for (const [patch, value] of least) assert.ok(Math.abs(tail({ ...tears, surgeTail: .3, ...patch }) - value) < .011, `tears ${JSON.stringify(patch)}: ${tail({ ...tears, surgeTail: .3, ...patch })}`)
  // The low end of every slider and the high one.
  const ends = key => m.controls[key].slice(1, 3)
  let smaller = 0
  for (const surgeKind of m.surgeKinds) for (const surgeTail of ends('surgeTail')) for (const surgeSize of ends('surgeSize')) {
    for (const surgeEdge of ends('surgeEdge')) for (const surgeWidth of ends('surgeWidth')) for (const realHeight of [10, 500]) {
      const asked = { ...tall, surgeKind, surgeTail, surgeSize, surgeEdge, surgeWidth, realHeight }, kept = m.calmShape(asked)
      assert.ok(inCalm({ ...asked, ...kept }), `${surgeKind} ${surgeTail} ${surgeSize} ${surgeEdge} ${surgeWidth} ${realHeight} m: ${flicker({ ...asked, ...kept })}%`)
      for (const key of ['surgeTail', 'surgeSize']) assert.ok(kept[key] >= ends(key)[0] && kept[key] <= ends(key)[1])
      if (inCalm(asked, .9)) assert.deepEqual(kept, { surgeTail, surgeSize }, 'what is calm stays')
      if (kept.surgeSize < surgeSize) smaller++
    }
  }
  assert.ok(smaller, 'where no tail is enough the size stops too')
})

test('an edit brings a calm tail with it, and what was asked for comes back', () => {
  /** Edits as the window makes them, one after the other. */
  const edits = (now, ...patches) => {
    let held
    for (const patch of patches) {
      const next = m.shapePatch(now, patch, held)
      held = next.held
      now = { ...now, ...next.patch }
    }
    return now
  }
  const long = edits(billows, { surgeTail: 3 })
  for (const patch of [{ surgeSize: 2 }, { surgeEdge: 2 }, { surgeWidth: 4 }, { surgeBetween: 0 }, { realHeight: 10 }]) {
    const [[key, value]] = Object.entries(patch), after = edits(billows, { surgeTail: 3 }, patch)
    assert.ok(after.surgeTail < long.surgeTail && after[key] === value, `a shorter tail with ${key}`)
    assert.equal(edits(billows, { surgeTail: 3 }, patch, { [key]: billows[key] }).surgeTail, long.surgeTail, `it comes back after ${key}`)
  }
  assert.equal(edits(billows, { surgeTail: 3 }, { surgeKind: 'Rolls' }).surgeTail, 3, 'another kind takes the whole of it')
  assert.equal(edits(billows, { surgeTail: 3 }, { surgeTail: .5 }, { surgeKind: 'Rolls' }).surgeTail, .5, 'the last pull counts')
  const other = { surgeSway: .4 }, held = { asked: { surgeTail: 3, surgeSize: 1 }, kept: { surgeTail: 1.4, surgeSize: 1 } }
  assert.deepEqual(m.shapePatch(billows, other, held), { patch: other, held }, 'other edits pass as they are')
  // Nothing that a button brings is changed on a fall of 60 m or more.
  for (const patch of [...m.surgeKinds.map(kind => m.kindPatch(tall, kind)), ...m.namedFalls.map(({ name }) => m.fallPatch(tall, name))]) assert.equal(m.shapePatch(tall, patch).patch, patch)
})

test('a surprise is always another kind, and stays inside every range', () => {
  let seed = 1
  const random = () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  const seen = new Set()
  // Keep a private copy. Each generated patch applies to the last one.
  const s = { ...plain }
  for (let i = 0; i < 4000; i++) {
    const patch = m.surprisePatch(s, s, 1.2, random)
    assert.notEqual(patch.surgeKind, s.surgeKind)
    for (const key of [...m.surgeKeys, 'realHeight', 'realSurges']) {
      const [, low, high] = m.controls[key]
      assert.ok(patch[key] >= low && patch[key] <= high, `${key} ${patch[key]}`)
    }
    Object.assign(s, patch)
    assert.equal(m.surgeStop(s), undefined)
    assert.ok(inCalm(s), `${s.surgeKind} ${m.surgeKeys.map(key => s[key])} ${s.realHeight} m: ${flicker(s)}%`)
    if (s.surgeKind === 'Billows') assert.ok(s.surgeSize <= 1.2 && s.surgeTail <= 1 && s.surgeWidth === 1 && s.surgeEdge === 1)
    if (s.surgeKind === 'Tears') assert.ok(s.surgeTail >= .6)
    seen.add(s.surgeKind)
  }
  assert.equal(seen.size, m.surgeKinds.length)
})

test('names of falls make room for each other, and the chosen one stays at its height', () => {
  const on = length => m.namedFalls.map(({ height }) => length * (1 - Math.log(height / 6) / Math.log(500 / 6)))
  for (const length of [500, 240]) for (let chosen = -1; chosen < m.namedFalls.length; chosen++) {
    const places = on(length), at = m.placeNames(places, chosen, length)
    assert.equal(at.length, places.length)
    if (chosen >= 0 && length === 500) assert.equal(at[chosen], places[chosen])
    assert.ok(at[0] >= 0, 'none stands over the heading')
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= (i === chosen || i - 1 === chosen ? 28 : 24) - 1e-9, `${chosen}: ${at}`)
  }
  const low = m.placeNames(on(110), -1, 110)
  assert.ok(low[0] >= 0 && low.at(-1) <= 122, `all of them fit a low window: ${low}`)
  assert.deepEqual(m.placeNames([10, 200, 400], 1, 500), [10, 200, 400], 'names with room stay where they are')
  assert.deepEqual(m.placeNames([], -1, 500), [])
})

test('the falls never take a pace that flickers, and give the asked one back', () => {
  const low = { ...tall, realHeight: 10, realPace: 1, surgeKind: 'Tongues', surgeRate: 1 }
  const pulled = m.calmPatch(low, { surgeRate: 3 })
  assert.deepEqual(Object.keys(pulled.patch), ['surgeRate'], 'in one step')
  assert.ok(pulled.patch.surgeRate <= m.calmPace(low) && pulled.patch.surgeRate > m.calmPace(low) - .011)
  assert.deepEqual(pulled.held, { asked: 3, kept: pulled.patch.surgeRate })
  const held = { ...low, ...pulled.patch }
  const higher = m.calmPatch(held, { realHeight: 100 }, 3)
  assert.ok(higher.patch.surgeRate > held.surgeRate, 'a taller fall gives more of it back')
  assert.equal(higher.patch.realHeight, 100)
  assert.deepEqual(m.calmPatch(held, { surgeKind: 'Rockets' }, 3), { patch: { surgeKind: 'Rockets', surgeRate: 3 }, held: undefined })
  const size = { surgeSize: 2 }
  assert.equal(m.calmPatch(held, size, 3).patch, size, 'other edits pass as they are')
  const slow = { surgeRate: .25 }
  assert.equal(m.calmPatch(low, slow).patch, slow)
  // Faint surges go slower than the slider in thin, fast water. The scene keeps a value of the slider.
  const thin = { ...low, realSurges: .1, realLight: 0, realClumps: 0, realPace: 0, gravity: 25, fluidity: 2, surgeRate: .25 }, [, least] = m.controls.surgeRate
  assert.ok(m.calmPace(thin) < least)
  assert.deepEqual(m.calmPatch(thin, { surgeRate: 1 }), { patch: { surgeRate: least }, held: { asked: 1, kept: least } })
  assert.equal(m.calmPatch(thin, slow).patch, slow, 'its low end is not held')
  // Falls lower than ten metres flicker with or without surges.
  assert.equal(m.calmPatch(tall, { realHeight: 6.4 }).patch.realHeight, 10)
  assert.equal(m.calmPatch(tall, { realHeight: 6.4, realSurges: 0 }).patch.realHeight, 10)
  assert.equal(m.surgeStop({ ...tall, ...m.calmPatch(tall, { realHeight: 6.4 }).patch }), undefined, 'ten metres are enough for surges')
  // Pulled up in a scene without surges, they bring the time of a real fall along.
  const wide = { ...tall, realSurges: 0, realPace: 0, ...m.realFallsBank.recipes['Wide and heavy'] }
  assert.deepEqual(m.calmPatch(wide, { realSurges: .5 }).patch, { realSurges: .5, realPace: 1 })
  const fast = m.calmPatch({ ...wide, realSurges: .5 }, { realSurges: .8 })
  assert.deepEqual(fast.patch, { realSurges: .8 }, 'the time of surges that came before stays, and is calm by itself')
  for (const surgeKind of m.surgeKinds) for (const realHeight of [6, 9, 60, 500]) for (const realPace of [0, 1]) {
    const s = { ...tall, surgeKind, realHeight, realPace }
    assert.ok(m.calmPatch(s, { surgeRate: 3 }).patch.surgeRate <= Math.max(least, m.calmPace(s)) + 1e-9)
  }
})

test('a time is shown and typed in seconds', () => {
  const span = [1.2, 3.67]
  assert.equal(m.timeAt(span, 0), 1.2)
  assert.ok(Math.abs(m.timeAt(span, 1) - 3.67) < 1e-9)
  assert.equal(m.shareOf(span, '3.7'), 1, 'the end as it is shown')
  assert.equal(m.shareOf(span, ' 1,2 '), 0)
  assert.ok(Math.abs(m.timeAt(span, m.shareOf(span, '2.5')) - 2.5) < .01)
  for (const typed of ['', 'x', '1.1', '3.8', '-2']) assert.equal(m.shareOf(span, typed), undefined, typed)
  assert.equal(m.shareOf([1.2, 1.2], '1.2'), 0, 'a fall as low as it is drawn')
  const calm = [...span, .4], [first, last] = m.endsOf(calm)
  assert.deepEqual([first.toFixed(1), last], ['1.9', 3.67], 'it can start later')
  assert.ok(Math.abs(m.timeAt(calm, m.shareOf(calm, '1.9')) - 1.9) < .01)
  assert.equal(m.shareOf(calm, '1.8'), undefined, 'too fast to be calm')
  assert.equal(m.shareOf(calm, '2.5'), m.shareOf(span, '2.5'), 'the same seconds are the same setting')
  // Water that would flicker takes its time, whatever the setting.
  const held = [...span, 0, 2.3]
  assert.deepEqual(m.endsOf(held), [2.3, 3.67])
  assert.equal(m.timeAt(held, .3), 2.3)
  assert.equal(m.timeAt(held, .9), m.timeAt(span, .9))
  assert.equal(m.shareOf(held, '2.2'), undefined)
  assert.equal(m.timeAt(held, m.shareOf(held, '2.3')).toFixed(1), '2.3')
  assert.deepEqual(m.endsOf([...span, 0, 4]), [4, 4], 'also when that is longer than the longest')
})

/** The seconds between every two moments that differ, the short way round. */
const gaps = (pushes, round) => pushes.flatMap((a, i) => pushes.slice(i + 1).map(b => Math.abs(a.moment - b.moment)).filter(Boolean).map(away => Math.min(away, 100 - away) * round / 100))

test('the three patterns come at once, and far enough apart at every pace', () => {
  assert.deepEqual(Object.keys(m.patterns), ['Zigzag', 'Across', 'Together'])
  for (const name of Object.keys(m.patterns)) for (const turn of [0, .37, 12.995, -3.2]) for (const round of [3, 6, 12]) {
    const text = m.layPattern(name, turn, round), pushes = m.readPattern(text)
    assert.ok(pushes.length <= m.patternLimit, name)
    assert.ok(gaps(pushes, round).every(seconds => seconds >= .45), `${name} ${round} s: ${text}`)
    const soon = Math.min(...pushes.map(({ moment }) => ((moment / 100 - turn) % 1 + 1) % 1 * round))
    assert.ok(soon > 0 && soon < .8, `${name} begins after ${soon} s`)
  }
  const sides = m.patterns.Zigzag.map(({ across }) => Math.sign(across))
  assert.deepEqual(sides, [-1, 1, -1, 1, -1, 1], 'a zigzag steps from side to side')
})

test('the falls bring what Stacks lays exactly as it lies', () => {
  const asLaid = (text, round) => assert.deepEqual(m.calmPattern(text, round), { pushes: m.patternPushes(text), round }, `${text} in ${round} s`)
  for (let tenth = 30; tenth <= 120; tenth++) {
    const round = tenth / 10
    asLaid('', round)
    for (const name of Object.keys(m.patterns)) for (let turn = 0; turn < 1; turn += .053) {
      const text = m.layPattern(name, turn, 12)
      asLaid(m.layPattern(name, turn, round), round)
      const moved = m.roundPatch(text, round)
      asLaid(moved.surgePattern, moved.surgeRound)
    }
  }
})

test('a push finds the nearest moment with room', () => {
  const one = [{ across: 0, moment: 50 }]
  assert.equal(m.freeMoment(one, 0, 20, 6), 20)
  assert.equal(m.freeMoment(one, 0, 52, 6), 58, 'the same place comes .45 s later')
  assert.equal(m.freeMoment(one, 0, 47, 6), 42)
  assert.equal(m.freeMoment(one, 60, 51, 6), 50, 'beside another it falls level with it')
  assert.equal(m.freeMoment([{ across: 0, moment: 2 }], 0, 98.6, 6), 94, 'also over the end of the round')
  const all = Array.from({ length: 6 }, (_, i) => ({ across: 0, moment: 16 * i }))
  assert.equal(m.freeMoment(all, 0, 40, 3), undefined, 'or none when it is full')
})

test('a tap on the falls joins the round at the moment it is made', () => {
  assert.deepEqual(m.joinPattern([], 12.4, 7.505, 6), [{ across: 12, moment: 50 }])
  const zigzag = m.readPattern(m.layPattern('Zigzag', 0, 6))
  for (let turn = 3; turn < 4; turn += .013) for (const across of [-100, -40, 0, 70, 100]) {
    let pushes = zigzag
    for (const count of [7, 8]) {
      const next = m.joinPattern(pushes, across, turn, 6)
      if (!next) continue
      assert.deepEqual([next.length, next.slice(0, -1)], [count, pushes], 'those before it stay')
      const { moment } = next.at(-1), away = Math.abs(moment - 100 * (turn % 1))
      assert.ok(Math.min(away, 100 - away) * .06 <= .57, `${moment} is about ${turn}`)
      assert.ok(gaps(next, 6).every(seconds => seconds >= .45), m.writePattern(next))
      pushes = next
    }
    assert.ok(pushes.length > 6, 'a zigzag has room for more')
    if (pushes.length === 8) assert.equal(m.joinPattern(pushes, across, turn, 6), undefined, 'never a ninth')
  }
  // Nothing free for a second around: it would come long after the tap.
  const close = [0, 8, 16, 24, 32].map(moment => ({ across: 0, moment }))
  assert.equal(m.joinPattern(close, 0, .16, 6), undefined)
})

test('in a round made very short outside Stacks the board, a tap and the falls keep the same moments', () => {
  const apart = (a, b) => Math.min((a - b + 200) % 100, (b - a + 200) % 100)
  /** When each push last left the lip, from the numbers that the shader gets, oldest first. */
  const falls = (pushes, surgeRound, seconds) => {
    const s = { ...tall, surgeKind: 'Rolls', surgePattern: m.writePattern(pushes), surgeRound }, surges = new m.Surges()
    surges.advance(s, seconds)
    const { round } = m.calmPattern(s.surgePattern, surgeRound), data = surges.uniforms(s, 0, seconds).slice(8, 8 + 4 * m.Surges.most), left = new Map()
    for (let i = 0; i < m.Surges.most; i++) {
      const [across, flown, size] = data.slice(4 * i)
      if (size) left.set(Math.round(100 * across), ((100 * (surges.turn - flown * m.surgeSeconds(s) / round)) % 100 + 100) % 100)
    }
    return { left, round, turn: surges.turn }
  }
  const agree = (pushes, round, seconds, most, text) => {
    const { left } = falls(pushes, round, seconds)
    assert.equal(left.size, pushes.length, text)
    for (const { across, moment } of m.asTheyFall(pushes, round)) assert.ok(apart(left.get(across), moment) < most, `${text}, ${across}: the board has ${moment}, the falls ${left.get(across)}`)
  }
  // Four and four, .48 s apart in a round of twelve.
  const eight = [0, 4, 8, 12, 50, 54, 58, 62].map((moment, i) => ({ across: -70 + 20 * i, moment }))
  for (let seconds = 40; seconds < 44; seconds += .37) {
    for (const round of [3, 4.1, 6]) agree(eight, round, seconds, 1e-6, `eight in ${round} s`)
    const five = eight.slice(0, 5), { round, turn } = falls(five, 3, seconds), before = m.asTheyFall(five, round)
    for (const across of [-95, 35, 95]) {
      const next = m.joinPattern(before, across, turn, round)
      if (!next) continue
      agree(next, 3, seconds, 1e-6, `a tap at ${seconds} s`)
      const { left } = falls(next, 3, seconds)
      assert.ok(apart(left.get(across), 100 * (turn % 1)) * round / 100 < .56, `it comes about when it is tapped: ${left.get(across)}, ${100 * (turn % 1)}`)
      for (const push of before) assert.ok(apart(left.get(push.across), push.moment) < 1.01, 'and the others stay')
    }
    assert.ok([-95, 35, 95].some(across => m.joinPattern(before, across, turn, round)), `there is room at ${seconds} s`)
    assert.equal(m.joinPattern(m.asTheyFall(eight, 3.6), 0, turn, 3.6), undefined, 'eight are all')
  }
})

/** The falls while their settings change from picture to picture: the seconds
 * at which pushes left the lip, and those that showed up anywhere below it. */
const falling = (settingsAt, seconds) => {
  const surges = new m.Surges(), left = [], late = []
  for (let i = 0; i <= 60 * seconds; i++) {
    const now = i / 60, s = settingsAt(now), own = m.surgeSeconds(s)
    surges.advance(s, now)
    const data = surges.uniforms(s, 0, now).slice(8, 8 + 4 * m.Surges.most)
    for (let p = 0; p < m.Surges.most; p++) {
      const [across, flown, size] = data.slice(4 * p), at = now - flown * own
      if (!size || left.some(push => push.across === across && Math.abs(push.at - at) < 1e-6)) continue
      left.push({ across, at })
      if (i && flown * own > 1 / 60 + 1e-6) late.push(`${across} at ${now.toFixed(2)} s, ${(flown * own).toFixed(2)} s below the lip`)
    }
  }
  const times = left.map(({ at }) => at).sort((a, b) => a - b)
  return { left, late, closest: Math.min(...times.slice(1).map((at, i) => at - times[i]).filter(gap => gap > 1e-6)) }
}
/** Pushes laid close, and a round pulled to 3 s from this second on. */
const crowded = {
  'five close ones': { pattern: '-60:0 60:4 -20:8 20:12 0:50', round: 12 },
  'a zigzag and two taps': { pattern: '-70:10 -20:27 70:27 20:35 -35:43 35:60 -70:77 70:93', round: 6 },
}
const pulled = (round, from, takes) => now => Math.round(10 * (round + (3 - round) * Math.max(0, Math.min(1, (now - from) / takes)))) / 10

test('a round that gets shorter sends no push twice, and none too soon after another', () => {
  const s = { ...tall, realHeight: 60, surgeKind: 'Rolls' }
  const calm = (surgePattern, roundAt, seconds, text) => {
    const { left, late, closest } = falling(now => Object.assign(Object.create(s), { surgePattern, surgeRound: roundAt(now) }), seconds)
    assert.ok(left.length > seconds / 6, text)
    assert.ok(closest > .45 - 1e-6, `${text}: two came ${closest.toFixed(3)} s apart`)
    assert.deepEqual(late, [], `${text}: out of nowhere`)
  }
  for (const [name, { pattern, round }] of Object.entries(crowded)) {
    for (const takes of [.5, 1.5, 3]) for (let from = 8; from < 14; from += .61) calm(pattern, pulled(round, from, takes), 26, `${name}, ${round} to 3 s from ${from.toFixed(2)} s in ${takes} s`)
    for (const hertz of [.1, .3, 1, 3]) calm(pattern, now => 7.5 + 4.5 * Math.sin(2 * Math.PI * hertz * now), 60, `${name}, an LFO of ${hertz} Hz`)
  }
})

test('the Round bar in Stacks leaves the pushes in the air where they are', () => {
  // It lays the pattern anew, and some change places in the list.
  const s = { ...tall, realHeight: 60, surgeKind: 'Rolls' }
  for (const [name, { pattern, round }] of Object.entries(crowded)) for (const [low, high] of [[3, round], [round, 3]]) for (const takes of [.5, 2]) for (let from = 8; from < 14; from += .61) {
    const roundAt = now => Math.round(10 * (high + (low - high) * Math.max(0, Math.min(1, (now - from) / takes)))) / 10
    const { late, closest } = falling(now => Object.assign(Object.create(s), m.roundPatch(pattern, roundAt(now))), 26), text = `${name}, ${high} to ${low} s from ${from.toFixed(2)} s in ${takes} s`
    assert.ok(closest > .45 - 1e-6, `${text}: two came ${closest.toFixed(3)} s apart`)
    assert.deepEqual(late, [], `${text}: out of nowhere`)
  }
})

test('the board and its taps count seconds on screen when the clock of the falls runs faster', () => {
  const eight = [0, 4, 8, 12, 50, 54, 58, 62].map((moment, i) => ({ across: -70 + 20 * i, moment }))
  for (const [timeScale, fallDirection] of [[2, 1], [1, 2], [2, 2], [1.6, 1.3]]) for (const surgeRound of [3, 6, 12]) for (const pushes of [eight, eight.slice(0, 5)]) {
    const s = { ...tall, realHeight: 60, surgeKind: 'Rolls', surgePattern: m.writePattern(pushes), surgeRound, timeScale, fallDirection }, text = `${pushes.length} in ${surgeRound} s, ${timeScale} by ${fallDirection}`
    const { round, speed } = m.calmRepeat(s), surges = new m.Surges(), board = m.asTheyFall(pushes, round / speed)
    surges.advance(s, 97.3)
    const data = surges.uniforms(s, 0, 97.3).slice(8, 8 + 4 * m.Surges.most)
    for (let i = 0; i < m.Surges.most; i++) {
      const [across, flown, size] = data.slice(4 * i)
      if (!size) continue
      const left = 100 * (surges.turn - flown * m.surgeSeconds(s) / round), { moment } = board.find(push => push.across === Math.round(100 * across)), away = ((left - moment) % 100 + 100) % 100
      assert.ok(Math.min(away, 100 - away) < 1e-6, `${text}: the board has ${moment}, the falls ${left}`)
    }
    assert.ok(gaps(board, round / speed).every(seconds => seconds > .45 - 1e-6), text)
    const tapped = m.joinPattern(board, 90, surges.turn, round / speed)
    if (tapped) {
      const { moment } = m.asTheyFall(tapped, round / speed).at(-1), away = ((moment - 100 * surges.turn) % 100 + 100) % 100
      assert.ok(Math.min(away, 100 - away) * round / speed / 100 < .6, `${text}: a tap comes ${away}% of the round late`)
    }
    // The Round bar lays them as they fall, unless even its longest round is too short.
    const laid = m.roundPatch(s.surgePattern, surgeRound, speed), falls = m.calmPattern(laid.surgePattern, laid.surgeRound / speed)
    assert.ok(laid.surgeRound >= surgeRound && laid.surgeRound <= 12, text)
    if (laid.surgeRound < 12) assert.deepEqual(falls.pushes, m.readPattern(laid.surgePattern), text)
  }
  // A new pattern begins at once.
  for (const name of Object.keys(m.patterns)) for (const round of [.75, 1.5, 3]) {
    const pushes = m.readPattern(m.layPattern(name, .37, round)), { round: kept } = m.calmPattern(m.writePattern(pushes), round)
    const soon = Math.min(...m.asTheyFall(pushes, round).map(({ moment }) => ((moment / 100 - .37) % 1 + 1) % 1 * kept))
    assert.ok(soon > 0 && soon < .8, `${name} in ${round} s begins after ${soon} s`)
  }
})

test('a shorter round moves the pushes apart, and a longer one brings them back', () => {
  const placed = m.writePattern([0, 8, 16, 40].map(moment => ({ across: 0, moment })))
  const short = m.roundPatch(placed, 3)
  assert.equal(short.surgeRound, 3)
  assert.ok(gaps(m.readPattern(short.surgePattern), 3).every(seconds => seconds >= .45), short.surgePattern)
  assert.deepEqual(m.roundPatch(placed, 6), { surgeRound: 6, surgePattern: placed })
  const eight = m.writePattern(Array.from({ length: 8 }, (_, i) => ({ across: 0, moment: 4 * i })))
  const least = m.roundPatch(eight, 3)
  assert.ok(least.surgeRound > 3.5 && least.surgeRound <= 12, 'eight in a row need a longer one')
  assert.equal(m.readPattern(least.surgePattern).length, 8)
  assert.ok(gaps(m.readPattern(least.surgePattern), least.surgeRound).every(seconds => seconds >= .45))
  assert.deepEqual(m.roundPatch('', 3), { surgeRound: 3, surgePattern: '' })
})

test('every slider draws its whole range', () => {
  const words = part => Array.isArray(part) ? part.map(words).join('') : part?.values ? part.strings.map((text, i) => text + words(part.values[i] ?? '')).join('') : String(part ?? '')
  for (const key of [...m.surgeKeys, 'realPace', 'surgeRound']) {
    const [, lowest, high] = m.controls[key], { draw, at, label, from: low = lowest } = m.surgeDrawings[key], looks = new Set()
    for (let i = 0; i <= 8; i++) {
      const value = low + (high - low) * i / 8, drawn = words(draw(value, i / 8, key === 'realPace' ? m.timeAt([1.2, 3.67], value) : value))
      assert.doesNotMatch(drawn, /NaN|undefined|Infinity/, `${key} at ${i / 8}`)
      looks.add(drawn)
    }
    assert.ok(looks.size > 6, `${label} shows where it stands`)
    if (at) assert.ok(Math.abs(at(1) - 1) < 1e-9)
  }
  for (const key of Object.keys(m.surgeShape.defaults)) assert.ok(m.surgeKeys.includes(key), key)
})

test('there is a picture for every kind', async () => {
  const file = await readFile('packages/waterfall-core/src/ui/samples/surges.webp')
  const at = file.indexOf('VP8 ') + 14
  assert.equal(file.readUInt16LE(at) & 0x3fff, 256)
  assert.equal(file.readUInt16LE(at + 2) & 0x3fff, 232 * m.surgeKinds.length)
})

test('the letters stay inside their line', () => {
  assert.equal(m.wordWidth, 495)
  assert.equal(m.word.match(/M/g).length, 6)
  assert.doesNotMatch(m.word, /NaN|undefined/)
})

test('search and jumps find the app', () => {
  for (const key of ['realSurges', 'realHeight', 'realPace', 'surgeKind', 'surgePattern', 'surgeRound', ...m.surgeKeys]) {
    assert.ok(key === 'surgePattern' ? m.settingLocations['Apps › Stacks'] === key : m.otherLocations[key].includes('Apps › Stacks'), key)
    assert.equal(m.settingPlace(key).app, 'stacks', key)
  }
  for (const words of ['stacks', 'surges', 'skogafoss', 'yosemite', 'billows']) assert.ok(JSON.stringify(m.findApps(words)).includes('"stacks"'), words)
})
