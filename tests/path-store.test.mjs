import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/path-store.ts'], bundle: true, platform: 'node', format: 'esm', write: false,
})
const paths = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const eye = { t: 0, x: 0, y: 6, z: 10, yaw: 0, pitch: 0, roll: 0, fov: 55 }
const track = x => [eye, { ...eye, x, t: 2 }]

function storage(t, name) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  t.after(() => {
    paths.keepPaths()
    if (original) Object.defineProperty(globalThis, 'indexedDB', original)
    else delete globalThis.indexedDB
  })
  const state = { reads: 0, fail: false, disk: track(1), writes: [] }
  const db = {
    close() {},
    transaction(_store, mode) {
      const tx = { objectStore: () => ({
        getAllKeys: () => ({ result: [name] }),
        get() {
          state.reads++
          if (state.fail) throw Error('Read failed')
          return { result: state.disk }
        },
        put(value) {
          state.writes.push(success => {
            if (success) {
              state.disk = value
              tx.oncomplete()
            } else {
              tx.error = Error('Quota exceeded')
              tx.onabort()
            }
          })
          return { result: name }
        },
      }) }
      if (mode === 'readonly') queueMicrotask(() => tx.oncomplete?.())
      return tx
    },
  }
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open() {
    const request = { result: db }
    queueMicrotask(() => request.onsuccess())
    return request
  } } })
  return state
}

test('a read failure is stable for one visit and retried when the camera comes back', async t => {
  const name = 'A'
  const state = storage(t, name)
  paths.keepPaths('B', name)
  state.fail = true
  await assert.rejects(paths.scenePath(name), /Read failed/)
  state.fail = false
  paths.keepPaths(name)
  for (let i = 0; i < 10; i++) {
    paths.keepPaths(name)
    assert.equal(paths.pathPending(name), false)
    assert.equal(paths.savedPath(name), undefined)
  }
  assert.equal(state.reads, 1)
  paths.keepPaths('C')
  paths.keepPaths('C', name)
  assert.equal(paths.pathPending(name), true)
  assert.deepEqual(await paths.scenePath(name), state.disk)
  assert.equal(state.reads, 2)
  assert.ok((await paths.recordedScenes()).has(name))
})

for (const committed of [false, true]) {
  test(`overlapping recordings roll back to the last commit when the first write ${committed ? 'succeeds' : 'fails'}`, async t => {
    const name = `replacement-${committed}`
    const state = storage(t, name)
    await paths.scenePath(name)
    const first = paths.scenePath(name, track(2))
    const last = paths.scenePath(name, track(3))
    assert.deepEqual(paths.savedPath(name), track(3))
    await new Promise(resolve => setImmediate(resolve))
    state.writes[0](committed)
    if (committed) await first
    else await assert.rejects(first, /Quota/)
    assert.deepEqual(paths.savedPath(name), track(3))
    state.writes[1](false)
    await assert.rejects(last, /Quota/)
    assert.deepEqual(await paths.scenePath(name), state.disk)
    assert.deepEqual(paths.savedPath(name), track(committed ? 2 : 1))
  })
}

test('reopening the editor retries a failed read without a page reload', async t => {
  const name = 'editor'
  const state = storage(t, name)
  state.fail = true
  await assert.rejects(paths.openScenePath(name), /Read failed/)
  state.fail = false
  assert.deepEqual(await paths.openScenePath(name), state.disk)
  assert.deepEqual(paths.savedPath(name), state.disk)
  assert.equal(state.reads, 2)
})

test('a new visit sees another tab’s recording without switching cameras during a join', async t => {
  const name = 'shared'
  const state = storage(t, name)
  const other = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}#other`)
  state.disk = undefined
  assert.equal(await paths.openScenePath(name), undefined)
  const record = async x => {
    const saved = other.scenePath(name, track(x))
    await new Promise(resolve => setImmediate(resolve))
    state.writes.shift()(true)
    await saved
  }
  await record(2)
  assert.deepEqual(await paths.openScenePath(name), track(2))
  paths.keepPaths('away', name)
  await paths.scenePath(name)
  await record(3)
  paths.keepPaths(name)
  assert.deepEqual(paths.savedPath(name), track(2))
  paths.keepPaths('away')
  paths.keepPaths(name)
  assert.deepEqual(await paths.scenePath(name), track(3))
  const pending = paths.scenePath(name, track(4))
  assert.equal(paths.openScenePath(name), pending)
  await new Promise(resolve => setImmediate(resolve))
  state.writes.shift()(true)
  await pending
})

test('a failed blocked open cannot write after the recording was rejected', async t => {
  const name = 'blocked'
  const state = storage(t, name)
  const open = indexedDB.open
  let request
  indexedDB.open = () => (request = open())
  // The normal success callback is already queued. Report the blockage first.
  const write = paths.scenePath(name, track(2))
  request.onblocked()
  await assert.rejects(write, /busy/)
  assert.equal(state.writes.length, 0)
})
