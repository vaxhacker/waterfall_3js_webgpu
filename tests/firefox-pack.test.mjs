import assert from 'node:assert/strict'
import { test } from 'node:test'
import { quickPasses } from '../build/quick-passes.mjs'
import { deviceForAudit, m } from './gpu-commands.mjs'

const nextTurn = () => new Promise(resolve => setImmediate(resolve))
const bundle = await quickPasses()

function page(t, fetch, path = '?lite=quick', requestAdapter, overrides = {}) {
  const device = deviceForAudit()
  const jobs = [], modules = []
  const make = device.createShaderModule.bind(device)
  device.createShaderModule = spec => {
    modules.push(spec)
    return make(spec)
  }
  device.createRenderPipelineAsync = async spec => {
    jobs.push(spec)
    return device.createRenderPipeline(spec)
  }
  const adapter = {
    info: { vendor: 'nvidia' }, limits: { maxTextureDimension2D: 8192 },
    features: new Set(), requestDevice: async () => device,
  }
  for (const [key, value] of Object.entries({
    fetch,
    GPUShaderStage: { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 },
    navigator: { gpu: { requestAdapter: requestAdapter ?? (async () => adapter) } },
    screen: { width: 3440, height: 1280 },
    matchMedia: () => ({ matches: false }),
    location: new URL(path, 'https://test.invalid/'),
    document: { currentScript: { dataset: { quick: bundle.name } }, querySelector: () => null, addEventListener() {} },
    waterfallOpening: undefined,
    ...overrides,
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
  m.startOpening()
  return { device, jobs, modules }
}

test('the early Quick file matches live GPU descriptors and compiles each pipeline only once', async t => {
  const { device, jobs, modules } = page(t, async url => {
    assert.equal(url, bundle.name)
    return new Response(bundle.text)
  })
  assert.match(bundle.name, /^quick-[0-9a-f]{16}\.json$/)
  await nextTurn()
  assert.equal(jobs.length, 3)
  const ordinary = m.pipelinePlan(deviceForAudit(), 'rgba8unorm', true, 'Real', true).now()
  const live = await m.pipelinePlan(device, 'rgba8unorm', true, 'Real', true).prepare()
  for (const name of ['pool', 'spray', 'rocks']) {
    const spec = ordinary[name]
    const matches = jobs.filter(job => job.label === spec.label)
    assert.equal(matches.length, 1, name)
    const [job] = matches
    assert.deepEqual(job.layout.bindGroupLayouts, spec.layout.bindGroupLayouts)
    assert.deepEqual(job.vertex, spec.vertex)
    assert.deepEqual(job.fragment, spec.fragment)
    assert.deepEqual(job.depthStencil, spec.depthStencil)
    assert.equal(live[name].vertex.module, job.vertex.module)
    assert.equal(modules.filter(spec => spec.code === job.vertex.module.code).length, 1, name)
    const detailed = live.forView({ [name]: true })(live[name])
    assert.notEqual(detailed.vertex.module, job.vertex.module, 'lost full-detail variant of ' + name)
  }
  assert.equal(m.takeQuickPack(device), undefined)
})

test('different shader source invalidates both the module and its corresponding early job', async t => {
  const records = JSON.parse(bundle.text)
  const pool = records.find(record => record.key === 'pool')
  pool.module.code += ' // mismatched'
  const { device, jobs } = page(t, async () => new Response(JSON.stringify(records)))
  await nextTurn()
  const live = await m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true).prepare()
  const matches = jobs.filter(job => job.label === live.pool.label)
  assert.equal(matches.length, 2)
  assert.notEqual(live.pool.vertex.module, matches[0].vertex.module)
  assert.equal(live.pool.vertex.module, matches[1].vertex.module)
})

test('a late pack, a failed fetch and a device change all leave normal compilation available', async t => {
  for (const mode of ['late', 'failed', 'replacement']) {
    await t.test(mode, async t => {
      const wait = Promise.withResolvers()
      const { device, jobs } = page(t, () => wait.promise)
      if (mode === 'failed') wait.reject(Error('interrupted'))
      if (mode === 'replacement') wait.resolve(new Response(bundle.text))
      await nextTurn()
      const target = mode === 'replacement' ? deviceForAudit() : device
      if (mode === 'replacement') target.createRenderPipelineAsync = async spec => {
        jobs.push(spec)
        return target.createRenderPipeline(spec)
      }
      const opening = jobs.length
      const p = await m.pipelinePlan(target, 'bgra8unorm', true, 'Real', true).prepare()
      wait.resolve(new Response(bundle.text))
      await nextTurn()
      assert.equal(jobs.slice(opening).filter(job => job.label === p.pool.label).length, 1)
    })
  }
})

test('a rejected early pipeline retries just that pass from the live descriptor', async t => {
  const { device } = page(t, async () => new Response(bundle.text))
  const create = device.createRenderPipelineAsync.bind(device)
  const fallback = device.createRenderPipeline.bind(device)
  const retried = []
  device.createRenderPipelineAsync = async spec => {
    if (spec.fragment.entryPoint === 'poolFS') throw Error('rejected')
    return create(spec)
  }
  device.createRenderPipeline = spec => {
    if (spec.fragment.entryPoint === 'poolFS') retried.push(spec.label)
    return fallback(spec)
  }
  await nextTurn()
  const live = await m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true).prepare()
  assert.deepEqual(retried, [live.pool.label])
})

test('a release reload uses the same Quick shaders before and after the update marker is cleared', async t => {
  const path = '?lite=quick&cascade-update=0123456789abcdef'
  const { device, jobs } = page(t, async () => new Response(bundle.text), path)
  assert.equal(m.quickOpening(location), true)
  assert.equal(m.quickOpening(new URL('?lite=quick&cascade-update=', location)), true)
  for (const suffix of ['#p=a', '&other=1', '&lite=detail'])
    assert.equal(m.quickOpening(new URL(path + suffix, location)), false, suffix)
  location.searchParams.delete('cascade-update')
  assert.equal(m.quickOpening(location), true)
  await nextTurn()
  assert.equal(jobs.length, 3)
  const live = await m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true).prepare()
  assert.equal(jobs.filter(job => job.label === live.pool.label).length, 1)
})

test('a scene hash skips the early file and terrain bytes have one consumer', async t => {
  const requests = []
  page(t, async url => {
    requests.push(url)
    return new Response(new Uint8Array([4, 2]))
  }, '?lite=quick#p=a')
  await nextTurn()
  assert.deepEqual(requests, [])
  m.startScanDownload('field.bin')
  m.startScanDownload('field.bin')
  const data = await m.takeScanDownload('field.bin')
  assert.deepEqual([...new Uint8Array(data)], [4, 2])
  assert.equal(m.takeScanDownload('field.bin'), undefined)
  assert.deepEqual(requests, ['field.bin'])
})

test('Firefox paces full opening passes without changing their descriptors or the Quick queue', async t => {
  const { device, jobs } = page(t, () => assert.fail('unexpected pack'), '/')
  const prepare = (quick = false) => m.pipelinePlan(device, 'rgba8unorm', true, null, quick).prepare()
  const normal = prepare()
  assert.ok(jobs.length > 1)
  await normal
  const original = jobs.splice(0)
  navigator.userAgent = 'Firefox/162.0'
  const paced = prepare()
  assert.equal(jobs.length, 1)
  await paced
  assert.deepEqual(jobs.splice(0), original)
  const quick = prepare(true)
  assert.ok(jobs.length > 1)
  await quick
})

function hostedPage(t, { path = '/', choice = 'Auto', saved, phone = false } = {}) {
  const requests = [], messages = []
  class Worker {
    postMessage(message, transfer) { messages.push(structuredClone(message, { transfer })) }
  }
  const { jobs } = page(t, async url => {
    requests.push(url)
    return new Response(Uint8Array.of(4, 2))
  }, path, undefined, {
    Worker,
    document: {
      currentScript: { dataset: { quick: bundle.name, field: 'field.bin' } },
      querySelector: () => ({ content: 'worker.js' }),
      addEventListener() {},
    },
    screen: phone ? { width: 390, height: 844 } : { width: 3440, height: 1280 },
    matchMedia: query => ({ matches: phone && query === '(pointer: coarse)' }),
    localStorage: { getItem: key => key === 'cascade.loading.v1' ? choice : null },
    sessionStorage: { getItem: key => key === saved ? '{}' : null },
  })
  return { requests, messages, jobs }
}

test('plain desktop Auto starts the bank and shares scans without a Quick pack', async t => {
  const { requests, messages, jobs } = hostedPage(t)
  assert.deepEqual(messages, [{ beginOpening: true }])
  m.startScanDownload('./field.bin')
  const upload = await m.takeScanDownload('./field.bin')
  assert.deepEqual(new Uint8Array(upload), Uint8Array.of(4, 2))
  assert.equal(messages.length, 2)
  assert.deepEqual(await new Response(messages[1].landscape).arrayBuffer(), upload)
  assert.deepEqual(requests, ['field.bin'])
  assert.equal(m.takeScanDownload('field.bin'), undefined)
  assert.equal(m.openingGraphics(), undefined)
  assert.deepEqual(jobs, [])
})

test('ordinary terrain prediction skips other visits and leaves the editor worker available', async t => {
  for (const options of [
    { path: '#p=a' }, { path: '?lite=detail' }, { path: '?extra=1' }, { phone: true },
    { choice: 'Light' }, { choice: 'Full only' },
    { saved: 'cascade:retry' }, { saved: 'cascade:resume' }, { saved: 'waterfallsim.recovery' },
  ]) {
    await t.test(JSON.stringify(options), async t => {
      const { requests, messages } = hostedPage(t, options)
      await nextTurn()
      assert.deepEqual(requests, [])
      assert.deepEqual(messages, [])
      assert.ok(m.takeTerrainWorker())
    })
  }
})

test('the worker can consume terrain before the app, from one URL and one request', async t => {
  const calls = []
  page(t, async url => {
    calls.push(url)
    return new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(Uint8Array.of(8, 3))
        controller.enqueue(Uint8Array.of(4))
        controller.close()
      },
    }))
  }, '?lite=1#scene')
  let received
  const worker = {
    postMessage(message, transfer) {
      received = new Response(structuredClone(message, { transfer }).landscape).arrayBuffer()
    },
  }
  globalThis.waterfallOpening.terrain = worker
  m.startScanDownload('assets/field.bin', worker)
  m.startScanDownload('./assets/field.bin')
  const upload = await m.takeScanDownload('./assets/field.bin')
  assert.deepEqual(new Uint8Array(upload), Uint8Array.of(8, 3, 4))
  assert.deepEqual(await received, upload)
  assert.deepEqual(calls, ['assets/field.bin'])
})

test('terrain still uploads when the browser cannot transfer streams', async t => {
  page(t, async () => new Response(Uint8Array.of(2, 5)), '?lite=1#scene')
  const worker = { postMessage() { throw new DOMException('Not transferable', 'DataCloneError') } }
  globalThis.waterfallOpening.terrain = worker
  m.startScanDownload('field.bin', worker)
  const upload = await m.takeScanDownload('field.bin')
  assert.deepEqual(new Uint8Array(upload), Uint8Array.of(2, 5))
})

test('a failed early mesh download can be retried', async t => {
  let calls = 0
  page(t, async () => ++calls === 1 ? new Response(null, { status: 503 }) : new Response(Uint8Array.of(6)), '?lite=1#scene')
  m.startScanDownload('field.bin')
  await assert.rejects(m.takeScanDownload('field.bin'), /Unable to load/)
  m.startScanDownload('field.bin')
  assert.deepEqual(new Uint8Array(await m.takeScanDownload('field.bin')), Uint8Array.of(6))
})

test('the opening borrows the editor device and releases both shader queues', async t => {
  const { device, jobs } = page(t, async () => new Response(bundle.text), '?lite=1')
  const borrowed = m.openingGraphics()
  const release = m.prioritizeOpening()
  let started = false
  m.startPipelines(current => {
    assert.equal(current, device)
    started = true
  })
  const graphics = m.takeGraphics()
  assert.equal(graphics, borrowed)
  assert.equal((await graphics).device, device)
  await nextTurn()
  assert.equal(jobs.length, 0)
  assert.equal(started, false)
  release()
  release()
  await nextTurn()
  assert.equal(started, true)
  assert.equal(jobs.length, 3)
})

test('a stalled opening cannot hold editor shaders indefinitely', async t => {
  const { jobs } = page(t, async () => new Response(bundle.text), '?lite=ultra')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  m.prioritizeOpening()
  await nextTurn()
  assert.equal(jobs.length, 0)
  t.mock.timers.tick(800)
  await nextTurn()
  assert.equal(jobs.length, 3)
})

test('a repeated opening shares the device and the early shader work', async t => {
  const { device } = page(t, async () => new Response(bundle.text))
  let starts = 0
  const start = () => ++starts
  m.startPipelines(start)
  m.startOpening()
  m.startPipelines(start)
  assert.equal((await m.takeGraphics()).device, device)
  await m.takePipelines()
  assert.equal(starts, 1)
})

test('a second canvas cannot take pipelines from a retired device', async t => {
  const { device } = page(t, async () => new Response(bundle.text))
  m.startPipelines(first => ({ device: first }))
  assert.equal((await m.takeGraphics()).device, device)
  // The first canvas could not create a context.
  const fresh = deviceForAudit()
  navigator.gpu.requestAdapter = async () => ({
    features: new Set(), limits: { maxTextureDimension2D: 8192 }, requestDevice: async () => fresh,
  })
  assert.equal((await m.takeGraphics()).device, fresh)
  assert.equal(await m.takePipelines(), undefined)
})

test('a graphics failure retires the waiting worker before a retry can claim it', async t => {
  page(t, async () => new Response(bundle.text), '?lite=1#scene', async () => null)
  let stopped = false
  globalThis.waterfallOpening.terrain = { terminate() { stopped = true } }
  await assert.rejects(m.takeGraphics(), { name: 'WebGPUUnavailable' })
  assert.ok(stopped)
  assert.equal(m.takeTerrainWorker(), undefined)
})
