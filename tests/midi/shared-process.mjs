import { test as run } from 'node:test'

/** Test files can share a process, and each of them bundles the elements it
 * needs. A bundle with this banner defines them in a registry of its own. */
export const ownElements = {
  js: 'const customElements = (own => ({ define: (name, element) => void own.set(name, element), get: name => own.get(name) }))(new Map());',
}
export const memory = () => {
  const items = new Map()
  return {
    items,
    getItem: key => items.get(key) ?? null,
    setItem: (key, text) => { items.set(key, String(text)) },
  }
}
class StorageEvent extends Event {
  constructor(type, { key = null } = {}) { super(type); this.key = key }
}
const names = ['window', 'StorageEvent', 'localStorage']
const put = (name, get) => Object.defineProperty(globalThis, name, { configurable: true, get })
/** Without storage, reading it throws, as in a browser that blocks it. */
export const useStorage = storage => put('localStorage', () => {
  if (storage) return storage
  throw new DOMException('Blocked', 'SecurityError')
})
/** A test with only the parts of a browser that the preset library uses. The
 * next file in this process finds the globals as they were. */
export const browserTest = ready => (name, body) => run(name, async t => {
  const saved = names.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  const window = new EventTarget(), storage = memory()
  put('window', () => window)
  put('StorageEvent', () => StorageEvent)
  useStorage(storage)
  try {
    ready(storage)
    await body(t)
  } finally {
    for (const [key, was] of saved) if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]
  }
})
