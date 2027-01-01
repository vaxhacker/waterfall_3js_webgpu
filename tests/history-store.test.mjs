import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Disk } from './browser-storage.mjs'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/ui/history-store.ts'], bundle: true, format: 'iife', globalName: 'store', write: false, target: 'es2022',
})
// Every tab runs the module with a browser of its own around it.
const load = new Function('navigator', 'sessionStorage', 'indexedDB', 'IDBKeyRange', outputFiles[0].text + '; return store.HistoryStore')
const start = async (disk, memory) => {
  const tab = disk.tab(memory)
  const opened = await load(tab.navigator, tab.sessionStorage, tab.indexedDB, tab.IDBKeyRange).open()
  // Opening a tab starts cleanup in the background. Each completed
  // transaction can queue the next deletion before the next event loop turn.
  let pending
  do {
    pending = disk.turn
    await pending
    await new Promise((resolve) => setImmediate(resolve))
  } while (disk.turn !== pending)
  return { ...tab, ...opened, id: opened.store.id }
}
const reload = (disk, tab) => { tab.close(); return start(disk, tab.memory) }

const hour = 3_600_000, day = 24 * hour, noon = Date.now() - 2 * hour
const visit = (scene) => ({ scene, loaded: { flow: 4 }, whole: true })
const open = (id, scene, at = noon + id) => ({ id, parent: id - 1, at, kind: 'open', visit: visit(scene), before: {}, after: {}, origin: {} })
const edit = (id, at = noon + id) => ({ id, parent: id - 1, at, kind: 'edit', before: { flow: 4 }, after: { flow: id }, origin: {} })
const about = (count, more) => ({ root: visit('First'), began: noon, count, at: count, tip: count, link: '', ceiling: undefined, ...more })
/** A closed session, as it lies on the disk. */
const closed = (disk, id, used, more) => disk.put('sessions', { ...about(1), id, used, summary: { steps: 1, scenes: ['First'], last: used, bytes: 1000 }, ...more })
const names = (disk) => disk.rows('sessions').map(({ id }) => id).sort()
const stepsOf = (disk, session) => disk.rows('steps').filter((row) => row.session === session).map(({ id }) => id)

test('a closed session is listed with its scenes and steps, and opens whole', async () => {
  const disk = new Disk(), a = await start(disk)
  assert.deepEqual(await a.store.list(), [])
  await a.store.save(about(3), [open(1, 'Second'), edit(2), open(3, 'Third')], [])
  await a.store.save(about(5), [open(4, 'Second'), edit(5, noon + 60_000)], [])
  // A step that is stored again counts once, and one that is gone not at all.
  await a.store.save(about(4), [edit(4, noon + 70_000)], [5])
  assert.deepEqual(await a.store.list(), [], 'its own session is not an earlier one')
  a.close()
  const b = await start(disk), [found, ...rest] = await b.store.list()
  assert.equal(rest.length, 0)
  assert.deepEqual({ ...found, bytes: 0 }, { id: a.id, open: false, steps: 4, scenes: ['Third', 'Second', 'First'], last: noon + 70_000, bytes: 0 })
  assert.equal(found.bytes, [open(1, 'Second'), edit(2), open(3, 'Third'), edit(4, noon + 70_000), visit('First')].reduce((n, x) => n + JSON.stringify(x).length, 0))
  const kept = await b.store.read(a.id)
  assert.deepEqual([kept.session.at, kept.steps.map(({ id }) => id)], [4, [1, 2, 3, 4]])
  assert.equal(await b.store.read('nobody'), undefined)
})

test('a session goes on after a reload, and is counted on from there', async () => {
  const disk = new Disk(), a = await start(disk)
  await a.store.save(about(2), [open(1, 'Second'), edit(2)], [])
  const again = await reload(disk, a)
  assert.deepEqual([again.id, again.memory.get('waterfall:history'), stepsOf(disk, a.id)], [a.id, a.id, [1, 2]])
  await again.store.save(about(3), [edit(3)], [1])
  again.close()
  const [found] = await (await start(disk)).store.list()
  assert.deepEqual([found.steps, found.scenes], [2, ['First']])
})

test('a session that is left behind is an earlier one at once', async () => {
  const disk = new Disk(), a = await start(disk)
  await a.store.save(about(1), [edit(1)], [])
  const next = await a.store.renew()
  assert.notEqual(next.id, a.id)
  assert.equal(a.memory.get('waterfall:history'), next.id)
  await next.save(about(1), [open(1, 'Third')], [], true)
  assert.deepEqual((await next.list()).map(({ id, open, steps }) => [id, open, steps]), [[a.id, false, 1]])
  assert.deepEqual((await (await start(disk)).store.list()).map(({ id, open }) => [id, open]).sort(), [[a.id, false], [next.id, true]].sort())
})

test('far more than five sessions stay, for as long as there is room', async () => {
  const disk = new Disk()
  await start(disk)
  for (let i = 0; i < 150; i++) closed(disk, `old-${i}`, Date.now() - i * 3 * day)
  const { store } = await start(disk)
  const list = await store.list()
  assert.equal(list.length, 150, 'also those of last year')
  assert.deepEqual(list.map(({ id }) => id), Array.from({ length: 150 }, (_, i) => `old-${i}`), 'the newest first')
})

test('the oldest go once all of them take too much room', async () => {
  const disk = new Disk()
  await start(disk)
  const big = (id, age, bytes) => closed(disk, id, Date.now() - age * day, { summary: { steps: 9, scenes: ['First'], last: 1, bytes } })
  for (let i = 1; i <= 6; i++) big(`old-${i}`, i, 12_000_000)
  await start(disk)
  assert.deepEqual(names(disk), ['old-1', 'old-2', 'old-3', 'old-4'], 'no more than has to')
  big('huge', 0.5, 90_000_000)
  await start(disk)
  assert.deepEqual(names(disk), ['huge'], 'the last one can be opened again, however large')
})

test('a session that is open in a tab is never removed', async () => {
  const disk = new Disk(), a = await start(disk), b = await start(disk)
  await a.store.save(about(1), [edit(1)], [])
  const row = disk.rows('sessions').find(({ id }) => id === a.id)
  disk.put('sessions', { ...row, used: 1, summary: { ...row.summary, bytes: 90_000_000 } })
  for (const id of ['x', 'y']) closed(disk, id, Date.now() - day)
  await start(disk)
  assert.ok(names(disk).includes(a.id))
  assert.equal((await b.store.list()).find(({ id }) => id === a.id).open, true)
  assert.equal(await b.store.remove(a.id), false)
  assert.deepEqual(stepsOf(disk, a.id), [1])
  a.close()
  assert.equal(await b.store.remove(a.id), true)
  assert.deepEqual([names(disk).includes(a.id), stepsOf(disk, a.id)], [false, []])
})

test('a slow browser still protects a new session and its replacement from Clear in another tab', async () => {
  const disk = new Disk(), other = await start(disk), tab = disk.tab()
  const { locks } = tab.navigator, request = locks.request.bind(locks)
  locks.request = async (name, options, work) => {
    if (!options.ifAvailable) {
      // Deliver the grant after the grace period for a previous page to let go.
      await new Promise((resolve) => setTimeout(resolve, 600))
      options.signal?.throwIfAborted()
    }
    return request(name, options, work)
  }
  const { store } = await load(tab.navigator, tab.sessionStorage, tab.indexedDB, tab.IDBKeyRange).open()
  const protectedWhileOpen = async (session) => {
    await session.save(about(1), [edit(1)], [])
    assert.equal((await other.store.list()).find(({ id }) => id === session.id).open, true)
    assert.equal(await other.store.remove(session.id), false)
    assert.deepEqual(stepsOf(disk, session.id), [1])
  }
  await protectedWhileOpen(store)
  const next = await store.renew()
  await protectedWhileOpen(next)
  assert.equal(await other.store.remove(store.id), true)
  tab.close()
  assert.equal(await other.store.remove(next.id), true)
})

test('a failed lock request never leaves a new session open without a lock', async () => {
  const disk = new Disk(), tab = disk.tab()
  const fail = async () => { throw Error('Lock service unavailable') }
  tab.navigator.locks.request = fail
  const model = load(tab.navigator, tab.sessionStorage, tab.indexedDB, tab.IDBKeyRange)
  await assert.rejects(model.open(), /Lock service unavailable/)
  assert.equal(tab.memory.size, 0)
  const other = await start(disk)
  other.navigator.locks.request = fail
  await assert.rejects(other.store.renew(), /Lock service unavailable/)
  assert.equal(other.sessionStorage.getItem('waterfall:history'), other.id)
  assert.equal(disk.locks.size, 1)
  other.close()
})

test('a list learns when another tab closes', async () => {
  const disk = new Disk(), a = await start(disk), b = await start(disk), c = await start(disk)
  await a.store.save(about(1), [edit(1)], [])
  await c.store.save(about(1), [edit(1)], [])
  const stop = new AbortController()
  let told = false
  const wait = b.store.closed([a.id, c.id], stop.signal).then(() => { told = true })
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(told, false)
  a.close()
  await wait
  assert.deepEqual((await b.store.list()).map(({ id, open }) => [id, open]).sort(), [[a.id, false], [c.id, true]].sort())
  const other = b.store.closed([c.id], stop.signal)
  stop.abort()
  await assert.rejects(other, { name: 'AbortError' })
})

test('tabs that work at the same time leave each other alone', async () => {
  const disk = new Disk(), a = await start(disk)
  await a.store.save(about(2), [open(1, 'Second'), edit(2)], [])
  // A duplicated tab starts with a copy of the session storage.
  const b = await start(disk, new Map(a.memory))
  assert.notEqual(b.id, a.id)
  await Promise.all([a.store.save(about(3), [edit(3)], []), b.store.save(about(1), [open(1, 'Third')], [], true), a.store.save(about(4), [edit(4)], [2])])
  assert.deepEqual([stepsOf(disk, a.id).sort(), stepsOf(disk, b.id)], [[1, 3, 4], [1]])
  assert.deepEqual((await b.store.list()).map(({ id, open, steps }) => [id, open, steps]), [[a.id, true, 3]])
  await b.store.save(about(0), [], [], true)
  assert.deepEqual(stepsOf(disk, a.id).sort(), [1, 3, 4], 'clearing one is not clearing the other')
})

test('sessions of an earlier version are listed too, and damaged ones are skipped', async () => {
  const disk = new Disk()
  await start(disk)
  disk.put('sessions', { ...about(2), id: 'before', used: noon })
  for (const step of [open(1, 'Second'), edit(2)]) disk.put('steps', { ...step, session: 'before' })
  disk.put('sessions', { id: 'rootless', used: noon, began: noon })
  disk.put('sessions', { id: 'nothing' })
  closed(disk, 'odd', noon, { summary: { steps: 'many', scenes: 4 } })
  closed(disk, 'nameless', noon, { summary: { steps: 1, scenes: [undefined], last: noon, bytes: 1 } })
  const { store } = await start(disk)
  assert.deepEqual((await store.list()).map(({ id, steps, scenes }) => [id, steps, scenes]), [['before', 2, ['Second', 'First']]])
  // It is counted once, and its steps are not read again for that.
  const { summary } = disk.rows('sessions').find(({ id }) => id === 'before')
  assert.deepEqual([summary.steps, summary.last], [2, noon + 2])
})

test('a visit without a step is not listed, and leaves after a day', async () => {
  const disk = new Disk()
  await start(disk)
  const none = { summary: { steps: 0, scenes: ['First'], last: noon, bytes: 300 } }
  closed(disk, 'just now', noon, none)
  closed(disk, 'last week', noon - 7 * day, none)
  const { store } = await start(disk)
  assert.deepEqual([await store.list(), names(disk)], [[], ['just now']])
})

test('on a full disk the oldest session makes room for the one at work', async () => {
  const disk = new Disk(), a = await start(disk)
  for (const [id, age] of [['older', 5], ['old', 4]]) {
    closed(disk, id, noon - age * day)
    disk.put('steps', { ...edit(1), macro: 'x'.repeat(20_000), session: id })
  }
  disk.size = disk.used + 1000
  const work = () => a.store.save(about(1), [{ ...edit(1), macro: 'x'.repeat(15_000) }], [], true)
  const error = await work().catch((e) => e)
  assert.equal(error.name, 'QuotaExceededError')
  assert.equal(await a.store.makeRoom(error), true)
  assert.deepEqual(names(disk), ['old', 'older'], 'the replacement has not been saved yet')
  await work()
  assert.deepEqual(names(disk), [a.id, 'old'].sort())
  assert.equal(await a.store.makeRoom(Error('Something else')), false)
  assert.equal(await a.store.makeRoom(null), false)
  a.close()
  // With nothing left to give up, it says so.
  const b = await start(disk)
  await b.store.remove(a.id)
  await b.store.remove('old')
  assert.equal(await b.store.makeRoom(error), false)
})

test('a disk that something else fills does not cost every earlier session', async () => {
  const disk = new Disk(), a = await start(disk)
  for (let i = 1; i < 10; i++) {
    closed(disk, `day ${i}`, noon - i * day, { summary: { steps: 1, scenes: ['First'], last: noon - i * day, bytes: 20_000 } })
    disk.put('steps', { ...edit(1), macro: 'x'.repeat(20_000), session: `day ${i}` })
  }
  const work = () => a.store.save(about(1), [{ ...edit(1), macro: 'x'.repeat(35_000) }], [], true)
  // Even one of the earlier sessions cannot make enough room.
  let error
  for (let i = 0; i < 20; i++) {
    disk.size = disk.used
    error = await work().catch((e) => e)
    if (!await a.store.makeRoom(error)) break
  }
  assert.equal(error.name, 'QuotaExceededError')
  assert.equal(names(disk).length, 9)
  a.close()
})

test('a browser that keeps nothing says so at once', async () => {
  const tab = new Disk().tab()
  const refuse = () => { throw Object.assign(Error('denied'), { name: 'SecurityError' }) }
  for (const [storage, database] of [[tab.sessionStorage, { open: refuse }], [{ getItem: refuse, setItem: refuse }, tab.indexedDB], [tab.sessionStorage, undefined]])
    await assert.rejects(load(tab.navigator, storage, database, tab.IDBKeyRange).open())
})

test('opening an untouched tab at quota keeps all closed legacy sessions and their steps', async () => {
  const disk = new Disk()
  await start(disk)
  for (let i = 1; i <= 5; i++) {
    closed(disk, 'legacy-' + i, noon - i * day, { summary: undefined })
    disk.put('steps', { ...edit(1), session: 'legacy-' + i })
  }
  disk.size = disk.used
  const before = structuredClone(disk.stores)
  const a = await start(disk)
  let retries = 0
  for (; retries <= 5; retries++) {
    const err = await a.store.save(about(0, { link: 'x'.repeat(3000) }), [], [], retries > 0).catch(e => e)
    if (!await a.store.makeRoom(err)) break
  }
  assert.deepEqual(disk.stores, before)
  assert.equal(retries, 0)
  a.close()
})

test('a failed swap at quota keeps even the oldest session and stops retrying', async () => {
  const disk = new Disk(), a = await start(disk)
  for (let i = 1; i <= 5; i++) {
    closed(disk, 'legacy-' + i, noon - i * day, { summary: undefined })
    disk.put('steps', { ...edit(1), session: 'legacy-' + i })
  }
  disk.size = disk.used
  const before = structuredClone(disk.stores)
  const save = () => a.store.save(about(1), [{ ...edit(1), macro: 'x'.repeat(3000) }], [], true)
  assert.equal(await a.store.makeRoom(await save().catch(e => e)), true)
  const error = await save().catch(e => e)
  assert.equal(error.name, 'QuotaExceededError')
  assert.deepEqual(disk.stores, before)
  assert.equal(await a.store.makeRoom(error), false)
  disk.size = Infinity
  await save()
  assert.equal(names(disk).length, 6)
  assert.deepEqual(stepsOf(disk, a.id), [1])
  a.close()
})

test('quota retry checks free space again and never evicts an open tab', async () => {
  for (const spaceReturned of [false, true]) {
    const disk = new Disk(), a = await start(disk), b = await start(disk)
    await b.store.save(about(1), [{ ...edit(1), macro: 'x'.repeat(10000) }], [])
    closed(disk, 'closed', Date.now() + 1)
    disk.put('steps', { ...edit(1), session: 'closed', macro: 'x'.repeat(10000) })
    disk.size = disk.used
    const save = () => a.store.save(about(1), [edit(1)], [], true)
    assert.equal(await a.store.makeRoom(await save().catch(e => e)), true)
    if (spaceReturned) disk.size = Infinity
    await save()
    assert.deepEqual(stepsOf(disk, b.id), [1])
    assert.deepEqual(stepsOf(disk, a.id), [1])
    assert.equal(names(disk).includes('closed'), spaceReturned)
    a.close()
    b.close()
  }
})

test('failed session storage writes release only the new History lock', async () => {
  const disk = new Disk()
  const tab = disk.tab()
  const refuse = () => { throw Error('Storage is full') }
  tab.sessionStorage.setItem = refuse
  await assert.rejects(load(tab.navigator, tab.sessionStorage, tab.indexedDB, tab.IDBKeyRange).open(), /Storage is full/)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(disk.closedConnections, 1)
  assert.equal(disk.locks.size, 0, 'opening failed before a tab could own this lock')
  const live = await start(disk)
  const before = [...disk.locks.keys()]
  live.sessionStorage.setItem = refuse
  await assert.rejects(live.store.renew(), /Storage is full/)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(disk.closedConnections, 1)
  assert.deepEqual([...disk.locks.keys()], before, 'the old session must stay protected')
  assert.equal(live.sessionStorage.getItem('waterfall:history'), live.id)
  live.close()
})
