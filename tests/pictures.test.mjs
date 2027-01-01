import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { drawingSource, folder, list, readScenes } from '../build/picture-source.mjs'
import { build } from 'esbuild'
import { setImmediate as turn } from 'node:timers/promises'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/ui/scene-pictures'
      export * from './packages/waterfall-core/src/ui/preview-pacer'
      export * from './packages/waterfall-core/src/gpu/scene-stills'
      export { pictureKey, shippedPicture } from './packages/waterfall-core/src/sim/shipped-pictures'
      export { presets } from './packages/waterfall-core/src/sim/settings'
    `,
  },
  loader: { '.bin': 'empty', '.wgsl': 'text' },
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  banner: {
    js: `
    export const tab = { hidden:false, baseURI:'https://cascade.test/player/', protocol:'https:',store:new Map() }
    const document=tab, location=tab, window={setTimeout: (cb) => setTimeout(cb,0)}
    const caches={ open: async()=>({
      match: async key=>tab.store.get(key)?.clone(),
      put: async (key,value)=>tab.store.set(key,value)
    }) }
  `,
  },
})
const { PictureCache, ScenePictures, SceneStills, PreviewPacer, tab, pictureKey, shippedPicture, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const image = new Blob([Uint8Array.of(41, 4, 92)], { type: 'image/webp' })
function request(queue, index, priority = false, memoryOnly = false) {
  const controller = new AbortController()
  const result = { urls: [], stop: () => controller.abort() }
  result.arrival = new Promise((resolve) =>
    queue.request({
      index,
      priority,
      memoryOnly,
      signal: controller.signal,
      display(url) {
        result.urls.push(url)
        resolve(url)
      },
    }),
  )
  return result
}

test('one drawing serves visible duplicates and a later visit, even if one subscriber goes away', async () => {
  let draws = 0
  const queue = new ScenePictures(new PictureCache('g1'))
  const first = request(queue, 8)
  const second = request(queue, 8)
  const third = request(queue, 8)
  first.stop()
  queue.start(
    async () => {
      draws++
      return image
    },
    () => true,
  )
  try {
    const url = await second.arrival
    assert.deepEqual(first.urls, [])
    assert.deepEqual(third.urls, [url])
    assert.deepEqual(request(queue, 8).urls, [url])
    assert.equal(draws, 1)
    assert.equal((await fetch(url)).headers.get('Content-Type'), 'image/webp')
  } finally {
    queue.dispose()
  }
  await assert.rejects(fetch(second.urls[0]))
  await turn()
  assert.equal((await new PictureCache('g1').load(8)).size, 3)
  assert.equal(await new PictureCache('g2').load(8), undefined)
})

test('an obsolete GPU frame never overwrites a recycled tile or a later request', async () => {
  let resume, begin
  const started = new Promise((resolve) => {
    begin = resolve
  })
  const draws = []
  const saved = []
  const queue = new ScenePictures({ load: async () => undefined, save: async (index) => saved.push(index) })
  queue.start(
    async (index, signal) => {
      draws.push(index)
      if (draws.length === 1) {
        begin()
        await new Promise((resolve) => {
          resume = resolve
        })
        assert.ok(signal.aborted)
      }
      return image
    },
    () => true,
  )
  try {
    const old = request(queue, 0)
    await started
    old.stop()
    const again = request(queue, 0)
    const different = request(queue, 6)
    await turn()
    assert.equal(draws.length, 1)
    resume()
    await Promise.all([again.arrival, different.arrival])
    assert.deepEqual(old.urls, [])
    assert.deepEqual(saved, [0, 6])
    assert.deepEqual(draws, [0, 0, 6])
    assert.notEqual(again.urls[0], different.urls[0])
  } finally {
    queue.dispose()
  }
})

test('offline mode avoids persistent storage and cache failures cannot block a preview', async () => {
  tab.protocol = 'file:'
  try {
    const store = new PictureCache('g1')
    assert.equal(await store.load(8), undefined)
    await store.save(42, image)
  } finally {
    tab.protocol = 'https:'
  }
  assert.equal(await new PictureCache('g1').load(42), undefined)
  const unavailable = async () => {
    throw new Error('blocked storage')
  }
  const q = new ScenePictures({ load: unavailable, save: unavailable })
  q.start(
    async () => image,
    () => true,
  )
  try {
    assert.match(await request(q, 42).arrival, /^blob:/)
  } finally {
    q.dispose()
  }
})

test('a picture that came with the app needs no drawing, and a missing one does', async (t) => {
  const { fetch } = globalThis
  t.after(() => {
    globalThis.fetch = fetch
    tab.protocol = 'https:'
  })
  const asked = []
  globalThis.fetch = async (url) => {
    asked.push(String(url))
    if (String(url).endsWith('gone.webp')) return new Response('', { status: 404 })
    // Some hosts answer a missing file with their front page.
    if (String(url).endsWith('page.webp')) return new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } })
    if (String(url).endsWith('offline.webp')) throw new TypeError('Failed to fetch')
    return new Response(Uint8Array.of(1, 2), { headers: { 'Content-Type': 'image/webp' } })
  }
  const names = ['', 'here', 'gone', 'page', 'offline']
  const cache = new PictureCache('shipped', async (index) => names[index] ? `gallery/${names[index]}.webp` : undefined)
  assert.equal((await cache.load(1)).size, 2)
  assert.deepEqual(asked, ['https://cascade.test/player/gallery/here.webp'])
  for (const index of [0, 2, 3, 4]) assert.equal(await cache.load(index), undefined, names[index])
  await cache.save(4, image)
  assert.equal((await cache.load(4)).size, 3, 'one drawn earlier serves without a connection')
  asked.length = 0
  tab.protocol = 'file:'
  assert.equal(await cache.load(1), undefined)
  assert.deepEqual(asked, [])
})

test('a card that scrolls out of view stops its download', async (t) => {
  const { fetch } = globalThis
  t.after(() => { globalThis.fetch = fetch })
  const open = []
  globalThis.fetch = (url, { signal } = {}) => new Promise((resolve, reject) => {
    open.push(String(url))
    signal.addEventListener('abort', () => {
      open.splice(open.indexOf(String(url)), 1)
      reject(signal.reason)
    })
  })
  const queue = new ScenePictures(new PictureCache('scroll', async (index) => `gallery/${index}.webp`))
  let draws = 0
  queue.start(async () => { draws++; return image }, () => true)
  try {
    const passed = Array.from({ length: 40 }, (_, index) => request(queue, index))
    await turn()
    assert.equal(open.length, 40)
    for (const { stop } of passed) stop()
    const seen = request(queue, 50)
    await turn()
    await turn()
    assert.deepEqual(open, ['https://cascade.test/player/gallery/50.webp'])
    assert.equal(draws, 0, 'and nothing is drawn for them')
    seen.stop()
  } finally {
    queue.dispose()
  }
})

test('a stalled download gives way to a drawing', async (t) => {
  const { fetch } = globalThis
  t.after(() => { globalThis.fetch = fetch })
  globalThis.fetch = () => new Promise(() => {})
  for (const [name, shipped] of [['stalled picture', async () => 'gallery/a.webp'], ['stalled list', () => new Promise(() => {})]]) {
    const queue = new ScenePictures(new PictureCache(name, shipped, 30))
    let draws = 0
    queue.start(async () => { draws++; return image }, () => true)
    const { arrival, stop } = request(queue, 1)
    try {
      await arrival
      assert.equal(draws, 1, name)
    } finally {
      stop()
      queue.dispose()
    }
  }
})

test('gallery signatures follow the resolved renderer and retain changes to calls and targets', () => {
  const file = 'packages/waterfall-core/src/gpu/scene.ts'
  const original = '@waterfallsim/studio/graphics/light'
  const source = "import { draw } from '" + original + "'\ndraw(1)"
  const canonical = (text, path) => drawingSource(file, text, [{ original, path }])
  const same = "import { draw } from './light'\ndraw(1)"
  assert.equal(canonical(source, 'packages/waterfall-core/src/gpu/light.ts'), same)
  assert.notEqual(canonical(source, 'packages/waterfall-core/src/gpu/other.ts'), same)
  assert.notEqual(canonical(source.replace('draw(1)', 'draw(2)'), 'packages/waterfall-core/src/gpu/light.ts'), same)
})

test('every scene and tour has a picture that shows it as it is now', async () => {
  const pictures = JSON.parse(await readFile(list, 'utf8'))
  const { scenes, tours } = await readScenes()
  const redo = 'Run `npm run pictures` and commit what it changes.'
  assert.deepEqual(scenes.filter(({ key }) => !pictures[key]).map(({ name }) => name), [], `New or edited scenes have no picture. ${redo}`)
  const names = new Set(scenes.map(({ name }) => name))
  assert.deepEqual(tours.filter(({ cues }) => !names.has(cues[0]?.scene)).map(({ name }) => name), [], 'These tours start with a scene that does not exist')
  assert.deepEqual(scenes.filter(({ key, look }) => pictures[key].split(' ')[1] !== look).map(({ name }) => name), [], `These scenes look different since their pictures were made. ${redo}`)
  assert.equal(Object.keys(pictures).length, scenes.length, `The list names scenes that are gone. ${redo}`)
  const files = (await readdir(folder)).filter(name => name !== 'README.md')
  assert.deepEqual(files.sort(), [...new Set(Object.values(pictures))].map((entry) => entry.split(' ')[0] + '.webp').sort(), redo)
  let size = 0
  for (const file of files) {
    const image = await readFile(`${folder}/${file}`)
    assert.equal(createHash('sha256').update(image).digest('hex').slice(0, 12) + '.webp', file, 'This picture is damaged. Delete it and run `npm run pictures`.')
    size += image.length
  }
  assert.ok(size < 8e6, `The pictures take ${(size / 1e6).toFixed(1)} MB`)
})

test('an edited scene gets a new name, so its old picture never shows', async () => {
  assert.equal(new Set(presets.map((_, index) => pictureKey(index))).size, presets.length)
  assert.match(await shippedPicture(3), /^gallery\/\w{12}\.webp$/)
  assert.equal(await shippedPicture(presets.length), undefined)
  const { options } = presets[3]
  const before = pictureKey(3)
  const { flow } = options
  options.flow = 12.75
  try {
    assert.notEqual(pictureKey(3), before)
    assert.equal(await shippedPicture(3), undefined)
    // Chrome and Node differ in the last digit of some colours.
    const edited = pictureKey(3)
    options.flow = 12.750000000000002
    assert.equal(pictureKey(3), edited)
  } finally {
    if (flow === undefined) delete options.flow
    else options.flow = flow
  }
  assert.equal(pictureKey(3), before)
  // The words of the spoken readings are sound too.
  try {
    options.scriptureWords = 'AAB'
    assert.equal(pictureKey(3), before)
  } finally {
    delete options.scriptureWords
  }
  // chainLinks counts arcs of lightning, unlike the sound settings that begin with chain.
  const { chainLinks } = options
  try {
    options.chainLinks = 6
    const six = pictureKey(3)
    options.chainLinks = 5
    assert.notEqual(pictureKey(3), six)
  } finally {
    if (chainLinks === undefined) delete options.chainLinks
    else options.chainLinks = chainLinks
  }
  assert.equal(pictureKey(3), before)
})

test('cached stills can display before first frame and uncached invisible cards do no work', async () => {
  const reads = []
  const queue = new ScenePictures({
    load: async (i) => {
      reads.push(i)
      return i === 38 ? image : undefined
    },
    save: async () => {},
  })
  const waiting = request(queue, 3)
  const ready = request(queue, 38)
  await ready.arrival
  assert.deepEqual(request(queue, 38, true, true).urls, ready.urls)
  assert.deepEqual(request(queue, 4, true, true).urls, [])
  assert.deepEqual(reads, [3, 38])
  waiting.stop()
  let count = 0
  queue.start(
    async () => {
      count++
      return image
    },
    () => true,
  )
  queue.dispose()
  await turn()
  assert.equal(count, 0)
})

test('the current detail and tour outrank earlier list requests until the detail changes', async () => {
  const draws = []
  const queue = new ScenePictures({ load: async () => undefined, save: async () => {} })
  const cards = [1, 2, 3, 4].map((index) => request(queue, index))
  const oldDetail = request(queue, 2, true)
  const detail = request(queue, 3, true)
  const bookend = request(queue, 4, true)
  oldDetail.stop()
  queue.start(
    async (index) => {
      draws.push(index)
      return image
    },
    () => true,
  )
  try {
    await Promise.all(cards.map((card) => card.arrival))
    assert.deepEqual(draws, [3, 4, 1, 2])
    assert.deepEqual(oldDetail.urls, [])
    assert.deepEqual(detail.urls, cards[2].urls)
    assert.deepEqual(bookend.urls, cards[3].urls)
  } finally {
    queue.dispose()
  }
})

test('a matching live opening supplies one copy before presentation and a cache hit needs none', async () => {
  const stills = new SceneStills()
  const copies = []
  const texture = { width: 384, height: 216 }
  stills.read = async (source) => {
    copies.push(source)
    return image
  }
  try {
    const signal = new AbortController().signal
    const unused = stills.watch(0)
    unused(texture)
    assert.deepEqual(copies, [])
    const submit = stills.watch(1)
    const result = stills.draw(1, signal)
    unused(texture)
    assert.deepEqual(copies, [])
    submit(texture)
    submit(texture)
    assert.deepEqual(copies, [texture])
    assert.equal(await result, image)
  } finally {
    stills.dispose()
  }
})

test('scrolling past a cold deer card releases the gallery before the mesh arrives', async () => {
  const controller = new AbortController()
  const stills = new SceneStills(null, 'rgba8unorm', { build() {} })
  let finish
  const pending = new Promise(resolve => { finish = resolve })
  const wait = () => {
    queueMicrotask(() => controller.abort())
    return pending
  }
  const renderer = {
    prefetch() {}, syncTerrain() {}, destroy() {}, render() {},
    deer: {
      arriving: true,
      get building() { return assert.fail('Waited for unrelated meshes') },
      get arrival() { return wait() },
    },
  }
  stills.output = { destroy() {} }
  stills.read = () => assert.fail('Cancelled card read pixels')
  try {
    const index = presets.findIndex(p => p.name === 'First Down to the Water')
    const draw = stills.draw(index, controller.signal, { prefetch() {}, preview: () => renderer })
    assert.equal(await Promise.race([draw, turn('blocked')]), undefined)
  } finally {
    finish()
    stills.dispose()
  }
})

test('a cold deer card waits for the herd without advancing the scene or caching a cancelled draw', async () => {
  for (const abort of [false, true]) {
    const controller = new AbortController()
    const frames = []
    const stills = new SceneStills(null, 'rgba8unorm', { build() {} })
    const renderer = {
      prefetch() {}, syncTerrain() {}, destroy() {},
      deer: {
        arriving: true,
        get arrival() {
          return Promise.resolve().then(() => {
            if (abort) controller.abort()
            this.arriving = false
          })
        },
      },
      render(output, camera, sim, settings, steps) {
        frames.push({ time: sim.time, steps, waiting: this.deer.arriving })
      },
    }
    stills.output = { destroy() {} }
    stills.read = async () => {
      assert.equal(frames.length, 2)
      return image
    }
    try {
      const index = presets.findIndex(p => p.name === 'First Down to the Water')
      const result = await stills.draw(index, controller.signal, { prefetch() {}, preview: () => renderer })
      assert.equal(result, abort ? undefined : image)
      assert.equal(frames.length, abort ? 1 : 2)
      assert.equal(frames[0].waiting, true)
      if (!abort) assert.deepEqual(frames[1], { time: frames[0].time, steps: 0, waiting: false })
    } finally {
      stills.dispose()
    }
  }
})

test('leaving a hover falls back for a visible card and closing the browser cancels the copy', async () => {
  const controller = new AbortController()
  let builds = 0
  const stills = new SceneStills(null, 'rgba8unorm', {
    async build() {
      builds++
      controller.abort()
    },
  })
  let copies = 0
  stills.read = async () => {
    copies++
    return image
  }
  try {
    const release = stills.watch(0)
    const visible = stills.draw(0, controller.signal, { prefetch() {} })
    assert.equal(builds, 0)
    release()
    await visible
    assert.equal(builds, 1)
    const submit = stills.watch(1)
    const card = new AbortController()
    const cancelled = stills.draw(1, card.signal)
    card.abort()
    submit({})
    assert.equal(await cancelled, undefined)
    assert.equal(builds, 1)
    assert.equal(copies, 0)
  } finally {
    stills.dispose()
  }
})

test('a different card cannot start building ahead of a live opening or receive its pixels', async () => {
  const controller = new AbortController()
  const events = []
  const stills = new SceneStills(null, 'rgba8unorm', {
    async build() {
      events.push('build')
      controller.abort()
    },
  })
  stills.read = async () => {
    events.push('copy')
    return image
  }
  try {
    const submit = stills.watch(0)
    const neighbor = stills.draw(1, controller.signal, { prefetch() {} })
    await turn()
    events.push('preview')
    submit({})
    assert.equal(await neighbor, undefined)
    assert.deepEqual(events, ['preview', 'build'])
  } finally {
    stills.dispose()
  }
})

test('software reopens on completion, drops superseded selections and stops on close', () => {
  const pace = new PreviewPacer()
  pace.software = true
  const frames = []
  function select(index) {
    const choice = new AbortController()
    pace.open(choice.signal, () => {
      assert.equal(pace.pending, 0)
      assert.ok(pace.allow(index * 20))
      frames.push([index, pace.submit(index * 20)])
    })
    return choice
  }
  const first = select(1)
  first.abort()
  assert.equal(pace.pending, 1)
  assert.equal(pace.allow(1000), false)
  const stale = select(2)
  for (let i = 3; i <= 100; i++) select(i)
  stale.abort()
  assert.deepEqual(frames, [[1, 1]])
  pace.complete(1, 2000)
  assert.deepEqual(frames, [[1, 1], [100, 2]])
  const closed = select(101)
  closed.abort()
  pace.complete(2, 2200)
  assert.equal(frames.length, 2)
  assert.equal(pace.pending, 0)
})

test('hardware keeps submitting between delayed completion batches', () => {
  const pace = new PreviewPacer()
  const signal = new AbortController().signal
  for (let i = 1; i <= 5; i++) {
    pace.open(signal, () => {
      assert.ok(pace.allow(i * 17))
      pace.submit(i * 17)
    })
    assert.equal(pace.pending, i)
  }
  pace.complete(5, 110)
  assert.equal(pace.pending, 0)
})
