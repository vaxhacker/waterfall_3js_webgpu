import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { logger, type LoggedEvent } from '@waterfallsim/studio/scene/event-log'
import { achievements, deeds, feats, shelves, type Achievement, type Deed, type Feat, type Goal, type Shelf } from '@waterfallsim/studio/achievements/catalog'

export const progressKey = 'cascade.achievements.v1'
const log = logger('Achievements')
/** What Event Viewer says about one that was unlocked. */
const news = ({ title, task, lore }: Achievement) => ({ message: `Unlocked ${title}`, detail: `${task}\n${lore}` })

interface Saved {
  /** Start over separates new work from timers and throws still running in other tabs. */
  round: number
  toasts: boolean
  counts: Partial<Record<Deed, number>>
  sets: Partial<Record<Shelf, readonly string[]>>
  best: Partial<Record<Feat, number>>
  /** When each achievement was unlocked, in milliseconds, by id. */
  unlocked: Record<string, number>
}
const nothingYet = (round = 0): Saved => ({ round, toasts: false, counts: {}, sets: {}, best: {}, unlocked: {} })

// A shelf may reward both a total and a particular set. Reserve space for
// named entries even when the total was reached before the first of them.
const collections = new Map(shelves.map(shelf => {
  const goals = achievements.flatMap(({ goal }) => 'collect' in goal && goal.collect === shelf ? [goal] : [])
  const any = Math.max(0, ...goals.map(goal => goal.of ? 0 : goal.goal))
  const wanted = new Set(goals.flatMap(goal => goal.of ?? []))
  return [shelf, { any, wanted }]
}))

function additions(shelf: Shelf, have: readonly string[], names: readonly unknown[]) {
  const entries = collections.get(shelf)
  const fresh: string[] = []
  if (!entries) return fresh
  const { any, wanted } = entries
  for (const name of names) {
    if (typeof name !== 'string' || have.includes(name) || fresh.includes(name)) continue
    if (have.length + fresh.length < any || wanted.has(name)) fresh.push(name)
  }
  return fresh
}

const record = (value: unknown): Readonly<Record<string, unknown>> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0

// Another version or a person may have written this. Take what makes sense.
// An unlocked id that is unknown today is kept for the version that knows it.
function parse(text: string | null): Saved {
  const saved = nothingYet()
  let data: Readonly<Record<string, unknown>>
  try {
    data = record(JSON.parse(text ?? '{}'))
  } catch {
    return saved
  }
  saved.toasts = data.toasts === true
  const round = amount(data.round)
  if (Number.isSafeInteger(round)) saved.round = round
  const tallies = record(data.counts), sets = record(data.sets), best = record(data.best)
  for (const deed of deeds) if (amount(tallies[deed])) saved.counts[deed] = Math.floor(amount(tallies[deed]))
  for (const feat of feats) if (amount(best[feat])) saved.best[feat] = amount(best[feat])
  for (const shelf of shelves) {
    const names = sets[shelf]
    if (Array.isArray(names)) saved.sets[shelf] = additions(shelf, [], names)
  }
  for (const [id, time] of Object.entries(record(data.unlocked))) if (amount(time)) saved.unlocked[id] = amount(time)
  return saved
}

// Replay only work that has not made it to disk. A second failed write
// must not count another tab's additions again on the next attempt.
function reconcile(base: Saved, local: Saved, disk: Saved): Saved {
  if (local === base || disk.round > local.round) return disk
  if (disk.round < local.round) return local.round > base.round ? local : disk
  const counts = { ...disk.counts }, best = { ...disk.best }, sets = { ...disk.sets }
  const unlocked = { ...disk.unlocked }
  for (const deed of deeds) {
    const delta = (local.counts[deed] ?? 0) - (base.round === local.round ? base.counts[deed] ?? 0 : 0)
    if (delta > 0) counts[deed] = (counts[deed] ?? 0) + delta
  }
  for (const feat of feats) {
    const value = local.best[feat]
    if (value && value > (best[feat] ?? 0)) best[feat] = value
  }
  for (const shelf of shelves) {
    const have = sets[shelf] ?? []
    const added = additions(shelf, have, local.sets[shelf] ?? [])
    if (added.length) sets[shelf] = [...have, ...added]
  }
  for (const [id, time] of Object.entries(local.unlocked)) unlocked[id] = Math.min(unlocked[id] ?? time, time)
  const toasts = local.toasts === base.toasts ? disk.toasts : local.toasts
  return { round: disk.round, counts, best, sets, unlocked, toasts }
}

function reached(goal: Goal, saved: Saved) {
  if ('count' in goal) return saved.counts[goal.count] ?? 0
  if ('best' in goal) return saved.best[goal.best] ?? 0
  if ('earn' in goal) return achievements.filter(({ id }) => id in saved.unlocked).length
  const names = saved.sets[goal.collect] ?? []
  return goal.of ? goal.of.filter((name) => names.includes(name)).length : names.length
}
export const target = (goal: Goal) => !('earn' in goal) ? goal.goal : goal.earn === 'rest' ? achievements.length - 1 : goal.earn

/** What a person has done and unlocked, kept in this browser. Scenes, links
 * and exports never contain it.
 *
 * `change` follows every edit, also one from another tab.
 * `unlock` carries all achievements earned by a single local action. */
export class AchievementProgress extends EventTarget {
  private saved: Saved
  /** Last persisted snapshot. Differs from saved while storage is full. */
  private base: Saved

  constructor(
    private readonly storage: () => Storage = () => localStorage,
    private readonly now: () => number = Date.now,
  ) {
    super()
    this.base = this.saved = this.read() ?? nothingYet()
  }
  private read() {
    try {
      return parse(this.storage().getItem(progressKey))
    } catch {
      return undefined
    }
  }
  get round() {
    return this.saved.round
  }
  private refresh(clear = false) {
    const disk = this.read()
    if (!disk) return false
    this.saved = clear ? disk : reconcile(this.base, this.saved, disk)
    this.base = disk
    return true
  }
  private write(edit: (saved: Saved) => boolean, round?: number) {
    // Another tab can have saved since the last event. Edit its latest copy.
    const previous = this.round
    const readable = this.refresh()
    const saved = structuredClone(this.saved)
    // A storage event can arrive after the next frame of a pre-reset throw.
    if (round !== undefined && round !== saved.round) {
      if (previous !== saved.round) this.dispatchEvent(new Event('change'))
      return
    }
    if (!edit(saved)) return
    // Unlocking one can complete another that counts them.
    const fresh: Achievement[] = []
    for (let more = true; more;) {
      more = false
      for (const item of achievements) {
        if (item.id in saved.unlocked || reached(item.goal, saved) < target(item.goal)) continue
        saved.unlocked[item.id] = this.now()
        fresh.push(item)
        more = true
      }
    }
    this.save(saved, readable, fresh)
  }
  private save(saved: Saved, readable: boolean, fresh: readonly Achievement[] = []) {
    this.saved = saved
    if (readable) try {
      this.storage().setItem(progressKey, JSON.stringify(saved))
      this.base = saved
    } catch {
      // Retain local changes until storage recovers or this page closes.
    }
    for (const { message, detail } of fresh.map(news)) log.info(message, detail)
    if (fresh.length) this.dispatchEvent(new CustomEvent('unlock', { detail: fresh }))
    this.dispatchEvent(new Event('change'))
  }
  /** Call for each storage event. A null key means everything was cleared. */
  receive(key: string | null) {
    if (key !== null && key !== progressKey) return
    this.refresh(key === null)
    this.dispatchEvent(new Event('change'))
  }

  did(deed: Deed, round?: number) {
    this.write(({ counts }) => {
      counts[deed] = (counts[deed] ?? 0) + 1
      return true
    }, round)
  }
  collect(shelf: Shelf, ...names: readonly string[]) {
    this.collectInRound(undefined, shelf, ...names)
  }
  /** A throw can finish after another tab has started over. */
  collectInRound(round: number | undefined, shelf: Shelf, ...names: readonly string[]) {
    const fresh = (saved: Saved) => {
      const have = saved.sets[shelf] ?? []
      return additions(shelf, have, names)
    }
    // A slider reports the same setting many times a second.
    if (!fresh(this.saved).length) return
    this.write((saved) => {
      const added = fresh(saved)
      saved.sets[shelf] = [...(saved.sets[shelf] ?? []), ...added]
      return added.length > 0
    }, round)
  }
  reach(feat: Feat, value: number, round?: number) {
    if (value <= (this.saved.best[feat] ?? 0)) return
    this.write(({ best }) => {
      if (value <= (best[feat] ?? 0)) return false
      best[feat] = value
      return true
    }, round)
  }

  /** When it was unlocked, or nothing. */
  unlockedAt({ id }: Achievement): number | undefined {
    return this.saved.unlocked[id]
  }
  /** Everything unlocked so far as events, oldest first. The log of a tab
   * only has those of this visit. */
  events(): LoggedEvent[] {
    return achievements.flatMap((item, i) => {
      const at = this.unlockedAt(item)
      return at ? [{ id: -1 - i, level: 'Information' as const, source: 'Achievements', ...news(item), at, since: at, count: 1 }] : []
    }).sort((a, b) => a.at - b.at)
  }
  /** How far along it is. An unlocked one stays complete if its goal grows. */
  steps(item: Achievement) {
    const goal = target(item.goal)
    return { done: this.unlockedAt(item) ? goal : Math.min(goal, Math.floor(reached(item.goal, this.saved))), goal }
  }
  get toasts() {
    return this.saved.toasts
  }
  set toasts(enabled: boolean) {
    // A preference change must never evaluate goals or award anything.
    const readable = this.refresh()
    this.save({ ...this.saved, toasts: enabled }, readable)
  }
  /** Forget progress, keeping the notification preference. */
  startOver() {
    this.write((saved) => {
      Object.assign(saved, nothingYet(saved.round + 1), { toasts: saved.toasts })
      return true
    })
    log.info('Started achievements over')
  }
}

let shared: AchievementProgress | undefined
/** The progress of this browser, read when something first asks for it.
 * AchievementWatch passes on what other tabs save. */
export function achievementProgress() {
  shared ??= new AchievementProgress()
  return shared
}

/** Updates a view whenever progress changes in any window or tab. */
export class ProgressController implements ReactiveController {
  readonly progress = achievementProgress()
  private readonly receive = () => this.host.requestUpdate()
  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this)
  }
  hostConnected() {
    this.progress.addEventListener('change', this.receive)
    this.receive()
  }
  hostDisconnected() {
    this.progress.removeEventListener('change', this.receive)
  }
}
