import { validTrack, type Track } from '@waterfallsim/studio/scene/pathfinder'

// One object per scene. A single IndexedDB put replaces the old path atomically,
// with room for full frame precision without using the desktop settings quota.
function transaction<T>(mode: IDBTransactionMode, run: (paths: IDBObjectStore) => IDBRequest<T>) {
  // A stalled storage service must not hold the tour at an exit forever.
  // Ignore late read results so they cannot change cameras mid-transition.
  let timer: ReturnType<typeof setTimeout> | undefined
  return new Promise<T>((resolve, reject) => {
    if (mode === 'readonly') timer = setTimeout(() => reject(Error('Path read timed out')), 2000)
    const open = indexedDB.open('waterfall:pathfinder', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('paths')
    open.onblocked = () => reject(Error('Path storage is busy'))
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('paths', mode)
        const request = run(tx.objectStore('paths'))
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => resolve(request.result)
      } catch (error) { reject(error) }
      finally { db.close() }
    }
  }).finally(() => clearTimeout(timer))
}

// The timeline only needs the names, even for a tour with hundreds of stops.
export async function recordedScenes() {
  const keys = await transaction('readonly', paths => paths.getAllKeys())
  return new Set(keys.filter((key): key is string => typeof key === 'string' && !unreadable.has(key)))
}
async function access(scene: string, save?: Track) {
  if (save) {
    await transaction('readwrite', paths => paths.put(save, scene))
    return save
  }
  const value: unknown = await transaction('readonly', paths => paths.get(scene))
  if (value === undefined || validTrack(value)) return value
  throw Error('Unreadable path')
}

// The live window, tour editor, scrub monitor and player share the same read.
// A late read may populate its own slot, but never selects a scene or a camera.
type Entry = { pending: boolean; path: Track | undefined; ready: Promise<Track | undefined> }
const recent = new Map<string, Entry>()
const unreadable = new Set<string>()
// Looking at other stops in the editor must not evict either live camera.
let showing: string | undefined, coming: string | undefined
export function keepPaths(scene?: string, next?: string) {
  showing = scene
  coming = next
}
export const pathChanges = new EventTarget()
export function scenePath(scene: string, save?: Track) {
  if (save && !validTrack(save)) return Promise.reject(Error('Invalid recording'))
  const old = recent.get(scene)
  if (old && !save) return old.ready
  const ready = access(scene, save)
  // The take has already finished in memory. Reopening the scene before
  // its transaction commits must not play the previous recording first.
  const slot: Entry = { pending: !save, path: save, ready }
  recent.delete(scene)
  recent.set(scene, slot)
  if (recent.size > 8) {
    for (const key of recent.keys()) if (key !== showing && key !== coming) {
      recent.delete(key)
      break
    }
  }
  ready.then(path => {
    slot.pending = false
    slot.path = path
    if (recent.get(scene) === slot && (unreadable.delete(scene) || save)) pathChanges.dispatchEvent(new Event('change'))
  }, () => {
    slot.pending = false
    if (recent.get(scene) !== slot) return
    if (old) recent.set(scene, old)
    else if (!save) {
      unreadable.add(scene)
      pathChanges.dispatchEvent(new Event('change'))
    } else recent.delete(scene)
  })
  return ready
}
export function savedPath(scene?: string) {
  if (!scene) return
  const slot = recent.get(scene)
  if (slot) return slot.path
  void scenePath(scene).catch(() => {})
}

export function pathPending(scene: string) {
  savedPath(scene)
  return recent.get(scene)?.pending
}
