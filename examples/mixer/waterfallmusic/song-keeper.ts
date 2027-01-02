import { watchHeldSounds, type HeldSound, type HeldSounds } from '@waterfallsim/studio/scene/held-sound'
import { emptySong, type MusicDocuments } from '@waterfallmusic/sdk/documents'
import { drawn } from '@waterfallmusic/sdk/opening'
import { idle } from '@waterfallsim/studio/ui/spare-moments'

const key = 'waterfallmusic.songs'
const pending = key + '.pending'
// randomUUID is unavailable on ordinary HTTP pages, including a LAN preview.
const songId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-')
// The song as it is now, and an earlier state of it that was read back without a fault.
const stores = ['songs', 'earlier'] as const
/** Milliseconds from an edit to its save. A large song waits longer, see `plan`. */
const pause = 1000
/** How long the page waits before offering a way out of a slow read. */
const patience = 2000
/** A reloading page holds its song for a moment after the next one has started. */
const handover = 500
/** Milliseconds between two earlier states. */
const interval = 5 * 60_000

/** A song file, and the one that Swap back opens. */
interface Kept {
  readonly id: string
  readonly used: number
  readonly song: string
  readonly other: string | undefined
  readonly held?: HeldSounds | undefined
  readonly otherHeld?: HeldSounds | undefined
  /** First disk version sharing both recording maps, on earlier saves only. */
  readonly soundsSince?: number
}
/** The song on this desk, and the other one of Swap back. */
const sides = ['held', 'otherHeld'] as const
type Side = (typeof sides)[number]
/** A recording of a draft by side and name, and then the side and name it has on the disk. */
type Place = readonly [side: Side, name: string, from: Side, stored: string]
/** Long recordings do not fit in a draft, but most of them are already on the disk. */
interface Draft extends Kept {
  /** Includes both sides of Swap back, even when no samples fit in storage. */
  readonly expectedRecordings?: number
  /** Older drafts named one disk version for the entire pair of maps. */
  readonly soundsAt?: number
  /** Where to find them in the record that was written at `used`. */
  readonly stored?: readonly { readonly used: number; readonly sounds: readonly Place[] }[]
}

/** New, Open and Swap back move a recording to the other side, so look on both. */
function places(song: Kept, disk: Kept) {
  const found: Place[] = []
  for (const side of sides)
    for (const [name, sound] of song[side] ?? [])
      for (const from of sides)
        for (const [stored, other] of disk[from] ?? [])
          if (other === sound) found.push([side, name, from, stored])
  return found
}
/** A draft along with the recordings that it left on the disk. */
function complete(draft: Draft, disk: Kept): Draft {
  // The older score-only format had no per-recording locations. Its two
  // maps can be taken together only from the exact version it names.
  if (
    !draft.stored &&
    !draft.held &&
    !draft.otherHeld &&
    Number.isSafeInteger(draft.soundsAt) &&
    (draft.soundsAt === disk.used || draft.soundsAt === disk.soundsSince)
  )
    return { ...draft, held: disk.held, otherHeld: disk.otherHeld }
  const whole = { held: new Map(draft.held), otherHeld: new Map(draft.otherHeld) }
  for (const [side, name, from, stored] of draft.stored?.find(({ used }) => used === disk.used)?.sounds ??
    []) {
    const sound = disk[from]?.get(stored)
    if (sound && !whole[side].has(name)) whole[side].set(name, sound)
  }
  const { held, otherHeld } = whole
  return { ...draft, held: held.size ? held : undefined, otherHeld: otherHeld.size ? otherHeld : undefined }
}
const has = (disk: Kept, sound: HeldSound) =>
  sides.some(side => [...(disk[side]?.values() ?? [])].includes(sound))
const recorded = ({ held, otherHeld }: Kept) => (held?.size ?? 0) + (otherHeld?.size ?? 0)
/** Whether a draft takes these recordings. 4 MB are 10.4 seconds in stereo at 48 kHz. */
const fits = (sounds: readonly HeldSound[], limit = 4_000_000) =>
  sounds.flatMap(({ parts }) => parts).reduce((sum, part) => sum + part.byteLength, 0) <= limit
/** Schedule an early disk save before raw samples hit the draft limit. Base64
 * adds about a third, and the draft also carries up to two scores. Storage
 * quotas vary, so keep the independent size and write checks in carry(). */
const earlySaveBytes = 3_200_000

// Compare after exact disk matches have been restored. Legacy drafts never
// carried this count, so an intentionally empty score is not a missing take.
function incomplete(draft: Draft) {
  const expected = draft.expectedRecordings
  return expected !== undefined && Number.isSafeInteger(expected) && expected > recorded(draft)
}

/** A page leaving before IndexedDB confirms a write needs text copies of
 * recordings. Keep the original bytes and the device-specific metadata. */
function pack(sounds: HeldSounds | undefined, packed: readonly HeldSound[]) {
  const rows = [...(sounds ?? [])].filter(([, sound]) => packed.includes(sound))
  if (!rows.length) return
  return rows.map(([name, sound]) => [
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
  private unreadable = false
  private started = false
  private reading = false
  private temporary: Kept | undefined
  private draftState: MusicDocuments['saveState'] = ''
  private retried = false
  /** A visibility save already records the visit if no edit follows it. */
  private savedWhileHidden = false
  /** The name of this song on the disk. This tab holds the lock on it. */
  private id: string | undefined
  /** A read-only tab still needs to find the same source on its next reload. */
  private source: string | undefined
  /** What is on the disk under this name. */
  private saved: Kept | undefined
  /** The latest submitted write. It may still abort. */
  private writing: Kept | undefined
  /** Every write without an answer yet. Any of them can be what the next page finds. */
  private readonly queue = new Set<Kept>()
  /** The connection closed since the last write, and the disk may have lost the song. */
  private lost = false
  /** An earlier state to be stored with the next save. */
  private proven: Kept | undefined
  private checked = 0
  private dirty = false
  private advancing = false
  private pressed = false
  /** A long recording came while a dial was held, and is stored when that is let go. */
  private saveAfterDrag = false
  private timer: number | undefined
  /** Milliseconds that the last save took. */
  private cost = 0

  /** Listens before the desk is there, because a desk closes itself when the page goes. */
  constructor(private readonly page: Window & typeof globalThis = window) {
    page.addEventListener('pagehide', () => this.save(true))
    page.document.addEventListener('visibilitychange', () => {
      if (page.document.hidden) return this.save()
      this.savedWhileHidden = false
      // A hidden tab does not repeat a failed write, see `failed`.
      if (this.dirty) this.plan()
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

  /** Look for this tab's song, or a closed tab's on a fresh visit. While the
   * disk is slow, resolve startNew only on an explicit choice. The signal
   * closes that offer if the song arrives first.
   *
   * `engine` is what the page cannot open without. Its error stays on screen until a
   * reload, so no offer may cover it, and another tab can have the song meanwhile. */
  async find(
    startNew?: (signal: AbortSignal) => Promise<void>,
    engine: Promise<unknown> = Promise.resolve(),
  ) {
    engine.catch(() => this.letGo())
    const { mine, copies, visited } = this.drafts()
    const search = this.search(mine, copies).then(
      () => 'done' as const,
      () => 'failed' as const,
    )
    let result = await Promise.race([
      search,
      new Promise<'slow'>(resolve => this.page.setTimeout(() => resolve('slow'), patience)),
    ])
    const expected = !!mine || visited || copies.size > 0
    const available = () => this.found.some(item => item.copies.length)
    // A full preset store or a browser that denies session storage can leave
    // no marker at all. Only a completed read can establish a first visit.
    // A score waiting for audio on disk is not ready to open either.
    const tabDraft = mine && this.found.find(item => item.draft?.id === mine)?.draft
    if (result === 'slow' && startNew && (!tabDraft || incomplete(tabDraft))) {
      const offer = new AbortController()
      const ask = async () => {
        await engine
        // The song can arrive while the engine still compiles.
        if (!offer.signal.aborted) await startNew(offer.signal)
        return 'new' as const
      }
      const answer = await Promise.race([search, ask()])
      offer.abort()
      if (answer === 'new') return this.letGo()
      result = answer
    }
    this.unreadable = !available() && (!!mine || (expected && result !== 'done'))
    const rank = ({ copies: [first] }: Found) => (first?.id === mine ? Infinity : (first?.used ?? 0))
    this.found.sort((a, b) => rank(b) - rank(a))
  }
  /** This page opens no saved song. A late read must never replace a new desk, and
   * without the locks another tab can open what this one has found. */
  private letGo() {
    this.started = true
    for (const song of this.found.splice(0)) song.release?.()
  }
  /** A closing tab might never get a database connection. Give every such tab
   * its own name so that it cannot replace another tab's unsaved song. */
  private drafts() {
    let mine = this.tabValue(key)
    let visited = false
    const copies = new Map<string, Draft>()
    const read = (text: string | null, expected?: string) => {
      if (!text) return
      try {
        // Older temporary copies in session storage had no id or timestamp.
        const {
          id = songId(),
          used = 0,
          song,
          other,
          held,
          otherHeld,
          stored,
          soundsAt,
          expectedRecordings,
        } = JSON.parse(text)
        if (typeof id !== 'string' || !id || (expected && id !== expected) || !Number.isFinite(used)) return
        if (typeof song !== 'string' || (other !== undefined && typeof other !== 'string')) return
        const existing = copies.get(id)
        const draft = {
          id,
          used,
          song,
          other,
          stored,
          soundsAt,
          expectedRecordings,
          held: unpack(held),
          otherHeld: unpack(otherHeld),
        }
        // One store might have room for only the scores. At equal timestamps,
        // prefer the copy with more recordings, whichever store it came from.
        if (
          existing &&
          (existing.used > used || (existing.used === used && recorded(existing) >= recorded(draft)))
        )
          return
        copies.set(id, draft)
        if (!expected && !mine) mine = id
      } catch {
        // A broken temporary copy must not hide a good one on disk.
      }
    }
    read(this.tabValue(pending), mine || undefined)
    try {
      const store = this.page.localStorage
      const prefix = pending + '.'
      if (mine) read(store.getItem(prefix + mine), mine)
      else {
        visited = store.getItem(key) === '1'
        for (let i = 0; i < store.length; i++) {
          const name = store.key(i)
          if (name?.startsWith(prefix)) read(store.getItem(name), name.slice(prefix.length))
        }
      }
    } catch {
      // Session storage may still have the song.
    }
    return { mine, copies, visited }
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
      const found = this.found.find(candidate => candidate.draft?.id === id)
      const release = found ? found.release : await this.claim(id, options(id))
      if (this.started) return release?.()
      if (!release && id !== mine && !found && this.page.navigator.locks) return
      // A failed or stalled read must leave its lock where restore can release it.
      const waiting = found ?? { release, newest: undefined, copies: [], checkedDisk: false }
      if (!found) this.found.push(waiting)
      // Read it once it is held, so that the last words of a closing tab are in it.
      const read = db.transaction(stores)
      const records = await Promise.all(
        stores.map(name => done<Kept | undefined>(read.objectStore(name).get(id))),
      )
      if (this.started) return
      const newest = records[0]
      const copies = records.filter(copy => copy !== undefined)
      let draft = found?.draft
      if (draft && newest) draft = complete(draft, newest)
      // A page can disappear after a commit but before its completion callback.
      if (draft && (!newest || draft.used > newest.used)) copies.unshift(draft)
      this.found[this.found.indexOf(waiting)] = { release, newest, copies, draft, checkedDisk: true }
    }
    // A missing song in this tab must never silently open a different project.
    if (mine) return look(mine)
    // An early close can leave a draft with no corresponding database row.
    // Check it under its lock before taking ownership, even in a fresh tab.
    for (const { draft, checkedDisk } of this.found) {
      if (this.started) return
      if (draft && !checkedDisk) await look(draft.id)
    }
    // Only the whole record tells when a song was last used. All of them with their recordings
    // can be more than the memory holds, so read one at a time and keep no more than its time.
    // An index on the time would need a new version of the database, which the page of an
    // earlier release could not open any more.
    const songs = () => db.transaction('songs').objectStore('songs')
    const unread = new Set((await done(songs().getAllKeys())).map(String).filter(id => !drafts.has(id)))
    const closed: Pick<Kept, 'id' | 'used'>[] = []
    while (!this.started) {
      // A song that another tab has open stays unread. That tab can close during the search.
      const open = await this.locked()
      const id = [...unread].find(name => !open.has(`${key}:${name}`))
      if (id === undefined) break
      unread.delete(id)
      const song = await done<Kept | undefined>(songs().get(id))
      if (song) closed.push({ id, used: song.used })
    }
    closed.sort((a, b) => b.used - a.used)
    for (const { id, used } of closed) {
      // This page opens the newest one only. A draft can be newer than all closed songs.
      if (this.started || this.found.some(({ copies: [first] }) => first && first.used >= used)) break
      await look(id)
    }
  }
  /** The locks that all tabs hold at this moment. None without Web Locks. It only saves
   * reading, as `claim` decides who may open a song. */
  private async locked() {
    const held = (await this.page.navigator.locks?.query())?.held ?? []
    return new Set(held.map(({ name }) => name))
  }

  /** Try one version only. A broken file must never select an older song by itself. */
  readonly restore = (documents: MusicDocuments) => {
    this.started = true
    this.source = this.id = this.saved = this.proven = undefined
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
    if (copy === found.draft && incomplete(found.draft)) {
      // Never let the first autosave replace a good take with a score-only
      // draft. Keep the original and its draft together under their old ID.
      found.release?.()
      documents.saveState = 'Score only'
      this.dirty = true
      return
    }
    // An explicitly recovered copy starts a new song on its first edit. Never
    // promote it over the failed record on an idle save or when leaving the page.
    if (copy !== found.newest && copy !== found.draft) {
      found.release?.()
      return
    }
    // The copy of a song that another tab has open gets a name of its own later.
    if (copy === found.newest) this.source = copy.id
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
    choose?: (failure: 'read' | 'open' | 'recordings', earlier?: number) => Promise<'copy' | 'score' | 'new'>,
  ) {
    const first = this.found.find(item => item.copies.length)
    if (!first && this.unreadable && choose) {
      this.started = true
      for (const song of this.found.splice(0)) song.release?.()
      if ((await choose('read')) !== 'new') throw Error('The saved song could not be read.')
    }
    if (choose && first?.draft && first.copies[0] === first.draft && incomplete(first.draft)) {
      // A late database read must not change the choices under the musician.
      this.started = true
      const choice = await choose('recordings', first.newest?.used)
      if (choice !== 'score') {
        for (const song of this.found.splice(0)) song.release?.()
        if (choice === 'copy' && first.newest) {
          // Open the committed score with its own audio as a detached copy.
          this.found.push({
            copies: first.copies.slice(1),
            newest: undefined,
            checkedDisk: false,
            release: undefined,
          })
        }
      }
    }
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
    const opened = this.id ?? this.source
    if (opened !== undefined) this.remember(opened)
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
    const listen = () => watchHeldSounds(project.scene, this.arrived)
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
  /** Other edits can wait for their save, as a page that goes away writes them to a draft. A long
   * recording has no room there, and a browser drops a large write that is on its way when the
   * page reloads. So it goes to the disk as soon as it is there, not after the usual pause. */
  private readonly arrived = () => {
    this.changed()
    const { db, desk, saved, queue } = this
    const disks = saved ? [saved, ...queue] : [...queue]
    const sounds = [...(desk?.documents.sounds?.values() ?? [])].filter(
      sound => !disks.some(disk => has(disk, sound)),
    )
    if (!db || fits(sounds, earlySaveBytes)) return
    this.hurry()
  }
  private hurry() {
    idle(() => {
      this.saveAfterDrag = this.pressed
      if (!this.saveAfterDrag) this.save()
    })
  }
  private press(down: boolean) {
    this.pressed = down
    if (this.dirty) this.plan()
    if (!down && this.saveAfterDrag) this.hurry()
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
    // A write that is still under way can win or fail, so a draft fits all these records.
    const queued = [...this.queue].filter(write => write !== kept)
    const disks = this.saved ? [this.saved, ...queued] : queued
    const stored = disks.map(disk => ({ used: disk.used, sounds: places(kept, disk) }))
    const sounds = [held, otherHeld].flatMap(shelf => [...(shelf?.values() ?? [])])
    const fresh = sounds.filter(sound => !this.saved || !disks.every(disk => has(disk, sound)))
    // All recordings, or else those that the disk does not have, or else the scores alone.
    const copies = [sounds, fresh, []]
      .filter((packed, n, all) => fits(packed) && packed.length !== all[n - 1]?.length)
      .map(packed => ({ packed, text: '' }))
    const put = (storage: 'sessionStorage' | 'localStorage', name: string) => {
      for (const copy of copies) {
        const { packed } = copy
        copy.text ||= JSON.stringify({
          id,
          used,
          song,
          other,
          stored,
          expectedRecordings: sounds.length,
          held: pack(held, packed),
          otherHeld: pack(otherHeld, packed),
        })
        try {
          this.page[storage].setItem(name, copy.text)
          this.temporary = kept
          // Whether nothing at all is missing from this copy.
          return packed === sounds || (!this.lost && packed.length >= fresh.length)
        } catch {
          // A full store may still take less, and a disabled one leaves the other.
        }
      }
      return false
    }
    const named = this.remember(id)
    const tab = put('sessionStorage', pending)
    // Replacing a large draft can make room for a fork's new tab ID.
    if (!named && this.temporary === kept) this.remember(id)
    const saved = shared && put('localStorage', pending + '.' + id)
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
      if (!keepTab) this.page.sessionStorage.removeItem(pending)
    } catch {
      // Tab storage can be disabled independently.
    }
    try {
      this.page.localStorage.removeItem(pending + '.' + this.id)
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
        // Undo of the very first edit can retire the only draft of this ID.
        // Never drop a marker that still points at a recovered original.
        if (this.temporary?.id === id && this.tabValue(key) === id) this.remember('')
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
        // Undo can match an outstanding write, but a later failed edit has
        // already left a newer draft. Supersede it even if the write aborts.
        !(this.writing && this.temporary && this.temporary.used > this.writing.used) &&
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
        this.queue.delete(kept)
        if (this.writing !== kept) return
        this.writing = undefined
        this.dirty = true
        // A full disk, for instance. The tab may still have room.
        this.failed(snapshot)
      }
      write.oncomplete = () => {
        this.queue.delete(kept)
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
      this.queue.add(kept)
      this.dirty = false
      this.savedWhileHidden = this.page.document.hidden
      if (!this.temporary) this.remember(id)
      try {
        this.page.localStorage.setItem(key, '1')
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
      this.page.sessionStorage.setItem(key, id)
      return true
    } catch {
      // The next tab can also find the newest closed song on disk.
      return false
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
    const request = this.page.indexedDB.open(key, 1)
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
    this.queue.clear()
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
      this.page.navigator.locks.request(`${key}:${id}`, options, hold).catch(() => resolve(undefined))
    })
  }
}
