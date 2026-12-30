import { validTrack, type Track } from '@waterfallsim/studio/scene/pathfinder'

// One object per scene. A single IndexedDB put replaces the old path atomically,
// with room for full frame precision without using the desktop settings quota.
function transaction<T>(mode: IDBTransactionMode, run: (paths: IDBObjectStore) => IDBRequest<T>) {
  // A stalled storage service must not hold the tour at an exit forever.
  // Ignore late read results so they cannot change cameras mid-transition.
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false
  return new Promise<T>((resolve, reject) => {
    if (mode === 'readonly') timer = setTimeout(() => reject(Error('Path read timed out')), 2000)
    const open = indexedDB.open('waterfall:pathfinder', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('paths')
    open.onblocked = () => {
      closed = true
      reject(Error('Path storage is busy'))
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        // A blocked open can still succeed after its caller saw a failure.
        if (closed) return
        const tx = db.transaction('paths', mode)
        const request = run(tx.objectStore('paths'))
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => resolve(request.result)
      } catch (error) { reject(error) }
      finally { db.close() }
    }
  }).finally(() => {
    closed = true
    clearTimeout(timer)
  })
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
type Entry = {
  state: 'reading' | 'writing' | 'saved' | 'failed'
  path: Track | undefined
  ready: Promise<Track | undefined>
}
const recent = new Map<string, Entry>()
const unreadable = new Set<string>()
/** Recordings that a reload would lose: still being written, or refused by storage. */
export const unsavedPaths = new Map<string, Track>()
// Looking at other stops in the editor must not evict either live camera.
let showing: string | undefined, coming: string | undefined
function revisit(scene: string) {
  // Another tab can replace a take or fill an empty slot. Share any reads
  // already in flight and never discard an optimistic local recording.
  const state = recent.get(scene)?.state
  if (state === 'saved' || state === 'failed') recent.delete(scene)
}
export function keepPaths(scene?: string, next?: string) {
  // Use one lookup through the whole join, including arrival.
  if (scene && scene !== showing && scene !== coming) revisit(scene)
  if (next && next !== showing && next !== coming) revisit(next)
  showing = scene
  coming = next
}
export function openScenePath(scene: string) {
  revisit(scene)
  return scenePath(scene)
}
export const pathChanges = new EventTarget()
export function scenePath(scene: string, save?: Track) {
  if (save && !validTrack(save)) return Promise.reject(Error('Invalid recording'))
  const old = recent.get(scene)
  if (old && !save) return old.ready
  const ready = access(scene, save)
  if (save) unsavedPaths.set(scene, save)
  // The take has already finished in memory. Reopening the scene before
  // its transaction commits must not play the previous recording first.
  const slot: Entry = { state: save ? 'writing' : 'reading', path: save, ready }
  recent.delete(scene)
  recent.set(scene, slot)
  if (recent.size > 8) {
    for (const key of recent.keys()) if (key !== showing && key !== coming) {
      recent.delete(key)
      break
    }
  }
  ready.then(path => {
    if (save && unsavedPaths.get(scene) === save) unsavedPaths.delete(scene)
    slot.state = 'saved'
    slot.path = path
    if (recent.get(scene) === slot && (unreadable.delete(scene) || save)) pathChanges.dispatchEvent(new Event('change'))
  }, () => {
    slot.state = 'failed'
    if (recent.get(scene) !== slot) return
    // A previous optimistic take may itself have failed. In that case a
    // fresh read is the only reliable source for the last committed path.
    if (old?.state === 'saved') recent.set(scene, old)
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
  return recent.get(scene)?.state === 'reading'
}
