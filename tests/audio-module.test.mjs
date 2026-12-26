import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints: ['src/audio/core/audio-module.ts'], bundle: true, write: false, format: 'esm', platform: 'node' })
const { failedInstalls, audioModule, nextScene, sceneFailure } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('audio modules load through one helper, which alone knows about pages opened as files', async () => {
  const files = (await readdir('src', { recursive: true })).filter(name => name.endsWith('.ts'))
  assert.ok(files.length > 500)
  const loaders = []
  for (const name of files) if ((await readFile(`src/${name}`, 'utf8')).includes('addModule')) loaders.push(name.replaceAll('\\', '/'))
  assert.deepEqual(loaders, ['audio/core/audio-module.ts'], 'Use audioModule() from src/audio/core/audio-module.ts')
})

test('a module is loaded once per context, from a blob online and from its own text in a file', async () => {
  const source = "registerProcessor('é #%', class {})", urls = []
  const context = () => ({ audioWorklet: { async addModule(url) { urls.push(url) } } })
  const before = Object.getOwnPropertyDescriptor(globalThis, 'origin')
  try {
    for (const [origin, scheme] of [['https://thewaterfall.co', 'blob:'], ['null', 'data:']]) {
      Object.defineProperty(globalThis, 'origin', { value: origin, configurable: true })
      urls.length = 0
      let made = 0
      const load = audioModule(() => (made++, source)), first = context()
      await Promise.all([load(first), load(first)])
      await load(context())
      assert.deepEqual([made, urls.length], [2, 2])
      assert.ok(urls.every(url => url.startsWith(scheme)), urls[0])
    }
    assert.equal(await (await fetch(urls[0])).text(), source)
  } finally {
    if (before) Object.defineProperty(globalThis, 'origin', before)
    else delete globalThis.origin
  }
})

test('a refused module is asked for once in each scene, at a new address, until it loads', async () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'origin')
  // A page opened as a file, where the address is the code itself.
  Object.defineProperty(globalThis, 'origin', { value: 'null', configurable: true })
  try {
    let refused = true
    const urls = [], ctx = { audioWorklet: { async addModule(url) { urls.push(url); if (refused) throw Error('No') } } }
    const load = audioModule(() => 'code()'), other = { audioWorklet: { async addModule() {} } }
    for (let scenes = 1; scenes <= 3; scenes++) {
      for (let frame = 0; frame < 50; frame++) await assert.rejects(load(ctx))
      assert.equal(urls.length, scenes)
      assert.equal(failedInstalls(ctx), scenes)
      assert.equal(failedInstalls(other), 0)
      await load(other)
      nextScene(ctx)
    }
    refused = false
    for (let i = 0; i < 3; i++) {
      await load(ctx)
      nextScene(ctx)
    }
    assert.equal(urls.length, 4)
    assert.equal(failedInstalls(ctx), 3)
    assert.equal(new Set(urls).size, 4, 'a browser can call an address that failed loaded')
    for (const url of urls) assert.match(await (await fetch(url)).text(), /^code\(\)/)
    await assert.rejects(load({}), TypeError)
  } finally {
    if (before) Object.defineProperty(globalThis, 'origin', before)
    else delete globalThis.origin
  }
})

test('an effect that failed waits for the next scene', () => {
  const ctx = {}, failure = sceneFailure(ctx)
  assert.equal(failure.lasts, false)
  failure.note()
  assert.equal(failure.lasts, true)
  nextScene({})
  assert.equal(failure.lasts, true)
  nextScene(ctx)
  assert.equal(failure.lasts, false)
})
