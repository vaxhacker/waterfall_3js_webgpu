import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, readGlobal, setup } from './gpu-commands.mjs'
import { regressionScene } from './fixtures/scene.mjs'
import { readShader, shaderFunction } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { redwoods, redwoodChoices, redwoodTerrain } from './packages/waterfall-core/src/sim/redwoods'
      export { redwoodSites, landHeight, surveyed, trunkAt } from './packages/waterfall-core/src/gpu/redwoods/sites'
      export { redwoodPasses, redwoodShaders } from './packages/waterfall-core/src/gpu/redwoods/passes'
      export { Lens } from './packages/waterfall-core/src/gpu/redwoods/lens'
      export { foot } from './packages/waterfall-core/src/gpu/redwoods/foot'
      export { canopyRays, canopyUniforms } from './packages/waterfall-core/src/gpu/redwoods/air'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { Frustum, Matrix4, PerspectiveCamera, Sphere, WebGPUCoordinateSystem } from 'three'
      export { default as common } from './packages/waterfall-core/src/gpu/common.wgsl'
      export { default as mist } from './packages/waterfall-core/src/gpu/mist.wgsl'
      export { foothills, hillHeights } from './packages/waterfall-core/src/gpu/foothills'
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { lockGroups, shuffleDefaults } from './packages/waterfall-core/src/sim/random'
      export { randomScene } from './packages/waterfall-core/src/sim/config'
      export { redwoodBank } from './packages/waterfall-core/src/ui/redwoods'
      export { searchSettings } from './packages/waterfall-core/src/ui/catalog'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { redwoods, redwoodChoices, redwoodTerrain, redwoodSites, landHeight, surveyed, trunkAt, redwoodPasses, redwoodShaders, Lens, foot, canopyRays, canopyUniforms, defaults, Frustum, Matrix4, PerspectiveCamera, Sphere, WebGPUCoordinateSystem, common, mist, foothills, hillHeights,
  assignable, lockGroups, shuffleDefaults, randomScene, redwoodBank, searchSettings, settingLocations } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const off = { ...redwoods.defaults, ...redwoodChoices }
const keys = Object.keys(off)

test('scenes start without redwoods, but for the groves of one tour, and save without them', () => {
  const groves = m.presets.filter((_, i) => m.preset(i).redwoods).map(({ name }) => name)
  assert.deepEqual(groves, ['Small Under Tall Trees', 'Sunlight, Cut to Length', 'Lights That Last Three Weeks', 'Snow Has a Long Way Down'])
  for (let i = 0; i < m.presets.length; i++) {
    if (groves.includes(m.presets[i].name)) continue
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], off[key], m.presets[i].name + ' ' + key)
  }
  const s = m.preset(0), rig = new m.CameraRig()
  rig.frame(s)
  const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), 0)
  for (const key of keys) assert.ok(!save(s).includes(`"${key}"`), key)
  assert.deepEqual(m.validateSettings(JSON.parse(save(s)).settings), s)
  const grown = { ...s, redwoods: 12, redwoodKind: 'Giant sequoia', redwoodGirth: 7.5, redwoodLog: 'Bridge' }
  assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
  assert.throws(() => m.validateSettings({ ...s, redwoodKind: 'Oak' }))
})

test('the folder holds every redwood setting once, and search finds them', () => {
  const shown = [...redwoodBank.fields, ...redwoodBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual([...shown].sort(), [...keys].sort())
  const placed = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Redwoods')).flatMap(([, list]) => list.split(' '))
  assert.deepEqual(placed.sort(), [...keys].sort())
  assert.equal(searchSettings('redwood')[0], 'redwoods')
  assert.ok(searchSettings('sequoia').includes('redwoodKind'))
  assert.deepEqual(Object.keys(redwoods.controls).filter((key) => !assignable(key)), [...redwoodTerrain], 'no LFO makes the grove grow again')
})

test('Plants locks them, and random scenes leave them out', () => {
  assert.ok(keys.every((key) => lockGroups.Plants.includes(key)))
  const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild: true })
  for (const key of keys) assert.equal(settings[key], off[key], key)
})

test('no slider moves a redwood, and more of them only add to those that stand', () => {
  const { s, renderer } = setup(), { terrain } = renderer
  const at = ({ x, z }) => [x, z].join()
  // The two at the water keep their near side instead, or a thick one would stand before the falls.
  const beside = ({ x, z, radius }) => Math.abs(z - 1.55) < .1 ? `beside ${(Math.sign(x) * (Math.abs(x) - 1.24 * radius)).toFixed(3)}` : at({ x, z })
  for (const place of ['Framing the falls', 'Along the banks', 'Far in the fog']) {
    const grown = (patch) => redwoodSites({ ...s, redwoodLog: 'None', redwoodPlace: place, redwoods: 12, ...patch }, terrain).filter(({ wood }) => wood === 'tree')
    const some = grown({}).map(at), all = new Set(grown({ redwoods: 24 }).map(at))
    assert.ok(some.length > 15 && some.length < all.size, place)
    assert.ok(some.every((spot) => all.has(spot)), place)
    assert.deepEqual(grown({ redwoodGirth: 8 }).map(beside), grown({}).map(beside), `${place} girth`)
    for (const patch of [{ redwoodHeight: 40 }, { redwoodLean: 1 }, { redwoodKind: 'Giant sequoia' }, { redwoodFlare: 0 }, { redwoodHollow: 0 }])
      assert.deepEqual(grown(patch).map(at), some, `${place} ${JSON.stringify(patch)}`)
    assert.notDeepEqual(grown({ redwoodSeed: 1 }).map(at), some)
  }
  assert.deepEqual(redwoodSites(s, terrain), [])
  renderer.destroy()
})

test('redwoods stand on dry ground, apart from each other, and leave the falls in sight', () => {
  // Keep the original scenes as the gallery changes. At Kaieteur Falls
  // two trunks used to overlap by 4.2 cm after seeking dry ground.
  const places = [['Hidden Sanctuary', 0], ['Florida Electric', 1], ['Palm Spring', 7],
    ['Bamboo Downpour', 7], ['Hotline 2400', 1], ['Kaieteur Falls', 7]]
  for (const [name, seed] of places) {
    const { s, renderer } = setup({ ...regressionScene(m, name), redwoods: 24, redwoodSeed: seed }), { terrain } = renderer
    const land = landHeight(s, terrain), giants = redwoodSites(s, terrain).filter(({ wood, radius }) => wood === 'tree' && radius > 1.5)
    assert.ok(giants.length > 8, name)
    for (const [i, { x, y, z, radius, length }] of giants.entries()) {
      const under = Array.from({ length: 25 }, (_, k) => k ? land(x + 1.1 * radius * Math.cos(k * Math.PI / 12), z + 1.1 * radius * Math.sin(k * Math.PI / 12)) : land(x, z))
      assert.ok(under.some((h) => h > 0 && Math.abs(h - y) < 1.7), 'its foot is on the ground')
      assert.ok(length > 40)
      for (const other of giants.slice(0, i)) assert.ok(Math.hypot(x - other.x, z - other.z) > radius + other.radius, name + ' has overlapping trunks')
      if (z > -2) assert.ok(Math.abs(x + .7) > 4.5 + radius * .5, `${x} ${z} hides the falls`)
    }
    renderer.destroy()
  }
})

test('the middle of a trunk starts at its foot, rises without a jump and thins toward its top', () => {
  const { s, renderer } = setup({ ...m.preset(0), redwoods: 6, redwoodLean: 1 })
  for (const tree of redwoodSites(s, renderer.terrain)) {
    const foot = trunkAt(tree, 0)
    assert.ok(Math.hypot(foot.x - tree.x, foot.y - tree.y, foot.z - tree.z) < 1e-9)
    let last = foot
    for (let i = 1; i <= 40; i++) {
      const next = trunkAt(tree, tree.length * i / 40), step = Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z)
      assert.ok(Math.abs(step - tree.length / 40) < .1 * tree.length / 40)
      assert.ok(next.radius < last.radius)
      last = next
    }
  }
  renderer.destroy()
})

test('the ground beyond the basin is the ground that is drawn there', () => {
  const s = m.preset(0), ridge = foothills(s), height = hillHeights(s)
  for (const j of [10, 16, 25]) for (const turn of [.3, 2, 4.4]) {
    const [x, y, z] = ridge(turn, j)
    assert.ok(Math.abs(height(x, z) - y) < 1e-6, `${j} ${turn}`)
  }
})

test('every pass that cuts holes says so, and is drawn after all that is solid', () => {
  const text = redwoodShaders.join('\n')
  for (const [name, { fragment, cut }] of redwoodPasses) {
    const body = shaderFunction(text, fragment)
    assert.ok(body.length > 40, name)
    assert.equal(!!cut, body.includes('discard'), name)
  }
})

test('the surveyed ground is the ground, and no place is worked out twice', () => {
  const { s, renderer } = setup(), exact = hillHeights(s)
  let asked = 0
  const kept = surveyed((x, z) => { asked++; return exact(x, z) })
  let worst = 0
  for (let i = 0; i < 4000; i++) {
    const turn = 2.4 * i, far = 15 + 45 * (i / 4000), x = Math.sin(turn) * far, z = Math.cos(turn) * far
    worst = Math.max(worst, Math.abs(kept(x, z) - exact(x, z)))
  }
  assert.ok(worst < .12, `${worst.toFixed(3)} m off`)
  const before = asked
  kept(Math.sin(2.4) * 15.01125, Math.cos(2.4) * 15.01125)
  assert.equal(asked, before)
  assert.equal(kept(500, 500), exact(500, 500), 'far away it asks')
  renderer.destroy()
})

const air = readShader('redwoods/air')
test('no two files of the redwoods define the same name, which would silently replace one of them', () => {
  const names = [common, mist, ...redwoodShaders, air].flatMap((file) => [...file.matchAll(/^(?:fn|struct|const|override|alias)\s+(\w+)/gm)].map(([, name]) => name))
  assert.ok(names.length > 200)
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), [])
})

test('drawn looks, which have no forest fog, keep the light shafts of clear air', async () => {
  const shafts = async (look, redwoodFog) => {
    const { s, device, output, rig, sim, renderer } = setup({ ...m.preset(0), shafts: 70, redwoods: 14, redwoodFog, look })
    renderer.warm(s, false)
    await renderer.p.settled()
    let share = 1
    for (let i = 0; i < 40 && share > .69; i++) {
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      share = readGlobal(device.log.uniforms.find((data) => data.length > 3000), 'optics')[2]
    }
    renderer.destroy()
    assert.ok(share < .69, 'the trees came up')
    return share
  }
  assert.ok(Math.abs(await shafts('Anime', .5) - await shafts('Ultra photorealistic', 0)) < 1e-6)
  assert.ok(await shafts('Ultra photorealistic', .5) < .5 * await shafts('Anime', .5), 'the fog brings the rest')
})

test('foam keeps clear of the dark in crevices behind it, with redwoods too', async () => {
  const post = readShader('post'), [, foam, cover] = post.match(/let foam=([^;]+);\s+let cover=([^;]+);/)
  const covered = Function('tag', 'grove', 'g', 'select', 'max', `const foam=${foam};return ${cover}`)
  const at = (tag, grove, shade) => covered(tag, grove, { redwoods: { x: shade } }, (no, yes, when) => when ? yes : no, Math.max)
  for (const shade of [0, .9]) assert.deepEqual([at(1.25, 0, shade), at(1.125, 0, shade), at(12, 0, shade)], [1, .5, 0])
  assert.deepEqual([at(34, 1, .9), at(34, 1, 0)], [1, 0])
})

test('images on the redwoods are as fine as the pixels of a large photo, not as those of one pass', async () => {
  const plain = []
  for (const part of ['trunk', 'crown', 'foot', 'floor']) {
    const source = readShader('redwoods/' + part)
    for (const body of source.split(/\n(?:@\w+ )?fn /).slice(1))
      if (/textureSample\(|textureSampleGrad\([^;]*dpd|=max\(length\(dpd|\*max\(length\(dpd/.test(body)) plain.push(body.match(/\w+/)[0])
  }
  // Two passes for the sun's map, and a function that is told which it serves.
  assert.deepEqual(plain, ['redFernCut', 'redNeedles', 'redYoungGap'])
})

test('a photo in several passes reads the fog where its pixels lie', async () => {
  const haze = readShader('redwoods/haze')
  assert.match(haze, /windowUV\(at\.xy\)/)
  assert.doesNotMatch(haze, /g\.screen/)
})

test('a scene with redwoods that comes back waits for nothing', async () => {
  const { s, device, renderer } = setup({ ...m.preset(0), redwoods: 5 })
  let asked = 0
  device.queue.onSubmittedWorkDone = async () => { asked++ }
  await renderer.prefetch(s)
  await renderer.p.settled()
  assert.ok(asked > 20, `${asked} waits the first time`)
  asked = 0
  assert.equal(renderer.prefetch(s), undefined)
  assert.equal(asked, 0)
  renderer.destroy()
})

test('the fog gives back the share of Light shafts that the crowns take from the picture', () => {
  const [, formula] = air.match(/fn redShafts\(\)->f32\{return ([^;]+);\}/)
  const redShafts = Function('g', 'min', `return ${formula}`)
  for (const change of [{ redwoods: 1 }, { redwoods: 24 }, { redwoodFog: 0 }, { redwoodFog: .3 }, { redwoodCrown: 1.5, sky: 'Moonlight' }]) for (const shafts of [35, 70]) {
    const s = { ...defaults, redwoods: 12, ...change }, [x, y] = canopyUniforms(s)
    const back = redShafts({ optics: { z: shafts / 100 * canopyRays(s) }, redwoods: { x, y } }, Math.min)
    assert.ok(Math.abs(back - shafts / 70) < 1e-9, `${JSON.stringify(change)} gives ${back} for ${shafts} %`)
  }
})

test('the ground around the feet is measured once, and again only where something under them changes', () => {
  let measured = 0
  const land = (x, z) => {
    measured++
    return .1 * Math.sin(x) + .1 * Math.cos(z)
  }
  const part = foot.create(), wood = redwoodSites({ ...defaults, redwoods: 6 }, { at: () => 1 }), eye = { x: 0, y: 2, z: 12 }
  // Looks until nothing is left to settle, and what the last of them draws.
  const rest = (change, trees = wood) => {
    measured = 0
    part.grow({ s: { ...defaults, ...change }, wood: trees, giant: undefined, land, sequoia: false, soil: 0 })
    for (let look = 1; look < 200; look++) {
      let more = false
      const drawn = []
      part.aim({ view: 'camera', eye, pixels: 900, level: 2, sees: () => true, patience: 1, unfinished() { more = true } }, (pass) => drawn.push(pass))
      if (!more) return { looks: look, measured, shoots: drawn.filter((pass) => pass === 'shoot').length }
    }
  }
  const first = rest({})
  assert.ok(first.measured > 5000 && first.looks > 1, 'a last look comes after the last ground, for its shadow')
  for (const change of [{ redwoodLimbs: 20 }, { redwoodCrown: 0 }, { redwoodHeight: 60 }]) assert.deepEqual(rest(change), { ...first, looks: 1, measured: 0 }, JSON.stringify(change))
  const few = rest({ redwoodFerns: .2 }), none = rest({ redwoodFerns: 0 })
  assert.equal(few.measured + none.measured, 0)
  assert.ok(none.shoots === 0 && few.shoots > 0 && few.shoots < first.shoots)
  assert.ok(rest({ redwoodFlare: 1.4 }).measured > 5000)
  rest({})
  const far = { ...wood[0], x: 60, z: 60, seed: .123 }, one = rest({}, [...wood, far])
  assert.ok(one.measured > 0 && one.measured < first.measured / 2, `${one.measured} places for one more tree`)
})

test('a view that is kept holds every ball that a camera within it can see', () => {
  const camera = new PerspectiveCamera(50, 1.6, .1, 900), lens = new Lens(), frustum = new Frustum(), ball = new Sphere(), slack = .4
  camera.coordinateSystem = WebGPUCoordinateSystem
  let n = 7
  const random = () => {
    n = n * 16807 % 2147483647
    return n / 2147483647
  }
  const look = (yaw, pitch, x, z) => {
    camera.position.set(x, 2, z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  }
  for (const mirror of [false, true]) {
    let kept = 0, balls = 0
    for (let i = 0; i < 400; i++) {
      const yaw = 6 * random(), pitch = random() - .4, x = 9 * random(), z = 14 * random()
      lens.set(look(yaw, pitch, x, z), camera.position, 11, mirror, slack)
      assert.ok(lens.covers(look(yaw, pitch, x, z), camera.position))
      const vp = look(yaw + .16 * (random() - .5), pitch + .16 * (random() - .5), x + .3 * (random() - .5), z + .3 * (random() - .5))
      if (!lens.covers(vp, camera.position)) continue
      kept++
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      for (let k = 0; k < 60; k++) {
        const [bx, by, bz, radius] = [80 * (random() - .5), 60 * (random() - .5), 80 * (random() - .5), 3 * random()]
        ball.center.set(bx, mirror ? -by : by, bz)
        ball.radius = radius + slack
        if (!frustum.intersectsSphere(ball)) continue
        balls++
        assert.ok(lens.sees(bx, by, bz, radius))
      }
    }
    assert.ok(kept > 60 && kept < 340 && balls > 400, `${kept} views kept, ${balls} balls`)
    lens.set(look(0, 0, 0, 0), camera.position, 11, mirror, 0)
    assert.ok(!lens.covers(look(.3, 0, 0, 0), camera.position) && !lens.covers(look(0, 0, .4, 0), camera.position))
    assert.ok(!lens.sees(0, 2, 40, 1) && lens.sees(0, 2, -40, 1))
  }
})

test('trees that were not expected never hold up a frame, and their shaders are read one at a time', async () => {
  const { s, device, output, rig, sim, renderer } = setup(), grown = { ...s, redwoods: 5 }
  const { createShaderModule, createRenderPipeline, createComputePipeline } = device, step = () => new Promise((done) => setTimeout(done))
  let read = 0, most = 0, shaders = 0
  device.createShaderModule = (spec) => {
    if (/^(Redwood|Forest)/.test(spec.label)) {
      shaders++
      most = Math.max(most, ++read)
    }
    return createShaderModule(spec)
  }
  device.queue.onSubmittedWorkDone = async () => {
    await step()
    read = 0
  }
  const waited = (spec) => assert.ok(!/red|Red|Forest|bake/.test(spec.label), `a frame waited for ${spec.label}`)
  device.createRenderPipeline = (spec) => { waited(spec); return createRenderPipeline(spec) }
  device.createComputePipeline = (spec) => { waited(spec); return createComputePipeline(spec) }
  device.createComputePipelineAsync = async (spec) => createComputePipeline(spec)
  let frames = 0
  for (; !renderer.objects.redwoods && frames < 400; frames++) {
    renderer.render(output, rig, sim, grown, 0)
    await step()
  }
  assert.ok(renderer.objects.redwoods && shaders > 30 && frames > shaders / 2, `${shaders} shaders in ${frames} frames`)
  assert.equal(most, 1)
  renderer.destroy()
})

test('feet that only the pool shows settle too, and the grove comes to rest', () => {
  const part = foot.create(), wood = redwoodSites({ ...defaults, redwoods: 6 }, { at: () => 1 }), eye = { x: 0, y: 2, z: 12 }
  part.grow({ s: defaults, wood, giant: undefined, land: () => 1, sequoia: false, soil: 0 })
  const seen = { mirror: (x) => x > 0, camera: (x) => x < 0 }
  let more = true, looks = 0, roots
  for (; more && looks < 200; looks++) {
    more = false
    roots = { mirror: 0, camera: 0 }
    for (const view of ['mirror', 'camera'])
      part.aim({ view, eye, pixels: 900, level: 2, sees: seen[view], patience: 1, unfinished() { more = true } }, (pass) => { if (pass === 'root') roots[view]++ })
  }
  assert.ok(looks > 2 && looks < 60, `${looks} looks`)
  assert.ok(roots.mirror > 20 && roots.camera > 20, JSON.stringify(roots))
})

test('redwoods leave no trace outside the gorge, even where they were still coming up', async () => {
  const { s, output, rig, sim, renderer } = setup({ ...m.preset(0), redwoods: 12 })
  renderer.warm(s, false)
  await renderer.p.settled()
  for (let i = 0; i < 3; i++) renderer.render(output, rig, sim, s, 0)
  assert.ok(renderer.growing)
  renderer.render(output, rig, sim, { ...s, space: 'Orbit' }, 0)
  assert.equal(renderer.objects.redwoods, undefined)
  assert.equal(renderer.growing, false, 'and a scene at rest stays at rest')
  const eye = (redwoods, space, yaw) => {
    const other = new m.CameraRig()
    other.frame(s)
    other.yaw = yaw
    other.update(1.6, s.fov, 0, { ...s, redwoods, space }, sim.terrain)
    return other.camera.position.clone()
  }
  const aside = (space) => Math.max(...Array.from({ length: 63 }, (_, i) => eye(12, space, i / 10).distanceTo(eye(0, space, i / 10))))
  assert.ok(aside('Gorge') > .5, 'there it goes around them')
  assert.equal(aside('Orbit'), 0)
  renderer.destroy()
})

test('shadows that are turned on while redwoods stand hold up no frame', async () => {
  const { s, device, output, rig, sim, renderer } = setup({ ...m.preset(0), redwoods: 5, shadows: false })
  const { createRenderPipeline, createRenderPipelineAsync } = device, asked = []
  let release
  const gate = new Promise((done) => { release = done })
  renderer.warm(s, false)
  await renderer.p.settled()
  const frame = (shadows) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, shadows }, 0)
    return new Set(device.log.draws.map(([vertex]) => vertex))
  }
  let drawn = new Set()
  for (let i = 0; i < 40 && !drawn.has('redTrunkVS'); i++) drawn = frame(false)
  device.createRenderPipeline = (spec) => {
    assert.ok(!/Redwood/.test(spec.label), `a frame waited for ${spec.label}`)
    return createRenderPipeline(spec)
  }
  device.createRenderPipelineAsync = async (spec) => {
    if (/Redwood/.test(spec.label)) {
      asked.push(spec.label)
      await gate
    }
    return createRenderPipelineAsync(spec)
  }
  for (let i = 0; i < 3; i++) {
    drawn = frame(true)
    assert.ok(drawn.has('redTrunkVS'), 'the trees stay')
    assert.ok(!drawn.has('redTrunkSun') && !drawn.has('redFarSun'))
  }
  release()
  await renderer.looks.pending
  drawn = frame(true)
  assert.ok(drawn.has('redTrunkSun') && drawn.has('redFarSun') && asked.length > 10, `${asked.length} passes`)
  frame(false)
  assert.ok(frame(true).has('redTrunkSun'), 'the next time they are there at once')
  renderer.destroy()
})

test('nothing is stored or drawn at zero, and lowering Redwoods frees it all', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const names = new Set([...redwoodPasses.values()].flatMap(({ vertex, sun }) => [vertex, sun ?? vertex]))
  const frame = (patch) => {
    device.log.draws.length = device.log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return new Set(device.log.draws.map(([vertex]) => vertex).filter((vertex) => names.has(vertex) || vertex?.startsWith('red')))
  }
  assert.equal(frame({}).size, 0)
  assert.equal(renderer.objects.redwoods, undefined)
  assert.equal(renderer.building, false)
  const before = device.log.live
  assert.equal(frame({ redwoods: 5 }).size, 0, 'nothing is drawn while its passes compile')
  assert.equal(renderer.building, true, 'the cursor can show the wait before the first trunk exists')
  await renderer.looks.pending
  let drawn = frame({ redwoods: 5 }), frames = 1
  assert.equal(drawn.size, 0, 'nor while the trees are placed')
  assert.ok(renderer.growing)
  for (; !drawn.size && frames < 20; frames++) drawn = frame({ redwoods: 5 })
  assert.ok(frames > 4 && frames < 9, `they come up in ${frames} frames`)
  for (const name of ['redTrunkVS', 'redTrunkSun', 'redFarSun', 'redAirVS']) assert.ok(drawn.has(name), name)
  assert.ok(device.log.live > before)
  assert.ok(!frame({ redwoods: 5, redwoodFog: 0 }).has('redAirVS'), 'clear air costs nothing')
  assert.equal(renderer.objects.redwoods.air, undefined, 'and keeps nothing')
  assert.equal(frame({}).size, 0)
  assert.equal(renderer.objects.redwoods, undefined)
  assert.equal(device.log.live, before)
  renderer.destroy()
})

test('a scene with automation has its trees, and neither an LFO nor a morph makes them grow again', async () => {
  const scene = setup({ ...m.preset(0), redwoods: 6 }), { s, output, rig, sim, renderer } = scene, groves = new Set()
  renderer.warm(s, false)
  await renderer.p.settled()
  const draw = (settings) => {
    renderer.render(output, rig, sim, settings, 0)
    const { wood } = renderer.objects.redwoods
    if (wood.length) groves.add(wood)
    return wood.length
  }
  const swaying = { ...s, routes: { flow: 1, redwoodFog: 1 } }
  for (let i = 0; i < 12; i++) {
    sim.signalTime = i / 7
    const live = m.renderSettings(swaying, sim)
    assert.ok(!Object.hasOwn(live, 'redwoods'), 'a frame stores only what moves')
    draw(live)
  }
  assert.ok(renderer.objects.redwoods.wood.length > 6)
  draw(s)
  assert.equal(groves.size, 1, 'they are the trees of the scene')
  const to = { ...s, redwoods: 15, redwoodSeed: 3, redwoodGirth: 8, redwoodHeight: 40, redwoodLimbs: 20, redwoodCrown: .4, redwoodFerns: 0, redwoodMoss: 1 }
  for (let i = 0; i <= 40; i++) draw(m.morph(s, to, i / 30, false))
  assert.equal(groves.size, 2, 'the one grove, then the other')
  renderer.destroy()
})

test('a slider that keeps moving still shows groves, and a picture that is saved has all of its trees at once', async () => {
  const scene = setup({ ...m.preset(0), redwoods: 6 }), { s, output, rig, sim, renderer } = scene, groves = new Set()
  renderer.warm(s, false)
  await renderer.p.settled()
  for (let i = 0; i < 60; i++) {
    renderer.render(output, rig, sim, { ...s, redwoodGirth: 3 + i / 20 }, 0)
    groves.add(renderer.objects.redwoods.wood)
  }
  assert.ok(groves.size > 8 && groves.size < 20, `${groves.size} groves in a second`)
  renderer.finishTrees = true
  renderer.render(output, rig, sim, { ...s, redwoodGirth: 8 }, 0)
  const last = renderer.objects.redwoods.wood
  assert.ok(!groves.has(last))
  renderer.render(output, rig, sim, { ...s, redwoodGirth: 8 }, 0)
  assert.equal(renderer.objects.redwoods.wood, last)
  renderer.destroy()
})

test('the other kind waits for its bark while the trees that stand go on', async () => {
  const scene = setup({ ...m.preset(0), redwoods: 4 }), { s, device, output, rig, sim, renderer } = scene
  renderer.warm(s, false)
  await renderer.p.settled()
  const kind = (patch) => {
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return renderer.objects.redwoods?.sequoia
  }
  assert.equal(kind({}), false)
  // Roots settle over some frames, and until then the shadows are drawn anew.
  for (let i = 0; i < 60; i++) kind({})
  const live = device.log.live, shade = renderer.shadows.key
  kind({})
  assert.equal(renderer.shadows.key, shade, 'a grove that stands still keeps its shadows')
  assert.equal(kind({ redwoodKind: 'Giant sequoia' }), false, 'still the coast redwoods')
  await renderer.looks.pending
  assert.equal(kind({ redwoodKind: 'Giant sequoia' }), true)
  assert.notEqual(renderer.shadows.key, shade, 'the sequoias cast shadows of their own')
  assert.equal(kind({}), false, 'what has been compiled comes back at once')
  assert.equal(kind({ redwoodKind: 'Giant sequoia' }), true, 'and so does the other kind')
  assert.equal(kind({}), false)
  assert.equal(device.log.live, live)
  renderer.destroy()
})
