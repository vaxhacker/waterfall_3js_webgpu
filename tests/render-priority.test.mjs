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
const { CoveragePipelines, pipelineCache, orderedPasses, RenderQueue } = await import(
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

function fixture() {
  const fences = [], requests = []
  const device = {
    queue: { onSubmittedWorkDone: () => new Promise(resolve => fences.push(resolve)) },
    createRenderPipelineAsync(spec) {
      requests.push(spec.label)
      return Promise.resolve(spec)
    },
  }
  const compiler = new CoveragePipelines(device)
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
