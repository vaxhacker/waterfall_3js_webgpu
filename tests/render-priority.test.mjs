import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/render-priority'
      export { CoveragePipelines } from './src/gpu/coverage'
      export { pipelineCache } from './src/gpu/pipeline-cache'
    `,
  },
  bundle: true, format: 'esm', write: false,
})
const { CoveragePipelines, pipelineCache, orderedPasses, RenderQueue, PreviewDetail, SurfaceRefinement } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const turn = () => new Promise(resolve => setImmediate(resolve))

test('order the falls, water, ground, scenery and finishing effects without dropping variants', () => {
  const keys = Object.freeze(['output', 'deer', 'complete rocks', 'pool', 'weather', 'lake stained pool',
    'realCurtain', 'complete realCurtain', 'boiling stained partedRealCurtain', 'complete spray',
    'shadow', 'grove', 'unknown'])
  assert.deepEqual(orderedPasses(keys), [
    'realCurtain', 'complete realCurtain', 'boiling stained partedRealCurtain',
    'pool', 'lake stained pool', 'complete spray', 'complete rocks', 'shadow',
    'deer', 'grove', 'unknown', 'output', 'weather',
  ])
})

function fixture(firefox = false) {
  const fences = [], requests = []
  const device = {
    queue: { onSubmittedWorkDone: () => new Promise(resolve => fences.push(resolve)) },
    createRenderPipelineAsync(spec) {
      requests.push(spec.label)
      return Promise.resolve(spec)
    },
  }
  const compiler = new CoveragePipelines(device, firefox)
  const cache = pipelineCache(compiler, (_, pipeline) => pipeline)
  const request = key => cache.warm(key, () => ({ label: key }))
  return { fences, requests, compiler, cache, request }
}

test('background work admits one start at a time and a later waterfall overtakes scenery', async () => {
  const { compiler, request, requests, fences } = fixture()
  const first = compiler.gather(() => ['bloom', 'sky', 'deer'].forEach(request), true)
  assert.deepEqual(requests, [])
  await turn()
  assert.deepEqual(requests, ['sky'])
  const next = compiler.gather(() => ['pool', 'curtain'].forEach(request), true)
  for (const expected of ['curtain', 'pool', 'deer', 'bloom']) {
    assert.equal(fences.length, 1)
    fences.shift()()
    await turn()
    assert.equal(requests.at(-1), expected)
  }
  fences.shift()()
  assert.deepEqual(await Promise.all([first, next]), [false, false])
  await compiler.settled()
  assert.equal(compiler.busy, false)
})

test('a click claims a queued pass exactly once before a blocked fence, a guess cannot', async () => {
  const { compiler, request, requests, fences, cache } = fixture()
  const guess = compiler.gather(() => ['sky', 'weather', 'bloom'].forEach(request), true)
  await turn()
  assert.deepEqual(requests, ['sky'])
  const looking = compiler.lookAhead(() => request('weather'))
  assert.deepEqual(requests, ['sky'])
  // Both the staged renderer and a nested gather may repeat this hint.
  request('weather')
  const staged = compiler.gather(() => compiler.gather(() => request('weather')))
  assert.deepEqual(requests, ['sky'])
  const cut = compiler.gather(() => { request('weather'); request('weather') }, 'cut')
  assert.deepEqual(requests, ['sky', 'weather'])
  assert.equal(await cut, false)
  assert.equal(await looking, false)
  assert.equal(await staged, false)
  request('bloom')
  assert.deepEqual(requests, ['sky', 'weather'], 'the cut releases priority before the next hint')
  assert.equal(cache.get('weather').label, 'weather')
  assert.equal(compiler.gather(() => request('weather')), undefined)
  fences.shift()()
  await turn()
  assert.deepEqual(requests, ['sky', 'weather', 'bloom'])
  fences.shift()()
  assert.equal(await guess, false)
  await compiler.settled()
})

test('bad descriptors and rejected fences leave later work runnable', async () => {
  const queue = new RenderQueue(() => Promise.reject(Error('device lost')))
  const bad = queue.enqueue('realCurtain', () => { throw Error('bad descriptor') })
  const good = queue.enqueue('rocks', async () => 42)
  await assert.rejects(bad, /bad descriptor/)
  assert.equal(await good, 42)
  assert.equal(await queue.enqueue('pool', async () => 8), 8)
})

test('only completed, regularly spaced draws can advance incoming detail', () => {
  const plan = new PreviewDetail({ fps: 24 })
  assert.deepEqual(plan.frame(0, false), [0, 0, 0])
  assert.deepEqual(plan.frame(50, false), [0, 0, 0])
  assert.deepEqual(plan.frame(2050, false), [0, 0, 0])
  const water = plan.frame(2100, false)
  assert.ok(water[0] > 0 && water[0] < 1)
  assert.deepEqual(water.slice(1), [0, 0])
  assert.deepEqual(plan.frame(3000, false), water)
  let previous = water
  for (let time = 3050; time <= 4500; time += 50) {
    const current = plan.frame(time, false)
    assert.ok(current.every((value, i) => value >= previous[i] && value <= 1))
    if (current[1] > 0) assert.equal(current[0], 1)
    if (current[2] > 0) assert.equal(current[1], 1)
    previous = current
  }
  assert.deepEqual(previous, [1, 1, 1])
})

test('a replacement starts fresh and a paused or reduced-motion view needs only one draw', () => {
  const light = { fps: 15 }
  const original = new PreviewDetail(light)
  for (let now = 0; now <= 2400; now += 80) original.frame(now, false)
  assert.deepEqual(original.frame(2480, false), [1, 1, 1])
  assert.deepEqual(new PreviewDetail(light).frame(2480, false), [0, 0, 0])
  const still = new PreviewDetail(light)
  assert.deepEqual(still.frame(0, true), [1, 1, 1])
  assert.deepEqual(still.frame(80, false), [1, 1, 1])
})

test('quick surfaces need steady completions, serialize upgrades and stop after a stall', async () => {
  const gate = new SurfaceRefinement(4)
  const started = []
  let finish
  const start = index => {
    started.push(index)
    return new Promise(resolve => { finish = resolve })
  }
  let time = performance.now()
  const frames = (count, gap = 33, active = true) => {
    for (let i = 0; i < count; i++) {
      time += gap
      gate.frame(time, active, start)
    }
  }
  frames(60)
  frames(4, 0) // Several callbacks that arrived in a batch
  frames(59)
  frames(1, 33, false)
  frames(59)
  assert.deepEqual(started, [])
  frames(100)
  assert.deepEqual(started, [0])
  finish(true)
  await turn()
  frames(60)
  assert.deepEqual(started, [0, 1])
  frames(1, 250)
  finish(true)
  await turn()
  frames(200)
  assert.deepEqual(started, [0, 1])
})

test('a failed quick surface leaves subsequent shaders alone', async () => {
  const gate = new SurfaceRefinement(3)
  let calls = 0
  for (let i = 0; i < 220; i++) {
    gate.frame(i * 30 + performance.now(), true, async () => { calls++; return false })
    await Promise.resolve()
  }
  assert.equal(calls, 1)
})

for (const resume of ['paint', 'timeout', 'slow paint', 'slow timeout', 'visibilitychange']) {
  test('a slow Firefox fence leaves room for paint and a click until ' + resume, async t => {
    let clock = 1000, id = 0
    t.mock.method(performance, 'now', () => clock)
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const frames = new Map()
    function paint() {
      const queued = [...frames.values()]
      frames.clear()
      for (const callback of queued) callback(clock)
    }
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
    for (const [name, value] of Object.entries({
      document: page,
      requestAnimationFrame(callback) { frames.set(++id, callback); return id },
      cancelAnimationFrame(handle) { frames.delete(handle) },
    })) {
      const previous = Object.getOwnPropertyDescriptor(globalThis, name)
      Object.defineProperty(globalThis, name, { configurable: true, value })
      t.after(() => {
        if (previous) Object.defineProperty(globalThis, name, previous)
        else delete globalThis[name]
      })
    }
    const { compiler, request, requests, fences } = fixture(true)
    const work = compiler.gather(() => ['sky', 'deer', 'bloom'].forEach(request), true)
    await turn()
    const slow = resume.startsWith('slow')
    clock += slow ? 2500 : 100
    fences.shift()()
    await turn()
    assert.deepEqual(requests, ['sky'])
    assert.equal(frames.size, 1)
    assert.equal(compiler.busy, true)
    await compiler.gather(() => request('bloom'), 'cut')
    assert.deepEqual(requests, ['sky', 'bloom'])
    paint()
    await turn()
    assert.equal(requests.length, 2)
    if (slow) {
      t.mock.timers.tick(120)
      await turn()
      assert.deepEqual(requests, ['sky', 'bloom'])
    }
    if (resume.endsWith('paint')) paint()
    else if (resume.endsWith('timeout')) t.mock.timers.tick(slow ? 120 : 64)
    else page.dispatchEvent(new Event('visibilitychange'))
    await turn()
    assert.equal(frames.size, 0)
    assert.deepEqual(requests, ['sky', 'bloom', 'deer'])
    fences.shift()()
    await work
    await compiler.settled()
    assert.equal(compiler.busy, false)
  })
}
