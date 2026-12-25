import type { SavedHistory, SavedStep } from '../sim/edit-history'
import type { Settings } from '../sim/settings'

/** One tab's session, without its steps. */
export interface Session extends SavedHistory {
  readonly id: string
  readonly used: number
  /** The link it was opened with, so a reload does not follow it again. */
  readonly link: string
  /** The listener's own volume. */
  readonly ceiling: number | undefined
}
/** What recipes had set by a step, and nobody by hand. It is `null` if that is
 * the same as by the step before. An earlier version did not say. */
export type StoredStep = SavedStep & { readonly given?: Partial<Settings> | null }
export interface Kept {
  readonly session: Session
  readonly steps: readonly StoredStep[]
}
type Row = StoredStep & { readonly session: string }

const key = 'waterfall:history'
const most = 5, days = 30
const lockName = (id: string) => `${key}:${id}`

const done = <T,>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
const all = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity])

async function connect() {
  const request = indexedDB.open(key, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('sessions', { keyPath: 'id' })
    request.result.createObjectStore('steps', { keyPath: ['session', 'id'] })
  }
  return done(request)
}
/** Hold a session for as long as this page is open. A page that is just
 * going away, as on a reload, gets a moment to let go of it. */
function claim(id: string) {
  return new Promise<boolean>((resolve) => {
    navigator.locks.request(lockName(id), { signal: AbortSignal.timeout(500) }, () => {
      resolve(true)
      return new Promise(() => undefined)
    }).catch(() => resolve(false))
  })
}

/** Keeps the steps of this tab in the browser. Each tab has a session of its
 * own, and a reload finds it again. */
export class HistoryStore {
  private constructor(private readonly db: IDBDatabase, readonly id: string) {
    // Another tab may need a newer version of the database.
    db.onversionchange = () => db.close()
  }

  /** The session this tab had, if there is one, and the place to go on
   * saving it. Fails where the browser keeps nothing. */
  static async open(): Promise<{ store: HistoryStore; kept: Kept | undefined }> {
    const db = await connect()
    const last = sessionStorage.getItem(key)
    let kept: Kept | undefined, mine = false
    if (last) {
      const read = db.transaction(['sessions', 'steps'])
      const [session, steps, free] = await Promise.all([
        done<Session | undefined>(read.objectStore('sessions').get(last)), done<Row[]>(read.objectStore('steps').getAll(all(last))),
        // A duplicated tab starts with a copy of the other one's session.
        claim(last),
      ])
      if (session) kept = { session, steps }
      mine = free
    }
    const id = mine && last ? last : crypto.randomUUID()
    if (!mine) await claim(id)
    sessionStorage.setItem(key, id)
    const store = new HistoryStore(db, id)
    void store.tidy().catch(() => undefined)
    return { store, kept }
  }

  /** Save under a new name from here on, and leave what is stored as it is. */
  async renew() {
    const id = crypto.randomUUID()
    await claim(id)
    sessionStorage.setItem(key, id)
    return new HistoryStore(this.db, id)
  }

  /** Save what is new. `whole` replaces everything there was. */
  save(session: Omit<Session, 'id' | 'used'>, put: readonly StoredStep[], drop: readonly number[], whole = false) {
    return new Promise<void>((resolve, reject) => {
      const write = this.db.transaction(['sessions', 'steps'], 'readwrite')
      write.oncomplete = () => resolve()
      write.onerror = write.onabort = () => reject(write.error)
      const steps = write.objectStore('steps')
      if (whole) steps.delete(all(this.id))
      for (const id of drop) steps.delete([this.id, id])
      for (const step of put) steps.put({ ...step, session: this.id } satisfies Row)
      write.objectStore('sessions').put({ ...session, id: this.id, used: Date.now() } satisfies Session)
      // The page may be on its way out.
      write.commit()
    })
  }

  /** Tabs that closed can be opened again, so the last few stay a while. */
  private async tidy() {
    const { held = [] } = await navigator.locks.query()
    const open = new Set(held.map(({ name }) => name))
    const read = this.db.transaction('sessions').objectStore('sessions')
    const closed = (await done<Session[]>(read.getAll())).filter(({ id }) => !open.has(lockName(id))).sort((a, b) => b.used - a.used)
    const old = closed.filter(({ used }, i) => i >= most || Date.now() - used > days * 86_400_000)
    if (!old.length) return
    const write = this.db.transaction(['sessions', 'steps'], 'readwrite')
    for (const { id } of old) {
      write.objectStore('sessions').delete(id)
      write.objectStore('steps').delete(all(id))
    }
  }
}
