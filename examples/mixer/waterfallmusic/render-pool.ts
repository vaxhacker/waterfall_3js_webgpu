/** One renderer with a private cache. A request completes in order or fails
 * as a whole. Closing it must also retire late replies. */
export interface RenderLane<Job, Result> {
  readonly available: boolean
  onFailure?: (error: Error) => void
  /** May this renderer take more work without a cold cache transfer? */
  canReuse?(job: Job): boolean
  render(jobs: Job[], finish: (results: Result[]) => void): boolean
  close(): void
}

/** A live revision has at most one job per key. An unchanged job may
 * keep its result, even if its worker is still running. Returning undefined
 * from refresh stops speculation and lets the caller recheck the batch. */
export interface LiveRevision<Job> {
  refresh(): Job[] | undefined
  matches(previous: Job, next: Job): boolean
}

/** Run independent jobs on a bounded set of reusable renderers. Use a stable
 * key from a finite set (a voice, strip, etc.) to keep warm work on its owner.
 * The caller owns the revision check and the final atomic handover. */
export class RenderPool<Job, Result, Key> {
  private readonly lanes: RenderLane<Job, Result>[] = []
  private readonly owners = new Map<Key, RenderLane<Job, Result>>()
  private active: { cancel: (() => void) | undefined; wake: () => void } | undefined
  onFailure?: (error: Error) => void

  constructor(
    private readonly width: number,
    private readonly create: () => RenderLane<Job, Result>,
    private readonly key: (job: Job) => Key,
  ) {
    if (!Number.isSafeInteger(width) || width < 1) throw RangeError('Invalid render concurrency')
  }
  private lane(index: number) {
    const prior = this.lanes[index]
    if (prior) return prior
    const lane = this.create()
    lane.onFailure = error => {
      if (this.lanes.includes(lane)) this.fail(error)
    }
    this.lanes.push(lane)
    return lane
  }
  get available() {
    return this.lane(0).available
  }
  get busy() {
    return !!this.active
  }
  /** Poll once per edit tick. A new key can use an idle lane even when
   * the only outstanding job is slow. No queue is built on the setter. */
  wake() {
    this.active?.wake()
  }
  private dispose() {
    const active = this.active
    this.active = undefined
    this.owners.clear()
    for (const lane of this.lanes.splice(0)) lane.close()
    return active
  }
  close() {
    this.dispose()?.cancel?.()
  }
  private fail(error: Error) {
    const request = this.dispose()
    if (!request) return
    try {
      if (!this.onFailure) throw error
      this.onFailure(error)
    } finally {
      request.cancel?.()
    }
  }
  /** With a freshness predicate, stop issuing obsolete jobs as soon as
   * possible. Return just the completed subset, still in original order,
   * for the caller to revalidate. Never queue a second batch behind it. */
  render(
    jobs: Job[],
    finish: (results: Result[]) => void,
    cancel?: () => void,
    stale?: () => boolean,
    live?: LiveRevision<Job>,
  ) {
    if (!jobs.length || this.busy || !this.available) return false
    type Lane = RenderLane<Job, Result>
    type Entry = { key: Key; job: Job; order: number; passed?: boolean; result?: { value: Result } }
    let entries: Entry[] = []
    const running = new Map<Lane, Entry[]>()
    const queues = new Map<Lane, Entry[]>()
    const free: [Key, Entry[]][] = []
    // Keep unsent keys in arrival order across live revisions. Replacing a
    // value in this map updates its sound without moving it behind new edits.
    const waiting = live ? new Map<Key, Entry[]>() : undefined
    const blocked = new Set<Key>()
    const used = live ? new Set<Lane>() : undefined
    let remaining = 0
    let order = 0
    // A dial can change again before every reply. Let the warm renderer
    // serve one such turn ahead of an older unassigned key, then give that
    // key its turn even if the dial is still moving.
    const coldDue = (lane: Lane, queue: Entry[]) => {
      if (!used?.has(lane) || !free.length) return false
      const cold = free.at(-1)![1][0]!
      if (cold.order > queue.at(-1)!.order) return false
      if (cold.passed) return true
      cold.passed = true
      return false
    }
    // Serial edits can warm every key on one renderer. Once the cold work
    // is assigned, an idle peer can take one queued live key. Reserve an
    // idle owner's next job and never run two versions of a key at once.
    const borrow = (lane: Lane): [Key, Entry[]] | undefined => {
      if (!waiting) return
      for (const [key, group] of waiting) {
        if (blocked.has(key)) continue
        // An otherwise idle lane can pay to warm up. Once it has handled
        // work in this batch, avoid moving a second copy of dry audio just
        // before the original worker would have taken its own next job.
        if (used?.has(lane) && lane.canReuse?.(group[0]!.job) === false) continue
        const owner = this.owners.get(key)!
        const queue = queues.get(owner)!
        if (!running.has(owner) && queue.at(-1) === group[0]) continue
        const index = queue.indexOf(group[0]!)
        if (index < 0) continue
        queue.splice(index, 1)
        return [key, group]
      }
    }
    // Repartition only when the revision changes. A result belongs to its
    // entry, so a retired job cannot fill a new slot with obsolete audio.
    const arrange = (next: Job[]) => {
      const retain = new Map<Key, Entry>()
      if (live) {
        for (const entry of entries) if (entry.result) retain.set(entry.key, entry)
        for (const batch of running.values()) for (const entry of batch) retain.set(entry.key, entry)
      }
      queues.clear()
      free.length = remaining = 0
      const seen = live ? new Set<Key>() : undefined
      const groups = waiting ?? new Map<Key, Entry[]>()
      blocked.clear()
      entries = next.map(job => {
        const key = this.key(job)
        if (seen?.has(key)) throw RangeError('Duplicate live render key')
        seen?.add(key)
        const old = retain.get(key)
        if (old && live?.matches(old.job, job)) {
          groups.delete(key)
          return old
        }
        if (old && !old.result) blocked.add(key)
        remaining++
        const group = groups.get(key)
        if (live && group) {
          // Only unsent entries live in this map. Keep their place and
          // any turn they have already yielded across revisions.
          const queued = group[0]!
          queued.job = job
          return queued
        }
        const entry = { key, job, order: order++ }
        if (group) group.push(entry)
        else groups.set(key, [entry])
        return entry
      })
      if (seen) for (const key of groups.keys()) if (!seen.has(key)) groups.delete(key)
      const count = Math.min(this.width, groups.size - blocked.size + running.size)
      for (let i = this.lanes.length; i < count; i++) this.lane(i)
      for (const lane of this.lanes) queues.set(lane, [])
      for (const [key, group] of groups) {
        const owner = this.owners.get(key)
        if (owner) {
          const queue = queues.get(owner)!
          for (const entry of group) queue.push(entry)
        } else free.push([key, group])
      }
      for (const queue of queues.values()) queue.reverse()
      free.reverse()
    }
    arrange(jobs)
    const request = {
      cancel,
      wake: () => {
        if (live && running.size < this.width) dispatch(undefined)
      },
    }
    this.active = request
    let stopped = false
    // A tick can refresh the revision without a particular lane completing.
    const run = (lane: Lane | undefined, checkRevision: boolean) => {
      if (this.active !== request || (lane && running.has(lane))) return
      if (checkRevision && !stopped && stale?.()) {
        const next = running.size ? live?.refresh() : undefined
        if (next) {
          arrange(next)
          if (remaining) for (const peer of this.lanes) if (peer !== lane) dispatch(peer, false)
          if (this.active !== request) return
        } else stopped = true
      }
      // A fader can return to the installed sound. Once a successful
      // refresh has left only completed entries, any busy lane belongs
      // to a discarded revision. Retire its watchdog before handover.
      if (live && !stopped && !remaining && running.size && entries.every(entry => entry.result)) {
        for (const [key, owner] of this.owners) if (running.has(owner)) this.owners.delete(key)
        for (const retired of running.keys()) {
          this.lanes.splice(this.lanes.indexOf(retired), 1)
          running.delete(retired)
          retired.close()
        }
      }
      if (stopped || !remaining) {
        if (running.size) return
        this.active = undefined
        const results: Result[] = []
        for (const entry of entries) if (entry.result) results.push(entry.result.value)
        finish(results)
        return
      }
      if (!lane) return
      const queue = queues.get(lane)!
      // A single immutable batch can use its renderer's progress protocol.
      // Live work crosses the worker boundary one job at a time.
      const batch: Entry[] = []
      do {
        if (!queue.length || coldDue(lane, queue)) {
          const group = free.pop() ?? borrow(lane)
          if (!group) break
          const [key, groupEntries] = group
          this.owners.set(key, lane)
          for (let i = groupEntries.length - 1; i >= 0; i--) queue.push(groupEntries[i]!)
        }
        batch.push(queue.pop()!)
      } while (this.width === 1 && !stale && !live)
      if (!batch.length) return
      used?.add(lane)
      waiting?.delete(batch[0]!.key)
      remaining -= batch.length
      running.set(lane, batch)
      const accepted = lane.render(
        batch.map(entry => entry.job),
        results => {
          if (this.active !== request || running.get(lane) !== batch) return
          if (results.length !== batch.length) return this.fail(Error('Incomplete render batch'))
          batch.forEach((entry, i) => {
            entry.result = { value: results[i]! }
          })
          running.delete(lane)
          if (live) blocked.delete(batch[0]!.key)
          dispatch(lane)
        },
      )
      if (!accepted && this.active === request) this.fail(Error('Renderer refused a job'))
    }
    const dispatch = (lane: Lane | undefined, checkRevision = true) => {
      try {
        run(lane, checkRevision)
      } catch (cause) {
        if (this.active !== request) throw cause
        this.fail(cause instanceof Error ? cause : Error('Renderer failed', { cause }))
      }
    }
    // Spread single cold additions across already-open lanes. Each worker
    // still starts with its own warm jobs before taking new work.
    const count = this.lanes.length
    const first = this.owners.size % count
    for (let i = 0; i < count && this.active === request; i++) dispatch(this.lanes[(first + i) % count])
    return true
  }
}
