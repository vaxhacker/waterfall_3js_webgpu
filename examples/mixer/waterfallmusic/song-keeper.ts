import { heldSounds, watchHeldSounds, type HeldSounds } from '@waterfallsim/studio/scene/held-sound'
import { emptySong, type MusicDocuments } from '@waterfallmusic/sdk/documents'
import { drawn } from '@waterfallmusic/sdk/opening'
import { idle } from '@waterfallsim/studio/ui/spare-moments'

const key = 'waterfallmusic.songs'
const pending = key + '.pending'
// The song as it is now, and an earlier state of it that was read back without a fault.
const stores = ['songs', 'earlier'] as const
/** Milliseconds from an edit to its save. A large song waits longer, see `plan`. */
const pause = 1000
/** How long the page waits for the disk before it opens without a song. */
const patience = 2000
/** A reloading page holds its song for a moment after the next one has started. */
const handover = 500
/** Milliseconds between two earlier states. */
const interval = 5 * 60_000
/** Songs of closed tabs to try, in case the newest one cannot be read. */
const choices = 3

/** A song file, and the one that Swap back opens. */
interface Kept {
  readonly id: string
  readonly used: number
  readonly song: string
  readonly other: string | undefined
  readonly held?: HeldSounds | undefined
  readonly otherHeld?: HeldSounds | undefined
}
/** A song that this page may open. Without a lock it belongs to another tab. */
interface Found {
  readonly newest: Kept | undefined
  /** The newest one and the earlier state, as long as nobody has tried them. */
  readonly copies: Kept[]
  readonly release: (() => void) | undefined
}
/** What the keeper needs of a desk. */
interface Desk {
  readonly documents: MusicDocuments
  readonly closed: boolean
}

const done = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/** Keeps the song of a full page in the browser. It is there again after a reload, a
 * crash or a closed tab, and stopped.
 *
 * Every tab has a song of its own and holds a lock on it. A reload finds it by its
 * name in the session storage. A new tab goes on with the newest song that no tab has
 * open, and a duplicated tab gets a copy, so no tab ever writes over the song of another.
 *
 * The local storage has room for about 5 MB and is shared with the presets, while one
 * song can weigh more than that. The songs are in IndexedDB for this reason. A write
 * there is complete or does not happen, so the last good one stays when a disk is full. */
export class SongKeeper {
  private opening: Promise<IDBDatabase> | undefined
  private db: IDBDatabase | undefined
  private desk: Desk | undefined
  private found: Found[] = []
  private started = false
  private temporary: string | null = null
  /** The name of this song on the disk. This tab holds the lock on it. */
  private id: string | undefined
  /** What is on the disk under this name. */
  private saved: Kept | undefined
  /** The latest submitted write. It may still abort. */
  private writing: Kept | undefined
  /** An earlier state to be stored with the next save. */
  private proven: Kept | undefined
  private checked = 0
  private dirty = false
  private advancing = false
  private pressed = false
  private timer: number | undefined
  /** Milliseconds that the last save took. */
  private cost = 0

  /** Listens before the desk is there, because a desk closes itself when the page goes. */
  constructor(private readonly page: Window & typeof globalThis = window) {
    page.addEventListener('pagehide', () => this.save(true))
    page.document.addEventListener('visibilitychange', () => {
      if (page.document.hidden) this.save()
    })
    // Nobody hears or sees a save, but in the middle of a drag it could drop a frame.
    page.addEventListener('pointerdown', () => this.press(true), { capture: true })
    for (const end of ['pointerup', 'pointercancel', 'blur'])
      page.addEventListener(end, () => this.press(false), { capture: true })
  }

  private tabValue(name: string) {
    try {
      return this.page.sessionStorage.getItem(name)
    } catch {
      return null
    }
  }

  /** Only an explicit empty tab requests a blank desk. Presets can fill local
   * storage before a song gets its marker, even with room left on the disk. */
  get waiting() {
    return this.tabValue(key) !== ''
  }

  /** Look for the song of this tab, or else for those of closed ones. A browser that
   * keeps nothing, or does not answer, opens the page as on a first visit. */
  async find() {
    // A first visit can end before IndexedDB opens. Try this tab's file first.
    // Like a duplicated tab it gets a new name once the disk is ready.
    try {
      this.temporary = this.tabValue(pending)
      if (this.temporary) {
        const { song, other } = JSON.parse(this.temporary)
        if (typeof song === 'string' && (other === undefined || typeof other === 'string'))
          this.found.push({
            copies: [{ id: '', used: 0, song, other }],
            newest: undefined,
            release: undefined,
          })
      }
    } catch {
      // A broken or inaccessible temporary copy must not hide a good one on disk.
    }
    await Promise.race([
      this.search().catch(() => undefined),
      new Promise(resolve => this.page.setTimeout(resolve, patience)),
    ])
  }
  private async search() {
    const db = await this.connect()
    const look = async (id: string, options: LockOptions) => {
      const release = await this.claim(id, options)
      // Read it once it is held, so that the last words of a closing tab are in it.
      const read = db.transaction(stores)
      const copies = await Promise.all(
        stores.map(name => done<Kept | undefined>(read.objectStore(name).get(id))),
      )
      // Too late, or another tab has just taken it.
      if (this.started || (!release && options.ifAvailable)) return release?.()
      this.found.push({ release, newest: copies[0], copies: copies.filter(copy => copy !== undefined) })
    }
    const mine = this.tabValue(key)
    if (mine) await look(mine, { signal: AbortSignal.timeout(handover) })
    const songs = await done<Kept[]>(db.transaction('songs').objectStore('songs').getAll())
    const closed = songs.filter(({ id }) => id !== mine).sort((a, b) => b.used - a.used)
    for (const { id } of closed) {
      if (this.found.filter(({ copies }) => copies.length).length >= choices) break
      await look(id, { ifAvailable: true })
    }
  }

  /** Open the first song that can be read. A new desk calls this before its history starts.
   * If the desk cannot start with it, the next call opens the copy after it. */
  readonly restore = (documents: MusicDocuments) => {
    this.started = true
    this.id = this.saved = this.proven = undefined
    this.dirty = false
    for (let found = this.found[0]; found; found = this.found[0]) {
      const copy = found.copies.shift()
      if (!copy) {
        found.release?.()
        this.found.shift()
        continue
      }
      try {
        documents.recover(copy.song, copy.other, copy.held, copy.otherHeld)
      } catch {
        continue
      }
      // The copy of a song that another tab has open gets a name of its own later.
      if (found.release) {
        this.id = copy.id
        this.proven = copy
        if (copy === found.newest) this.saved = copy
      }
      // What came from the earlier state or from another tab is not stored yet.
      this.dirty = !this.saved
      return
    }
  }
  /** Whether another call of `restore` opens something else. */
  get more() {
    return this.found.length > 0
  }

  /** Mount a desk with the first song that it can open and draw. Lit draws after the mount,
   * so a song can also break a desk that is already there. That one closes, and the next
   * has the copy before it. The last one has no song. Until a desk is drawn, all songs on
   * the disk stay as they are. */
  async first<D extends { readonly shell: Parameters<typeof drawn>[0]; close(): void }>(mount: () => D) {
    for (;;) {
      const candidate = this.found[0]
      const remaining = candidate?.copies.length
      let desk: D | undefined
      try {
        desk = mount()
        await drawn(desk.shell)
        return desk
      } catch (error) {
        try {
          desk?.close()
        } catch {
          // What is left of a broken desk must not keep the next one away.
        }
        // If construction failed before restore(), another mount would retry the
        // same fault forever without yielding to the browser.
        if (!this.more || (candidate === this.found[0] && remaining === candidate?.copies.length)) throw error
      }
    }
  }

  /** Save the song of this desk from now on. */
  keep(desk: Desk) {
    this.started = true
    // The first one is open now. The others are free for the next tab.
    for (const { release } of this.found.splice(0).slice(1)) release?.()
    this.desk = desk
    this.checked = Date.now()
    const { documents } = desk
    const { project, transport } = documents
    const watch = (source: EventTarget, ...events: string[]) => {
      for (const event of events) source.addEventListener(event, this.changed)
    }
    watch(project, 'change', 'tracks', 'audio-name')
    watch(project.sequence, 'channel-name', 'pattern-edit', 'generator-patch')
    // A generator turns its page in every round. That alone would fill the disk all night,
    // so the page that plays is only stored with the next edit, or when the tab goes.
    project.sequence.addEventListener('generator-advance', () => {
      this.advancing = true
    })
    project.sequence.addEventListener('generator-advanced', () => {
      this.advancing = false
    })
    watch(transport, 'change')
    watch(documents, 'change')
    const listen = () => watchHeldSounds(project.scene, this.changed)
    listen()
    documents.addEventListener('change', listen)
    void this.settle().catch(() => undefined)
  }
  /** Get a place for a new song. It stays empty until there is something to keep. */
  private async settle() {
    await this.connect()
    if (this.id === undefined) {
      const id = crypto.randomUUID()
      await this.claim(id)
      this.id = id
    }
    if (this.dirty) this.plan()
  }

  private readonly changed = () => {
    if (this.advancing) return
    this.dirty = true
    this.plan()
  }
  private press(down: boolean) {
    this.pressed = down
    if (this.dirty) this.plan()
  }
  /** Save once for all edits of a second, and never take more than a fiftieth of the time. */
  private plan() {
    if (this.timer !== undefined || this.id === undefined) return
    this.timer = this.page.setTimeout(
      () =>
        idle(() => {
          this.timer = undefined
          if (!this.pressed) this.save()
        }),
      Math.max(pause, 50 * this.cost),
    )
  }

  /** The reload copy lives only in this tab, until a normal save replaces it. */
  private carry(text: string | null) {
    if (text === this.temporary) return
    try {
      if (text === null) this.page.sessionStorage.removeItem(pending)
      else this.page.sessionStorage.setItem(pending, text)
      this.temporary = text
    } catch {
      // Session storage can be disabled or too small for a large file.
    }
  }

  /** A page that goes away also notes that its song was the last one in use. */
  private save(leaving = false) {
    const { db, id, desk } = this
    if (!desk || desk.closed) return
    if (!this.dirty && !(leaving && this.saved && !this.writing)) return
    if (!leaving && (!db || id === undefined)) return
    try {
      const { documents } = desk
      const began = performance.now()
      const song = documents.save()
      const other = documents.other
      const held = heldSounds(documents.project.scene)
      const otherHeld = documents.otherSounds
      this.cost = performance.now() - began
      if (!this.saved && !this.writing && !this.proven && !other && !held && song === emptySong()) {
        this.dirty = false
        this.carry(null)
        return
      }
      if (!db || id === undefined) {
        // Pagehide cannot await the opening or the lock. Keep the portable files
        // for this tab and leave the edit due if the browser brings the page back.
        this.carry(JSON.stringify({ song, other }))
        return
      }
      const kept: Kept = {
        id,
        used: Date.now(),
        song,
        other,
        held,
        otherHeld,
      }
      const latest = this.writing ?? this.saved
      const same =
        latest &&
        song === latest.song &&
        other === latest.other &&
        held === latest.held &&
        otherHeld === latest.otherHeld
      if (same && (!leaving || this.writing)) {
        this.dirty = false
        return
      }
      const write = db.transaction(stores, 'readwrite')
      write.objectStore('songs').put(kept)
      // Without an edit the proven state is this very song. Stored now, it would push out
      // the one before it, and a single damaged song would leave nothing to go back to.
      const earlier = !same && this.proven
      if (earlier) write.objectStore('earlier').put(earlier)
      // Keep the last committed record, including its backup, until both puts succeed.
      write.onabort = () => {
        if (this.writing !== kept) return
        this.writing = undefined
        this.dirty = true
      }
      write.oncomplete = () => {
        this.saved = kept
        if (earlier && this.proven === earlier) this.proven = undefined
        if (this.writing !== kept) return
        this.writing = undefined
        if (this.temporary) {
          this.carry(null)
          this.remember(id)
        }
        if (!leaving && !desk.closed) this.prove(kept, documents)
      }
      // The page can be gone before the browser would end the write by itself.
      write.commit()
      this.writing = kept
      this.dirty = false
      if (!this.temporary) this.remember(id)
      try {
        this.page.localStorage.setItem(key, '1')
      } catch {
        // The tab still knows its own ID if presets have filled local storage.
      }
    } catch {
      // The last good copy stays.
    }
  }
  private remember(id: string) {
    try {
      this.page.sessionStorage.setItem(key, id)
    } catch {
      // The next tab can also find the newest closed song on disk.
    }
  }
  /** Now and then make sure that the song can be read, and keep that state too. Reading
   * takes longer than saving, so not while it plays. */
  private prove(kept: Kept, documents: MusicDocuments) {
    if (documents.transport.playing || kept.used - this.checked < interval) return
    this.checked = kept.used
    try {
      documents.inspect(kept.song)
      this.proven = kept
    } catch {
      // Do not replace the backup with a song we cannot read.
    }
  }

  private connect() {
    this.opening ??= this.open()
    return this.opening
  }
  private async open() {
    const request = this.page.indexedDB.open(key, 1)
    request.onupgradeneeded = () => {
      for (const name of stores) request.result.createObjectStore(name, { keyPath: 'id' })
    }
    const db = await done<IDBDatabase>(request)
    // Another tab may need a newer version of the database.
    db.onversionchange = () => db.close()
    this.db = db
    return db
  }
  /** Hold a song until the returned function is called or the tab closes. Nothing if
   * another tab has it. */
  private claim(id: string, options: LockOptions = {}) {
    return new Promise<(() => void) | undefined>(resolve => {
      const hold = (lock: Lock | null) =>
        lock ? new Promise<void>(release => resolve(release)) : resolve(undefined)
      this.page.navigator.locks.request(`${key}:${id}`, options, hold).catch(() => resolve(undefined))
    })
  }
}
