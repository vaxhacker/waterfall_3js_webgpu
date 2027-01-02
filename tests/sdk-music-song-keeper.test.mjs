// The song of the full page comes back after a reload, a crash or a closed tab.
// Real songs, documents and history on a disk in memory that several tabs share.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Disk } from './browser-storage.mjs'
import { bundle } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { MusicDocuments, emptySong } from '@waterfallmusic/sdk/documents'
  export { MusicHistory } from '@waterfallmusic/sdk/history'
  export { ownSounds, soundShelf } from '@waterfallsim/studio/scene/held-sound'
  export { addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
  export { SongKeeper } from '@waterfallmusic/sdk/song-keeper'
  export { rememberGrab, restoreGrab } from '@waterfallmusic/sdk/constellation/glaciermill'
  export { rememberReels, restoreReels } from '@waterfallmusic/sdk/constellation/threeweirs'
  export { recordingChanged } from '@waterfallsim/studio/scene/held-sound'
`)
const empty = api.emptySong()
/** Wait until the disk has nothing left to do. */
async function settled(disk) {
  for (let quiet = 0; quiet < 12; quiet++) {
    const { turn: pending } = disk
    await pending
    await new Promise(resolve => setTimeout(resolve, 1))
    if (disk.turn !== pending) quiet = 0
  }
}

/** One browser. Its local storage belongs to all tabs. */
function browser(t) {
  // This browser is always idle. Other tests in the worker keep their own globals.
  const idle = work => void work({ timeRemaining: () => 50 })
  for (const [name, value] of Object.entries({ window: globalThis, requestIdleCallback: idle })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
  }
  const disk = new Disk(), local = new Map()
  const song = id => disk.rows('songs').find(row => row.id === id)
  /** Open the page in a tab, in the order of the page's own launcher. */
  async function open(memory = new Map(), { page: own, impatient, bare, choose, startNew } = {}) {
    const storage = disk.tab(memory), timers = new Map()
    let count = 0
    const page = Object.assign(new EventTarget(), {
      ...storage,
      document: Object.assign(new EventTarget(), { hidden: false }),
      localStorage: {
        get length() { return local.size },
        key: n => [...local.keys()][n] ?? null,
        getItem: key => local.get(key) ?? null,
        setItem: (key, value) => void local.set(key, value),
        removeItem: key => void local.delete(key),
      },
      // The page's own clock stands still, apart from its patience with the disk.
      setTimeout(work, ms) {
        if (ms === 2000) return void (impatient && setTimeout(work, 20))
        timers.set(++count, { work, ms })
        return count
      },
    }, own)
    // A first visit can time out before the database opens.
    if (impatient && !disk.stores && !own?.indexedDB) page.indexedDB = { open: () => ({}) }
    if (bare) return { page }
    const keeper = new api.SongKeeper(page), waited = keeper.waiting
    if (waited) await keeper.find(startNew)
    const { project, transport, documents } = await keeper.first(() => {
      const project = new api.MusicProject(), transport = new api.MusicTransport(project)
      const documents = new api.MusicDocuments(project, transport)
      const close = () => { transport.close(); project.close() }
      try {
        keeper.restore(documents)
        return { project, transport, documents, close, shell: { updateComplete: Promise.resolve(true) } }
      } catch (error) {
        close()
        throw error
      }
    }, choose)
    const history = new api.MusicHistory(documents)
    const desk = { documents, closed: false }
    keeper.keep(desk)
    if (!impatient) await settled(disk)
    const close = () => {
      if (desk.closed) return
      desk.closed = true
      history.close()
      transport.close()
      project.close()
      storage.close()
    }
    t.after(close)
    const tab = {
      disk, page, keeper, documents, project, transport, history, memory, timers, waited,
      song: () => documents.save(),
      /** One edit that is easy to tell from others. */
      note(n) { project.sequence.setStep(1, n, { note: 40 + n, velocity: 99 }) },
      /** Let a second pass. */
      async second() {
        const due = [...timers.values()]
        timers.clear()
        for (const { work } of due) work()
        await settled(disk)
      },
      /** A person leaves, or the tab is simply gone. */
      async leave() { page.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false })); close(); await settled(disk) },
      crash: close,
      async reload() { await tab.leave(); return open(memory) },
      get stored() { return song(memory.get('waterfallmusic.songs')) },
    }
    return tab
  }
  return { disk, local, open }
}

for (const impatient of [false, true]) {
  test('local stereo takes survive reload and Swap back via ' + (impatient ? 'draft' : 'disk'), async t => {
    const { open } = browser(t)
    const first = await open(new Map(), { impatient })
    first.note(3)
    const score = first.song()
    await first.second()
    const ice = { left: Float32Array.of(.5), right: Float32Array.of(-.25), rate: 44100, seamless: true }
    api.restoreGrab(first.project.scene, { take: 1, seconds: 2, ice })
    api.recordingChanged(first.project.scene)
    await first.second()
    assert.equal(first.song(), score)
    const loaded = await first.reload()
    assert.deepEqual(api.rememberGrab(loaded.project.scene)?.ice, ice)
    loaded.documents.clear()
    assert.equal(api.rememberGrab(loaded.project.scene), undefined)
    const take = { left: Float32Array.of(.125), right: Float32Array.of(.25), rate: 48000 }
    const copy = { ...take, right: Float32Array.of(-.5) }
    api.restoreReels(loaded.project.scene, {
      slot: 0, reels: [{ record: 0, take }],
      copies: new Map([['copy-2', { slot: 3, reels: [undefined, { record: 2, take: copy }] }]]),
    })
    api.recordingChanged(loaded.project.scene)
    const snapshot = loaded.documents.sounds
    assert.equal(loaded.documents.sounds, snapshot)
    await loaded.second()
    const back = await loaded.reload()
    const tapes = api.rememberReels(back.project.scene)
    assert.deepEqual(tapes.reels[0].take, take)
    assert.equal(tapes.copies.get('copy-2').slot, 3)
    assert.deepEqual(tapes.copies.get('copy-2').reels[1].take, copy)
    assert.equal(api.rememberGrab(back.project.scene), undefined)
    back.documents.revert()
    assert.equal(back.song(), score)
    assert.deepEqual(api.rememberGrab(back.project.scene)?.ice, ice)
    assert.equal(api.rememberReels(back.project.scene), undefined)
  })
}

test('a first visit checks the disk, and a desk that nobody touched is not kept', async t => {
  const { open, local } = browser(t)
  const a = await open()
  assert.equal(a.waited, true)
  // Play and Stop are no edits.
  a.transport.dispatchEvent(new Event('change'))
  await a.second()
  await a.leave()
  assert.equal(local.size, 0)
  const b = await open(a.memory)
  assert.equal(b.waited, true)
  assert.equal(b.song(), empty)
})

test('an immediate first reload keeps the meter, loop and Swap back before the disk opens', async t => {
  const { open } = browser(t)
  const a = await open(new Map(), { impatient: true })
  const { sequence } = a.project
  sequence.clock(133, 14)
  const odd = a.song()
  a.documents.clear()
  sequence.clock(141, 12, 8)
  sequence.setBars(5)
  a.transport.setLoopRange({ start: 12, length: 24 })
  a.transport.pingPong = true
  const six = a.song()
  // No timer or disk request has had a turn since mount.
  const b = await a.reload()
  assert.equal(b.song(), six)
  assert.equal(b.documents.other, odd)
  assert.equal(b.history.canUndo, false)
  b.documents.revert()
  assert.deepEqual(b.project.sequence.signature, { beats: 7, unit: 8 })
  b.history.undo()
  assert.equal(b.song(), six)
  await b.second()
  assert.equal(b.stored.song, six)
  assert.equal(b.stored.other, odd)
  assert.equal(b.memory.has('waterfallmusic.songs.pending'), false)
  assert.equal((await b.reload()).song(), six)
})

test('a failed first write keeps the temporary file and a cleared edit cannot return', async t => {
  const { open, disk } = browser(t)
  const a = await open(new Map(), { impatient: true })
  a.project.sequence.clock(137)
  const song = a.song()
  const b = await a.reload()
  disk.size = 0
  await b.second()
  assert.equal(b.stored, undefined)
  const c = await b.reload()
  assert.equal(c.song(), song)
  c.project.sequence.clock(120)
  assert.equal(c.song(), empty)
  await c.second()
  assert.equal(c.memory.has('waterfallmusic.songs.pending'), false)
  await c.leave()
  const again = await open(c.memory, { choose: () => assert.fail('Undo retired the only draft') })
  assert.equal(again.song(), empty)
})

test('a reload brings the same song back, stopped and with nothing to undo', async t => {
  const a = await browser(t).open()
  a.project.addMidiTrack()
  a.note(3)
  a.project.tune({ audioLevel: 41 })
  a.transport.loop = false
  a.history.look()
  assert.ok(a.history.canUndo)
  const song = a.song()
  // The last edit is younger than a second. Leaving saves it.
  const b = await a.reload()
  assert.equal(b.waited, true)
  assert.equal(b.song(), song)
  assert.equal(b.transport.playing, false)
  assert.equal(b.history.canUndo, false)
  assert.equal(b.documents.canRevert, false)
  // And once more without an edit in between.
  const c = await b.reload()
  assert.equal(c.song(), song)
})

test('after a crash only the last second is missing', async t => {
  const { open } = browser(t), a = await open()
  a.note(1)
  await a.second()
  const song = a.song()
  a.note(2)
  a.crash()
  // A desk that is closed has nothing to say any more.
  await a.second()
  assert.equal(a.stored.song, song)
  const b = await open(a.memory)
  assert.equal(b.song(), song)
})

test('Undo, Open, New and Swap back are kept too', async t => {
  const { open } = browser(t)
  let tab = await open()
  tab.note(1)
  tab.history.look()
  const first = tab.song()
  tab.note(2)
  tab.history.look()
  const second = tab.song()
  assert.ok(tab.history.undo())
  tab = await tab.reload()
  assert.equal(tab.song(), first)
  tab.documents.load(second)
  tab = await tab.reload()
  assert.equal(tab.song(), second)
  tab.documents.revert()
  assert.equal(tab.song(), first)
  tab.documents.clear()
  assert.equal(tab.song(), empty)
  tab = await tab.reload()
  assert.equal(tab.song(), empty)
  assert.ok(tab.documents.canRevert)
  tab.documents.revert()
  assert.equal(tab.song(), first)
})

test('a failed read waits for a choice and recovered edits keep both original versions intact', async t => {
  const { open, disk } = browser(t)
  let tab = await open()
  tab.note(1)
  const first = tab.song()
  tab = await tab.reload()
  tab.note(2)
  await tab.leave()
  const key = 'waterfallmusic.songs', id = tab.memory.get(key)
  const original = () => ['songs', 'earlier'].map(store => disk.rows(store).find(row => row.id === id))
  disk.put('songs', { ...original()[0], song: '{"format":"Water' })
  const before = structuredClone(original())

  let accept
  const waiting = new Promise(resolve => { accept = resolve })
  let offered
  const prompt = new Promise(resolve => { offered = resolve })
  const opening = open(tab.memory, { choose: (failure, date) => {
    offered({ failure, date })
    return waiting
  } })
  assert.deepEqual(await prompt, { failure: 'read', date: before[1].used })
  assert.deepEqual(original(), before)
  accept('copy')
  tab = await opening
  assert.equal(tab.song(), first)
  await tab.second()
  assert.deepEqual(original(), before)
  assert.equal(disk.rows('songs').length, 1)
  tab.note(5)
  await tab.second()
  assert.notEqual(tab.memory.get(key), id)
  assert.equal(tab.stored.song, tab.song())
  await tab.leave()
  assert.deepEqual(original(), before)

  // Both versions of this tab are now broken. Starting blank also requires a choice.
  disk.put('earlier', { ...original()[1], song: 'broken' })
  const attempts = []
  const latest = structuredClone(original())
  const blank = await open(new Map([[key, id]]), { choose: async (failure, date) => {
    attempts.push([failure, date])
    return date === undefined ? 'new' : 'copy'
  } })
  assert.deepEqual(attempts, [['read', latest[1].used], ['read', undefined]])
  assert.equal(blank.song(), empty)
  await blank.leave()
  assert.deepEqual(original(), latest)
})

test('declining a broken song does not open a different closed tab', async t => {
  const { open, disk } = browser(t)
  const a = await open(), b = await open()
  a.note(3)
  b.note(7)
  await a.leave()
  await b.leave()
  disk.put('songs', { ...b.stored, used: a.stored.used + 1, song: 'broken' })
  const before = structuredClone(disk.rows('songs'))
  const decisions = []
  const tab = await open(new Map(), { choose: async (failure, date) => {
    decisions.push([failure, date])
    return 'new'
  } })
  assert.deepEqual(decisions, [['read', undefined]])
  assert.equal(tab.song(), empty)
  await tab.leave()
  assert.deepEqual(disk.rows('songs'), before)
})

test('reloads without an edit leave the earlier copy alone', async t => {
  const { open, disk } = browser(t)
  let tab = await open()
  tab.note(1)
  const first = tab.song()
  tab = await tab.reload()
  tab.note(2)
  const second = tab.song()
  const copies = () => ['songs', 'earlier'].map(store => disk.rows(store).map(row => row.song))
  for (let n = 0; n < 3; n++) {
    tab = await tab.reload()
    assert.equal(tab.song(), second)
    assert.deepEqual(copies(), [[second], [first]])
  }
  // The visit is noted all the same, as a new tab goes on with the last song in use.
  const { used } = tab.stored
  await new Promise(resolve => setTimeout(resolve, 2))
  await tab.leave()
  assert.ok(tab.stored.used > used)
  tab = await open(tab.memory)
  // The next edit makes the song that came back the earlier one.
  tab.note(3)
  await tab.second()
  assert.deepEqual(copies(), [[tab.song()], [second]])
})

test('a song that stops the desk from starting gives way as well', async t => {
  const { open } = browser(t)
  let tab = await open()
  tab.note(1)
  const first = tab.song()
  tab = await tab.reload()
  tab.note(2)
  const second = tab.song()
  await tab.leave()
  const keeper = new api.SongKeeper((await open(new Map(), { bare: true })).page)
  keeper.page.sessionStorage.setItem('waterfallmusic.songs', tab.memory.get('waterfallmusic.songs'))
  await keeper.find()
  const opened = [second, first, empty].map(expected => {
    const project = new api.MusicProject(), transport = new api.MusicTransport(project)
    const documents = new api.MusicDocuments(project, transport), { more } = keeper
    keeper.restore(documents)
    const song = documents.save()
    transport.close()
    project.close()
    assert.equal(song, expected)
    return more
  })
  assert.deepEqual(opened, [true, true, true])
  assert.equal(keeper.more, false, 'Nothing is left to try, so the fault is not in a song')
})

test('a drawing fault keeps the song intact and requires a choice before another version opens', async t => {
  const { open, disk } = browser(t)
  let tab = await open()
  tab.note(1)
  const first = tab.song()
  tab = await tab.reload()
  tab.note(2)
  const second = tab.song()
  await tab.leave()
  const memory = tab.memory
  /** Start the page as its launcher does. `broken` names the songs that no desk can draw. */
  async function start(choose, ...broken) {
    const { page } = await open(memory, { bare: true }), keeper = new api.SongKeeper(page), desks = []
    await keeper.find()
    const mount = () => {
      const project = new api.MusicProject(), transport = new api.MusicTransport(project)
      const documents = new api.MusicDocuments(project, transport)
      keeper.restore(documents)
      const song = documents.save(), desk = {
        song, documents, closed: false,
        close() {
          transport.close()
          project.close()
          desk.closed = true
          // Half a desk can also fail to close.
          if (broken.includes(song)) throw Error('close')
        },
        // As in Lit: the mount returns, the first drawing asks for another one, and that fails.
        shell: {
          turns: 0,
          get updateComplete() {
            const last = this.turns++ > 0
            return new Promise((resolve, reject) => setImmediate(() =>
              last && broken.includes(song) ? reject(Error('draw')) : resolve(last)))
          },
        },
      }
      t.after(() => { if (!desk.closed) desk.close() })
      desks.push(desk)
      return desk
    }
    return { desks, opened: await keeper.first(mount, choose).then(desk => desk.song, error => error.message) }
  }
  const stored = () => ['songs', 'earlier'].map(store => disk.rows(store).map(row => row.song))
  const refused = await start(undefined, second)
  assert.equal(refused.opened, 'draw')
  assert.deepEqual(refused.desks.map(d => d.song), [second])
  disk.locks.clear()
  const choose = async (failure, date) => {
    assert.equal(failure, 'open')
    return date === undefined ? 'new' : 'copy'
  }
  // Even a completely empty desk can fail to draw. Stop after this attempt.
  const none = await start(choose, second, first, empty)
  assert.equal(none.opened, 'draw')
  assert.deepEqual(none.desks.map(({ song, closed }) => [song, closed]), [[second, true], [first, true], [empty, true]])
  await settled(disk)
  assert.deepEqual(stored(), [[second], [first]])
  // That tab is gone, and its lock with it.
  disk.locks.clear()
  const { opened, desks } = await start(choose, second)
  assert.equal(opened, first)
  assert.deepEqual(desks.map(({ closed }) => closed), [true, false])
})

test('an earlier state is stored now and then, and only while nothing plays', async t => {
  const { open, disk } = browser(t), tab = await open()
  const { now } = Date
  t.after(() => { Date.now = now })
  let minutes = 0
  Date.now = () => now() + minutes * 60_000
  const step = async n => { tab.note(n); await tab.second(); return tab.song() }
  await step(1)
  assert.equal(disk.rows('earlier').length, 0)
  minutes = 6
  const second = await step(2)
  await step(3)
  assert.deepEqual(disk.rows('earlier').map(row => row.song), [second])
  minutes = 12
  Object.defineProperty(tab.transport, 'playing', { configurable: true, value: true })
  await step(4)
  await step(5)
  assert.deepEqual(disk.rows('earlier').map(row => row.song), [second])
})

test('each tab keeps a song of its own', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  await a.second()
  // Another tab does not take the song that this one has open.
  let b = await open()
  assert.equal(b.song(), empty)
  b.note(2)
  await b.second()
  const songs = [a.song(), b.song()]
  b = await b.reload()
  assert.deepEqual([a.song(), b.song()], songs)
  // A duplicated tab starts with the session storage of the first one.
  const copy = await open(new Map(a.memory))
  assert.equal(copy.song(), songs[0])
  copy.note(7)
  await copy.second()
  assert.equal(a.stored.song, songs[0])
  assert.equal(copy.stored.song, copy.song())
  assert.equal(disk.rows('songs').length, 3)
  await copy.leave()
  await b.leave()
  await a.leave()
  // New tabs go on with the songs of the closed ones, the last one in use first.
  const c = await open(), d = await open()
  assert.deepEqual([c.song(), d.song()], songs)
  // Nobody has edited the second one since it came back, and its duplicate has the song all the same.
  assert.equal((await open(new Map(d.memory))).song(), songs[1])
})

test('a fresh tab reads one song at a time, and none that another tab has open', async t => {
  const { open, disk } = browser(t), tabs = []
  for (let n = 1; n <= 4; n++) {
    const tab = await open(new Map([['waterfallmusic.songs', '']]))
    tab.note(n)
    await tab.second()
    tabs.push(tab)
  }
  const [busy, ...closed] = tabs
  for (const tab of closed) await tab.leave()
  const { id, song } = closed.at(-1).stored, reads = []
  disk.onread = (store, ids) => void reads.push([store, ids])
  assert.equal((await open()).song(), song)
  // All songs in one answer would all be in the memory, with their recordings.
  assert.deepEqual(reads.filter(([, ids]) => ids.length > 1), [])
  assert.ok(!reads.some(([, ids]) => ids.includes(busy.stored.id)), 'an open song stays unread')
  // A song is read together with its earlier state only to be opened.
  assert.deepEqual(reads.filter(([store]) => store === 'earlier'), [['earlier', [id]]])
})

test('a song whose tab closes while a fresh tab searches is still the one that opens', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  await a.leave()
  const b = await open(new Map([['waterfallmusic.songs', '']]))
  b.note(2)
  await b.second()
  const { song } = b.stored
  disk.onread = () => { disk.onread = undefined; b.crash() }
  assert.equal((await open()).song(), song)
})

test('drafts of older songs do not hide a newer closed one', async t => {
  const { open, disk, local } = browser(t)
  const blank = () => open(new Map([['waterfallmusic.songs', '']]))
  for (let n = 1; n <= 3; n++) {
    const tab = await blank()
    tab.note(n)
    tab.page.dispatchEvent(new Event('pagehide'))
    const drafts = [...local].filter(([name]) => name.startsWith('waterfallmusic.songs.pending.'))
    assert.equal(drafts.length, n)
    tab.crash()
    await settled(disk)
    // The page was gone before the disk answered, so nobody has removed its draft.
    for (const [name, text] of drafts) local.set(name, text)
  }
  const last = await blank()
  last.note(9)
  await last.second()
  await last.leave()
  const { song } = last.stored
  assert.equal(disk.rows('songs').length, 4)
  assert.equal((await open()).song(), song)
})

test('many edits make one save, and none in the middle of a drag', async t => {
  const { open } = browser(t), tab = await open()
  tab.note(1)
  await tab.second()
  let saves = 0
  const { save } = tab.documents
  tab.documents.save = () => { saves++; return save.call(tab.documents) }
  for (let n = 2; n < 12; n++) tab.note(n)
  await tab.second()
  assert.equal(saves, 1)
  // The button goes down shortly after an edit, so that the save comes due in the drag.
  tab.note(13)
  tab.page.dispatchEvent(new Event('pointerdown'))
  await tab.second()
  assert.equal(saves, 1)
  for (let n = 2; n < 12; n++) { tab.note(n + 1); await tab.second() }
  assert.equal(saves, 1)
  tab.page.dispatchEvent(new Event('pointerup'))
  await tab.second()
  assert.equal(saves, 2)
  assert.equal(tab.stored.song, save.call(tab.documents))
  // Play and Stop change nothing in the song, and a generator that turns its page
  // would otherwise write all night.
  const { used } = tab.stored
  tab.transport.dispatchEvent(new Event('change'))
  await tab.second()
  assert.equal(tab.stored.used, used)
  const { sequence } = tab.project
  sequence.dispatchEvent(new Event('generator-advance'))
  tab.project.dispatchEvent(new Event('change'))
  sequence.dispatchEvent(new Event('generator-advanced'))
  assert.equal(tab.timers.size, 0)
})

for (const [how, lose] of Object.entries({
  'the browser closes the database': disk => disk.drop(),
  'the site data is cleared': disk => disk.drop({ erase: true }),
  'another tab needs a newer database': disk => { for (const db of [...disk.connections]) db.onversionchange() },
}))
  test('edits are still kept after ' + how, async t => {
    const { open, disk } = browser(t)
    const a = await open()
    a.note(1)
    await a.second()
    assert.equal(a.stored.song, a.song())
    lose(disk)
    await settled(disk)
    await a.second()
    assert.equal(a.stored.song, a.song(), 'the song goes to the new database without an edit')
    a.note(2)
    await a.second()
    const last = a.song()
    assert.equal(a.stored.song, last)
    assert.equal((await a.reload()).song(), last)
  })

test('a song goes on in its tab when the database does not open again', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  await a.second()
  a.page.indexedDB = { open() { throw Error('no database') } }
  disk.drop()
  await settled(disk)
  a.note(2)
  await a.second()
  const last = a.song()
  // Every tab from now on has a database again.
  assert.equal((await a.reload()).song(), last)
})

/** The browser closes the database, and for now it does not open again. */
async function lose(tab, disk) {
  const { indexedDB } = tab.page
  tab.page.indexedDB = { open() { throw Error('no database') } }
  disk.drop()
  await settled(disk)
  return () => { tab.page.indexedDB = indexedDB }
}
/** What High Mist holds in the song of a tab. */
const shelfOf = (tab, device = 'highmist') => {
  const output = { sampleRate: 48000 }
  api.ownSounds(output, () => tab.project.scene)
  return api.soundShelf(output, device, 'Falls')
}

test('a recording that is too long for the tab survives on the disk when the database closes', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  // 4.4 MB. The tab takes up to 4.
  const long = new Float32Array(1_100_000).fill(.25)
  a.note(1)
  shelfOf(a).keep({ parts: [long], size: 512 })
  await a.second()
  await lose(a, disk)
  await a.second()
  assert.equal(JSON.parse(a.memory.get('waterfallmusic.songs.pending')).song, a.song(), 'the tab has the song')
  const b = await a.reload()
  assert.equal(shelfOf(b).read()?.parts[0].length, long.length)
})

test('a recording that is too long for the tab survives an edit that the disk has no room for', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  // 4.4 MB. The tab takes up to 4.
  const long = new Float32Array(1_100_000).fill(.25)
  a.note(1)
  shelfOf(a).keep({ parts: [long], size: 512 })
  await a.second()
  disk.size = disk.used
  a.note(2)
  const song = a.song()
  await a.second()
  assert.notEqual(a.stored.song, song)
  const b = await a.reload()
  assert.equal(b.song(), song)
  assert.equal(shelfOf(b).read()?.parts[0].length, long.length)
  // And it is still on the disk after that has taken the edit.
  disk.size = Infinity
  await b.second()
  assert.equal(b.stored.song, song)
  assert.equal(shelfOf(await b.reload()).read()?.parts[0].length, long.length)
})

test('an edit that the disk had no room for does not come back after Undo', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.project.sequence.clock(133)
  const song = a.song()
  await a.second()
  disk.size = disk.used
  a.note(2)
  await a.second()
  assert.ok(a.memory.has('waterfallmusic.songs.pending'))
  assert.ok(a.history.undo())
  await a.second()
  assert.equal(a.memory.has('waterfallmusic.songs.pending'), false)
  assert.equal((await a.reload()).song(), song)
})

test('the time that the disk takes to copy a recording counts for the next save', async t => {
  const { open } = browser(t)
  const a = await open()
  a.note(1)
  await a.second()
  // Structured cloning runs inside put(), on the thread of the page.
  let clock = 0
  t.mock.method(performance, 'now', () => clock)
  const { transaction } = a.keeper.db
  t.mock.method(a.keeper.db, 'transaction', (...args) => {
    const write = transaction(...args), { objectStore } = write
    write.objectStore = name => {
      const store = objectStore(name)
      return { ...store, put(value) { clock += 100; return store.put(value) } }
    }
    return write
  })
  a.note(2)
  await a.second()
  a.note(3)
  // No more than a fiftieth of the time goes into saving.
  assert.deepEqual([...a.timers.values()].map(({ ms }) => ms), [5000])
})

test('a tab asks for its database again after it did not open', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  await a.second()
  const back = await lose(a, disk)
  a.note(2)
  await a.second()
  assert.notEqual(a.stored.song, a.song())
  back()
  a.note(3)
  await a.second()
  await a.second()
  assert.equal(a.stored.song, a.song())
  assert.equal(a.memory.has('waterfallmusic.songs.pending'), false)
})

test('an edit that was taken back while the database was away stays away', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.project.sequence.clock(156)
  await a.second()
  disk.drop()
  a.project.sequence.clock(120)
  assert.equal(a.song(), empty)
  await settled(disk)
  await a.second()
  assert.equal((await a.reload()).song(), empty)
})

test('the earlier copy is still the earlier one after the database closed', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.project.sequence.clock(141)
  const earlier = a.song()
  await a.second()
  const b = await a.reload()
  b.project.sequence.clock(156)
  await b.second()
  const c = await b.reload()
  disk.drop()
  await settled(disk)
  await c.second()
  assert.equal(c.stored.song, c.song())
  assert.deepEqual(disk.rows('earlier').map(({ song }) => song), [earlier])
})

test('an edit that the disk has no room for stays in its tab', async t => {
  const { open, disk } = browser(t)
  const a = await open(), other = await open()
  a.project.sequence.clock(133)
  other.project.sequence.clock(144)
  await a.second()
  await other.second()
  const b = await a.reload()
  disk.size = disk.used
  b.project.sequence.clock(158)
  const song = b.song()
  await b.second()
  assert.notEqual(b.stored.song, song)
  // Nobody says goodbye in a crash, so the tab has to have it by now.
  b.crash()
  const c = await open(b.memory)
  assert.equal(c.song(), song)
  disk.size = Infinity
  await c.second()
  assert.equal(c.stored.song, song)
})

test('if all three stores fail, update the save state and retry once without needing another edit', async t => {
  const { open, disk } = browser(t)
  const blocked = { getItem: () => null, setItem() { throw Error('full') }, removeItem() {} }
  const tab = await open(new Map(), { page: { localStorage: blocked, sessionStorage: blocked } })
  const states = []
  tab.documents.addEventListener('save-state', () => states.push(tab.documents.saveState))
  disk.size = 0
  tab.note(1)
  await tab.second()
  assert.equal(tab.documents.saveState, 'Unsaved')
  assert.equal(tab.timers.size, 1)
  await tab.second()
  assert.equal(tab.timers.size, 0)
  assert.deepEqual(states, ['Unsaved'])
  tab.note(2)
  await tab.second()
  disk.size = Infinity
  await tab.second()
  assert.equal(disk.rows('songs')[0].song, tab.song())
  assert.equal(tab.documents.saveState, '')
  assert.deepEqual(states, ['Unsaved', ''])
})

test('a score-only draft reports when it cannot recover new recordings', async t => {
  const { open, disk } = browser(t)
  const tab = await open()
  disk.size = 0
  tab.note(1)
  shelfOf(tab).keep({ parts: [new Float32Array(1_000_001)] })
  await tab.second()
  assert.equal(tab.documents.saveState, 'Score only')
  disk.size = Infinity
  await tab.second()
  assert.equal(tab.documents.saveState, '')
  assert.equal(tab.stored.held.get('highmist').parts[0].length, 1_000_001)
})

test('a full disk keeps the last good copy and takes the next one that fits', async t => {
  const { open, disk } = browser(t), tab = await open()
  tab.note(1)
  await tab.second()
  const first = tab.song()
  disk.size = disk.used
  tab.project.addMidiTrack()
  for (let n = 2; n < 20; n++) tab.note(n)
  await tab.second()
  assert.equal(tab.stored.song, first)
  disk.size = Infinity
  // No edit is needed. Play is enough to try again.
  tab.transport.dispatchEvent(new Event('change'))
  await tab.second()
  assert.equal(tab.stored.song, tab.song())
})

for (const where of ['its tab', 'a fresh tab', 'a tab without storage markers']) {
  test('a slow read with no draft reopens the saved song in ' + where, async t => {
    const { open, disk, local } = browser(t), a = await open()
    a.note(7)
    await a.second()
    const song = a.song(), id = a.stored.id
    a.crash()
    assert.equal(a.memory.has('waterfallmusic.songs.pending'), false)
    let answer, dismissed = false
    disk.turn = disk.turn.then(() => new Promise(resolve => { answer = resolve }))
    if (where === 'a tab without storage markers') local.clear()
    const b = await open(where === 'its tab' ? a.memory : new Map(), {
      impatient: true,
      startNew(signal) {
        signal.addEventListener('abort', () => { dismissed = true })
        answer()
        return new Promise(() => {}) // Nobody chose a new song.
      },
      choose: () => assert.fail('a slow read is not a failed read'),
    })
    assert.equal(dismissed, true)
    assert.equal(b.song(), song)
    assert.equal(b.stored.id, id)
    assert.equal(b.history.canUndo, false)
    assert.equal(b.transport.playing, false)
    assert.equal((await b.reload()).song(), song)
  })
}

test('a slow read reunites a score-only draft with its saved recording before offering recovery', async t => {
  const { open, disk } = browser(t), a = await open()
  a.note(1)
  shelfOf(a).keep({ parts: [new Float32Array(1_100_000).fill(.25)] })
  await a.second()
  a.note(2)
  const song = a.song()
  a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  await a.leave()
  const gate = Promise.withResolvers()
  disk.turn = disk.turn.then(() => gate.promise)
  const b = await open(a.memory, {
    impatient: true,
    startNew() { gate.resolve(); return new Promise(() => {}) },
    choose: () => assert.fail('the recording is still on disk'),
  })
  assert.equal(b.song(), song)
  assert.equal(shelfOf(b).read().parts[0][1_099_999], .25)
})

test('a failed read offers recovery and leaves this tab pointing at its saved song', async t => {
  const { open } = browser(t), a = await open()
  a.note(3)
  await a.second()
  const song = a.song(), id = a.stored.id
  a.crash()
  const prompts = []
  const b = await open(a.memory, {
    page: { indexedDB: { open() { throw new DOMException('denied', 'SecurityError') } } },
    choose: async (failure, earlier) => { prompts.push([failure, earlier]); return 'new' },
  })
  assert.deepEqual(prompts, [['read', undefined]])
  assert.equal(b.song(), empty)
  assert.equal(b.stored.id, id)
  assert.equal((await b.reload()).song(), song)
})

test('a missing song cannot silently select another closed tab', async t => {
  const { open } = browser(t), a = await open()
  a.note(4)
  await a.leave()
  const prompts = []
  const b = await open(new Map([['waterfallmusic.songs', 'missing']]), {
    choose: async (failure, earlier) => { prompts.push([failure, earlier]); return 'new' },
  })
  assert.deepEqual(prompts, [['read', undefined]])
  assert.equal(b.song(), empty)
  assert.equal((await open()).song(), a.stored.song)
})

test('explicitly starting a new song during a slow read keeps the old song untouched', async t => {
  const { open, disk } = browser(t), a = await open()
  a.note(1)
  const song = a.song()
  await a.second()
  a.crash()
  const id = a.memory.get('waterfallmusic.songs')
  assert.ok(id)
  let answer
  disk.turn = disk.turn.then(() => new Promise(resolve => { answer = resolve }))
  let offers = 0
  const opening = open(a.memory, { impatient: true, startNew: async () => { offers++ } })
  const b = await opening
  assert.equal(offers, 1)
  assert.ok(!disk.locks.has('waterfallmusic.songs:' + id), 'a timed-out read releases the old song before the disk answers')
  assert.equal(b.song(), empty)
  answer()
  await settled(disk)
  assert.equal(b.song(), empty, 'A song must not appear under the hands of a person who has started to work')
  b.note(2)
  await b.second()
  assert.notEqual(b.memory.get('waterfallmusic.songs'), id)
  assert.equal(b.stored.song, b.song())
  assert.equal((await open()).song(), song)
})

/** A page that reads the song of a closed tab, and an audio engine that the test settles. */
async function starting(t, impatient = true) {
  const { open, disk } = browser(t), a = await open()
  a.note(5)
  await a.second()
  const song = a.song(), lock = 'waterfallmusic.songs:' + a.stored.id
  a.crash()
  const { page } = await open(a.memory, { bare: true, impatient })
  const engine = Promise.withResolvers()
  return { open, disk, song, lock, engine, keeper: new api.SongKeeper(page) }
}
/** Hold the disk with the song found and locked, and its text still unread. */
async function stalled({ disk, lock }, find) {
  const read = Promise.withResolvers()
  disk.turn = disk.turn.then(() => read.promise)
  const search = find()
  for (let i = 0; i < 200 && !disk.locks.has(lock); i++) await new Promise(next => setTimeout(next, 1))
  assert.ok(disk.locks.has(lock), 'the page has found the song')
  return { read, search }
}

test('a page whose audio engine fails leaves the song it has read to another tab', async t => {
  const { open, disk, song, lock, engine, keeper } = await starting(t, false)
  await keeper.find(undefined, engine.promise)
  assert.ok(disk.locks.has(lock), 'the page has found the song')
  engine.reject(Error('blocked'))
  await settled(disk)
  assert.ok(!disk.locks.has(lock))
  assert.equal((await open()).song(), song)
})

test('a page whose audio engine fails during a slow read offers nothing and keeps no song', async t => {
  const page = await starting(t), { open, disk, song, lock, engine, keeper } = page
  let offers = 0
  const { read, search } = await stalled(page, () => keeper.find(async () => { offers++ }, engine.promise))
  engine.reject(Error('blocked'))
  await assert.rejects(search, /blocked/)
  assert.equal(offers, 0, 'the error of the engine stays on screen')
  read.resolve()
  await settled(disk)
  assert.ok(!disk.locks.has(lock))
  assert.equal((await open()).song(), song)
})

test('a song that arrives before the audio engine is ready is not followed by the offer for a slow disk', async t => {
  const page = await starting(t), { disk, lock, engine, keeper } = page
  let offers = 0
  const { read, search } = await stalled(page, () => keeper.find(async () => { offers++ }, engine.promise))
  // Well past the patience of this page, which is 20 ms.
  await new Promise(next => setTimeout(next, 60))
  read.resolve()
  await search
  engine.resolve()
  await settled(disk)
  assert.equal(offers, 0)
  assert.ok(disk.locks.has(lock), 'the page keeps the song it opens')
})

test('a browser without storage opens the page and never complains', async t => {
  const refuse = () => { throw new DOMException('denied', 'SecurityError') }
  const { open } = browser(t)
  const a = await open(new Map(), { page: { localStorage: { getItem: refuse, setItem: refuse } } })
  a.note(1)
  await a.second()
  await a.leave()
  const b = await open(new Map(), { page: { localStorage: { getItem: () => '1', setItem: refuse }, indexedDB: { open: refuse } } })
  assert.equal(b.song(), empty)
  b.note(1)
  await b.second()
  await b.leave()
})


test('both the song and Swap back keep frozen audio across reloads, separately from song JSON', async t => {
  const { open, disk } = browser(t)
  let tab = await open()
  const shelf = () => {
    const output = { sampleRate: 48000 }
    api.ownSounds(output, () => tab.project.scene)
    return api.soundShelf(output, 'highmist', 'Falls')
  }
  const hold = value => shelf().keep({ parts: [Float32Array.of(value)], size: 512 })
  const read = value => assert.deepEqual(shelf().read(), { rate: 48000, size: 512, parts: [Float32Array.of(value)] })
  tab.note(1)
  const a = tab.song()
  hold(.25)
  assert.equal(tab.song(), a)
  tab.documents.clear()
  tab.note(2)
  const b = tab.song()
  hold(.5)
  tab = await tab.reload()
  assert.equal(tab.song(), b)
  read(.5)
  tab.documents.revert()
  assert.equal(tab.song(), a)
  read(.25)
  tab.documents.revert()
  read(.5)
  // The processor delivers a new recording after the last serialized edit.
  await tab.second()
  hold(.75)
  await tab.second()
  tab.crash()
  tab = await open(tab.memory)
  read(.75)
  tab = await tab.reload()
  tab = await tab.reload()
  // An unchanged reload must keep the proven earlier recording.
  const newest = disk.rows('songs')[0]
  disk.put('songs', { ...newest, song: 'broken' })
  tab.crash()
  tab = await open(tab.memory, { choose: async () => 'copy' })
  read(.5)
  tab.documents.revert()
  read(.25)
})

test('a reload brings back what every copy of an effect holds, and a new copy takes nothing from a removed one', async t => {
  const { open } = browser(t)
  let tab = await open()
  const shelf = name => {
    const output = { sampleRate: 48000 }
    api.ownSounds(output, () => tab.project.scene)
    return api.soundShelf(output, name)
  }
  const strip = tab.project.addAudioTrack()
  const add = () => api.addStripDevice(tab.project, strip, 'constellation:highmist')
  assert.deepEqual([add(), add(), add()], ['constellation:highmist', 'copy:1', 'copy:2'])
  const heard = () => ['highmist', 'copy:1', 'copy:2'].map(name => shelf(name).read()?.parts[0][0])
  for (const [i, name] of ['highmist', 'copy:1', 'copy:2'].entries()) shelf(name).keep({ parts: [Float32Array.of((i + 1) / 4)], size: 512 })
  tab = await tab.reload()
  assert.deepEqual(heard(), [.25, .5, .75])
  api.stripDevices(tab.project, strip).find(({ uid }) => uid === 'copy:2').remove()
  tab = await tab.reload()
  assert.deepEqual(heard(), [.25, .5, undefined])
  // The numbers go on from the highest one in the song.
  assert.equal(add(), 'copy:2')
  assert.deepEqual(heard(), [.25, .5, undefined])
})

test('a fault before a desk even asks for a song cannot spin in the recovery loop', async t => {
  const { open } = browser(t)
  const tab = await open()
  tab.note(1)
  await tab.leave()
  const { page } = await open(tab.memory, { bare: true })
  const keeper = new api.SongKeeper(page)
  await keeper.find()
  assert.ok(keeper.more)
  let attempts = 0
  await assert.rejects(keeper.first(() => {
    // Let a second attempt finish so a regression fails without hanging the suite.
    if (++attempts === 1) throw Error('desk construction failed')
    return { shell: { updateComplete: Promise.resolve(true) }, close() {} }
  }), /desk construction failed/)
  assert.equal(attempts, 1)
  assert.ok(keeper.more)
})

test('a full preset store cannot restore the temporary song over a newer edit', async t => {
  const { open } = browser(t)
  const memory = new Map()
  const localStorage = {
    getItem: () => null,
    setItem() { throw new DOMException('full', 'QuotaExceededError') },
  }
  const first = await open(memory, { impatient: true })
  first.project.sequence.clock(137)
  await first.leave()
  assert.ok(memory.has('waterfallmusic.songs.pending'))
  const next = await open(memory, { page: { localStorage } })
  next.project.sequence.clock(163)
  await next.second()
  assert.equal(next.stored.song, next.song())
  assert.equal(memory.has('waterfallmusic.songs.pending'), false)
  await next.leave()
  assert.equal((await open(memory, { page: { localStorage } })).project.sequence.tempo, 163)
})

test('the first normal save frees room for its tab ID before writing it', async t => {
  const { open } = browser(t)
  const memory = new Map()
  const first = await open(memory, { impatient: true })
  first.project.sequence.clock(137)
  await first.leave()
  const sessionStorage = {
    getItem: key => memory.get(key) ?? null,
    removeItem: key => memory.delete(key),
    setItem(key, value) {
      if (key === 'waterfallmusic.songs' && memory.has('waterfallmusic.songs.pending'))
        throw new DOMException('full', 'QuotaExceededError')
      memory.set(key, value)
    },
  }
  const next = await open(memory, { page: { sessionStorage } })
  next.project.sequence.clock(174)
  await next.second()
  assert.equal(next.stored?.song, next.song())
  await next.leave()
  assert.equal((await open(memory)).project.sequence.tempo, 174)
})

test('a browser denying tab storage still opens the last closed song', async t => {
  const { open } = browser(t)
  const deny = () => { throw new DOMException('denied', 'SecurityError') }
  const page = { sessionStorage: { getItem: deny, setItem: deny, removeItem: deny } }
  const first = await open(new Map(), { page })
  first.project.sequence.clock(155)
  await first.leave()
  const next = await open(new Map(), { page })
  assert.equal(next.waited, true)
  assert.equal(next.project.sequence.tempo, 155)
})

test('a new tab finds the stored song even if no preset space was left for a marker', async t => {
  const { open, disk, local } = browser(t)
  const localStorage = {
    getItem: () => null,
    setItem() { throw new DOMException('full', 'QuotaExceededError') },
  }
  const first = await open(new Map(), { page: { localStorage } })
  first.project.sequence.clock(144)
  await first.leave()
  assert.equal(local.size, 0)
  assert.equal(disk.rows('songs').length, 1)
  const next = await open()
  assert.equal(next.project.sequence.tempo, 144)
})

test('resetting an empty score after a failed save replaces the old tempo and keeps its backup', async t => {
  const { open, disk } = browser(t)
  let tab = await open()
  tab.project.sequence.clock(132)
  const first = tab.song()
  tab = await tab.reload()
  disk.size = disk.used
  tab.project.sequence.clock(150)
  await tab.second()
  assert.equal(tab.stored.song, first)
  disk.size = Infinity
  tab.project.sequence.clock(120)
  await tab.second()
  assert.equal(JSON.parse(tab.stored.song).tempo, 120)
  assert.deepEqual(disk.rows('earlier').map(row => row.song), [first])
  assert.equal((await tab.reload()).song(), empty)
})


test('closing a tab before the database opens keeps the song for a fresh tab until a successful save', async t => {
  const { open, disk, local } = browser(t)
  const first = await open(new Map(), { impatient: true })
  first.project.sequence.clock(143)
  await first.leave()
  const drafts = () => [...local.keys()].filter(k => k.startsWith('waterfallmusic.songs.pending.'))
  assert.equal(drafts().length, 1)
  const next = await open()
  assert.equal(next.project.sequence.tempo, 143)
  disk.size = 0
  await next.second()
  assert.equal(drafts().length, 1, 'a failed database write leaves the only copy')
  disk.size = Infinity
  next.project.sequence.clock(162)
  await next.second()
  assert.equal(drafts().length, 0)
  await next.leave()
  assert.equal((await open()).project.sequence.tempo, 162)
})

test('without IndexedDB the latest song and Swap back keep separate frozen recordings', async t => {
  const { open } = browser(t)
  const page = { indexedDB: { open() { throw new DOMException('denied', 'SecurityError') } } }
  let tab = await open(new Map(), { page })
  const shelf = () => {
    const output = { sampleRate: 48000 }
    api.ownSounds(output, () => tab.project.scene)
    return api.soundShelf(output, 'highmist', 'Falls')
  }
  const parts = value => [Float32Array.of(value, -0, -value), Float32Array.of(.375)]
  const freeze = (tempo, value) => {
    tab.project.sequence.clock(tempo)
    shelf().keep({ parts: parts(value), size: 512 })
  }
  const check = (tempo, value) => {
    assert.equal(tab.project.sequence.tempo, tempo)
    assert.deepEqual(shelf().read(), { rate: 48000, size: 512, parts: parts(value) })
  }
  freeze(132, .25)
  tab.documents.clear()
  freeze(154, .5)
  await tab.leave()
  tab = await open(tab.memory, { page })
  check(154, .5)
  tab.documents.revert()
  check(132, .25)
  await tab.leave()
  tab = await open()
  check(132, .25)
  tab.documents.revert()
  check(154, .5)
})

test('an immediate pagehide during the visibility save does not serialize or submit the song twice', async t => {
  const { open, disk } = browser(t)
  const tab = await open()
  tab.project.sequence.clock(149)
  let saves = 0
  const { save } = tab.documents
  tab.documents.save = () => { saves++; return save.call(tab.documents) }
  tab.page.document.hidden = true
  tab.page.document.dispatchEvent(new Event('visibilitychange'))
  const turn = disk.turn
  tab.page.dispatchEvent(new Event('pagehide'))
  assert.equal(saves, 1)
  assert.equal(disk.turn, turn)
  await settled(disk)
  assert.equal(tab.stored.song, tab.song())
})

test('a shared draft keeps its recording when the session can fit only the song', async t => {
  const { open } = browser(t)
  const memory = new Map()
  const sessionStorage = {
    getItem: name => memory.get(name) ?? null,
    removeItem: name => memory.delete(name),
    setItem(name, value) {
      if (value.includes('"held":')) throw new DOMException('full', 'QuotaExceededError')
      memory.set(name, value)
    },
  }
  let tab = await open(memory, { page: { sessionStorage }, impatient: true })
  const shelf = () => {
    const output = { sampleRate: 44100 }
    api.ownSounds(output, () => tab.project.scene)
    return api.soundShelf(output, 'echo', 'Falls')
  }
  tab.project.sequence.clock(133)
  shelf().keep({ parts: [Float32Array.of(.375)] })
  await tab.leave()
  tab = await open(memory)
  assert.equal(tab.project.sequence.tempo, 133)
  assert.equal(shelf().read()?.parts[0][0], .375)
})

test('a durable draft from a live tab is private to that tab and survives a second early close', async t => {
  const { open } = browser(t)
  const first = await open(new Map(), { impatient: true })
  first.project.sequence.clock(147)
  await first.second()
  const second = await open(new Map(), { impatient: true })
  assert.equal(second.song(), empty)
  second.project.sequence.clock(150)
  await second.leave()
  await first.leave()
  assert.equal((await open(first.memory)).project.sequence.tempo, 147)
  assert.equal((await open(second.memory)).project.sequence.tempo, 150)
})

test('a settled visibility save is also the last visit unless a later edit intervenes', async t => {
  const { open, disk } = browser(t)
  const tab = await open()
  tab.project.sequence.clock(148)
  let saves = 0
  const { save } = tab.documents
  tab.documents.save = () => { saves++; return save.call(tab.documents) }
  tab.page.document.hidden = true
  tab.page.document.dispatchEvent(new Event('visibilitychange'))
  await settled(disk)
  const turn = disk.turn
  tab.page.dispatchEvent(new Event('pagehide'))
  assert.equal(saves, 1)
  assert.equal(disk.turn, turn)
  tab.project.sequence.clock(151)
  await tab.leave()
  assert.equal((await open(tab.memory)).project.sequence.tempo, 151)
})

test('if the page disappeared after commit, a stale draft cannot replace the newer disk record', async t => {
  const { open, local } = browser(t)
  const tab = await open(new Map(), { impatient: true })
  tab.project.sequence.clock(143)
  await tab.leave()
  const name = 'waterfallmusic.songs.pending'
  const draft = tab.memory.get(name)
  const key = name + '.' + tab.memory.get('waterfallmusic.songs')
  const next = await open(tab.memory)
  next.project.sequence.clock(160)
  await next.leave()
  // Restore the state of the two stores just before oncomplete retired the draft.
  tab.memory.set(name, draft)
  local.set(key, draft)
  const restored = await open(tab.memory)
  assert.equal(restored.project.sequence.tempo, 160)
  assert.equal(tab.memory.has(name), false)
  assert.equal(local.has(key), false)
})

test('a session-only draft from the previous release takes precedence over a different closed tab', async t => {
  const { open } = browser(t)
  const other = await open()
  other.project.sequence.clock(144)
  const legacy = JSON.stringify({ song: other.song() })
  other.project.sequence.clock(160)
  await other.leave()
  const restored = await open(new Map([['waterfallmusic.songs.pending', legacy]]))
  assert.equal(restored.project.sequence.tempo, 144)
  await restored.second()
  assert.equal(restored.stored.song, restored.song())
})

test('an aborted first save on reload keeps the song and Swap back until the disk accepts them', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  const previous = a.song()
  a.documents.clear()
  a.note(2)
  const current = a.song()
  disk.size = 0
  await a.leave()
  assert.equal(disk.rows('songs').length, 0)
  const b = await open(a.memory)
  assert.equal(b.song(), current)
  assert.equal(b.documents.other, previous)
  assert.equal(b.transport.playing, false)
  assert.equal(b.history.canUndo, false)
  disk.size = Infinity
  await b.second()
  assert.equal(b.stored.song, current)
  assert.equal(b.memory.has('waterfallmusic.songs.pending'), false)
  b.documents.revert()
  assert.equal(b.song(), previous)
})

test('a reload during a pending save keeps the last edit even if the transaction never completes', async t => {
  const { open, disk } = browser(t)
  for (const hidden of [true, false]) {
    const a = await open()
    a.note(1)
    await a.second()
    const first = a.stored.song
    disk.size = disk.used
    a.project.addMidiTrack()
    a.note(5)
    const edited = a.song()
    if (hidden) {
      a.page.document.hidden = true
      a.page.document.dispatchEvent(new Event('visibilitychange'))
    } else {
      for (const { work } of a.timers.values()) work()
    }
    const turn = disk.turn
    a.page.dispatchEvent(new Event('pagehide'))
    a.crash()
    assert.equal(disk.turn, turn, 'leaving should reuse the in-flight write')
    const draft = a.memory.get('waterfallmusic.songs.pending')
    assert.ok(draft, 'the next page must have the edit before any database callback')
    assert.equal(JSON.parse(draft).song, edited)
    await settled(disk)
    assert.equal(a.stored.song, first)
    disk.size = Infinity
    const b = await open(a.memory)
    assert.equal(b.song(), edited)
    await b.second()
    assert.equal(b.stored.song, edited)
  }
})

test('a failed transaction start on the last edit cannot be hidden by an older successful write', async t => {
  const { open } = browser(t)
  const a = await open()
  a.note(1)
  for (const { work } of a.timers.values()) work()
  a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  a.note(2)
  const edited = a.song()
  const b = await a.reload()
  assert.equal(b.song(), edited)
})

test('Undo back to a pending save replaces a later failed default draft', async t => {
  const { open } = browser(t), a = await open()
  a.project.sequence.clock(133)
  const wanted = a.song()
  for (const { work } of a.timers.values()) work()
  a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  a.project.sequence.clock(120)
  a.page.document.hidden = true
  a.page.document.dispatchEvent(new Event('visibilitychange'))
  a.project.sequence.clock(133)
  assert.equal((await a.reload()).song(), wanted)
})

test('reloading an unedited tab without Web Locks stays with the song it opened', async t => {
  const { open, disk } = browser(t)
  const a = await open(), b = await open()
  b.note(1)
  await b.leave()
  a.note(7)
  await a.leave()
  const page = { navigator: {} }
  const reader = await open(new Map(), { page })
  const first = reader.song()
  assert.equal(first, a.stored.song)
  const other = await open(b.memory)
  other.note(2)
  await other.leave()
  await reader.leave()
  const next = await open(reader.memory, { page })
  assert.equal(next.song(), a.stored.song)
  assert.equal(disk.rows('songs').length, 2)
  next.note(3)
  await next.second()
  assert.notEqual(next.stored.id, a.stored.id)
  assert.equal(a.stored.song, first)
})

test('a forked draft retries its ID after replacing a full tab copy', async t => {
  const { open } = browser(t)
  const a = await open()
  a.note(3)
  await a.second()
  const key = 'waterfallmusic.songs', pending = key + '.pending'
  const memory = new Map(a.memory)
  const sessionStorage = {
    getItem: name => memory.get(name) ?? null,
    removeItem: name => memory.delete(name),
    setItem(name, value) {
      if (name === key && memory.get(pending) === 'full') throw new DOMException('full', 'QuotaExceededError')
      memory.set(name, value)
    },
  }
  const b = await open(memory, { page: { navigator: {}, sessionStorage } })
  b.note(4)
  const song = b.song()
  memory.set(pending, 'full')
  b.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  await b.leave()
  assert.equal(memory.get(key), JSON.parse(memory.get(pending)).id)
  assert.equal((await open(memory)).song(), song)
})

test('a tab can reload on an HTTP host without randomUUID or Web Locks', async t => {
  const { open } = browser(t)
  t.after(() => { delete crypto.randomUUID })
  Object.defineProperty(crypto, 'randomUUID', { configurable: true, value: undefined })
  const page = { navigator: {} }
  const a = await open(new Map(), { page })
  a.note(3)
  const song = a.song()
  await a.leave()
  const b = await open(a.memory, { page })
  assert.equal(b.song(), song)
  const copy = await open(new Map(a.memory), { page })
  copy.note(4)
  await copy.second()
  assert.notEqual(copy.stored.id, a.stored.id)
  assert.equal(a.stored.song, song)
})

test('a slow disk still opens the song on reload and cannot replace later edits', async t => {
  const { open, disk } = browser(t)
  const a = await open()
  a.note(1)
  const first = a.song()
  await a.leave()
  const id = a.stored.id
  let answer
  disk.turn = disk.turn.then(() => new Promise(resolve => { answer = resolve }))
  const b = await open(a.memory, { impatient: true, startNew: () => assert.fail('the draft is ready') })
  assert.equal(b.song(), first)
  b.note(2)
  const next = b.song()
  answer()
  await settled(disk)
  assert.equal(b.song(), next)
  await b.second()
  assert.equal(b.stored.song, next)
  assert.notEqual(b.stored.id, id)
  assert.equal(disk.rows('songs').find(row => row.id === id).song, first)
})

test('a save that failed in a hidden tab is tried again as soon as the tab is back', async t => {
  const { open, disk } = browser(t)
  const tab = await open(), { document } = tab.page
  const show = hidden => {
    document.hidden = hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }
  tab.note(1)
  disk.size = 0
  show(true)
  await tab.second()
  assert.equal(tab.stored, undefined)
  // Somebody made room in the meantime. Nobody edits the song again.
  disk.size = Infinity
  show(false)
  await tab.second()
  assert.equal(tab.stored?.song, tab.song())
  assert.equal(tab.documents.saveState, '')
})


test('a recording that no draft has room for goes to the disk at once, and a short one waits', async t => {
  const { open, disk } = browser(t)
  const tab = await open()
  tab.note(1)
  shelfOf(tab, 'freeze').keep({ parts: [Float32Array.of(.125)] })
  await settled(disk)
  assert.equal(tab.stored, undefined)
  // 13 seconds in stereo at 48 kHz are 5 MB. The tab takes up to 4.
  shelfOf(tab).keep({ parts: [.5, -.25].map(x => new Float32Array(13 * 48000).fill(x)) })
  await settled(disk)
  tab.note(2)
  const song = tab.song()
  // The page reloads before the second is over in which other edits wait for their save.
  tab.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  const next = await tab.reload()
  assert.equal(next.song(), song)
  // A failed comparison of all samples would print them.
  const ends = shelfOf(next).read()?.parts.map(part => [part.length, part[0], part.at(-1)])
  assert.deepEqual(ends, [[624000, .5, .5], [624000, -.25, -.25]])
  assert.equal(shelfOf(next, 'freeze').read()?.parts[0][0], .125)
})

test('a grab of 10 seconds does not wait for a second either, and goes to the disk when a dial is let go', async t => {
  const { open, disk } = browser(t)
  const tab = await open()
  tab.note(1)
  tab.page.dispatchEvent(new Event('pointerdown'))
  // 3.8 MB in stereo at 48 kHz are 5.1 million characters as base64. A tab keeps 5.2, scores included.
  shelfOf(tab).keep({ parts: [.5, -.25].map(x => new Float32Array(10 * 48000).fill(x)) })
  await settled(disk)
  assert.equal(tab.stored, undefined, 'not in the middle of a drag')
  tab.page.dispatchEvent(new Event('pointerup'))
  await settled(disk)
  assert.equal(tab.stored?.held?.get('highmist')?.parts[0].length, 480000)
})

test('long recordings survive a reload right after New, Swap back or one more short recording', async t => {
  const { open } = browser(t)
  // Three reels of four seconds. Together they are too long for a draft.
  const long = [1, 2, 3].map(n => new Float32Array(2 * 4 * 48000).fill(n / 4))
  const fill = tab => {
    for (const [n, part] of long.entries()) shelfOf(tab, `reel ${n}`).keep({ parts: [part] })
  }
  const lengths = sounds => [...(sounds ?? [])].map(([name, { parts }]) => [name, parts[0].length, parts[0][0]]).sort()
  const edits = {
    New: tab => tab.documents.clear(),
    'Swap back': tab => tab.documents.revert(),
    'a short recording': tab => shelfOf(tab, 'freeze').keep({ parts: [Float32Array.of(.125)] }),
  }
  for (const [name, edit] of Object.entries(edits)) {
    const tab = await open(new Map([['waterfallmusic.songs', '']]))
    tab.note(1)
    fill(tab)
    if (name === 'Swap back') {
      tab.documents.clear()
      tab.note(2)
    }
    await tab.second()
    edit(tab)
    const expected = [tab.song(), tab.documents.other, lengths(tab.documents.sounds), lengths(tab.documents.otherSounds)]
    // A browser drops a write this large when the page reloads in the middle of it.
    tab.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
    const next = await tab.reload()
    const state = () => [next.song(), next.documents.other, lengths(next.documents.sounds), lengths(next.documents.otherSounds)]
    assert.deepEqual(state(), expected, name)
    await next.second()
    assert.deepEqual([lengths(next.stored.held), lengths(next.stored.otherHeld)], expected.slice(2), name)
    await next.leave()
  }
})


test('a draft finds its long recordings whether the write before it arrived or not', async t => {
  const { open, disk } = browser(t)
  const tape = new Float32Array(1_200_000).fill(.5)
  for (const arrives of [true, false]) {
    const tab = await open(new Map([['waterfallmusic.songs', '']]))
    tab.note(1)
    shelfOf(tab).keep({ parts: [tape] })
    await tab.second()
    const before = tab.stored.used
    if (!arrives) disk.size = disk.used
    tab.project.addMidiTrack()
    tab.note(5)
    for (const { work } of tab.timers.values()) work()
    // Two writes are on their way now, and the second one never arrives.
    tab.keeper.db.transaction = () => ({ objectStore: () => ({ put() {} }), commit() {} })
    tab.note(3)
    for (const { work } of tab.timers.values()) work()
    tab.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
    tab.documents.clear()
    tab.note(2)
    const song = tab.song(), { other } = tab.documents
    await tab.leave()
    assert.equal(tab.stored.used > before, arrives)
    disk.size = Infinity
    const next = await open(tab.memory)
    assert.deepEqual([next.song(), next.documents.other], [song, other])
    next.documents.revert()
    // A failed comparison of a million samples would print all of them.
    const part = shelfOf(next).read()?.parts[0]
    assert.deepEqual([part?.length, part?.[0], part?.at(-1)], [tape.length, .5, .5])
    await next.leave()
  }
})


test('a score-only draft reuses unchanged recordings from the matching committed song', async t => {
  const { open, disk } = browser(t)
  const memory = new Map()
  const sessionStorage = {
    getItem: key => memory.get(key) ?? null,
    setItem(key, value) {
      if (value.includes('"held":')) throw new DOMException('full', 'QuotaExceededError')
      memory.set(key, value)
    },
    removeItem: key => memory.delete(key),
  }
  const page = { sessionStorage, localStorage: { setItem() { throw new DOMException('full', 'QuotaExceededError') } } }
  const shelf = tab => {
    const output = { sampleRate: 48000 }
    api.ownSounds(output, () => tab.project.scene)
    return api.soundShelf(output, 'echo', 'Falls')
  }
  const a = await open(memory, { page })
  a.note(1)
  shelf(a).keep({ parts: [Float32Array.of(.25)] })
  await a.second()
  disk.size = disk.used
  a.project.sequence.renameChannel(1, 'Recently edited')
  const song = a.song()
  await a.leave()
  assert.notEqual(a.stored.song, song)
  const b = await open(memory, { page })
  assert.equal(b.song(), song)
  assert.equal(shelf(b).read()?.parts[0][0], .25)
  disk.size = Infinity
  await b.second()
  assert.equal(b.stored.song, song)
  assert.equal(b.stored.held.get('echo').parts[0][0], .25)
})

test('a score-only draft keeps its recording when the preceding save lands during reload', async t => {
  const a = await browser(t).open()
  a.note(1)
  shelfOf(a).keep({ parts: [Float32Array.of(.25)], size: 512 })
  await a.second()
  for (const store of [a.page.localStorage, a.page.sessionStorage]) {
    const put = store.setItem
    store.setItem = (key, text) => {
      if (text.includes('"held":')) throw new DOMException('full', 'QuotaExceededError')
      put(key, text)
    }
  }
  a.note(2)
  for (const { work } of a.timers.values()) work()
  const queued = a.song()
  a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
  a.note(3)
  const edited = a.song()
  const b = await a.reload()
  assert.equal(a.stored.song, queued)
  assert.equal(b.song(), edited)
  assert.equal(shelfOf(b).read()?.parts[0][0], .25)
})

for (const changed of ['before', 'during', 'after']) {
  test('a large Freeze changed ' + changed + ' the pending save stays with its own score', async t => {
    const { open, disk } = browser(t)
    const a = await open()
    const hold = value => {
      const samples = new Float32Array(1_000_001)
      samples[0] = value
      shelfOf(a).keep({ parts: [samples], size: 512 })
    }
    a.note(1)
    hold(.25)
    await a.second()
    a.note(2)
    if (changed === 'during') hold(.5)
    for (const { work } of a.timers.values()) work()
    const submitted = a.song()
    a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
    a.note(3)
    if (changed === 'after') hold(.75)
    const edited = a.song()
    const original = a.stored.id
    const b = await a.reload()
    assert.equal(a.stored.song, submitted)
    assert.equal(b.song(), edited)
    // The last recording can only be recovered if it actually reached disk.
    const expected = changed === 'after' ? undefined : changed === 'during' ? .5 : .25
    assert.equal(shelfOf(b).read()?.parts[0][0], expected)
    await b.second()
    assert.equal(b.stored.held?.get('highmist')?.parts[0][0], expected)
    if (changed === 'after') {
      const previous = () => disk.rows('songs').find(row => row.id === original)
      assert.equal(previous()?.held?.get('highmist')?.parts[0][0], .25, 'do not replace the last good recording')
      assert.notEqual(b.stored.id, original)
      assert.equal((await b.reload()).song(), edited)
      assert.equal(previous()?.song, submitted)
    } else assert.equal(b.stored.id, original)
  })
}

for (const choice of ['copy', 'score']) {
  test('incomplete Swap back recovery offers separate copies · ' + choice, async t => {
    const { open, disk } = browser(t)
    const a = await open()
    a.note(1)
    shelfOf(a).keep({ parts: [Float32Array.of(.125)], size: 512 })
    await a.second()
    const saved = a.stored
    a.keeper.db.transaction = () => { throw new DOMException('closing', 'InvalidStateError') }
    a.note(2)
    shelfOf(a).keep({ parts: [new Float32Array(1_000_001).fill(.5)], size: 512 })
    a.documents.clear()
    a.note(3)
    const edited = a.song()
    await a.leave()
    const choices = []
    const b = await open(a.memory, { choose: async (reason, stamp) => {
      choices.push([reason, stamp])
      return choice
    } })
    assert.deepEqual(choices, [['recordings', saved.used]])
    assert.equal(b.song(), choice === 'score' ? edited : saved.song)
    if (choice === 'score') {
      assert.equal(b.documents.saveState, 'Score only')
      assert.equal(b.documents.otherSounds?.get('highmist'), undefined)
    } else assert.equal(shelfOf(b).read()?.parts[0][0], .125)
    b.note(4)
    await b.second()
    assert.notEqual(b.stored.id, saved.id)
    assert.equal(disk.rows('songs').find(row => row.id === saved.id)?.held?.get('highmist')?.parts[0][0], .125)
  })
}

for (const version of ['current', 'same recordings', 'different recordings']) {
  test('a legacy score-only draft recovers only matching recordings · ' + version, async t => {
    const { open, disk } = browser(t)
    const a = await open()
    a.note(1)
    shelfOf(a).keep({ parts: [Float32Array.of(.25)], size: 512 })
    await a.second()
    const { id, used } = a.stored
    a.note(2)
    const song = a.song()
    a.crash()
    if (version === 'same recordings') disk.put('songs', { ...a.stored, soundsSince: used - 1 })
    a.memory.set('waterfallmusic.songs.pending', JSON.stringify({
      id, used: used + 1, song, soundsAt: version === 'current' ? used : used - 1,
    }))
    const b = await open(a.memory)
    assert.equal(b.song(), song)
    assert.equal(shelfOf(b).read()?.parts[0][0], version === 'different recordings' ? undefined : .25)
  })
}
