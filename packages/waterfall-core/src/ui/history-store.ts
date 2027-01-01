import type { SavedHistory, SavedStep } from '@waterfallsim/studio/scene/edit-history'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** What a list tells about a session, so that its steps can stay on the disk. */
export interface SessionSummary {
  readonly steps: number
  /** The names of its scenes, the newest first. */
  readonly scenes: readonly string[]
  /** When its newest step was made. */
  readonly last: number
  /** About how much room it takes. */
  readonly bytes: number
}
/** One tab's session, without its steps. */
export interface Session extends SavedHistory {
  readonly id: string
  readonly used: number
  /** The link it was opened with, so a reload does not follow it again. */
  readonly link: string
  /** The listener's own volume. */
  readonly ceiling: number | undefined
  /** Versions before 1.10 left it out. */
  readonly summary?: SessionSummary
}
/** What recipes had set by a step, and nobody by hand. It is `null` if that is
 * the same as by the step before. An earlier version did not say. */
export type StoredStep = SavedStep & { readonly given?: Partial<Settings> | null }
export interface Kept {
  readonly session: Session
  readonly steps: readonly StoredStep[]
}
/** A session that this tab does not work in. */
export interface EarlierSession extends SessionSummary {
  readonly id: string
  /** Another tab has it open. */
  readonly open: boolean
}
type Row = StoredStep & { readonly session: string }
/** What the summary needs of a step. */
type Note = Pick<SavedStep, 'at'> & { readonly scene: string | undefined; readonly bytes: number }

const key = 'waterfall:history'
/** Room for all sessions together. An opened scene takes about 30 kB, an edit
 * less than one, so this is some hundred sessions. */
const room = 50_000_000
const day = 86_400_000
const lockName = (id: string) => `${key}:${id}`

const done = <T,>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
/** Resolves when it is on the disk. After an error, `write.error` is only set once it aborts. */
const written = (write: IDBTransaction) => new Promise<void>((resolve, reject) => {
  write.oncomplete = () => resolve()
  write.onabort = () => reject(write.error)
})
const quota = (error: unknown) => (error as DOMException | null)?.name === 'QuotaExceededError'
const all = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity])

async function connect() {
  const request = indexedDB.open(key, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('sessions', { keyPath: 'id' })
    request.result.createObjectStore('steps', { keyPath: ['session', 'id'] })
  }
  return done(request)
}
async function find(db: IDBDatabase, id: string): Promise<Kept | undefined> {
  const read = db.transaction(['sessions', 'steps'])
  const [session, steps] = await Promise.all([
    done<Session | undefined>(read.objectStore('sessions').get(id)), done<Row[]>(read.objectStore('steps').getAll(all(id))),
  ])
  return session && { session, steps }
}
/** Hold a session until the tab closes or calls the returned function. */
function claim(id: string, options: LockOptions = {}) {
  return new Promise<() => void>((resolve, reject) => {
    navigator.locks.request(lockName(id), options, () =>
      new Promise<void>((release) => resolve(release))).catch(reject)
  })
}
const note = (step: SavedStep): Note => ({ at: step.at, scene: step.visit?.scene, bytes: JSON.stringify(step).length })
/** The notes come in the order the steps were made. */
function summarize({ root, began }: SavedHistory, notes: Iterable<Note>): SessionSummary {
  const newest = [...notes].reverse()
  return {
    steps: newest.length,
    scenes: [...new Set([...newest.flatMap(({ scene }) => scene ?? []), root.scene])].slice(0, 20),
    last: newest.reduce((last, { at }) => Math.max(last, at), began),
    bytes: newest.reduce((sum, { bytes }) => sum + bytes, JSON.stringify(root).length),
  }
}
/** Whether a list can show it. */
const sound = ({ steps, scenes, last, bytes }: SessionSummary) =>
  [steps, last, bytes].every(Number.isFinite) && Array.isArray(scenes) && scenes.every((name) => typeof name === 'string')

/** Keeps the steps of this tab in the browser. Each tab has a session of its
 * own, and a reload finds it again. Those of closed tabs stay until there is
 * no room for them. */
export class HistoryStore {
  /** The steps that are stored, by their ids. */
  private readonly notes = new Map<number, Note>()
  /** Only the controller's full retry may trade a closed session for an edit. */
  private retry = false
  private revision = 0

  private constructor(private readonly db: IDBDatabase, readonly id: string, private readonly release: () => void) {
    // Another tab may need a newer version of the database.
    db.onversionchange = () => db.close()
  }

  /** The session this tab had, if there is one, and the place to go on
   * saving it. Fails where the browser keeps nothing. */
  static async open(): Promise<{ store: HistoryStore; kept: Kept | undefined }> {
    const db = await connect()
    let release: (() => void) | undefined
    try {
      const last = sessionStorage.getItem(key)
      // A duplicated tab starts with a copy of the other one's session. Read it
      // once it is held, as another tab could be removing it.
      // A reloading tab gets a moment to let go of the old name. A new
      // name has no competing owner. Even on a slow start it needs its lock
      // before another tab can see the session and offer to clear it.
      const mine = last ? await claim(last, { signal: AbortSignal.timeout(500) }).catch(() => undefined) : undefined
      release = mine
      const kept = last ? await find(db, last) : undefined
      const id = mine && last ? last : crypto.randomUUID()
      release ??= await claim(id)
      const store = new HistoryStore(db, id, release)
      if (mine) for (const step of kept?.steps ?? []) store.notes.set(step.id, note(step))
      sessionStorage.setItem(key, id)
      void store.tidy().catch(() => undefined)
      return { store, kept }
    } catch (error) {
      // A refused write or failed reload leaves no owner for the claim.
      release?.()
      db.close()
      throw error
    }
  }

  /** Save under a new name from here on. What is stored is an earlier session then. */
  async renew() {
    const id = crypto.randomUUID()
    const release = await claim(id)
    try {
      sessionStorage.setItem(key, id)
    } catch (error) {
      // The existing session still owns its name and the shared database.
      release()
      throw error
    }
    const store = new HistoryStore(this.db, id, release)
    this.revision++
    this.release()
    return store
  }

  /** Save what is new. `whole` replaces everything there was. */
  async save(session: Omit<Session, 'id' | 'used' | 'summary'>, put: readonly StoredStep[], drop: readonly number[], whole = false) {
    const revision = ++this.revision
    const { id, notes } = this
    if (whole) notes.clear()
    for (const step of drop) notes.delete(step)
    for (const step of put) notes.set(step.id, note(step))
    const row = { ...session, id, used: Date.now(), summary: summarize(session, notes.values()) } satisfies Session
    const save = (sessions: IDBObjectStore, steps: IDBObjectStore) => {
      if (whole) steps.delete(all(id))
      for (const step of drop) steps.delete([id, step])
      for (const step of put) steps.put({ ...step, session: id } satisfies Row)
      sessions.put(row)
    }
    // Space may already have come back by the time we retry.
    const write = this.db.transaction(['sessions', 'steps'], 'readwrite')
    const stored = written(write)
    save(write.objectStore('sessions'), write.objectStore('steps'))
    write.commit()
    try {
      await stored
    } catch (error) {
      if (!whole || !put.length || !this.retry || !quota(error)) throw error
      // Replace at most one closed session. If this write does not fit, the
      // transaction rolls back the deletion too, even for pre-summary records.
      for (const old of (await this.others()).reverse()) {
        if (revision !== this.revision) throw error
        const replaced = await this.whileClosed(old.id, ({ sessions, steps }) => {
          if (revision !== this.revision) return
          sessions.delete(old.id)
          steps.delete(all(old.id))
          save(sessions, steps)
        }, old.used)
        if (replaced && revision === this.revision) {
          this.retry = false
          return
        }
      }
      throw error
    }
    if (revision === this.revision) this.retry = false
  }

  /** Every other session that has steps, the newest first. */
  async list(): Promise<EarlierSession[]> {
    const { held = [] } = await navigator.locks.query()
    const open = new Set(held.map(({ name }) => name))
    const found = await Promise.all((await this.others()).map(async (session) => {
      const summary = await this.summary(session)
      return summary?.steps ? [{ ...summary, id: session.id, open: open.has(lockName(session.id)) }] : []
    }))
    return found.flat().sort((a, b) => b.last - a.last)
  }
  /** Wait until one of these is no longer open in a tab. */
  async closed(ids: readonly string[], signal: AbortSignal) {
    await Promise.race(ids.map((id) => navigator.locks.request(lockName(id), { mode: 'shared', signal }, () => undefined)))
  }
  read(id: string) {
    return find(this.db, id)
  }
  /** Forget a session. False if a tab has it open, or had it since it was `used`. */
  remove(id: string, used?: number) {
    return this.whileClosed(id, ({ sessions, steps }) => {
      sessions.delete(id)
      steps.delete(all(id))
    }, used)
  }
  /** Request one full retry for real edits. Merely opening a tab costs no history. */
  async makeRoom(error: unknown) {
    if (!quota(error) || !this.notes.size || this.retry) return false
    this.retry = true
    return true
  }

  /** Every session but this one, the one that was open last first. */
  private async others() {
    const sessions = await done<Session[]>(this.db.transaction('sessions').objectStore('sessions').getAll())
    return sessions.filter(({ id }) => id !== this.id).sort((a, b) => b.used - a.used)
  }
  /** Nothing if the record is damaged. */
  private async summary(session: Session) {
    try {
      const summary = session.summary ?? summarize(session, ((await find(this.db, session.id))?.steps ?? []).map(note))
      return sound(summary) ? summary : undefined
    } catch {
      return
    }
  }
  /** Change a session that no tab has open, and keep all of them from opening it meanwhile. */
  private whileClosed(id: string, change: (stores: { sessions: IDBObjectStore; steps: IDBObjectStore }) => void, used?: number) {
    return navigator.locks.request(lockName(id), { ifAvailable: true }, async (lock) => {
      if (!lock) return false
      const write = this.db.transaction(['sessions', 'steps'], 'readwrite')
      const sessions = write.objectStore('sessions'), now: IDBRequest<Session | undefined> = sessions.get(id)
      let same = false
      now.onsuccess = () => {
        same = used === undefined || now.result?.used === used
        if (same) change({ sessions, steps: write.objectStore('steps') })
      }
      await written(write)
      return same
    })
  }
  /** Once all sessions take too much room, the oldest go. The one that was
   * open last always stays, as its tab can be opened again. */
  private async tidy() {
    const kept: { session: Session; bytes: number }[] = []
    for (const session of await this.others()) {
      const summary = await this.summary(session)
      if (!summary) continue
      // Someone only looked.
      if (!summary.steps && Date.now() - session.used > day) await this.remove(session.id, session.used)
      else kept.push({ session, bytes: summary.bytes })
      if (summary.steps && !session.summary)
        await this.whileClosed(session.id, ({ sessions }) => void sessions.put({ ...session, summary } satisfies Session), session.used)
    }
    let total = kept.reduce((sum, { bytes }) => sum + bytes, 0)
    for (const { session, bytes } of kept.slice(1).reverse()) {
      if (total <= room) return
      if (await this.remove(session.id, session.used)) total -= bytes
    }
  }
}
