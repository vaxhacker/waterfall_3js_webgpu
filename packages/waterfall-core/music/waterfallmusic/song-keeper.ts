import { watchHeldSounds, type HeldSounds } from '@waterfallsim/studio/scene/held-sound'
import { emptySong, type MusicDocuments } from '@waterfallmusic/sdk/documents'
import { drawn } from '@waterfallmusic/sdk/opening'
import { idle } from '@waterfallsim/studio/ui/spare-moments'

// randomUUID is unavailable on ordinary HTTP pages, including a LAN preview.
const songId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-')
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
/** If only the scores fit, the same recording maps may already be on disk. */
interface Draft extends Kept {
  readonly soundsAt?: number
}

/** A page leaving before IndexedDB confirms a write needs text copies of
 * recordings. Keep the original bytes and the device-specific metadata. */
function pack(sounds?: HeldSounds) {
  if (!sounds) return
  return Array.from(sounds, ([name, sound]) => [
    name,
    {
      ...sound,
      parts: sound.parts.map(part => {
        const bytes = new Uint8Array(part.buffer, part.byteOffset, part.byteLength)
        let text = ''
        for (let i = 0; i < bytes.length; i += 8192)
          text += String.fromCharCode(...bytes.subarray(i, i + 8192))
        return btoa(text)
      }),
    },
  ])
}

function unpack(rows?: [string, { rate: number; parts: string[] }][]): HeldSounds | undefined {
  if (!rows) return
  return new Map(
    rows.map(([name, sound]) => {
      if (!Number.isFinite(sound.rate) || sound.rate <= 0) throw Error('Invalid recording')
      const parts = sound.parts.map(text => {
        const raw = atob(text)
        const bytes = new Uint8Array(raw.length)
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
        return new Float32Array(bytes.buffer)
      })
      return [name, { ...sound, parts }] as const
    }),
  )
}

/** A song that this page may open. Without a lock it belongs to another tab. */
interface Found {
  readonly checkedDisk: boolean
  readonly newest: Kept | undefined
  readonly draft?: Draft | undefined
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
  private reading = false
  private temporary: Kept | undefined
  private draftState: MusicDocuments['saveState'] = ''
  private retried = false
  /** A visibility save already records the visit if no edit follows it. */
  private savedWhileHidden = false
  /** The name of this song on the disk. This tab holds the lock on it. */
  private id: string | undefined
  /** What is on the disk under this name. */
  private saved: Kept | undefined
  /** The latest submitted write. It may still abort. */
  private writing: Kept | undefined
  /** The connection closed since the last write, and the disk may have lost the song. */
  private lost = false
  /** An earlier state to be stored with the next save. */
  private proven: Kept | undefined
  private checked = 0
  private dirty = false
  private advancing = false
  private pressed = false
  private timer: number | undefined
  /** Milliseconds that the last save took. */
  private cost = 0

  private readonly key: string
  private readonly pending: string

  /** Listens before the desk is there, because a desk closes itself when the page goes. */
  constructor(private readonly page: Window & typeof globalThis = window, slug = 'waterfallmusic') {
    this.key = slug + '.songs'
    this.pending = this.key + '.pending'
    page.addEventListener('pagehide', () => this.save(true))
    page.document.addEventListener('visibilitychange', () => {
      if (page.document.hidden) this.save()
      else this.savedWhileHidden = false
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
    return this.tabValue(this.key) !== ''
  }

  /** Look for the song of this tab, or else for those of closed ones. A browser that
   * keeps nothing, or does not answer, opens the page as on a first visit. */
  async find() {
    const { mine, copies } = this.drafts()
    await Promise.race([
      this.search(mine, copies).catch(() => undefined),
      new Promise(resolve => this.page.setTimeout(resolve, patience)),
    ])
    const rank = ({ copies: [first] }: Found) => (first?.id === mine ? Infinity : (first?.used ?? 0))
    this.found.sort((a, b) => rank(b) - rank(a))
  }
  /** A closing tab might never get a database connection. Give every such tab
   * its own name so that it cannot replace another tab's unsaved song. */
  private drafts() {
    let mine = this.tabValue(this.key)
    const copies = new Map<string, Draft>()
    const read = (text: string | null, expected?: string) => {
      if (!text) return
      try {
        // Older temporary copies in session storage had no id or timestamp.
        const { id = songId(), used = 0, song, other, held, otherHeld, soundsAt } = JSON.parse(text)
        if (typeof id !== 'string' || !id || (expected && id !== expected) || !Number.isFinite(used)) return
        if (typeof song !== 'string' || (other !== undefined && typeof other !== 'string')) return
        const existing = copies.get(id)
        // One store might have room for only the scores. At equal timestamps,
        // prefer the copy with the recordings, whichever store it came from.
        if (
          existing &&
          (existing.used > used ||
            (existing.used === used && (existing.held || existing.otherHeld || !(held || otherHeld))))
        )
          return
        copies.set(id, { id, used, song, other, soundsAt, held: unpack(held), otherHeld: unpack(otherHeld) })
        if (!expected && !mine) mine = id
      } catch {
        // A broken temporary copy must not hide a good one on disk.
      }
    }
    read(this.tabValue(this.pending), mine || undefined)
    try {
      const store = this.page.localStorage
      const prefix = this.pending + '.'
      if (mine) read(store.getItem(prefix + mine), mine)
      else {
        for (let i = 0; i < store.length; i++) {
          const name = store.key(i)
          if (name?.startsWith(prefix)) read(store.getItem(name), name.slice(prefix.length))
        }
      }
    } catch {
      // Session storage may still have the song.
    }
    return { mine, copies }
  }

  private async search(mine: string | null, drafts: Map<string, Draft>) {
    const options = (id: string): LockOptions =>
      id === mine && typeof AbortSignal.timeout === 'function'
        ? { signal: AbortSignal.timeout(handover) }
        : { ifAvailable: true }
    for (const draft of drafts.values()) {
      const release = await this.claim(draft.id, options(draft.id))
      if (this.started) return release?.()
      if (release || draft.id === mine || !this.page.navigator.locks)
        this.found.push({ release, draft, checkedDisk: false, newest: undefined, copies: [draft] })
    }
    const db = await this.connect()
    if (this.started) return
    const look = async (id: string) => {
      const previous = this.found.findIndex(candidate => candidate.draft?.id === id)
      const found = this.found[previous]
      const release = found ? found.release : await this.claim(id, options(id))
      if (!release && id !== mine && !found && this.page.navigator.locks) return
      // Read it once it is held, so that the last words of a closing tab are in it.
      const read = db.transaction(stores)
      const records = await Promise.all(
        stores.map(name => done<Kept | undefined>(read.objectStore(name).get(id))),
      )
      if (this.started) {
        if (!found) release?.()
        return
      }
      const newest = records[0]
      const copies = records.filter(copy => copy !== undefined)
      let draft = found?.draft
      if (draft && newest && draft.soundsAt === newest.used && !draft.held && !draft.otherHeld)
        draft = { ...draft, held: newest.held, otherHeld: newest.otherHeld }
      // A page can disappear after a commit but before its completion callback.
      if (draft && (!newest || draft.used > newest.used)) copies.unshift(draft)
      const candidate = { release, newest, copies, draft, checkedDisk: true }
      if (found) this.found[previous] = candidate
      else this.found.push(candidate)
    }
    if (mine) {
      await look(mine)
      // Reload needs only this tab's song and its backup. Reading the entire
      // database here would also copy every other tab's recordings.
      if (this.started || this.found.some(found => found.copies.length)) return
    }
    // An early close can leave a draft with no corresponding database row.
    // Check it under its lock before taking ownership, even in a fresh tab.
    for (const { draft, checkedDisk } of this.found) {
      if (this.started) return
      if (draft && !checkedDisk) await look(draft.id)
    }
    const songs = await done<Kept[]>(db.transaction('songs').objectStore('songs').getAll())
    const closed = songs.filter(({ id }) => id !== mine && !drafts.has(id)).sort((a, b) => b.used - a.used)
    for (const { id } of closed) {
      if (this.started || this.found.filter(({ newest }) => newest).length >= choices) break
      await look(id)
    }
  }

  /** Try one version only. A broken file must never select an older song by itself. */
  readonly restore = (documents: MusicDocuments) => {
    this.started = true
    this.id = this.saved = this.proven = undefined
    this.temporary = undefined
    this.dirty = false
    while (this.found.length && !this.found[0]!.copies.length) this.found.shift()!.release?.()
    const found = this.found[0]
    if (!found) return
    this.reading = true
    // A backup left alone after a lost primary also needs an explicit choice.
    if (found.checkedDisk && !found.newest && !found.draft) throw Error('The latest song is missing.')
    const copy = found.copies.shift()!
    documents.recover(copy.song, copy.other, copy.held, copy.otherHeld)
    this.reading = false
    // An explicitly recovered copy starts a new song on its first edit. Never
    // promote it over the failed record on an idle save or when leaving the page.
    if (copy !== found.newest && copy !== found.draft) {
      found.release?.()
      return
    }
    // The copy of a song that another tab has open gets a name of its own later.
    this.temporary = found.draft
    // A timed-out read may still find a newer song on disk. Work on a
    // private copy in that case, just as for a duplicated tab.
    if (found.release && found.checkedDisk) {
      this.id = copy.id
      if (copy !== found.draft) this.proven = copy
      this.saved = found.newest
    } else {
      found.release?.()
    }
    // Without Web Locks, fork a committed song on the first edit only.
    this.dirty = copy !== this.saved && (copy !== found.newest || !!this.page.navigator.locks)
  }
  /** Whether another call of `restore` opens something else. */
  get more() {
    return this.found.length > 0
  }

  /** A failed read and a broken first drawing both leave the original intact.
   * Only offer another version of this song, never a different closed tab. */
  async first<D extends { readonly shell: Parameters<typeof drawn>[0]; close(): void }>(
    mount: () => D,
    choose?: (failure: 'read' | 'open', earlier?: number) => Promise<'copy' | 'new'>,
  ) {
    for (;;) {
      const candidate = this.found[0]
      const remaining = candidate?.copies.length
      let desk: D | undefined
      this.reading = false
      try {
        desk = mount()
        await drawn(desk.shell)
        return desk
      } catch (error) {
        try {
          desk?.close()
        } catch {
          // The failed desk must never own a save.
        }
        // A failure before restore or on an empty desk is a startup fault.
        const current = this.found[0]
        if (!current || (!this.reading && candidate === current && remaining === current.copies.length))
          throw error
        for (const song of this.found.splice(0)) song.release?.()
        if (!choose) throw error
        const earlier = current.copies[0]?.used
        const choice = await choose(this.reading ? 'read' : 'open', earlier)
        if (choice === 'new') continue
        if (choice !== 'copy' || earlier === undefined) throw error
        // These are detached snapshots. Neither a stale emergency draft nor
        // the committed song may be retired when the recovered copy is saved.
        this.found.push({ copies: current.copies, newest: undefined, checkedDisk: false, release: undefined })
      }
    }
  }

  /** Save the song of this desk from now on. */
  keep(desk: Desk) {
    this.started = true
    // The first one is open now. The others are free for the next tab.
    for (const { release } of this.found.splice(0).slice(1)) release?.()
    this.desk = desk
    // A new tab that went on with a closed song. Without the name, a duplicate made before the
    // first save would open empty, and a crash could come back with another song.
    if (this.id !== undefined) this.remember(this.id)
    if (this.temporary && this.saved && !this.dirty) this.retire()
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
    if (this.id === undefined) {
      this.id = songId()
      await this.claim(this.id)
    }
    await this.connect()
    if (this.dirty) this.plan()
  }

  private readonly changed = () => {
    this.savedWhileHidden = false
    if (this.advancing) return
    this.retried = false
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

  /** A tab's own copy also works when presets have filled shared storage.
   * Bound the emergency encoding so a long recording cannot stall shutdown. */
  private carry(kept: Kept, shared = true) {
    // An older transaction can abort after a newer one failed to start.
    if (this.temporary?.id === kept.id && this.temporary.used >= kept.used) return
    const began = performance.now()
    const { id, used, song, other, held, otherHeld } = kept
    const previous = this.saved
    const soundsAt =
      previous && (held || otherHeld) && held === previous.held && otherHeld === previous.otherHeld
        ? previous.used
        : undefined
    const plain = { id, used, song, other, soundsAt }
    let bytes = 0
    for (const shelf of [held, otherHeld])
      for (const sound of shelf?.values() ?? []) for (const part of sound.parts) bytes += part.byteLength
    const audio = bytes > 0 && bytes <= 4_000_000
    const text = JSON.stringify(audio ? { ...plain, held: pack(held), otherHeld: pack(otherHeld) } : plain)
    const put = (storage: 'sessionStorage' | 'localStorage', name: string) => {
      try {
        this.page[storage].setItem(name, text)
        this.temporary = kept
        return !bytes || audio || (soundsAt !== undefined && !this.lost)
      } catch {
        if (!audio) return
        try {
          this.page[storage].setItem(name, JSON.stringify(plain))
          this.temporary = kept
          return soundsAt !== undefined && !this.lost
        } catch {
          // A full or disabled store leaves the other one available.
        }
      }
    }
    this.remember(id)
    const tab = put('sessionStorage', this.pending)
    const saved = shared && put('localStorage', this.pending + '.' + id)
    this.draftState = saved ? '' : tab ? 'This tab only' : this.temporary === kept ? 'Score only' : 'Unsaved'
    this.cost += performance.now() - began
  }

  private failed(snapshot?: Kept) {
    if (snapshot) this.carry(snapshot)
    if (this.desk?.closed) return
    if (this.desk) this.desk.documents.saveState = snapshot ? this.draftState : 'Unsaved'
    // One automatic retry per edit. A persistent quota error must not keep
    // cloning the same recording in an idle tab.
    if (!this.retried && !this.page.document.hidden) {
      this.retried = true
      this.plan()
    }
  }

  private retire(keepTab = false) {
    if (!this.temporary) return
    try {
      if (!keepTab) this.page.sessionStorage.removeItem(this.pending)
    } catch {
      // Tab storage can be disabled independently.
    }
    try {
      this.page.localStorage.removeItem(this.pending + '.' + this.id)
    } catch {
      // A committed song also wins by timestamp on the next launch.
    }
    this.temporary = undefined
  }

  /** A page that goes away also notes that its song was the last one in use. */
  private save(leaving = false) {
    const { db, id, desk } = this
    if (!desk || desk.closed || id === undefined) return
    const urgent = leaving || this.page.document.hidden
    let snapshot: Kept | undefined
    try {
      // The autosave timer or visibilitychange may have submitted the edit
      // just before pagehide. Reuse it without another save or transaction.
      if (!this.dirty) {
        if (urgent && this.writing) this.carry(this.writing)
        if (!leaving || !this.saved || this.writing) return
        if (this.savedWhileHidden) return this.carry(this.saved, false)
      }
      const { documents } = desk
      const began = performance.now()
      const song = documents.save()
      const other = documents.other
      const held = documents.sounds
      const otherHeld = documents.otherSounds
      this.cost = performance.now() - began
      if (!this.saved && !this.writing && !this.proven && !other && !held && song === emptySong()) {
        this.dirty = false
        documents.saveState = ''
        this.retire()
        return
      }
      const kept: Kept = {
        id,
        // The last edit can share a clock tick with the preceding save.
        used: Math.max(
          Date.now(),
          (this.writing?.used ?? 0) + 1,
          (this.saved?.used ?? 0) + 1,
          (this.temporary?.used ?? 0) + 1,
        ),
        song,
        other,
        held,
        otherHeld,
      }
      const latest = db ? (this.writing ?? this.saved) : this.temporary
      const same =
        latest &&
        song === latest.song &&
        other === latest.other &&
        held === latest.held &&
        otherHeld === latest.otherHeld
      if (!db) {
        if (!same) this.failed(kept)
        // The browser can give the database back at any time.
        if (!this.opening) void this.settle().catch(() => undefined)
        return
      }
      const stored = same && !this.lost
      // Undo can return to the committed song after a failed write.
      if (stored && !this.writing) {
        documents.saveState = ''
        if (this.temporary) this.retire()
      }
      if (stored && (!leaving || this.writing)) {
        this.dirty = false
        if (urgent && this.writing) this.carry(this.writing)
        return
      }
      snapshot = same && latest ? latest : kept
      // commit() only queues a write. Keep a synchronous copy across
      // navigation even if the old page never gets its completion callback.
      if (urgent) this.carry(snapshot, !same)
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
        // A full disk, for instance. The tab may still have room.
        this.failed(snapshot)
      }
      write.oncomplete = () => {
        this.saved = kept
        if (earlier && this.proven === earlier) this.proven = undefined
        if (this.writing !== kept) return
        this.writing = undefined
        this.lost = false
        if (!this.dirty && !desk.closed) documents.saveState = ''
        if (this.temporary && this.temporary.used <= kept.used) {
          // Keep the tab copy for a slow reload until the new desk verifies it.
          this.retire(desk.closed)
          this.remember(id)
        }
        if (!leaving && !desk.closed) this.prove(kept, documents)
      }
      // The page can be gone before the browser would end the write by itself.
      write.commit()
      // By now the disk has copied every held recording, on this thread.
      this.cost = performance.now() - began
      this.writing = kept
      this.dirty = false
      this.savedWhileHidden = this.page.document.hidden
      if (!this.temporary) this.remember(id)
      try {
        this.page.localStorage.setItem(this.key, '1')
      } catch {
        // The tab still knows its own ID if presets have filled local storage.
      }
    } catch {
      // Even an open connection can reject new transactions during shutdown.
      this.failed(snapshot)
    }
  }
  private remember(id: string) {
    try {
      this.page.sessionStorage.setItem(this.key, id)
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
    this.opening ??= this.open().catch(error => {
      // The next save asks again.
      this.opening = undefined
      throw error
    })
    return this.opening
  }
  private async open() {
    const request = this.page.indexedDB.open(this.key, 1)
    request.onupgradeneeded = () => {
      for (const name of stores) request.result.createObjectStore(name, { keyPath: 'id' })
    }
    const db = await done<IDBDatabase>(request)
    // The browser closes it when somebody clears the site data, or when its disk fails.
    db.onclose = () => this.reopen(db)
    // Another tab may need a newer version of the database.
    db.onversionchange = () => {
      db.close()
      this.reopen(db)
    }
    this.db = db
    return db
  }
  /** That connection is gone, and with it maybe all that was stored. So write the song of
   * this desk again as soon as there is a new one. Until then it stays in the tab. */
  private reopen(closed: IDBDatabase) {
    if (this.db !== closed) return
    this.db = this.opening = this.writing = undefined
    this.lost = true
    if (!this.desk) return
    this.dirty = true
    void this.settle().catch(() => this.plan())
  }
  /** Hold a song until the returned function is called or the tab closes. Nothing if
   * another tab has it. */
  private claim(id: string, options: LockOptions = {}) {
    return new Promise<(() => void) | undefined>(resolve => {
      const hold = (lock: Lock | null) =>
        lock ? new Promise<void>(release => resolve(release)) : resolve(undefined)
      if (!this.page.navigator.locks) return resolve(undefined)
      this.page.navigator.locks.request(`${this.key}:${id}`, options, hold).catch(() => resolve(undefined))
    })
  }
}
