const storageKey = 'waterfallsim.recovery'

/** A tab that crashes never gets to run pagehide. Leave one recent scene
 * for that case, scoped to this tab and this page. The snapshot is the same
 * one used for an update. It contains no broadcast settings or credentials. */
export class CrashCheckpoint {
  private last: { at: number; streaming: boolean; cue: object | undefined } | undefined
  private restored: number | undefined
  get streaming() { return this.last?.streaming }

  save(snapshot: () => string, streaming: boolean, cue?: object, now = Date.now()) {
    // A tour resumes automatically. Give it time to prove it can run
    // before saving it again. A new broadcast always requires a click.
    if (!streaming && this.restored !== undefined && now >= this.restored && now - this.restored < 30_000) return
    const { last } = this
    // A short tour can visit several places in fifteen seconds. Keep the
    // new stop promptly, without serializing at frame rate on rapid cuts.
    const interval = cue !== last?.cue ? 1000 : cue ? 5000 : 15_000
    if (last && last.streaming === streaming && now >= last.at && now - last.at < interval) return
    this.last = { at: now, streaming, cue }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ at: now, page: location.href, scene: snapshot(), streaming }))
    } catch {
      // Storage may be unavailable or full. Never hold up a live stream.
    }
  }

  readonly clear = () => {
    this.last = undefined
    this.restored = undefined
    try { sessionStorage.removeItem(storageKey) } catch { /* Storage disabled. */ }
  }

  take(now = Date.now()): { scene: string; streaming: boolean } | undefined {
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (!saved) return
      // Consume before restoring. A scene that crashes again cannot loop.
      sessionStorage.removeItem(storageKey)
      const { at, page, scene, streaming } = JSON.parse(saved)
      if (page === location.href && Number.isFinite(at) && now >= at && now - at < 30 * 60_000 && typeof scene === 'string') {
        this.restored = now
        return { scene, streaming: streaming === true }
      }
    } catch { /* A broken or inaccessible checkpoint is no reason to stop startup. */ }
  }
}
