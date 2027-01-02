/** IndexedDB and Web Locks in memory, as far as the history needs them. One
 * disk serves any number of tabs. Each tab has a session storage of its own. */
const order = (a, b) => {
  if (!Array.isArray(a)) return a < b ? -1 : a > b ? 1 : 0
  for (let i = 0; i < a.length; i++) if (order(a[i], b[i])) return order(a[i], b[i])
  return 0
}
const failure = (name) => Object.assign(Error(name), { name })
const IDBKeyRange = { bound: (lower, upper) => ({ lower, upper }) }

export class Disk {
  /** Records by store, then by key as text. */
  stores = undefined
  /** Bytes that fit on it. */
  size = Infinity
  locks = new Map()
  /** Open connections to the database, of all tabs. */
  connections = new Set()
  closedConnections = 0
  turn = Promise.resolve()
  /** Called with the store and the keys of all records that one answer hands to a page. */
  onread = undefined

  get used() {
    return [...(this.stores?.values() ?? [])].flatMap((rows) => [...rows.values()]).reduce((sum, row) => sum + JSON.stringify(row).length, 0)
  }
  rows(name) {
    return [...this.stores.get(name).values()]
  }
  /** Change a record behind the back of every tab. */
  put(name, value) {
    this.stores.get(name).set(JSON.stringify(name === 'steps' ? [value.session, value.id] : value.id), structuredClone(value))
  }

  /** Close every connection as the browser does it, when it clears or loses the data. */
  drop({ erase = false } = {}) {
    if (erase) this.stores = undefined
    for (const db of [...this.connections]) {
      this.connections.delete(db)
      db.onclose?.()
    }
  }

  tab(memory = new Map()) {
    const disk = this, mine = new Set()
    const sessionStorage = {
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => void memory.set(key, value),
      removeItem: key => void memory.delete(key),
    }
    const hold = async (name, work, lock = { name }) => {
      disk.locks.set(name, lock)
      const release = () => { if (disk.locks.get(name) === lock) disk.locks.delete(name); mine.delete(release) }
      mine.add(release)
      try { return await work(lock) } finally { release() }
    }
    const locks = {
      query: async () => ({ held: [...disk.locks.values()].map(({ name }) => ({ name })) }),
      async request(name, { ifAvailable = false, signal }, work) {
        if (ifAvailable && disk.locks.has(name)) return work(null)
        while (disk.locks.has(name)) {
          await new Promise((resolve) => setTimeout(resolve, 5))
          if (signal?.aborted) throw signal.reason
        }
        return hold(name, work)
      },
    }
    const indexedDB = {
      open() {
        const request = {}
        setTimeout(() => {
          if (!disk.stores) {
            disk.stores = new Map()
            request.result = { createObjectStore: (name) => void disk.stores.set(name, new Map()) }
            request.onupgradeneeded()
          }
          const db = {
            transaction(_names, mode) {
              if (!disk.connections.has(db)) throw failure('InvalidStateError')
              return transaction(disk, mode)
            },
            close() {
              disk.closedConnections++
              disk.connections.delete(db)
            },
          }
          request.result = db
          disk.connections.add(db)
          request.onsuccess()
        })
        return request
      },
    }
    return { sessionStorage, memory, navigator: { locks }, indexedDB, IDBKeyRange, close: () => { for (const release of [...mine]) release() } }
  }
}

/** One after the other. Writes reach the disk together, or not at all. */
function transaction(disk, mode = 'readonly') {
  const jobs = [], self = { error: null, commit() {} }
  let stores
  const ask = (work) => {
    const request = { result: undefined }
    jobs.push(() => { request.result = work(); request.onsuccess?.({ target: request }) })
    return request
  }
  self.objectStore = (name) => {
    const rows = () => stores.get(name)
    const within = (range) => [...rows()].filter(([key]) => order(JSON.parse(key), range.lower) >= 0 && order(JSON.parse(key), range.upper) <= 0)
    const sorted = (found) => found.sort(([a], [b]) => order(JSON.parse(a), JSON.parse(b)))
    return {
      get: (key) => ask(() => {
        disk.onread?.(name, [key])
        return structuredClone(rows().get(JSON.stringify(key)))
      }),
      getAll: (range) => ask(() => {
        const found = sorted(range ? within(range) : [...rows()])
        disk.onread?.(name, found.map(([key]) => JSON.parse(key)))
        return found.map(([, row]) => structuredClone(row))
      }),
      getAllKeys: () => ask(() => sorted([...rows()]).map(([key]) => JSON.parse(key))),
      put(value) {
        const row = structuredClone(value)
        return ask(() => void rows().set(JSON.stringify(name === 'steps' ? [row.session, row.id] : row.id), row))
      },
      delete: (key) => ask(() => {
        if (key?.lower) for (const [found] of within(key)) rows().delete(found)
        else rows().delete(JSON.stringify(key))
      }),
    }
  }
  disk.turn = disk.turn.then(async () => {
    stores = mode === 'readwrite' ? new Map([...disk.stores].map(([name, rows]) => [name, new Map(rows)])) : disk.stores
    try {
      do {
        for (let job = jobs.shift(); job; job = jobs.shift()) job()
        await new Promise((resolve) => setTimeout(resolve))
      } while (jobs.length)
      if (mode !== 'readwrite') return self.oncomplete?.()
      const before = disk.stores, had = disk.used
      disk.stores = stores
      if (disk.used > disk.size && disk.used > had) {
        disk.stores = before
        throw failure('QuotaExceededError')
      }
      self.oncomplete?.()
    } catch (error) {
      self.error = error
      self.onabort?.()
    }
  })
  return self
}
