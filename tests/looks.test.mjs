import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

/** A running scene that keeps a list of the passes built inside its frames. */
async function running(base) {
  // Start with the plain sheet to exercise the first switch to Real falls.
  const scene = setup({ realLight: 0, realFootLine: 0, ...base }), { device, output, rig, sim, renderer } = scene
  const late = [], built = []
  let inside = false
  for (const kind of ['Render', 'Compute']) {
    const make = device[`create${kind}Pipeline`]
    device[`create${kind}Pipeline`] = (spec) => {
      if (inside) late.push(spec.fragment?.entryPoint ?? spec.compute?.entryPoint ?? spec.vertex.entryPoint)
      return make(spec)
    }
    device[`create${kind}PipelineAsync`] = async (spec) => {
      built.push(spec)
      return make(spec)
    }
  }
  let sheets = [], s = scene.s, shadows = 0
  const { falls } = renderer.p
  renderer.p.falls = (part, rock, look, stain) => {
    sheets.push(`${stain ? 'stained ' : ''}${look.toLowerCase() || 'plain'} ${rock}`)
    return falls(part, rock, look, stain)
  }
  const during = (work) => {
    inside = true
    try { return work() } finally { inside = false }
  }
  /** One live frame: its sheet of water, and what else it draws. */
  const frame = (patch = {}) => {
    s = { ...s, ...patch }
    sheets = []
    device.log.draws.length = device.log.dispatches.length = 0
    during(() => renderer.render(output, rig, sim, s, 0))
    const drawn = (list, name) => list.some((entry) => entry.includes(name))
    assert.ok(new Set(sheets).size < 2, 'every view of a frame shows the same water')
    if (drawn(device.log.draws, 'poppySun')) shadows++
    return { water: sheets[0], mist: drawn(device.log.dispatches, 'mistMarch'), poppies: drawn(device.log.draws, 'poppyFS'),
      leaves: drawn(device.log.draws, 'leafEdgesFS') }
  }
  // As the stage does before a scene is shown.
  renderer.warm(s, false)
  await renderer.p.settled()
  return { ...scene, late, built, frame, during, shadows: () => shadows, async ready() {
    assert.equal(renderer.growing, true, 'a paused scene draws again once its passes are there')
    while (renderer.growing) {
      await renderer.looks.pending
      frame()
    }
    return frame()
  }, end() {
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

const bare = { water: 'plain clear', mist: false, poppies: false, leaves: true }
const steps = [
  ['White water', { realLight: 1 }, { water: 'real clear' }],
  ['Rising plume', { realPlume: 1.2 }, { mist: true }],
  ['Poppies', { poppies: 60 }, { poppies: true }],
  ['Rock spray', { rockSpray: 1 }, { water: 'real struck' }],
]

test('a slider that leaves 0 keeps the old picture until its passes are compiled', async () => {
  const scene = await running()
  let before = scene.frame()
  assert.deepEqual(before, bare)
  for (const [name, patch, change] of steps) {
    assert.deepEqual(scene.frame(patch), before, `${name} waits`)
    assert.equal(scene.shadows() > 0, before.poppies)
    before = { ...before, ...change }
    assert.deepEqual(await scene.ready(), before, name)
    assert.equal(scene.shadows() > 0, before.poppies)
  }
  // Compiled passes stay, on the way down and up again.
  const off = { realLight: 0, realPlume: 0, poppies: 0, rockSpray: 0 }
  scene.frame(off)
  assert.deepEqual(scene.renderer.growing ? await scene.ready() : scene.frame(), bare)
  assert.deepEqual(scene.frame({ realPlume: 1.2, poppies: 60 }), { ...bare, mist: true, poppies: true })
  assert.deepEqual(scene.late, [], 'nothing is compiled inside a frame')
  scene.end()
})

test('a live edit lets the GPU queue advance between a new shadow and its flowers', async () => {
  const scene = await running({ poppies: 0, shadows: true })
  let resume, notify
  const pause = new Promise(resolve => { resume = resolve })
  const waiting = new Promise(resolve => { notify = resolve })
  const built = () => scene.built.map(pass => pass.vertex?.entryPoint)
  try {
    assert.equal(scene.frame().poppies, false)
    scene.built.length = 0
    scene.device.queue.onSubmittedWorkDone = () => {
      notify()
      return pause
    }
    assert.equal(scene.frame({ poppies: 60 }).poppies, false)
    await Promise.race([waiting, scene.renderer.looks.pending])
    assert.deepEqual(built(), ['poppySun'])
    assert.equal(scene.frame().poppies, false)
    resume()
    assert.equal((await scene.ready()).poppies, true)
    assert.deepEqual(built(), ['poppySun', 'poppyVS'])
    assert.deepEqual(scene.late, [])
  } finally {
    resume()
    scene.end()
  }
})

test('mist waits for its spray where Rock spray is on but the falls touch no rock', async () => {
  for (const name of ['Lantern Hollow', 'Silver Meadow']) {
    const scene = await running({ ...regressionScene(m, name), rockSpray: 1, realPlume: 0 })
    const { device } = scene
    assert.deepEqual([scene.frame().water, scene.frame().mist], ['plain clear', false], name)
    // The settings ask for the spray of struck rock, the frame for the plain one. That one comes last.
    const compile = device.createRenderPipelineAsync
    let slow = true
    device.createRenderPipelineAsync = async (spec) => {
      if (slow && spec.fragment?.entryPoint === 'mistSprayFS') {
        slow = false
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      return compile(spec)
    }
    assert.equal(scene.frame({ realPlume: 1.2 }).mist, false, name)
    assert.equal(slow, false)
    assert.equal((await scene.ready()).mist, true, name)
    assert.deepEqual(scene.late, [], name)
    scene.end()
  }
})

test('every slider at once, and more quality, hold up no frame either', async () => {
  const scene = await running({ quality: 'Low' }), all = Object.assign({}, ...steps.map(([, patch]) => patch))
  assert.deepEqual(scene.frame(), { ...bare, leaves: false })
  assert.deepEqual(scene.frame(all), { ...bare, leaves: false })
  const full = { water: 'real struck', mist: true, poppies: true, leaves: false }
  assert.deepEqual(await scene.ready(), full)
  assert.deepEqual(scene.frame({ quality: 'High' }), full, 'the edges of the leaves wait')
  assert.deepEqual(await scene.ready(), { ...full, leaves: true })
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('a scene that opens with them draws them in its first frame, and can let them go', async () => {
  const all = Object.assign({}, ...steps.map(([, patch]) => patch)), scene = await running(all)
  const full = { water: 'real struck', mist: true, poppies: true, leaves: true }
  assert.deepEqual(scene.frame(), full)
  assert.equal(scene.renderer.growing, false)
  assert.equal(scene.frame({ realLight: 0 }).water, 'real struck', 'the new sheet at 0 stands in for the plain one')
  assert.equal((await scene.ready()).water, 'plain struck')
  assert.equal(scene.frame({ realPlume: 0 }).mist, false)
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('a slider that goes back to 0 before its passes are compiled holds up no frame', async () => {
  const scene = await running()
  scene.frame()
  // An LFO crosses 0 many times while the first compile still runs.
  for (const realLight of [1, 0, .4, .2, 0, 0, .3]) assert.equal(scene.frame({ realLight }).water, 'plain clear', `White water ${realLight}`)
  assert.equal((await scene.ready()).water, 'real clear')
  assert.equal(scene.frame({ realLight: 0 }).water, 'real clear', 'the new sheet at 0 stands in for the plain one')
  assert.equal((await scene.ready()).water, 'plain clear')
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('water without surges carries nothing of them, and Tongues nothing of the other kinds', async () => {
  // Left on, a part would show in scenes that never asked for it.
  for (const [patch, left] of [
    [{}, { realFalls: 0, surgeKinds: 0 }],
    [{ realLight: 1, realHeight: 60 }, { surges: 0, surgeKinds: 0 }],
    [{ realHeight: 60, realSurges: 1 }, { surgeKinds: 0 }],
    [{ realHeight: 60, realSurges: 1, surgeKind: 'Rolls' }, {}],
  ]) {
    const scene = await running(patch)
    const sheets = scene.built.filter((spec) => spec.vertex?.entryPoint === 'fallsVS' && spec.fragment?.constants)
    assert.ok(sheets.length > 0)
    for (const { fragment: { constants } } of sheets) for (const name of ['realFalls', 'surges', 'surgeKinds'])
      assert.equal(constants[name], left[name], `${JSON.stringify(patch)} ${name}`)
    scene.end()
  }
})

test('another kind of surge waits for its passes once, and then every kind is there', async () => {
  const scene = await running({ realHeight: 60, realSurges: 1 })
  assert.equal(scene.frame().water, 'surge clear')
  assert.equal(scene.frame({ surgeKind: 'Rolls' }).water, 'surge clear', 'tongues until the passes are there')
  assert.equal((await scene.ready()).water, 'kinds clear')
  for (const surgeKind of ['Rolls', 'Tears', 'Billows']) assert.equal(scene.frame({ surgeKind }).water, 'kinds clear', surgeKind)
  assert.equal(scene.frame({ surgeSway: 1, surgeWidth: 3 }).water, 'kinds clear')
  assert.equal(scene.renderer.growing, false, 'sliders and other kinds compile nothing')
  scene.frame({ surgeKind: 'Tongues', surgeSway: 0, surgeWidth: 1 })
  assert.equal((scene.renderer.growing ? await scene.ready() : scene.frame()).water, 'surge clear')
  assert.deepEqual(scene.late, [], 'nothing is compiled inside a frame')
  scene.end()
})

test('a stain waits for its passes, with every sheet and on struck rock', async () => {
  const scene = await running()
  scene.frame()
  assert.equal(scene.frame({ stainTannin: .5 }).water, 'plain clear')
  assert.equal((await scene.ready()).water, 'stained plain clear')
  assert.equal(scene.frame({ stainTannin: 0, stainSilt: .3 }).water, 'stained plain clear', 'silt needs no other passes')
  assert.equal(scene.renderer.growing, false)
  assert.equal(scene.frame({ realLight: 1, rockSpray: 1 }).water, 'stained plain clear')
  assert.equal((await scene.ready()).water, 'stained real struck')
  scene.frame({ stainSilt: 0 })
  assert.equal((scene.renderer.growing ? await scene.ready() : scene.frame()).water, 'real struck')
  // Another sheet while the water is clean: the stain has to wait for that one.
  scene.frame({ realHeight: 60, realSurges: 1 })
  assert.equal((await scene.ready()).water, 'surge struck')
  assert.equal(scene.frame({ stainTannin: .5 }).water, 'surge struck')
  assert.equal((await scene.ready()).water, 'stained surge struck')
  assert.deepEqual(scene.late, [], 'nothing is compiled inside a frame')
  scene.end()
})

test('what clean water has drawn still waits for its stained passes', async () => {
  for (const [key, water] of [['realSurges', 'surge clear'], ['rockSpray', 'real struck']]) {
    const scene = await running({ realLight: 1, realHeight: 60 })
    scene.frame()
    scene.frame({ [key]: 1 })
    assert.equal((await scene.ready()).water, water)
    scene.frame({ [key]: 0 })
    scene.frame({ stainTannin: .5 })
    assert.equal((await scene.ready()).water, 'stained real clear')
    assert.equal(scene.frame({ [key]: 1 }).water, 'stained real clear')
    assert.equal((await scene.ready()).water, `stained ${water}`)
    assert.deepEqual(scene.late, [], 'nothing is compiled inside a frame')
    scene.end()
  }
})

test('falls that start to flow, or turn from lava to water, hold up no frame', async () => {
  const changes = [[{ flow: 0 }, { flow: 8 }], [{ flow: 0, realLight: 1 }, { flow: 8 }], [{ liquid: 'Magma' }, { liquid: 'Water' }]]
  for (const stainTannin of [0, .5]) for (const [first, then] of changes) {
    const scene = await running({ stainTannin, riverEnabled: false, ...first })
    scene.frame()
    scene.frame(then)
    while (scene.renderer.growing) {
      await scene.renderer.looks.pending
      scene.frame()
    }
    assert.equal(scene.frame().water.startsWith('stained'), stainTannin > 0)
    assert.deepEqual(scene.late, [], JSON.stringify({ stainTannin, ...first }))
    scene.end()
  }
})

test('water that comes back is complete in its first frame', async () => {
  for (const look of [{}, { realLight: 1 }, { stainTannin: .5 }]) for (const away of [{ liquid: 'Liquid metal' }, { flow: 0 }]) {
    const scene = await running({ riverEnabled: false, ...look }), { renderer, output, rig, sim, device, late } = scene
    const draw = (patch) => {
      device.log.draws.length = 0
      scene.during(() => renderer.render(output, rig, sim, m.validateSettings({ ...scene.s, ...patch }), 0))
      return device.log.draws.filter((entry) => entry.includes('fallsVS')).length
    }
    const whole = draw({})
    assert.ok(whole > 1, 'the sheet and the thin skins in front of it')
    draw(away)
    assert.equal(draw({}), whole, JSON.stringify({ ...look, ...away }))
    assert.deepEqual(late, [])
    scene.end()
  }
})

test('the color of a stain waits for the passes that draw it', async () => {
  const scene = await running(), { log } = scene.device
  const sent = () => {
    const data = log.uniforms.findLast((block) => block.length === globalsLength)
    return ['tint', 'stain'].map((name) => readGlobal(data, name))
  }
  scene.frame()
  const clean = sent()
  scene.frame({ stainTannin: .7 })
  assert.deepEqual(sent(), clean, 'the pool would turn brown under white falls')
  await scene.ready()
  assert.notDeepEqual(sent()[0], clean[0])
  assert.ok(sent()[1][2] > 10)
  scene.end()
})

test('a morph between stained plain falls and clean white water builds nothing in its frames', async () => {
  for (const [patch, end] of [
    [{ stainSilt: .5 }, { stainSilt: 0, realLight: 1 }],
    [{ realLight: 1 }, { realLight: 0, stainTannin: .5 }],
  ]) for (const stagger of [false, true]) {
    const scene = await running(patch), { s, sim, rig, renderer, output } = scene, to = { ...s, ...end }
    const stage = Object.assign(new m.Stage(), { sim, camera: rig }), mode = stagger ? 'Cascade morph' : 'Soft morph'
    stage.attach(renderer)
    scene.during(() => stage.draw(output, s, 0, 1 / 60, 0))
    m.landscapes.read(to)
    stage.prepare(to, true, 4, 1 / 60, s)
    await renderer.p.settled()
    assert.ok(stage.arriving, mode)
    const pair = m.pairedMorph(s, to)
    for (const progress of [.04, .3, .5, .7, .96]) {
      const [settings, target] = pair.at(progress, stagger, .36)
      stage.transition({ mode, shape: m.transitionDefaults, progress, settings, target, index: 0, swap: false, complete: false, visibility: 1, incoming: false })
      scene.during(() => stage.draw(output, settings, 0, 1 / 60, 0))
    }
    assert.deepEqual(scene.late.filter((entry) => entry === 'fallsFS' || entry === 'poolFS'), [], `${mode} ${Object.keys(patch)}`)
    stage.destroy()
    output.destroy()
    scene.maps.destroy()
  }
})

test('clean water carries nothing of the stain, and a stained scene compiles its water once', async () => {
  for (const [patch, stained, water] of [
    [{}, 0, 'plain clear'],
    [{ realLight: 1, rockSpray: 1 }, 0, 'real struck'],
    [{ realLight: 1, rockSpray: 1, stainTannin: .5 }, 1, 'stained real struck'],
    [{ stainTannin: .5, liquid: 'Honey' }, 0, 'plain clear'],
  ]) {
    const scene = await running(patch)
    assert.equal(scene.frame().water, water)
    const passes = scene.built.filter(({ vertex, fragment }) => fragment?.entryPoint === 'poolFS' || vertex?.entryPoint === 'fallsVS')
    assert.ok(passes.length > 0 || !stained, JSON.stringify(patch))
    for (const { label, vertex, fragment } of passes) {
      assert.equal(fragment.constants.stainedWater ?? 0, stained, `${JSON.stringify(patch)} ${label}`)
      assert.equal(/if\(stained\w*\(\)\)\{/.test(fragment.module.code), !!stained, label)
      assert.equal(vertex.module, fragment.module)
    }
    assert.deepEqual(scene.late, [])
    scene.end()
  }
})

test('another scene opens with its own look', async () => {
  const scene = await running(), all = Object.assign({}, ...steps.map(([, patch]) => patch))
  scene.frame()
  scene.renderer.clear()
  assert.deepEqual(scene.frame(all), { water: 'real struck', mist: true, poppies: true, leaves: true })
  assert.equal(scene.renderer.growing, false)
  scene.end()
})

test('a saved picture and a photo draw the right look at once', async () => {
  const scene = await running(), { looks } = scene.renderer
  scene.frame()
  assert.equal(scene.frame({ realLight: 1 }).water, 'plain clear')
  scene.renderer.finishTrees = true
  assert.equal(scene.frame().water, 'real clear', 'a PNG of a scene that is still waiting')
  scene.renderer.finishTrees = false
  assert.equal(looks.shows('mist', true, 'clear', true, () => assert.fail('a photo waits for nothing')), true)
  assert.equal(looks.shows('mist', true, 'clear', false, async () => {}), false)
  scene.end()
})

test('the OPIUM window waits for the poppies, and the scene does not', async () => {
  const scene = await running(), { renderer } = scene
  scene.frame()
  let painted = 0
  const screen = { deferred: false, paint: () => { painted++ } }
  const paint = () => scene.during(() => renderer.paintPoppies(screen, true))
  paint()
  assert.deepEqual([painted, screen.deferred], [0, true])
  await renderer.looks.pending
  paint()
  assert.deepEqual([painted, screen.deferred], [1, false])
  // The first poppies on the banks then find their passes.
  scene.frame({ poppies: 60 })
  assert.equal((await scene.ready()).poppies, true)
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('the SHROOMZ window waits for the mushrooms', async () => {
  const scene = await running(), { renderer } = scene
  scene.frame()
  let painted = 0
  const screen = { deferred: false, paint: () => { painted++ } }
  const paint = () => scene.during(() => renderer.paintShrooms(screen, true))
  paint()
  assert.deepEqual([painted, screen.deferred], [0, true])
  await renderer.looks.pending
  paint()
  assert.deepEqual([painted, screen.deferred], [1, false])
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('the FATHOMZ window waits for the animals', async () => {
  const scene = await running(), { renderer } = scene
  scene.frame()
  let painted = 0
  const screen = { deferred: false, paint: () => { painted++ } }
  const paint = () => scene.during(() => renderer.paintTank(screen, true))
  paint()
  assert.deepEqual([painted, screen.deferred], [0, true])
  await renderer.looks.pending
  paint()
  assert.deepEqual([painted, screen.deferred], [1, false])
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('the TINSEL window shows the bare tree first, and the passes start three at a time', async () => {
  const scene = await running(), { renderer } = scene, { device, p } = renderer
  scene.frame()
  const make = device.createRenderPipelineAsync, idle = device.queue.onSubmittedWorkDone
  const asked = []
  let begun = 0, most = 0
  device.createRenderPipelineAsync = function (spec) {
    most = Math.max(most, ++begun)
    asked.push(spec.fragment.entryPoint)
    return make.call(this, spec)
  }
  device.queue.onSubmittedWorkDone = async function () {
    await new Promise(setImmediate)
    begun = 0
  }
  const shown = []
  const screen = { deferred: false, paint: (_, { pipeline }) => shown.push(['fir trunk', 'fir snow', 'gifts steam'].map((key) => !!pipeline(key))) }
  const paint = () => scene.during(() => renderer.paintTree(screen, true))
  paint()
  assert.deepEqual([shown.length, screen.deferred], [0, true])
  for (let turn = 0; turn < 50 && !p.xmasIfReady('fir snow'); turn++) await new Promise(setImmediate)
  const early = [...asked].sort()
  paint()
  assert.deepEqual(shown, [[true, true, false]], 'the tree stands before its presents are ready')
  assert.equal(screen.deferred, true, 'a paused scene draws the window again')
  await renderer.looks.pending
  paint()
  assert.deepEqual(shown[1], [true, true, true])
  assert.equal(screen.deferred, false)
  assert.equal(most, 3)
  assert.deepEqual(early, ['xmasForkFS', 'xmasLimbFS', 'xmasPadFS', 'xmasTrunkFS'], 'nothing else compiles beside the bare tree')
  assert.deepEqual(scene.late, [], 'nothing compiles while a frame is drawn')
  Object.assign(device, { createRenderPipelineAsync: make })
  device.queue.onSubmittedWorkDone = idle
  scene.end()
})

test('surges wait for their passes, and leave when the calmer water is ready', async () => {
  const scene = await running({ realLight: 1, realHeight: 60 })
  assert.equal(scene.frame().water, 'real clear')
  assert.equal(scene.frame({ realSurges: 1 }).water, 'real clear', 'the falls run on while the surges are compiled')
  assert.equal((await scene.ready()).water, 'surge clear')
  assert.equal(scene.frame({ realSurges: 0 }).water, 'surge clear', 'at 0 their sheet stands in')
  assert.equal((await scene.ready()).water, 'real clear')
  assert.equal(scene.frame({ realSurges: .5 }).water, 'surge clear', 'compiled passes stay')
  // Everything goes at once, and the falls meet rock as well.
  scene.frame({ realSurges: 0, realLight: 0, rockSpray: 1 })
  assert.equal((await scene.ready()).water, 'plain struck')
  scene.frame({ realSurges: 1 })
  assert.equal((await scene.ready()).water, 'surge struck')
  assert.deepEqual(scene.late, [], 'nothing is compiled inside a frame')
  scene.end()
})

test('the whole look of Tall and heavy by hand holds up no frame', async () => {
  const scene = await running()
  assert.equal(scene.frame().water, 'plain clear')
  const heavy = { realHeight: 60, realLight: 1, realCoarsen: 1, realGaps: .55, realClumps: .8, realPlume: .6, realVeil: .7, realSurges: 1 }
  assert.equal(scene.frame(heavy).water, 'plain clear')
  const ready = await scene.ready()
  assert.deepEqual([ready.water, ready.mist], ['surge clear', true])
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('surges prepared by the Stacks window come at once', async () => {
  const scene = await running(), { renderer } = scene
  assert.equal(scene.frame().water, 'plain clear')
  const heavy = { realHeight: 60, realLight: 1, realCoarsen: 1, realPlume: .6, realVeil: .7, realSurges: 1 }, before = structuredClone(scene.s)
  scene.during(() => renderer.prepareSurges(scene.s, heavy))
  assert.deepEqual(scene.s, before, 'the scene keeps its settings')
  assert.equal(scene.frame().water, 'plain clear')
  await renderer.p.settled()
  const made = scene.built.length
  scene.frame(heavy)
  const ready = await scene.ready()
  assert.deepEqual([ready.water, ready.mist], ['surge clear', true])
  assert.equal(scene.built.length, made, 'nothing is left to compile')
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('rock and another sheet of water in one step compile nothing inside a frame', async () => {
  const tall = { realHeight: 60 }
  for (const [first, then] of [[{ realSurges: 1 }, { realLight: 1 }], [{ realLight: 1 }, { realSurges: 1 }]]) {
    const scene = await running(tall), none = { realSurges: 0, realLight: 0 }
    const go = async (patch) => {
      scene.frame(patch)
      while (scene.renderer.growing) {
        await scene.renderer.looks.pending
        scene.frame()
      }
    }
    scene.frame()
    await go(first)
    await go({ rockSpray: 1 })
    await go({ ...none, rockSpray: 0 })
    await go(then)
    // The passes for this water on rock are there. For the one still in use they are not.
    await go({ ...none, ...first, rockSpray: 1 })
    assert.deepEqual(scene.late, [])
    scene.end()
  }
})

const cliff = { region: 'Lake cliff', cliffTrees: 0 }
// A slide has no falling sheet for frame() to name.
const draw = ({ during, renderer, output, rig, sim, s }) => during(() => renderer.render(output, rig, sim, s, 0))
const ofLake = ({ fragment }) => ['rockFS', 'poolFS'].includes(fragment?.entryPoint) && /fn lake(CliffStone|Waves)\(/.test(fragment.module.code)
// Altar stone is common to all object passes. A lake or gorge has no station.
const ofObjects = ({ fragment }) => fragment?.entryPoint === 'rockFS' && /fn altarSurface\(/.test(fragment.module.code)
const station = { region: 'Power station' }
const withObjects = [station, { region: 'Pyramids' }, { region: 'Bamboo grove' }, { altar: true }, { ...cliff, altar: true }]
/** Every draw of the banks, by every renderer, has the code for the mesh it draws. */
async function watchBanks(work) {
  const { read } = m.landscapes, { drawBanks } = m.Renderer.prototype, lands = new WeakMap(), count = { plain: 0, objects: 0 }
  m.landscapes.read = (s, ...rest) => {
    const land = read.call(m.landscapes, s, ...rest)
    lands.set(land.terrain, !!s.altar || withObjects.some(({ region }) => region === s.region && region !== cliff.region))
    return land
  }
  m.Renderer.prototype.drawBanks = function (pass, ...rest) {
    const own = lands.get(this.land)
    assert.notEqual(own, undefined)
    drawBanks.call(this, new Proxy(pass, { get: (target, key) => key !== 'setPipeline' ? target[key] : (pipeline) => {
      if (pipeline.fragment.entryPoint === 'rockFS') {
        assert.equal(ofObjects(pipeline), own)
        count[own ? 'objects' : 'plain']++
      }
      target.setPipeline(pipeline)
    } }), ...rest)
  }
  try { await work() } finally {
    m.landscapes.read = read
    m.Renderer.prototype.drawBanks = drawBanks
  }
  return count
}

test('a lake cliff opens with its own stone and water, and no other scene compiles them', async () => {
  for (const patch of [{}, { hardFloor: true }, { stainTannin: .5 }, { slideRun: 3 }, { floodEnabled: true }, { slideRun: 3, floodEnabled: true }, { cliffTrees: 60, freeze: 80, frost: 60 }]) {
    const plain = await running(patch)
    draw(plain)
    assert.equal(plain.built.filter(ofLake).length, 0, JSON.stringify(patch))
    plain.end()
    const scene = await running({ ...patch, ...cliff })
    const passes = scene.built.filter(ofLake).map(({ vertex, fragment }) => `${vertex.entryPoint} ${fragment.entryPoint} ${JSON.stringify(fragment.constants)}`)
    assert.ok(passes.length >= 2 && new Set(passes).size === passes.length, passes.join())
    draw(scene)
    assert.deepEqual(scene.late, [], JSON.stringify(patch))
    scene.end()
  }
})

test('a flood rises and ends over a lake cliff without compiling inside a frame', async () => {
  for (const patch of [{}, { slideRun: 3 }]) for (const flood of [false, true]) {
    const scene = await running({ ...patch, ...cliff, floodEnabled: flood }), { renderer } = scene
    let s = scene.s
    const step = () => scene.during(() => renderer.render(scene.output, scene.rig, scene.sim, s, 0))
    step()
    for (const floodEnabled of [!flood, flood]) {
      s = { ...s, floodEnabled }
      step()
      while (renderer.growing) {
        await renderer.looks.pending
        step()
      }
      assert.deepEqual(scene.late, [], JSON.stringify({ ...patch, opened: flood, floodEnabled }))
      assert.equal(scene.device.log.draws.some((entry) => entry.includes('rockFS')), true)
    }
    scene.end()
  }
})

for (const [name, land, own, passes] of [['a lake cliff', cliff, ofLake, 2], ['a station', station, ofObjects, 1]]) test(`whoever waits for the land of ${name} waits for its shaders too`, async () => {
  const scene = await running(), { renderer, s } = scene, next = { ...s, ...land }
  scene.frame()
  m.landscapes.read(s)
  m.landscapes.read(next)
  assert.equal(m.landscapes.has(next), true)
  m.landscapes.shaders = (settings) => renderer.prepareLand(settings)
  try {
    assert.equal(m.landscapes.has(s), true)
    assert.equal(m.landscapes.request(s), undefined)
    assert.equal(scene.built.filter(own).length, 0)
    assert.equal(m.landscapes.has(next), false, 'its land is there, its stone is not')
    const waiting = m.landscapes.request(next)
    assert.equal(waiting(), true)
    await renderer.prepareLand(next)
    assert.equal(waiting(), false)
    assert.equal(m.landscapes.has(next), true)
    assert.equal(m.landscapes.request(next), undefined)
    assert.equal(scene.built.filter(own).length, passes, 'each pass once')
    scene.frame(land)
    scene.frame({ region: s.region })
    scene.frame(land)
    assert.deepEqual(scene.late.filter((entry) => entry === 'rockFS' || entry === 'poolFS'), [])
  } finally {
    m.landscapes.shaders = () => undefined
    scene.end()
  }
})

test('the first building waits for its stone beside the picture, and the next ones wait for nothing', async () => {
  const none = { ...m.preset(0), altar: false }, zone = { bloom: 10, sendBloomSky: 0 }, face = { maskScale: 1.5 }
  assert.equal(m.hasBuildings(none), false)
  for (const [patch, passes] of [[{}, ['builtFS']], [{ floodEnabled: true }, ['builtFS', 'builtFS']], [zone, ['builtFS', 'builtFS']]]) {
    const scene = await running({ ...none, ...patch }), { renderer } = scene, next = m.validateSettings({ ...scene.s, ...face }), what = JSON.stringify(patch)
    const made = () => scene.built.filter(({ fragment }) => fragment?.entryPoint === 'builtFS')
    draw(scene)
    await renderer.looks.pending
    draw(scene)
    m.landscapes.read(next)
    m.landscapes.shaders = (settings) => renderer.prepareLand(settings)
    try {
      assert.equal(made().length, 0, `${what}: a scene without one compiles nothing for it`)
      assert.equal(m.landscapes.has(next), false, what)
      const waiting = m.landscapes.request(next)
      assert.equal(waiting(), true)
      await renderer.prepareLand(next)
      assert.equal(waiting(), false)
      assert.equal(m.landscapes.has(next), true)
      draw({ ...scene, s: next })
      assert.deepEqual([scene.late, made().map(({ fragment }) => fragment.entryPoint)], [[], passes], what)
      for (const more of [{ signalTower: 1 }, { maskScale: 1.8 }, { maskScale: 0 }]) assert.equal(renderer.prepareLand(m.validateSettings({ ...next, ...more })), undefined)
    } finally {
      m.landscapes.shaders = () => undefined
      scene.end()
    }
  }
})

test('a window that puts up a building has its stone compiled as it opens', async () => {
  const scene = await running({ ...m.preset(0), altar: false }), { renderer, s } = scene, next = m.validateSettings({ ...s, maskScale: 1.5 })
  renderer.prepareBuildings(s)
  await renderer.p.settled()
  assert.equal(renderer.prepareLand(next), undefined)
  const { length } = scene.built
  renderer.prepareBuildings(next)
  assert.equal(scene.built.length, length, 'once')
  draw({ ...scene, s: next })
  assert.deepEqual(scene.late, [])
  scene.end()
})

test('buildings are known from the settings, without their land', () => {
  const none = m.validateSettings({ ...m.preset(0), altar: false })
  const kinds = { cityBasin: 1, citySluice: 1, cityTowers: 4, cityWorks: 1, citySigns: 4, cityPipes: 4, outfallCount: 2, barrelCount: 3, resortEnabled: true, maskScale: 1.5,
    signalTower: 1, tideWheel: 1, skiff: 1, jetty: 1, palaceHeight: 1, tiers: 12, rockHeight: 1.5, depth: 3, altar: true }
  for (const patch of [{}, ...Object.entries(kinds).map(([key, value]) => ({ [key]: value }))]) {
    const s = m.validateSettings({ ...none, ...patch }), { start, end } = m.prepare(s, true).architecture
    assert.equal(m.hasBuildings(s), start < end, JSON.stringify(patch))
  }
})

test('a morph or a cut to a lake cliff or a station starts once its shaders are there', () => watchBanks(async () => {
  for (const land of [{ ...cliff, cliffBelly: 40 }, station]) for (const mode of ['Cascade morph', 'Soft morph', 'Cut']) {
    const scene = await running(), { s, sim, rig, renderer, output } = scene, to = { ...s, ...land }
    const stage = Object.assign(new m.Stage(), { sim, camera: rig })
    stage.attach(renderer)
    m.landscapes.shaders = (settings) => renderer.prepareLand(settings)
    try {
      m.landscapes.read(to)
      stage.prepare(to, mode !== 'Cut', 4, 1 / 60, s)
      assert.equal(stage.arriving, null, 'the scene on screen plays on')
      scene.during(() => stage.draw(output, s, 0, 1 / 60, 0))
      await renderer.p.settled()
      await renderer.prepareLand(to)
      stage.prepare(to, mode !== 'Cut', 3, 1 / 60, s)
      assert.ok(stage.arriving, mode)
      const pair = m.pairedMorph(s, to)
      for (const progress of [.04, .5, .96]) {
        const [settings, target] = pair.at(progress, mode === 'Cascade morph', .36)
        stage.transition({ mode, shape: m.transitionDefaults, progress, settings, target, index: 0, swap: false, complete: false, visibility: 1, incoming: false })
        scene.during(() => stage.draw(output, settings, 0, 1 / 60, 0))
      }
      stage.transition({ mode, shape: m.transitionDefaults, progress: 1, settings: to, target: to, index: 0, swap: true, complete: true, visibility: 1, incoming: true })
      scene.during(() => stage.draw(output, to, 0, 1 / 60, 0))
      assert.deepEqual(scene.late.filter((entry) => entry === 'rockFS' || entry === 'poolFS'), [], mode)
    } finally {
      m.landscapes.shaders = () => undefined
      stage.destroy()
      output.destroy()
      scene.maps.destroy()
    }
  }
}))

test('a scene with a station, pyramids, bamboo or the altar opens with their stone, and no other compiles it', async () => {
  for (const patch of [{}, { hardFloor: true }, { slideRun: 3 }, { floodEnabled: true }, { slideRun: 3, floodEnabled: true }]) {
    const plain = await running({ ...patch, altar: false })
    draw(plain)
    assert.equal(plain.built.filter(ofObjects).length, 0, JSON.stringify(patch))
    plain.end()
    for (const land of withObjects) {
      const scene = await running({ altar: false, ...patch, ...land }), own = scene.built.filter(ofObjects), name = JSON.stringify({ ...patch, ...land })
      assert.equal(own.length, 1 + !!patch.hardFloor + !!patch.floodEnabled + m.slides(scene.s) * (1 + !!patch.floodEnabled), name)
      for (const { fragment } of own) {
        const lake = land.region === 'Lake cliff'
        assert.equal(/fn lakeCliffStone\(/.test(fragment.module.code), lake, name)
        assert.equal(/fn stationFinish\(/.test(fragment.module.code), !lake, name)
      }
      draw(scene)
      assert.deepEqual(scene.late, [], name)
      scene.end()
    }
  }
})

test('the banks are drawn with the code of the objects for as long as their mesh holds them', async () => {
  const count = await watchBanks(async () => {
    const scene = await running({ altar: false }), { s, renderer } = scene
    for (const land of [{}, ...withObjects, {}]) {
      const next = { ...s, ...land }
      renderer.warm(next, false)
      await renderer.p.settled()
      draw({ ...scene, s: next })
    }
    assert.deepEqual(scene.late, [])
    scene.end()
  })
  assert.ok(count.plain > 1 && count.objects > 4, JSON.stringify(count))
})

test('replacing a lake bank skips its shader variants until the foundation is bypassed', () => {
  const lake = { ...m.defaults, region: 'Lake cliff', altar: true, hallBays: 0, resortEnabled: true, resortReplace: 1 }
  assert.deepEqual(m.landParts(lake), [])
  assert.deepEqual(m.landParts({ ...lake, resortReplace: 0 }), ['lake', 'objects'])
  const gallery = { ...lake, resortEnabled: false, hallBays: 2, hallBypass: false, hallCut: 2 }
  assert.deepEqual(m.landParts(gallery), [])
  assert.deepEqual(m.landParts({ ...gallery, hallBypass: true }), ['lake', 'objects'])
})

test('scenes that share a mesh share the parts it is drawn with', () => {
  const parts = new Map()
  for (const i of m.presets.keys()) for (const patch of [{}, { altar: true }, { foliage: false }, { slideRun: 3 }]) {
    const s = Object.assign(m.draftFrame(m.presetView(i)), patch), own = m.landParts(s).join()
    for (const key of [m.fieldKey(s), m.plainKey(s)]) {
      assert.equal(parts.get(key) ?? own, own, `${m.presets[i].name} ${JSON.stringify(patch)}`)
      parts.set(key, own)
    }
  }
  assert.deepEqual([...new Set(parts.values())].sort(), ['', 'gorge', 'gorge,objects', 'lake', 'lake,objects', 'objects'])
})

test('water that rises over a station or at a lake cliff waits for the wet stone of that land', async () => {
  const flood = { floodEnabled: true, floodRise: 2 }
  for (const land of [{ region: 'Power station' }, { altar: true }, cliff]) {
    const scene = await running({ altar: false, floodEnabled: false }), { s } = scene, dry = { ...s, ...land }
    scene.frame()
    // Other land has been under water before.
    scene.frame(flood)
    await scene.ready()
    scene.renderer.warm(dry, false)
    await scene.renderer.p.settled()
    scene.frame(dry)
    scene.frame(flood)
    await scene.ready()
    assert.equal(scene.built.filter(({ label }) => /^rockFS (?:at a lake|with objects)$/.test(label)).length, 2, JSON.stringify(land))
    assert.deepEqual(scene.late, [], JSON.stringify(land))
    scene.end()
  }
})

const slide = { slideRun: 3.2, slideSteps: 3, slideLedge: .6, slideRound: .55 }
const level = { slideRun: 0 }, flood = { floodEnabled: true }, ebb = { floodEnabled: false }
const stained = { stainTannin: .5 }, clean = { stainTannin: 0 }, mist = { realPlume: 1.2 }, clear = { realPlume: 0 }
const moss = { mossCover: 1, mossKind: 'Wild mix' }, bald = { mossCover: 0 }
const lichen = { lichen: .5, lichenKind: 'Wild mix' }, scraped = { lichen: 0 }
const turns = [
  ['Flood on and off over a slide', slide, flood, ebb, flood],
  ['a slide that opens flooded', { ...slide, ...flood }, ebb, flood, level, slide, ebb],
  ['a flooded slide that comes back dry', { ...slide, ...flood }, { ...level, ...ebb }, slide],
  ['Spray from 0', { ...slide, spray: 0 }, { spray: 40 }],
  ['Spray from 0 in mist', { ...slide, ...mist, spray: 0 }, { spray: 40 }],
  ['Flow from 0', { ...slide, flow: 0 }, { flow: 8 }],
  ['Flow from 0 with a stain and mist', { ...slide, ...stained, ...mist, flow: 0 }, { flow: 8 }],
  ['lava turned to water', { ...slide, liquid: 'Magma' }, { liquid: 'Water' }],
  ['a stain known from the free fall', {}, stained, clean, slide, stained, clean],
  ['a stain, then a slide', {}, slide, level, stained, slide],
  ['mist known from the free fall', {}, mist, clear, slide, mist, level, slide],
  ['a slide known without mist', {}, slide, level, mist, slide],
  ['a flood known from the free fall', {}, flood, ebb, slide, flood, ebb],
  ['a slide known without a flood', {}, slide, level, flood, slide, ebb],
  ['everything in one step', {}, { ...slide, ...flood, ...stained, ...mist }, { ...level, ...ebb, ...clean, ...clear }, { ...slide, ...flood, ...stained, ...mist }],
  ['moss on and off over a slide', slide, moss, bald, moss],
  ['a slide on mossy land', moss, slide, level, slide],
  ['moss known from the banks', {}, moss, bald, slide, moss],
  ['a slide known without moss', {}, slide, level, moss, slide],
  ['a slide in place of moss', moss, { ...slide, ...bald }, moss],
  ['lichen over a mossy slide', { ...slide, ...moss }, lichen, bald, moss, scraped],
  ['a slide on land with lichen, then moss', lichen, slide, level, moss, { ...slide, ...scraped }],
  ['moss, lichen and the rest in one step', {}, { ...slide, ...moss, ...lichen, ...flood, ...stained, ...mist }, { ...level, ...bald, ...scraped }, { ...slide, ...moss, ...lichen }],
]

test('plain land waits for the stone and the water that the land before it went without', async () => {
  const plain = { altar: false, region: m.preset(0).region }
  const zone = { bloom: 10, sendBloomSky: 0 }
  for (const [land, patch] of [[{ altar: true }, { hardFloor: true }], [{ altar: true }, { ...slide, ...flood }], [cliff, stained],
    [{ altar: true }, zone], [cliff, zone], [cliff, { ...zone, ...stained }]]) {
    const scene = await running({ ...plain, ...patch, ...land }), { renderer } = scene, next = { ...scene.s, ...plain }
    draw(scene)
    m.landscapes.read(next)
    m.landscapes.shaders = (settings) => renderer.prepareLand(settings)
    try {
      assert.equal(m.landscapes.has(next), false, JSON.stringify(land))
      await renderer.prepareLand(next)
      assert.equal(m.landscapes.has(next), true)
      draw({ ...scene, s: next })
      assert.deepEqual(scene.late, [], JSON.stringify({ ...land, ...patch }))
    } finally {
      m.landscapes.shaders = () => undefined
      scene.end()
    }
  }
})

test('the other deck of a mix waits for the plain stone too, whatever land the deck on screen has', async () => {
  const plain = { altar: false, region: m.preset(0).region, hardFloor: false }, scene = await running(plain), { s, renderer } = scene
  const other = renderer.partner({ ...s, altar: true, hardFloor: true }), next = { ...s, hardFloor: true }
  try {
    assert.equal(renderer.prepareLand(next), undefined, 'no land with parts was there yet')
    draw({ ...scene, renderer: other, s: { ...next, altar: true } })
    scene.late.length = 0
    const waiting = renderer.prepareLand(next)
    assert.ok(waiting)
    await waiting
    draw({ ...scene, renderer: other, s: next })
    assert.deepEqual(scene.late, [])
  } finally {
    other.destroy()
    scene.end()
  }
})

test('plain scenes wait for nothing and compile nothing more while no land with parts was there', async () => {
  const zone = { bloom: 10, sendBloomSky: 0 }
  for (const patch of [{}, { hardFloor: true }, flood, slide, stained, zone, { ...zone, ...stained, ...flood, ...slide, hardFloor: true }]) {
    const scene = await running({ altar: false }), next = { ...scene.s, ...patch }, before = scene.built.length
    assert.equal(scene.renderer.prepareLand(next), undefined, JSON.stringify(patch))
    assert.equal(scene.built.length, before)
    scene.end()
  }
})

test('every stone in a frame has the code of its land, also in what a sphere mirrors', async () => {
  for (const [patch, passes] of [[{ hardFloor: true }, ['floor', 'rocks']], [slide, ['rocks', 'slideStone']]]) {
    const scene = await running({ ...patch, altar: true, orbCount: 2, orbLocal: 1 }), { p } = scene.renderer, { bank } = p, count = {}
    p.bank = (pass, own) => {
      const stone = bank(pass, own)
      assert.ok(ofObjects(stone), pass)
      count[pass] = (count[pass] ?? 0) + 1
      return stone
    }
    draw(scene)
    assert.deepEqual(Object.keys(count).sort(), passes)
    assert.ok(Object.values(count).every((views) => views > 1), JSON.stringify(count))
    scene.end()
  }
})

test('a sphere mirrors the water that runs down a rock slope, and no free fall in front of it', async () => {
  for (const freeze of [0, 40]) {
    const scene = await running({ ...slide, freeze, orbCount: 2, orbLocal: 1 })
    draw(scene)
    const views = (pass) => scene.device.log.draws.filter((entry) => entry.includes(pass)).length
    assert.ok(views('slideStoneVS') > 2, 'the scene, the pool and the spheres show the rock')
    assert.equal(views('slideFS'), views('slideStoneVS'), 'and the water on it')
    assert.deepEqual([views('fallsVS'), views('iceVS')], [0, 0])
    scene.end()
  }
})

test('a flood that ends while a zone still compiles keeps its slide until the dry one of this land is there', async () => {
  const zone = { bloom: 10, sendBloomSky: 0 }, scene = await running({ altar: false, ...slide, ...flood, ...zone }), { renderer, device } = scene
  let s = scene.s, open
  const frame = (patch) => {
    s = { ...s, ...patch }
    draw({ ...scene, s })
  }
  const step = async (patch) => {
    frame(patch)
    while (renderer.growing) {
      await renderer.looks.pending
      frame()
    }
  }
  // Other land has shown its dry slide with a zone.
  for (const patch of [{}, ebb, flood]) await step(patch)
  const next = { altar: true, sendBloomSky: 100 }
  await renderer.prepareLand({ ...s, ...next })
  await step(next)
  const compile = device.createRenderPipelineAsync, make = device.createRenderPipeline, slides = []
  const gate = new Promise((resolve) => { open = resolve })
  device.createRenderPipelineAsync = async (spec) => { await gate; return compile(spec) }
  device.createRenderPipeline = (spec) => {
    if (spec.vertex.entryPoint === 'slideStoneVS') slides.push(spec)
    return make(spec)
  }
  frame(zone)
  assert.equal(slides.length, 1, 'the wet slide with a zone')
  frame(ebb)
  assert.equal(slides.length, 1, 'the dry one waits')
  open()
  await step()
  assert.equal(slides.length, 1)
  scene.end()
})

/** Takes a scene through these steps, each by hand, and settles after every one. */
async function through(opening, steps, name, look = () => {}) {
  const scene = await running(opening), { renderer, output, rig, sim, device, late } = scene
  let s = scene.s
  const frame = () => {
    device.log.draws.length = 0
    scene.during(() => renderer.render(output, rig, sim, s, 0))
    return device.log.draws
  }
  look(frame(), s, name, true)
  for (const step of steps) {
    // Two edits in one step: the second comes while the first still compiles.
    for (const patch of [step].flat()) {
      s = m.validateSettings({ ...s, ...patch })
      // The Boulder window prepares a rock before anyone can place it.
      if (patch.rocks) {
        renderer.prepareRocks(s)
        await renderer.p.settled()
      }
      frame()
    }
    while (renderer.growing) {
      await renderer.looks.pending
      frame()
    }
    const what = `${name}: ${JSON.stringify(step)}`
    look(frame(), s, what)
    assert.deepEqual(late, [], what)
  }
  scene.end()
}

test('nothing about a slide is compiled inside a frame, whatever changes over it', async () => {
  for (const land of [{}, cliff, { region: 'Bamboo grove' }]) for (const [name, opening, ...steps] of turns)
    await through({ ...land, ...opening }, steps, `${land.region ?? 'banks'}, ${name}`, (draws, s, what, first) => {
      const run = s.slideRun > 0
      // A scene opens on bare stone. What grows there comes a little later.
      if (first) return assert.equal(draws.some((entry) => entry.includes('slideStoneVS')), run, what)
      assert.deepEqual(['slideStoneVS', 'mossSlideVS', 'lichenSlideVS'].map((pass) => draws.some((entry) => entry.includes(pass))),
        [run, run && s.mossCover > 0 && s.mossKind !== 'Carpet', run && s.lichen > 0 && s.lichenKind !== 'Stain'], what)
    })
})

test('no water is compiled inside a frame, whatever the scene opens with', async () => {
  const dry = { flow: 0 }, wet = { flow: 8 }, real = { realLight: 1 }
  const rocks = { rocks: m.writeRocks([{ shape: 'Round', material: 'Slate', turn: 0 }]), rockSpray: 1 }
  const looks = { plain: {}, real, mist, stain: stained, rocks, all: { ...real, ...mist, ...stained, ...rocks } }
  const falls = (draws, s, what) => assert.equal(draws.some((entry) => entry.includes('fallsVS')), s.flow > 0 || s.freeze > 0 || s.riverEnabled, what)
  for (const [look, patch] of Object.entries(looks)) {
    const go = (name, opening, ...steps) => through({ riverEnabled: false, ...patch, ...opening }, steps, `${look}, ${name}`, falls)
    await go('Flow from 0', dry, wet, dry, wet)
    await go('Flow and Spray from 0', { ...dry, spray: 0 }, { spray: 40 }, wet, { spray: 0 }, { spray: 40 })
    await go('Flood', dry, flood, wet, ebb, flood)
    await go('a river', dry, { riverEnabled: true }, wet, { riverEnabled: false })
    await go('ice', { ...dry, freeze: 100 }, { freeze: 0 }, wet, { freeze: 60 })
    // One run through all liquids with the least a scene can have, and one with the most.
    if (look === 'plain' || look === 'all') for (const liquid of Object.keys(m.liquids)) if (liquid !== 'Water') await go(liquid, { ...dry, liquid }, wet, { liquid: 'Water' }, { liquid })
    for (const [other, edit] of Object.entries(looks)) if (other !== look) await go(`then ${other}`, dry, edit, wet)
    await go('new land under it all', { ...dry, ...clean, ...clear }, [{ ...wet, ...real, ...mist, ...stained, ...flood }, { rockHeight: 1.4 }])
  }
})

test('the land of a first slide arrives while its passes still compile, and neither the frame nor the pool notices', async () => {
  const scene = await running(), { renderer, device, output, rig, sim, late } = scene
  let wiped = 0, open
  const frame = (s) => {
    device.log.draws.length = 0
    scene.during(() => renderer.render(output, rig, sim, s, 1))
    return device.log.draws.some((entry) => entry.includes('slideStoneVS'))
  }
  assert.equal(frame(scene.s), false)
  const compile = device.createRenderPipelineAsync, { clear } = renderer.grid
  renderer.grid.clear = (...given) => { wiped++; return clear.apply(renderer.grid, given) }
  const gate = new Promise((resolve) => { open = resolve })
  device.createRenderPipelineAsync = async (spec) => { await gate; return compile(spec) }
  const s = m.validateSettings({ ...scene.s, ...slide }), before = renderer.land
  renderer.keepsLand = true
  assert.equal(frame(s), false, 'the falls stay until the rock can be drawn')
  assert.equal(renderer.land, before)
  renderer.keepsLand = false
  assert.equal(frame(s), false, 'also on the land of the worker')
  assert.notEqual(renderer.land, before)
  assert.equal(frame(s), false)
  open()
  await renderer.looks.pending
  assert.equal(frame(s), true)
  assert.deepEqual([late, wiped], [[], 0])
  // An edit of the ground keeps the waves too. Another scene still opens on still water, with its own look.
  const other = m.validateSettings({ ...s, terrainSeed: s.terrainSeed + 1 })
  frame(other)
  assert.equal(wiped, 0)
  renderer.syncTerrain(s, sim)
  frame(s)
  assert.equal(wiped, 1)
  scene.end()
})

test('a rejected look stays unready and its next live frame can try again', async () => {
  const { renderer, output, maps } = setup()
  const { looks } = renderer
  const failure = Error('interrupted look')
  let rejectFirst
  const first = new Promise((_, reject) => { rejectFirst = reject })
  let attempts = 0
  const request = (on) => looks.shows('poppies', on, 'trial', false, () => {
    attempts++
    return attempts === 1 ? first : Promise.resolve()
  })
  try {
    request(false)
    assert.equal(request(true), false)
    assert.equal(request(true), false)
    assert.equal(attempts, 1)
    const pending = looks.pending
    rejectFirst(failure)
    await assert.rejects(pending, failure)
    assert.equal(renderer.compiling, false)
    assert.equal(request(true), false)
    await looks.pending
    assert.equal(attempts, 2)
    assert.equal(request(true), true)
    assert.equal(renderer.compiling, false)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})
