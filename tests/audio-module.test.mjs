import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints: ['src/sim/audio-module.ts'], bundle: true, write: false, format: 'esm', platform: 'node' })
const { audioModule } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('audio modules load through one helper, which alone knows about pages opened as files', async () => {
  const files = (await readdir('src', { recursive: true })).filter(name => name.endsWith('.ts'))
  assert.ok(files.length > 500)
  const loaders = []
  for (const name of files) if ((await readFile(`src/${name}`, 'utf8')).includes('addModule')) loaders.push(name.replaceAll('\\', '/'))
  assert.deepEqual(loaders, ['sim/audio-module.ts'], 'Use audioModule() from src/sim/audio-module.ts')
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

test('a refused module stays refused and does not ask again', async () => {
  let attempts = 0
  const load = audioModule(() => ''), ctx = { audioWorklet: { async addModule() { attempts++; throw Error('No') } } }
  await assert.rejects(load(ctx))
  await assert.rejects(load(ctx))
  assert.equal(attempts, 1)
  await assert.rejects(load({}), TypeError)
})
