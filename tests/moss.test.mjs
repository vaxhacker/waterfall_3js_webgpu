import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Triangle, Vector3 } from 'three'
import { globalsLength, globalSpan, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { readShader, shaderFunction, withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { mossDials, mossDefaults, mossGrows, lichenGrows, mossPlacements } from './packages/waterfall-core/src/sim/moss'
      export { growthUniforms } from './packages/waterfall-core/src/sim/growth'
      export { mossUniforms, strandsGrow } from './packages/waterfall-core/src/gpu/moss-coat'
      export { MossStrands } from './packages/waterfall-core/src/gpu/moss-strands'
      export { siteRoom, strandLists, strandPlan, strandStarts } from './packages/waterfall-core/src/gpu/moss-plan'
      export { MossTiles, warmMossTiles } from './packages/waterfall-core/src/gpu/moss-tiles'
      export { pyramids } from './packages/waterfall-core/src/gpu/pyramids'
      export { slideFront } from './packages/waterfall-core/src/sim/rock-slide'
      export { rockOut } from './packages/waterfall-core/src/sim/rock-profile'
      export { lanesAt, SlideFlow, slideFloats, slideLanes } from './packages/waterfall-core/src/sim/slide-flow'
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { shuffleDefaults } from './packages/waterfall-core/src/sim/random'
      export { randomScene } from './packages/waterfall-core/src/sim/config'
      export { keepGrown } from './packages/waterfall-core/src/sim/moss-growth'
      export { positionShot } from './packages/waterfall-core/src/sim/tour-scrub'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { mossPlacements, MossStrands, siteRoom, strandLists, strandPlan, strandStarts, MossTiles, warmMossTiles, slideFront, rockOut, lanesAt, SlideFlow, slideFloats, slideLanes, pyramids, mossDials, mossDefaults, mossGrows, lichenGrows, growthUniforms, mossUniforms, strandsGrow,
  assignable, shuffleDefaults, randomScene, keepGrown, positionShot } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(mossDefaults)
const strandShader = readShader('moss-strands')
const common = readShader('common'), growth = readShader('growth'), coatShader = readShader('moss')

test('scenes keep the flat moss and lichen they had, but for those made for the new kinds', () => {
  const grown = m.presets.filter((_, i) => mossGrows(m.preset(i))).map(({ name }) => name)
  assert.deepEqual(grown, [
    'Every Drop Takes the Long Way', 'Somebody Upholstered the Rocks',
    'It Brings Its Own Light', 'Straight Down the Green Wall',
  ])
  for (let i = 0; i < m.presets.length; i++) {
    if (grown.includes(m.presets[i].name)) continue
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], mossDefaults[key], m.presets[i].name + ' ' + key)
    assert.ok(!mossGrows(s) && !lichenGrows(s) && !strandsGrow(s))
  }
})

test('the new settings stay together, so links keep their places', () => {
  const all = Object.keys(m.defaults), first = Math.min(...keys.map((key) => all.indexOf(key)))
  assert.deepEqual(all.slice(first, first + keys.length).sort(), [...keys].sort(), 'links count on the order, so later settings follow the moss')
  assert.ok(first > all.indexOf('palms'), 'and the moss follows the palms')
  assert.ok(Object.keys(mossDials.controls).every(assignable))
})

test('saved scenes keep their bytes, and a scene with new moss comes back', () => {
  const name = 'Florida Electric', index = m.presetIndex(name)
  const s = regressionScene(m, name), rig = new m.CameraRig()
  rig.frame(s)
  const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), index)
  for (const key of keys) assert.ok(!save(s).includes(`"${key}"`), key)
  const grown = { ...s, mossKind: 'Peat', lichenKind: 'Map', lichen: .5, mossSpread: 40, mossSpeed: 2 }
  assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
  assert.throws(() => m.validateSettings({ ...s, mossKind: 'Plastic' }))
  const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild: true })
  for (const key of keys) assert.equal(settings[key], mossDefaults[key], key)
})

const near = (value, wanted, by = .0002) => assert.ok(Math.abs(value - wanted) < by, `${value} is not ${wanted}`)
/** A scene that has run for `time` seconds, and its cover after some more. */
function running(s, time) {
  const sim = new m.Simulation()
  sim.time = time
  sim.tick(s)
  return { sim, cover: (now, seconds = 0) => {
    for (let i = 0; i < seconds * 120; i++) sim.tick(now)
    return sim.mossGrowth.cover(now, sim.time)
  } }
}
const plain = { ...m.preset(0), timeScale: 1 }
const young = { ...plain, mossKind: 'Cushion', mossSpread: 22, mossSpeed: 2 }

test('a paused exposure has its own growth, hand settings and flood bands', () => {
  const sim = new m.Simulation()
  sim.time = 4
  sim.mossGrowth.restore(8, young)
  sim.floodMemory.restore(new Float32Array(sim.floodMemory.bands.length).fill(.5))
  sim.paused = true
  const shot = sim.forkForPhoto()
  assert.deepEqual(shot.floodMemory.snapshot(), sim.floodMemory.snapshot())
  shot.advance(.1, young)
  near(shot.mossGrowth.cover(young, shot.time), .302)
  shot.tick({ ...young, mossSpeed: -1 })
  shot.floodMemory.clear()
  near(sim.mossGrowth.cover(young, sim.time), .30)
  assert.ok(sim.floodMemory.snapshot().every(value => value === .5))
  assert.equal(sim.time, 4)
})

test('growth counts from the moment it is set, however long the scene has run', () => {
  const { sim, cover } = running(plain, 300)
  near(cover(young), .22)
  near(cover(young, 5), .32)
  // A pause holds it, and still shows what is set meanwhile.
  sim.paused = true
  sim.advance(1, young)
  near(cover(young), .32)
  near(cover({ ...young, mossSpread: 60 }), .6)
  // Another kind goes on where the last one was. Undo and redo begin again.
  near(cover({ ...young, mossKind: 'Peat' }, 1), .34)
  near(cover(plain, 1), 1)
  near(cover(young), .22)
  near(cover({ ...young, mossSpeed: -4 }, 2), .14)
  near(cover({ ...young, mossSpeed: -4 }, 8), 0)
  near(cover({ ...young, mossSpeed: 0 }, 1), .22)
  near(cover(young, 60), 1)
  near(cover({ ...young, mossSpeed: 0 }), .22)
})

test('a new speed set by hand goes on from the cover reached', () => {
  const { sim, cover } = running(young, 0)
  const edit = (s, patch) => ({ ...s, ...keepGrown(s, patch, sim.mossGrowth.cover(s, sim.time)) })
  near(cover(young, 6), .34, .003)
  const slower = edit(young, { mossSpeed: -1 })
  assert.equal(slower.mossSpread, 34)
  near(cover(slower, 4), .3)
  const held = edit(slower, { mossSpeed: 0 })
  near(cover(held, 5), .3)
  near(cover(edit(held, { mossSpeed: 5 }), 2), .4)
  // A look sets its own Spread. Undo brings the old one back.
  near(cover(edit(held, { mossSpeed: 1, mossSpread: 100 })), 1)
  near(cover(slower), .34)
  // Nothing else moves Spread, and automation of Spread keeps its own.
  for (const patch of [{ mossDepth: 2 }, { mossSpeed: young.mossSpeed }]) assert.equal(keepGrown(young, patch, .5), patch)
  const patch = { mossSpeed: 1 }
  assert.equal(keepGrown(plain, patch, .5), patch)
  assert.equal(keepGrown({ ...young, routes: { mossSpread: 1 } }, patch, .5), patch)
})

test('automation of the speed bends the growth and never starts it again', () => {
  const { cover } = running({ ...young, mossSpeed: 0 }, 300)
  const moved = (mossSpeed) => ({ ...young, mossSpeed, routes: { mossSpeed: 1 } })
  near(cover(moved(4), 5), .42)
  near(cover(moved(0), 1), .42)
  near(cover(moved(-1), 2), .4)
  const macro = { ...young, mossSpeed: 3, routes: { macro1: 1 }, macroMap: [{ label: 'Grow', targets: [{ key: 'mossSpeed', from: 0, to: 4 }] }] }
  near(cover(macro, 1), .43)
  near(cover({ ...macro, mossSpeed: 1 }, 1), .44)
})

test('a file, a link and a photo open as far grown as the scene was', async () => {
  const { sim, cover } = running(plain, 300), rig = new m.CameraRig()
  rig.frame(young)
  const grown = cover(young, 4)
  near(grown, .3)
  assert.equal(sim.forkForPhoto().mossGrowth.cover(young, sim.time), grown)
  const json = m.sceneJSON(young, rig, sim, 0), link = await m.shareURL(json, 'https://waterfall.test/')
  for (const saved of [json, await m.readShare(new URL(link).hash)]) {
    const copy = new m.Simulation(), { settings } = m.restoreScene(saved, new m.CameraRig(), copy)
    near(copy.mossGrowth.cover(settings, copy.time), grown, 1e-9)
    copy.tick(settings)
    near(copy.mossGrowth.cover(settings, copy.time), grown)
  }
  // A preview and a jump in a tour have only the clock.
  near(new m.Simulation().mossGrowth.cover(young, 10), .42)
  assert.ok(!m.sceneJSON({ ...young, mossSpeed: 0 }, rig, sim, 0).includes('mossGrowth'))
})

/** Settings in a scene that has run, was saved and is opened again, still paused. */
function reopened(s, time, mix) {
  const { sim } = running(s, time), rig = new m.CameraRig()
  rig.frame(s)
  sim.paused = true
  const copy = new m.Simulation()
  const { settings } = m.restoreScene(m.sceneJSON(s, rig, sim, 0, mix?.serialize(sim.signalTime)), new m.CameraRig(), copy)
  assert.ok(copy.paused)
  const opens = (now) => {
    const again = new m.Simulation()
    m.restoreScene(m.sceneJSON(now, rig, copy, 0), new m.CameraRig(), again)
    near(again.mossGrowth.cover(now, again.time), copy.mossGrowth.cover(now, copy.time), 1e-9)
  }
  const cover = (now, seconds = 0) => {
    for (let i = 0; i < seconds * 120; i++) copy.tick(now)
    return copy.mossGrowth.cover(now, copy.time)
  }
  const edit = (now, patch) => ({ ...now, ...keepGrown(now, patch, cover(now)) })
  return { settings, cover, edit, opens }
}

test('moss set in a scene that was opened paused grows from then on, and the scene can be saved', () => {
  // A scene without moss gets a kind and a speed, in either order or both at once.
  const bare = { ...plain, mossSpread: 20 }
  for (const patches of [[{ mossKind: 'Cushion' }, { mossSpeed: 1 }], [{ mossSpeed: 1 }, { mossKind: 'Cushion' }], [{ mossKind: 'Cushion', mossSpeed: 1 }]]) {
    const { settings, cover, edit, opens } = reopened(bare, 600), s = patches.reduce(edit, settings)
    near(cover(s), .2)
    opens(s)
    near(cover(s, 5), .25)
  }
  // Moss that stood still starts to grow, and moss that grew goes on at another speed.
  const still = reopened({ ...young, mossSpeed: 0 }, 600), growing = still.edit(still.settings, { mossSpeed: 1 })
  near(still.cover(growing), .22)
  still.opens(growing)
  near(still.cover(growing, 5), .27)
  const grown = reopened({ ...young, mossSpeed: .1 }, 300)
  near(grown.cover(grown.settings), .52, .003)
  const faster = grown.edit(grown.settings, { mossSpeed: 1 })
  near(grown.cover(faster), .52, .003)
  near(grown.cover({ ...faster, mossSpread: 30 }), .3)
})

test('moss in an A/B mix that was opened paused grows from then on, and grown moss stays', async () => {
  const bare = { ...plain, mossSpread: 20 }, at = (settings, position) => {
    const mix = new m.Crossfader({ index: 0, settings }, 1)
    mix.seek(position)
    return mix
  }
  const { settings, cover, edit, opens } = reopened(bare, 600, at(bare, 0))
  const s = edit(settings, { mossKind: 'Cushion', mossSpeed: 1 })
  near(cover(s), .2)
  opens(s)
  near(cover(s, 5), .25)
  // Between two scenes the picture has a Spread and speed of its own, in a file and in a link.
  for (const position of [0, .37, .8, 1]) {
    const mix = at(young, position), shown = mix.frame().settings, { sim } = running(shown, 0), rig = new m.CameraRig()
    rig.frame(shown)
    for (let i = 0; i < 600; i++) sim.tick(shown)
    sim.paused = true
    const json = m.sceneJSON(shown, rig, sim, 0, mix.serialize(sim.signalTime)), link = await m.shareURL(json, 'https://waterfall.test/')
    for (const saved of [json, await m.readShare(new URL(link).hash)]) {
      const copy = new m.Simulation()
      m.restoreScene(saved, new m.CameraRig(), copy)
      const again = m.Crossfader.restore(JSON.parse(saved).crossfader).frame().settings
      near(copy.mossGrowth.cover(again, copy.time), sim.mossGrowth.cover(shown, sim.time), 1e-9)
      copy.tick(again)
      near(copy.mossGrowth.cover(again, copy.time), sim.mossGrowth.cover(shown, sim.time))
    }
  }
})

test('moss after a long jump in a tour can be saved, grown full or gone', () => {
  for (const [mossSpeed, full] of [[5, 1], [-5, 0]]) {
    const s = { ...young, mossSpeed }, sim = new m.Simulation(), rig = new m.CameraRig(), cue = { scene: 'x', hold: 60, mode: 'Cut', out: 0 }
    positionShot({ camera: rig, sim, arriving: null }, {}, cue, s, 30)
    sim.paused = true
    near(sim.mossGrowth.cover(s, sim.time), full)
    const copy = new m.Simulation()
    m.restoreScene(m.sceneJSON(s, rig, sim, 0), new m.CameraRig(), copy)
    near(copy.mossGrowth.cover(s, copy.time), full)
    // What is set during that pause counts from then.
    near(sim.mossGrowth.cover({ ...s, mossSpread: 40 }, sim.time), .4)
  }
})

test('automation that lifts Spread to its peak takes nothing away from the growth', () => {
  const s = { ...young, mossSpread: 40, mossSpeed: 1, routes: { mossSpread: 1 } }
  const { cover } = running(s, 0)
  near(cover(s, 30), .7)
  near(cover({ ...s, mossSpread: 100 }, 5), 1)
  near(cover(s, 1), .76)
  near(cover(s, 24), 1)
  // Growth in reverse passes through bare stone the same way.
  const back = { ...s, mossSpread: 80, mossSpeed: -1 }, thinning = running(back, 0).cover
  near(thinning(back, 30), .5)
  near(thinning({ ...back, mossSpread: 0 }, 5), 0)
  near(thinning(back, 1), .44)
})

test('placement is opt-in and leaves the other colonies and the old field order alone', () => {
  const settings = m.preset(0), plain = growthUniforms(settings, 0)
  assert.equal(settings.mossPlacement, 'Natural')
  assert.equal(plain.at(-1), 0)
  assert.ok(Object.keys(m.defaults).indexOf('mossPlacement') > Object.keys(m.defaults).indexOf('deerKind'))
  const rig = new m.CameraRig()
  rig.frame(settings)
  const saved = JSON.parse(m.sceneJSON(settings, rig, new m.Simulation(), 0)).settings
  assert.ok(!('mossPlacement' in saved))
  assert.equal(m.validateSettings(saved).mossPlacement, 'Natural')
  for (const [i, mossPlacement] of ['Natural', 'Tideline', 'Spray zone', 'Ledges', 'Walls'].entries()) {
    const edited = { ...settings, mossPlacement }
    assert.deepEqual(growthUniforms(edited, 0), [...plain.slice(0, -1), i])
    const json = m.sceneJSON(edited, rig, new m.Simulation(), 0)
    assert.deepEqual(m.validateSettings(JSON.parse(json).settings), edited)
  }
  assert.throws(() => m.validateSettings({ ...settings, mossPlacement: 'Unknown' }))
})

test('a new kind takes the place of the flat growth, and leaves the other alone', () => {
  const s = { ...m.preset(0), mossCover: 1, lichen: .6 }
  const [cover, stain] = [4, 8]
  const plain = growthUniforms(s, 0)
  assert.equal(plain[cover], 1)
  const mossy = growthUniforms({ ...s, mossKind: 'Cushion', mossSpread: 0 }, 0)
  assert.equal(mossy[cover], 0)
  assert.equal(mossy[stain], plain[stain])
  const crusted = growthUniforms({ ...s, lichenKind: 'Map' }, 0)
  assert.equal(crusted[stain], 0)
  // The coat covers stone alone, so what is built keeps its stain.
  const built = 30
  for (const packed of [plain, crusted]) assert.equal(packed[built], .6)
  const scene = readShader('scene')
  assert.match(scene, /colonize\([^;]*,true,g\.support\.z,surface\.base/)
  // So do the power station and small carvings, which mossBank leaves out too.
  assert.match(scene, /let bare=kind==6&&\(terrace\|\|g\.style\.w==12\.\);\s*let garden=colonize\([^;]*,select\(g\.lichens\.x,g\.support\.z,bare\),color/)
  assert.equal(crusted[cover], plain[cover])
  const waiting = growthUniforms({ ...s, mossKind: 'Cushion', lichenKind: 'Map' }, 0, { moss: false, lichen: false })
  assert.deepEqual(waiting, plain, 'the flat growth stays until the new kinds are ready')
  assert.equal(mossUniforms({ ...s, lichenKind: 'Map' }, 0, 1).length, 24)
})

test('the buffers of what hangs are as long as the shader takes them to be', () => {
  const lengths = (name) => strandShader.match(new RegExp(`const ${name}=array<u32,\\d>\\(([^)]*)\\)`))[1].split(',').map(parseFloat)
  assert.deepEqual(lengths('siteRoom'), [...siteRoom])
  assert.deepEqual(lengths('itemRoom'), strandLists.map(({ room }) => room))
  assert.deepEqual(lengths('itemStart'), strandStarts)
  assert.equal(+strandShader.match(/kept:array<u32,(\d+)>/)[1], strandStarts.at(-1) + strandLists.at(-1).room)
  // Each list is bound as a part of one buffer, and a part has to start at a multiple of 256 bytes.
  for (const start of strandStarts) assert.equal(start * 48 % 256, 0)
})

test('nothing is stored, computed or drawn for the flat kinds, and leaving a new one frees it all', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const frame = (patch) => {
    device.log.draws.length = device.log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return {
      draws: new Set(device.log.draws.map(([vertex]) => vertex).filter((name) => /^(moss|lichen|strand)/.test(name))),
      steps: new Set(device.log.dispatches.map(([step]) => step).filter((name) => name.startsWith('moss'))),
    }
  }
  /** Frames until every sheet of close detail is there. */
  const settled = (patch) => {
    let last = frame(patch)
    for (let i = 0; i < 9 && renderer.objects.moss.growing; i++) last = frame(patch)
    return last
  }
  const none = { draws: new Set(), steps: new Set() }
  assert.deepEqual(frame({ mossDepth: 3, mossStalks: 1 }), none)
  assert.equal(renderer.objects.moss, undefined)
  const before = device.log.live
  const wild = { mossKind: 'Wild mix', lichenKind: 'Wild mix', mossCover: 1, lichen: .5 }
  assert.deepEqual(frame(wild), none, 'nothing is drawn while its passes compile')
  await renderer.looks.pending
  const grown = settled(wild)
  assert.ok(['mossBankVS', 'lichenBankVS', 'strandVS'].every((name) => grown.draws.has(name)), [...grown.draws].join())
  const picking = ['mossPick', 'mossCut', 'mossCount', 'mossSum', 'mossPlace', 'mossShape']
  assert.deepEqual([...grown.steps], ['mossMeasure', 'mossSelect', 'mossOffsets', 'mossSurvey', ...picking])
  assert.deepEqual([...frame(wild).steps], picking, 'the stone is searched once')
  assert.equal(frame({ ...wild, mossStalks: 0, mossHang: 0, lichenKind: 'Map' }).steps.size, 0)
  assert.deepEqual(frame({}), none)
  assert.equal(renderer.objects.moss, undefined)
  assert.equal(device.log.live, before)
  renderer.destroy()
})

test('a second plant waits for its passes while the first stays', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const drawn = (patch) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, mossCover: 1, lichen: .5, mossHang: 0, mossStalks: 0, ...patch }, 0)
    return [...new Set(device.log.draws.map(([vertex]) => vertex).filter((name) => /^(moss|lichen|strand)/.test(name)))].sort()
  }
  drawn({})
  drawn({ mossKind: 'Cushion' })
  await renderer.looks.pending
  const moss = drawn({ mossKind: 'Cushion' })
  assert.ok(moss.length && moss.every((name) => name.startsWith('moss')))
  assert.deepEqual(drawn({ mossKind: 'Cushion', lichenKind: 'Map' }), moss)
  assert.ok(renderer.looks.pending)
  await renderer.looks.pending
  assert.ok(drawn({ mossKind: 'Cushion', lichenKind: 'Map' }).includes('lichenBankVS'))
  assert.ok(!drawn({ mossKind: 'Peat', lichenKind: 'Map', mossHang: .3 }).includes('strandVS'))
  await renderer.looks.pending
  assert.ok(drawn({ mossKind: 'Peat', lichenKind: 'Map', mossHang: .3 }).includes('strandVS'))
  renderer.destroy()
})

test('the rock of a slide carries the coat, and no other scene compiles or draws it', async () => {
  const { s, device, output, rig, sim, renderer } = setup(), late = new Set(), ahead = new Set()
  for (const [name, seen] of [['createRenderPipeline', late], ['createRenderPipelineAsync', ahead]]) {
    const make = device[name]
    device[name] = (spec) => { seen.add(spec.vertex.entryPoint); return make(spec) }
  }
  const moss = { mossKind: 'Wild mix', mossCover: 1 }, lichen = { lichenKind: 'Wild mix', lichen: .5 }, slope = { slideRun: 3 }
  const frame = (patch) => {
    device.log.draws.length = device.log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return {
      stone: device.log.draws.some(([vertex]) => vertex === 'slideStoneVS'),
      coats: device.log.draws.filter(([vertex]) => /^(moss|lichen)SlideVS/.test(vertex)).map(([vertex, , , layers]) => `${vertex} ${layers}`),
      searches: device.log.dispatches.some(([step]) => step === 'mossSurvey'),
    }
  }
  /** The first frame, and one with all that it asked for. */
  const both = async (patch) => {
    const first = frame(patch)
    await renderer.looks.pending
    for (let i = 0; i < 9; i++) frame(patch)
    return [first, frame(patch)]
  }
  await both({})
  renderer.keepsLand = true // as under a hand, where no new scene opens
  const [, bank] = await both(moss)
  assert.deepEqual(bank, { stone: false, coats: [], searches: false })
  const [, bare] = await both(slope)
  assert.deepEqual(bare, { stone: true, coats: [], searches: false })
  assert.ok(![...late, ...ahead].some((name) => /^(moss|lichen)Slide/.test(name)), 'neither compiles the pass for both')
  // The slide has been seen without moss. With it, both wait for their new passes.
  await both({ ...moss, ...lichen })
  const [first, last] = await both({ ...moss, ...lichen, ...slope })
  assert.deepEqual([first.stone, first.coats], [false, []])
  assert.ok(last.stone)
  assert.deepEqual([...new Set(last.coats)].sort(), ['lichenSlideVS 1', 'mossSlideVS 1', 'mossSlideVS 2'], 'the mirror needs no lining')
  assert.ok(!late.has('mossSlideVS') && !late.has('lichenSlideVS'), 'nothing compiles inside a frame')
  // Water that moves over the stone starts no new search. A new shape does.
  assert.equal(frame({ ...moss, ...lichen, ...slope, flow: s.flow * 1.5 }).searches, false)
  assert.equal(frame({ ...moss, ...lichen, slideRun: 3.5 }).searches, true)
  assert.equal(frame({ ...moss, ...lichen, slideRun: 3.5 }).searches, false)
  assert.deepEqual(frame({ ...moss, ...lichen }), { stone: false, coats: [], searches: true })
  renderer.destroy()
})

test('a new kind waits for its sheets while the one before it stays', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const write = device.queue.writeBuffer.bind(device.queue)
  let kind
  device.queue.writeBuffer = (buffer, at, data, ...rest) => {
    if (buffer.label === 'Moss in the camera') kind = data[0]
    return write(buffer, at, data, ...rest)
  }
  const kinds = { Cushion: 0, 'Wild mix': 5 }
  const frame = (mossKind) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, mossCover: 1, mossStalks: 0, mossHang: 0, mossKind }, 0)
    return { sheets: renderer.objects.moss?.tiles.drawn.size, kind, drawn: device.log.draws.some(([vertex]) => vertex === 'mossBankVS') }
  }
  frame('Carpet')
  frame('Cushion')
  await renderer.looks.pending
  assert.deepEqual(frame('Cushion'), { sheets: 1, kind: kinds.Cushion, drawn: true })
  for (const sheets of [2, 3, 4]) assert.deepEqual(frame('Wild mix'), { sheets, kind: kinds.Cushion, drawn: true })
  assert.deepEqual(frame('Wild mix'), { sheets: 5, kind: kinds['Wild mix'], drawn: true })
  // The first frame of a scene has nothing to hold on to.
  renderer.objects.moss.destroy()
  delete renderer.objects.moss
  renderer.clear()
  assert.deepEqual(frame('Wild mix'), { sheets: 5, kind: kinds['Wild mix'], drawn: true })
  renderer.destroy()
})

test('automation takes the cover through zero without building anything again', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const frame = (patch) => {
    device.log.draws.length = device.log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, mossKind: 'Cushion', mossCover: 1, routes: { mossCover: 1 }, ...patch }, 0)
    return device.log.draws.some(([vertex]) => /^(moss|strand)/.test(vertex))
  }
  frame({ mossKind: 'Carpet' })
  frame({})
  await renderer.looks.pending
  for (let i = 0; i < 4; i++) frame({})
  const coat = renderer.objects.moss, { live } = device.log
  assert.ok(coat && frame({}))
  assert.equal(frame({ mossCover: 0 }), false)
  assert.equal(frame({}), true)
  assert.equal(renderer.objects.moss, coat)
  assert.equal(device.log.live, live)
  assert.ok(!device.log.dispatches.some(([step]) => step === 'mossSurvey'), 'the stone is not searched again')
  // By hand it is gone, and so is all that it held.
  assert.equal(frame({ mossCover: 0, routes: {} }), false)
  assert.equal(renderer.objects.moss, undefined)
  renderer.destroy()
})

test('compiling ahead comes to an end, and whoever asks meanwhile waits for it too', async () => {
  const waiting = [], device = {
    createBindGroupLayout: () => ({}), createPipelineLayout: () => ({}), createShaderModule: () => ({}), createSampler: () => ({}),
    createRenderPipelineAsync: () => new Promise((done) => waiting.push(done)),
    createComputePipelineAsync: () => new Promise((done) => waiting.push(done)),
  }
  const plan = strandPlan(device, { module: () => ({}) }), now = (start) => start()
  for (const warm of [() => plan.warm(now), () => warmMossTiles(device, now)]) {
    const first = warm(), asked = waiting.length
    let ready = false
    const second = warm().then(() => { ready = true })
    assert.equal(waiting.length, asked, 'nothing is compiled twice')
    await new Promise(setImmediate)
    assert.equal(ready, false)
    for (const done of waiting.splice(0)) done({})
    await Promise.all([first, second])
    assert.equal(warm(), undefined, 'a scene that has all it needs asks for nothing')
  }
})

test('a crowd is thinned by the places themselves, so a still view repeats and a moving one keeps the same', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu([])
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, globalThis[key]]))
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals
    // The passes as they are. Only which places have grown is made up: all of them.
    const entries = ['mossPick', 'mossCut', 'mossCount', 'mossSum', 'mossPlace', 'mossShape']
    const passes = entries.map(name => shaderFunction(strandShader, name)).join('\n')
    const find = shaderFunction(strandShader, 'mossFind')
    const listOf = (sort) => find.match(new RegExp(`what==${sort}\\)[\\s\\S]*?return Found\\((\\w+\\+1u),Item`))[1]
    const code = await withParts(`${passes}
      fn mossFind(at:u32)->Found{
        var what=HANGS;
        if(at>=siteStart(CUPS)){what=CUPS;}else if(at>=siteStart(STALKS)){what=STALKS;}
        if(at-siteStart(what)>=atomicLoad(&tally[what])){return Found();}
        return Found(array(NEAR+1u,${listOf('STALKS')},${listOf('CUPS')})[what],Item(vec4f(sites[at].at,1.),vec4f(0.),vec4f(0.)));
      }`, 'moss-strands', 'common')
    const module = device.createShaderModule({ code })
    const make = device.createBuffer.bind(device), buffers = {}
    device.createBuffer = (d) => {
      const buffer = make(/^(Moss|Lichen)/.test(d.label ?? '') ? { ...d, usage: d.usage | B.COPY_SRC | B.COPY_DST } : d)
      buffers[d.label] = buffer
      return buffer
    }
    const plan = strandPlan(device, { module: () => module })
    const drawing = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: 1, buffer: {} }, { binding: 1, visibility: 2, texture: { viewDimension: '2d-array' } },
      { binding: 2, visibility: 1, buffer: { type: 'read-only-storage' } },
    ] })
    const look = make({ size: 256, usage: B.UNIFORM }), image = device.createTexture({ size: [1, 1, 2], format: 'rgba8unorm', usage: T.TEXTURE_BINDING })
    const strands = new MossStrands(device, plan, drawing, [look], image.createView({ dimension: '2d-array' }))
    const scene = device.createBindGroup({ layout: plan.frame, entries: [
      { binding: 0, resource: { buffer: look } }, { binding: 1, resource: image.createView({ dimension: '2d', arrayLayerCount: 1 }) }, { binding: 2, resource: device.createSampler() },
      { binding: 13, resource: { buffer: make({ size: 16, usage: B.STORAGE }) } },
    ] })
    const { room } = strandLists[2], places = new Float32Array(4 * 20000)
    for (let i = 0; i < places.length; i += 4) places.set([Math.sin(i) * 5, (i % 97) / 40, Math.cos(i * 1.7) * 5], i)
    for (const start of [0, siteRoom[0], siteRoom[0] + siteRoom[1]]) device.queue.writeBuffer(buffers['Moss places'], 16 * start, places)
    const all = (count) => Array.from({ length: count }, (_, i) => [places.subarray(4 * i, 4 * i + 3).join(), 1])
    /** What shows in each list when so many want to: the places in the order they are drawn, with their length. */
    const shown = async (hangs, stalks, cups) => {
      device.queue.writeBuffer(buffers['Moss places found'], 0, new Uint32Array([hangs, stalks, cups, 0]))
      const { size } = buffers['Moss strands'], cmd = device.createCommandEncoder(), read = make({ size: 64 + size, usage: B.MAP_READ | B.COPY_DST })
      strands.pick(cmd, 0, scene)
      cmd.copyBufferToBuffer(buffers['Moss draws'], 0, read, 0, 64)
      cmd.copyBufferToBuffer(buffers['Moss strands'], 0, read, 64, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const data = read.getMappedRange().slice(0)
      read.destroy()
      const draws = new Uint32Array(data), items = new Float32Array(data, 64)
      return strandStarts.map((start, list) => Array.from({ length: draws[4 * list + 1] }, (_, i) => {
        const at = 12 * (start + i)
        return [items.subarray(at, at + 3).join(), items[at + 3]]
      }))
    }
    const cups = async (wanted) => (await shown(0, 0, wanted))[2]
    const few = await cups(3000)
    assert.deepEqual(few, all(3000))
    const crowd = await cups(6000)
    assert.ok(crowd.length <= room && crowd.length > .95 * room, `${crowd.length} of ${room}`)
    for (let i = 0; i < 5; i++) assert.deepEqual(await cups(6000), crowd)
    // Stalks in thousands leave every strand close by as it is.
    const [strandsNear, , , stalks] = await shown(5000, 20000, 0)
    assert.deepEqual(strandsNear, all(5000))
    assert.ok(stalks.length > .95 * strandLists[3].room)
    // A tenth more come into view. Those that give way were already short.
    const more = new Set((await cups(6600)).map(([place]) => place)), had = new Set(crowd.map(([place]) => place))
    const known = new Set(few.map(([place]) => place))
    assert.ok([...more].every((place) => had.has(place) || !known.has(place)), 'nobody comes back in a denser crowd')
    const gone = crowd.filter(([place]) => !more.has(place))
    assert.ok(gone.length > 100 && gone.every(([, length]) => length < .7), `${gone.length} gone, up to ${Math.max(...gone.map(([, length]) => length))}`)
    strands.destroy()
  } finally {
    device.destroy()
    Object.assign(globalThis, saved)
  }
})

test('what stands off the coat grows only where the coat does, and goes where the stone goes', { skip: !process.env.CASCADE_DAWN }, async () => {
  const ctx = setup(), entries = {}
  for (const name of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline']) {
    const make = ctx.device[name]
    ctx.device[name] = (spec) => {
      const { module, entryPoint } = spec.vertex ?? spec.compute
      entries[entryPoint] = module.code
      return make(spec)
    }
  }
  const moss = { mossKind: 'Curtain', mossCover: 1, mossHang: .5, mossHabitat: 0 }
  /** What the shaders read of a scene, seen from so near that every strand shows. */
  const globalsOf = async (patch = {}, change = () => {}) => {
    let frame
    for (let i = 0; i < 3; i++) {
      ctx.device.log.uniforms.length = 0
      ctx.renderer.render(ctx.output, ctx.rig, ctx.sim, { ...ctx.s, ...moss, ...patch }, 0)
      frame = ctx.device.log.uniforms.findLast((data) => data.length === globalsLength)
      await ctx.renderer.looks.pending
    }
    globalSpan(frame, 'screen')[1] = 4e4
    change(frame)
    return frame
  }
  const fan = { slideRun: 5, slideSteps: 1, slideGather: -.6 }, plain = await globalsOf({ mangroves: 1 }), sloping = await globalsOf(fan)
  const river = await globalsOf({ riverEnabled: true }), folded = await globalsOf({ pattern: 'Origami' })
  assert.ok(globalSpan(river, 'channel')[0] > 0 && globalSpan(folded, 'pattern')[0] > 0)
  const eroded = await globalsOf({ ruinWear: .8 })
  const gardens = {}
  for (const mossPlacement of mossPlacements) gardens[mossPlacement] = await globalsOf({ mossPlacement })
  const tideline = gardens.Tideline
  const half = await globalsOf({ mangroves: 1 }, (data) => { globalSpan(data, 'season').set([.5, 0, 0]) })
  const { gpu, globals } = nativeGpu([])
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, globalThis[key]]))
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals, errors = []
    device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
    const make = device.createBuffer.bind(device), buffers = {}
    device.createBuffer = (d) => (buffers[d.label] = make(/^Moss (strands|draws)/.test(d.label ?? '') ? { ...d, usage: d.usage | B.COPY_SRC } : d))
    const filled = (data, usage) => {
      const buffer = make({ size: data.byteLength, usage: usage | B.COPY_DST })
      device.queue.writeBuffer(buffer, 0, data)
      return buffer
    }
    const read = async (from) => {
      const to = make({ size: from.size, usage: B.MAP_READ | B.COPY_DST }), cmd = device.createCommandEncoder()
      cmd.copyBufferToBuffer(from, 0, to, 0, from.size)
      device.queue.submit([cmd.finish()])
      await to.mapAsync(GPUMapMode.READ)
      return to.getMappedRange()
    }
    const plan = strandPlan(device, { module: (entry) => device.createShaderModule({ code: entries[entry] }) })
    const drawing = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: 1, buffer: {} }, { binding: 1, visibility: 2, texture: { viewDimension: '2d-array' } },
      { binding: 2, visibility: 1, buffer: { type: 'read-only-storage' } },
    ] })
    const grain = device.createTexture({ size: [512, 512], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
    device.queue.writeTexture({ texture: grain }, Uint8Array.from({ length: 512 * 512 * 4 }, (_, i) => Math.imul(i ^ (i >> 7), 2654435761) >>> 24), { bytesPerRow: 2048 }, [512, 512])
    const tiles = device.createTexture({ size: [1, 1, 2], format: 'rgba8unorm', usage: T.TEXTURE_BINDING }).createView({ dimension: '2d-array' })
    const sceneOf = (data, floor = make({ size: 1 << 16, usage: B.STORAGE })) => device.createBindGroup({ layout: plan.frame, entries: [
      { binding: 0, resource: { buffer: filled(data, B.UNIFORM) } }, { binding: 1, resource: grain.createView() },
      { binding: 2, resource: device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear' }) },
      { binding: 13, resource: { buffer: floor } },
    ] })
    // Probe the actual shared shader at the pool, under water, at the falls,
    // on a high shelf and on a high vertical wall, all in the same scene.
    const siteModule = device.createShaderModule({ code: `${entries.mossBankVS}
      @group(1) @binding(3) var<storage,read_write> garden:array<f32>;
      @compute @workgroup_size(1) fn probeGarden(){
        let up=vec3f(0.,1.,0.);
        let side=vec3f(0.,0.,1.);
        garden[0]=peltSite(vec3f(8.,.2,4.),side);
        garden[1]=peltSite(vec3f(8.,-.2,4.),side);
        garden[2]=peltSite(vec3f(-.53,.2,-1.),side);
        garden[3]=peltSite(vec3f(8.,3.,4.),up);
        garden[4]=peltSite(vec3f(8.,3.,4.),side);
      }` })
    const sites = device.createComputePipeline({ layout: 'auto', compute: { module: siteModule, entryPoint: 'probeGarden' } })
    const sample = async (frame) => {
      const result = make({ size: 20, usage: B.STORAGE | B.COPY_SRC })
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(sites)
      for (const [index, binding, buffer] of [[0, 0, filled(frame, B.UNIFORM)], [1, 3, result]])
        pass.setBindGroup(index, device.createBindGroup({ layout: sites.getBindGroupLayout(index), entries: [{ binding, resource: { buffer } }] }))
      pass.dispatchWorkgroups(1)
      pass.end()
      device.queue.submit([cmd.finish()])
      return [...new Float32Array(await read(result))]
    }
    for (const [name, expected] of Object.entries({
      Natural: [1, 1, 1, 1, 1], Tideline: [1, 0, 1, 0, 0], 'Spray zone': [0, 0, 1, 0, 0],
      Ledges: [0, 0, 0, 1, 0], Walls: [1, 0, 1, 0, 1],
    })) assert.deepEqual(await sample(gardens[name]), expected, name)
    const flooded = tideline.slice()
    globalSpan(flooded, 'flood')[0] = 2.8
    assert.deepEqual(await sample(flooded), [0, 0, 0, 1, 1], 'the tideline follows the rising pool')
    /** An overhang of 3 by 3 metres, as triangles of the banks or of tree roots. */
    const patch = (kind, code, at, foot = [0, -1, 0]) => {
      const steps = 24, corner = (i, j) => [at[0] + 3 * i / steps, at[1] + .4 * j / steps, at[2] + 3 * j / steps, ...foot, kind, code]
      return new Float32Array(Array.from({ length: steps * steps }, (_, c) => {
        const i = c % steps, j = Math.floor(c / steps)
        return [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i, j + 1), corner(i + 1, j), corner(i + 1, j + 1)]
      }).flat(2))
    }
    /** Where the scene draws that stone. */
    const stood = async (entry, place, scene, stone) => {
      const layout = device.createBindGroupLayout({ entries: [{ binding: 2, visibility: 4, buffer: { type: 'read-only-storage' } }, { binding: 3, visibility: 4, buffer: { type: 'storage' } }] })
      const module = device.createShaderModule({ code: `${entries[entry]}
        @group(1) @binding(2) var<storage,read> stoneHere:array<f32>;
        @group(1) @binding(3) var<storage,read_write> stoneDrawn:array<vec4f>;
        @compute @workgroup_size(64) fn standStone(@builtin(global_invocation_id) id:vec3u){
          let i=8u*id.x;
          if(i>=arrayLength(&stoneHere)){return;}
          var speed=0.;
          stoneDrawn[id.x]=vec4f(${place}(Geometry(vec3f(stoneHere[i],stoneHere[i+1u],stoneHere[i+2u]),vec3f(stoneHere[i+3u],stoneHere[i+4u],stoneHere[i+5u]),vec2f(stoneHere[i+6u],stoneHere[i+7u])),&speed),1.);
        }` })
      const pipeline = device.createComputePipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [plan.frame, layout] }), compute: { module, entryPoint: 'standStone' } })
      const drawn = make({ size: stone.size / 2, usage: B.STORAGE | B.COPY_SRC }), cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, scene)
      pass.setBindGroup(1, device.createBindGroup({ layout, entries: [{ binding: 2, resource: { buffer: stone } }, { binding: 3, resource: { buffer: drawn } }] }))
      pass.dispatchWorkgroups(Math.ceil(stone.size / 32 / 64))
      pass.end()
      device.queue.submit([cmd.finish()])
      const corners = new Float32Array(await read(drawn)), corner = (i) => new Vector3().fromArray(corners, 4 * i)
      return Array.from({ length: corners.length / 12 }, (_, i) => new Triangle(corner(3 * i), corner(3 * i + 1), corner(3 * i + 2)))
    }
    /** How many strands hang from a stone, and how far the worst is from it. */
    const hangs = async (data, vertices, { rooted = false, propGrowth = 0, corners } = {}) => {
      const scene = sceneOf(data), stone = filled(vertices, B.STORAGE)
      const strands = new MossStrands(device, plan, drawing, [filled(new Float32Array(mossUniforms({ ...ctx.s, ...moss, propGrowth }, 1, 2)), B.UNIFORM)], tiles)
      const cmd = device.createCommandEncoder()
      const indices = corners && { buffer: filled(corners, B.STORAGE), format: 'uint32' }
      const triangles = corners ? corners.length / 3 : vertices.length / 24
      strands.survey(cmd, 'here', () => [{ vertices: stone, triangles, indices, rooted }], scene)
      strands.pick(cmd, 0, scene)
      device.queue.submit([cmd.finish()])
      const draws = new Uint32Array(await read(buffers['Moss draws'])), items = new Float32Array(await read(buffers['Moss strands']))
      const roots = strandStarts.flatMap((start, list) => Array.from({ length: draws[4 * list + 1] }, (_, i) => new Vector3().fromArray(items, 12 * (start + i))))
      strands.destroy()
      const drawn = roots.length ? await stood(rooted ? 'mossRootVS' : 'mossBankVS', rooted ? 'treePoint' : 'displace', scene, stone) : [], near = new Vector3()
      assert.deepEqual(errors, [])
      return { roots, count: roots.length, off: Math.max(0, ...roots.map((root) => Math.min(...drawn.map((face) => face.closestPointToPoint(root, near).distanceTo(root))))) }
    }
    const onStone = ({ count, off }, name, near = .02) => assert.ok(count > 20 && off < near, `${name}: ${count} strands, up to ${off.toFixed(3)} m off the stone`)
    const beside = [3, 2, 1], wood = 63 << 12, tree = 32, foot = [4.5, 0, 2]
    const bankPatch = patch(0, 1, beside)
    const bankView = await hangs(plain, bankPatch)
    onStone(bankView, 'a bank')
    // The translucent edges blend in draw order. Rebuild the survey
    // itself on every repeat to exercise the ordering of its GPU workgroups.
    for (let repeat = 0; repeat < 3; repeat++) {
      const next = await hangs(plain, bankPatch)
      assert.equal(next.count, bankView.count)
      for (const [i, root] of next.roots.entries()) {
        assert.ok(root.equals(bankView.roots[i]), 'changed strand order at instance ' + i)
      }
    }
    // Straddle a full survey batch with one indexed bank. All preceding
    // triangles have zero area. Both halves must survive the second scan.
    const corners = bankPatch.length / 8
    const shared = new Uint32Array(3 * 262144 + corners / 2)
    const start = shared.length - corners
    for (let i = 0; i < corners; i++) shared[start + i] = i
    const split = await hangs(plain, bankPatch, { corners: shared })
    onStone(split, 'a bank across two survey batches')
    assert.ok(split.roots.some(root => root.z < 2), 'first half retained')
    assert.ok(split.roots.some(root => root.z > 3), 'second half appended')

    assert.equal(globalSpan(tideline, 'support')[3], 1)
    assert.equal((await hangs(tideline, patch(0, 1, beside))).count, 0, 'the bank above the tideline stays bare')
    onStone(await hangs(tideline, patch(0, 1, [3, .23, 1])), 'the damp edge of the pool')
    for (const [name, kind] of [['a carving', 6.05], ['a boat', 5.9375], ['its oars', 5.90625]]) assert.equal((await hangs(plain, patch(kind, 1, beside), { propGrowth: 1 })).count, 0, name)
    onStone(await hangs(plain, patch(tree, wood, beside, foot), { rooted: true }), 'a root')
    assert.equal((await hangs(plain, patch(3 * 64 + 1, wood, beside, foot), { rooted: true })).count, 0, 'the packed trunk of a palm')
    // Stone that is drawn elsewhere than its corners say.
    onStone(await hangs(half, patch(tree, wood, beside, foot), { rooted: true }), 'a root that grows')
    // A crease cuts through triangles that stay flat.
    onStone(await hangs(folded, patch(0, 1, beside)), 'folded stone', .06)
    onStone(await hangs(river, patch(0, -1, [3.4, 6.6, -8])), 'the bank of a river')
    // The courses of the pyramids sink as they wear, each by its own share.
    const courses = []
    pyramids(m.preset(m.presets.findIndex(({ name }) => name === 'Compass and Straightedge')), (a, b, c, kind, finish, normal) => {
      if (kind === 6.4375 && Math.hypot(a[0], a[2]) < 13) courses.push(...[a, b, c].flatMap((at, i) => [...at, ...normal, kind, finish[i]]))
    }, false)
    onStone(await hangs(plain, new Float32Array(courses), { propGrowth: 1 }), 'a pyramid')
    onStone(await hangs(eroded, new Float32Array(courses), { propGrowth: 1 }), 'a worn pyramid')

    // The water of a slide spreads over the banks beside it and draws back again,
    // while the places on them are searched for only once.
    const front = slideFront({ ...ctx.s, ...fan }), flow = new SlideFlow(front), heights = [.3, .4, .5, .6, .7]
    const water = filled(new Float32Array(slideFloats), B.STORAGE), scene = sceneOf(sloping, water)
    /** Let so much come down, and tell how far to the left it reaches at each height. */
    const pour = (amount) => {
      flow.solve(amount)
      device.queue.writeBuffer(water, 0, flow.data)
      return heights.map((y) => {
        let row = 0
        while (flow.data[lanesAt + 8 * row * slideLanes + 1] > y) row++
        return flow.data[lanesAt + 8 * row * slideLanes]
      })
    }
    const wide = pour(20), narrow = pour(4), grid = 40
    const bank = new Float32Array(heights.flatMap((y, h) => Array.from({ length: grid * 4 }, (_, c) => {
      const i = c % grid, j = Math.floor(c / grid), corner = (k, out) => {
        const x = wide[h] - .6 + (narrow[h] - wide[h] + .6) * k / grid
        return [x, y, rockOut(front, x, y) + .1 * out, 0, -1, 0, 0, 1]
      }
      return [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i, j + 1), corner(i + 1, j), corner(i + 1, j + 1)]
    }).flat(2)))
    // As a window shows moss, without the spray of the falls.
    const strands = new MossStrands(device, plan, drawing, [filled(new Float32Array(mossUniforms({ ...ctx.s, ...moss, ...fan }, 1, 2, 'window')), B.UNIFORM)], tiles)
    const stone = filled(bank, B.STORAGE), look = async () => {
      const cmd = device.createCommandEncoder()
      strands.survey(cmd, 'here', () => [{ vertices: stone, triangles: bank.length / 24, beside: true }], scene)
      strands.pick(cmd, 0, scene)
      device.queue.submit([cmd.finish()])
      const draws = new Uint32Array(await read(buffers['Moss draws'])), items = new Float32Array(await read(buffers['Moss strands']))
      return strandStarts.flatMap((start, list) => Array.from({ length: draws[4 * list + 1] }, (_, i) => [...items.subarray(12 * (start + i), 12 * (start + i) + 3)]))
    }
    const covered = (list) => list.filter(([x, y]) => x > wide[heights.findIndex((h) => Math.abs(h - y) < .01)])
    const dry = await look()
    assert.ok(covered(dry).length > 20, `${covered(dry).length} of ${dry.length} strands hang where much water runs, ${wide} to ${narrow}`)
    pour(20)
    assert.deepEqual(covered(await look()), [], 'none hangs in the water')
    pour(4)
    assert.deepEqual(await look(), dry, 'and they are back when it falls')
    strands.destroy()
    assert.deepEqual(errors, [])
  } finally {
    for (const [key, value] of Object.entries(saved)) value === undefined ? delete globalThis[key] : Object.assign(globalThis, { [key]: value })
    device.destroy()
    ctx.renderer.destroy()
  }
})

test('the close detail of every kind repeats without a cut at the edge of its tile', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu([])
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, globalThis[key]]))
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals, side = 1024
    const make = device.createTexture.bind(device)
    let sheet
    device.createTexture = (d) => {
      const texture = make({ ...d, usage: d.usage | T.COPY_SRC })
      if (d.label === 'Moss tiles') sheet = texture
      return texture
    }
    const tiles = new MossTiles(device, side)
    const kinds = ['cushion', 'feather', 'peat', 'curtain', 'star', 'map', 'leaf', 'sunburst', 'beard']
    for (const [layer, name] of kinds.entries()) {
      const cmd = device.createCommandEncoder(), pixels = device.createBuffer({ size: 4 * side * side, usage: B.MAP_READ | B.COPY_DST })
      tiles.encode(cmd, [layer], true)
      cmd.copyTextureToBuffer({ texture: sheet, origin: [0, 0, layer] }, { buffer: pixels, bytesPerRow: 4 * side }, [side, side])
      device.queue.submit([cmd.finish()])
      await pixels.mapAsync(GPUMapMode.READ)
      const image = new Uint8Array(pixels.getMappedRange()), high = (x, y) => image[4 * (y * side + x)]
      /** The mean step in height from one line of pixels to the next, all around the tile. */
      const steps = (at) => Array.from({ length: side }, (_, i) => {
        let sum = 0
        for (let j = 0; j < side; j++) sum += Math.abs(at(i, j) - at((i + 1) % side, j))
        return sum / side
      })
      for (const [way, line] of [['across', steps(high)], ['down', steps((i, j) => high(j, i))]]) {
        const edge = line.pop(), most = Math.max(...line)
        assert.ok(edge <= 1.15 * most, `${name} ${way}: ${edge.toFixed(1)} at the edge, ${most.toFixed(1)} at most inside`)
      }
      pixels.destroy()
    }
  } finally {
    device.destroy()
    Object.assign(globalThis, saved)
  }
})

test('Carpet reads colour and relief from the full moss scan only when ready', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals: { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } } = nativeGpu([])
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const module = new m.ShaderSource(device, 'Carpet', common, growth, `
      @group(1) @binding(0) var<storage,read_write> result:vec4f;
      @compute @workgroup_size(1) fn sampleCarpet(){
        result=carpetPile(vec3f(0.),vec3f(0.,1.,0.),.001,.5,.5);
      }
    `).module('sampleCarpet')
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'sampleCarpet' } })
    const frame = new Float32Array(globalsLength)
    globalSpan(frame, 'style')[0] = 4
    const look = device.createBuffer({ size: frame.byteLength, usage: B.UNIFORM | B.COPY_DST })
    const result = device.createBuffer({ size: 16, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 16, usage: B.MAP_READ | B.COPY_DST })
    const sampler = device.createSampler()
    async function sample(blue, ready, pile = 1, side = 512) {
      globalSpan(frame, 'materials')[0] = ready ? 4 : 0
      globalSpan(frame, 'carpet').set([1, 1, Math.PI / 2, pile])
      device.queue.writeBuffer(look, 0, frame)
      const maps = device.createTexture({ size: [side, side, 3], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
      // Only the spare blue channel of the basalt ARM layer varies.
      device.queue.writeTexture({ texture: maps, origin: [0, 0, 2] }, new Uint32Array(side * side).fill(blue << 16),
        { bytesPerRow: 4 * side }, [side, side])
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: look } }, { binding: 2, resource: sampler }, { binding: 7, resource: maps.createView() },
      ] }))
      pass.setBindGroup(1, device.createBindGroup({ layout: pipeline.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: result } }] }))
      pass.dispatchWorkgroups(1)
      pass.end()
      cmd.copyBufferToBuffer(result, 0, read, 0, 16)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const rgba = [...new Float32Array(read.getMappedRange())]
      read.unmap()
      maps.destroy()
      return rgba
    }
    // The streaming flag and the atlas size can change on separate frames.
    // Changing blue should be invisible until both describe a full scan.
    const waiting = await sample(70, false)
    assert.deepEqual(waiting, await sample(190, false))
    assert.deepEqual(waiting, await sample(190, true, 1, 256), 'the starter sheet has no moss scan')
    const dark = await sample(70, true), tip = await sample(190, true)
    for (const i of [1, 3]) assert.ok(dark[i] < waiting[i] && waiting[i] < tip[i], 'tips are brighter and higher')
    assert.deepEqual(await sample(190, true, 0), [...tip.slice(0, 3), 0], 'zero pile keeps the colour and removes relief')
  } finally {
    device.destroy()
  }
})

test('shoots turn smoothly around a bend and drying peat keeps its red heads', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals: { GPUBufferUsage: B, GPUMapMode } } = nativeGpu([])
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const module = new m.ShaderSource(device, 'Wet and dry heads', common, growth, coatShader, `
      @group(0) @binding(0) var<storage,read_write> samples:array<vec4f>;
      @compute @workgroup_size(64) fn probeHeads(@builtin(global_invocation_id) id:vec3u){
        let t=f32(id.x)/511.;
        let n=vec3f(sin(1.57*t),0.,cos(1.57*t));
        // Turn from Z toward X, then repeat halfway between X and Y.
        // Only the diagonal sweep passes through a three-plane blend.
        let diagonal=vec3f(n.xx*sqrt(.5),n.z);
        samples[id.x]=vec4f(shootWeights(n,n),0.);
        samples[512u+id.x]=vec4f(shootWeights(diagonal,diagonal),0.);
        if(id.x<4u){
          let red=f32(id.x/2u);
          let dry=f32(id.x%2u);
          samples[1024u+id.x]=vec4f(peatHead(.8,.8,.8,.4,.4,red,dry),0.);
        }
      }
    `).module('probeHeads')
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'probeHeads' } })
    // Two arcs of 512 normals followed by the four red and dry endpoints.
    const size = (2 * 512 + 4) * 16
    const result = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: result } }] }))
    pass.dispatchWorkgroups(8)
    pass.end()
    cmd.copyBufferToBuffer(result, 0, read, 0, size)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data = new Float32Array(read.getMappedRange())
    for (const start of [0, 512]) {
      let overlap = false
      for (let i = 0; i < 512; i++) {
        const at = (start + i) * 4
        const [x, y, z] = data.subarray(at, at + 3)
        near(x + y + z, 1)
        near(y, start ? x : 0)
        assert.ok(Math.min(x, y, z) >= 0)
        if (Math.min(x, y, z) > .2) overlap = true
        // A hard plane switch keeps the sum at one but replaces the whole
        // leaf in a single step. Check continuity as well as normalization.
        if (i) assert.ok(Math.abs(x - data[at - 4]) < .05, 'a small turn should never replace a whole leaf')
      }
      assert.equal(overlap, start === 512)
      near(data[start * 4 + 2], 1)
      near(data[(start + 511) * 4], start ? .5 : 1)
    }
    // Compare like-for-like tips under the same light. Green heads should
    // pale more strongly, and a dry red head must still be identifiable.
    const [green, pale, red, russet] = [1024, 1025, 1026, 1027].map((i) => data.subarray(i * 4, i * 4 + 3))
    assert.ok(green[1] > green[0] && pale[1] > green[1])
    assert.ok(red[0] > red[1] && russet[0] > russet[1])
    assert.ok(russet[1] - red[1] < pale[1] - green[1])
    read.unmap()
  } finally {
    device.destroy()
  }
})
