import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Hearth } from '@waterfallsim/studio/scene/hearth'
import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { validateSettings } from '@waterfallsim/studio/scene/config'
import { sceneChanges } from '@waterfallsim/studio/scene/scene-changes'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import { shapeSkips, type Deed, type Feat } from '@waterfallsim/studio/achievements/catalog'
import { choices, impactTargets, inputTargets, inputWires, craftNames, crafts, gateHolds, movedTargets, signalGoals, signalProgress, splitHolds, type Readings } from '@waterfallsim/studio/achievements/crafts'
import { tourCraft } from '@waterfallsim/studio/achievements/tour-craft'
import { achievementProgress } from '@waterfallsim/studio/achievements/progress'

/** What a pointer just did to the water. */
export type Play = 'splash' | 'skip' | 'pour' | 'drop'

/** The scene being worked on, and how it was when it loaded. */
export interface Work {
  readonly now: Settings
  readonly loaded: Settings
  readonly live: Readings
}

const moonGravity = 1.62
const heavyGravity = 20
const goodStone = 12
const second = 1000
const minute = 60_000
const quietMinutes = 5

/** Settings that are worth something at one end of their range. */
const extremes: readonly [key: keyof Settings, reached: (value: number) => boolean, deed: Deed][] = [
  ['flow', (value) => value <= 0, 'dry'],
  ['freeze', (value) => value >= 100, 'all-ice'],
]
/** One edit can carry a whole recipe. That is the work of whoever made it. */
const byHand = 4

/** Turns what a person does in the app into progress. The app calls it from
 * its own commands, so tours, morphs and automation never count. */
export class AchievementWatch implements ReactiveController {
  private round: number
  private baseline: { loaded: Settings; settings: Settings } | undefined
  private lastSample: number | undefined
  private active = 0
  private stopKeys?: () => void
  private quietSince: number | undefined
  private held = new Set<Deed>()
  private glowing = false
  private measuring = 0
  private streak: { scene: Settings; at: number; time: number; seconds: number; beat: number; source: Readings['source'] } | undefined
  private unplugged: { scene: Settings; source: Readings['source']; wires: string } | undefined
  private savedScene: Settings | undefined
  private pausedAt: number | undefined
  private resumedAt: number | undefined
  private cycles = 0
  /** What recipes have set since each scene loaded. */
  private readonly given = new WeakMap<Settings, Partial<Settings>>()
  private level: { loaded: Settings; time: number; gate?: number; split?: number } | undefined
  private stone: { body: Body; low: number; high: number; recorded: number } | undefined

  constructor(
    host: ReactiveControllerHost,
    /** Whether there is moving water to look at. */
    private readonly running: () => boolean,
    /** Nothing while a tour or a morph is changing the scene. */
    private readonly work: () => Work | undefined = () => undefined,
    readonly progress = achievementProgress(),
  ) {
    this.round = progress.round
    host.addController(this)
  }
  /** Retire in-flight work without changing the scene or restarting the simulation. */
  private syncRound() {
    if (this.round === this.progress.round) return
    this.round = this.progress.round
    this.held.clear()
    this.streak = this.unplugged = this.savedScene = undefined
    this.pausedAt = this.resumedAt = undefined
    this.cycles = 0
    this.glowing = false
    this.stone = undefined
    this.active = 0
    this.lastSample = this.quietSince = undefined
    const work = this.work()
    this.level = undefined
    this.baseline = work && { loaded: work.loaded, settings: { ...work.now } }
  }
  private readonly receive = ({ key }: StorageEvent) => this.progress.receive(key)
  private readonly touch = () => { this.quietSince = undefined }
  private tick(at: number) {
    if (document.hidden || !this.running()) return this.interrupt()
    const elapsed = at - (this.lastSample ?? at)
    this.lastSample = at
    if (elapsed < 0 || elapsed >= 3 * second) this.quietSince = at
    else this.active += elapsed
    this.quietSince ??= at
    if (at - this.quietSince >= quietMinutes * minute && !this.held.has('still')) {
      this.held.add('still')
      this.progress.did('still', this.round)
      if (this.round !== this.progress.round) return this.syncRound()
    }
    if (this.active < minute) return
    this.active -= minute
    const now = new Date()
    this.progress.did('minute', this.round)
    if (this.round !== this.progress.round) return this.syncRound()
    this.progress.collect('day', [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-'))
    if (now.getHours() < 4) this.once('late')
  }
  // Count real foreground time only while the simulation clock advances.
  // Timer throttling, sleep and pauses must never fill in missing minutes.
  private readonly interrupt = () => {
    this.streak = undefined
    this.lastSample = this.quietSince = undefined
  }
  private session({ loaded, now, live }: Work, at: number) {
    if (!this.running()) return this.interrupt()
    const last = this.streak?.scene === loaded && this.streak.time <= live.time ? this.streak : undefined
    const delta = last && live.time > last.time ? (at - last.at) / second : 0
    // A delayed frame isn't a pause. Retain the time already observed in
    // this scene, without credit for a stall or missed samples.
    const elapsed = delta > 0 && delta < 3 ? delta : 0
    const seconds = (last?.seconds ?? 0) + elapsed
    const source = live.input && (live.level ?? 0) > .001 && (live.source !== 'Mix' || live.sound) ? live.source : undefined
    const mapped = source && inputTargets(now, source).length
    const beat = elapsed && last && mapped && source === last.source ? last.beat + elapsed : 0
    this.streak = { scene: loaded, at, time: live.time, seconds, beat, source: mapped ? source : undefined }
    this.progress.reach('marathon', Math.min(30, Math.floor(seconds / 60)), this.round)
    this.progress.reach('heartbeat', Math.min(60, Math.floor(beat)), this.round)
    const plug = this.unplugged
    if (plug && (loaded !== plug.scene || live.source)) {
      if (loaded === plug.scene && live.source === plug.source && !source) return
      this.unplugged = undefined
      if (loaded === plug.scene && source && source === plug.source && inputWires(now, source) === plug.wires) this.progress.reach('unplugged', 1, this.round)
    }
  }
  disconnecting() {
    this.syncRound()
    this.unplugged = undefined
    if (this.streak) this.streak.source = undefined
    const work = this.work()
    if (!work?.live.source || !work.live.input || (work.live.level ?? 0) <= .001) return
    const wires = inputWires(work.now, work.live.source)
    if (wires) this.unplugged = { scene: work.loaded, source: work.live.source, wires }
  }
  stoneTrigger(body: Body) {
    this.syncRound()
    // Automatic volleys and stones restored from files use the same sensor.
    if (this.stone?.body !== body) return
    const work = this.work()
    if (work && this.running() && impactTargets(work.now) >= 3) this.progress.reach('chainReaction', 1, this.round)
  }
  pauseChanged(paused: boolean, index: number) {
    this.syncRound()
    this.interrupt()
    this.resumedAt = !paused && this.pausedAt === index ? index : undefined
    this.pausedAt = paused ? index : undefined
  }
  switched(index: number) {
    this.syncRound()
    if (this.resumedAt !== undefined && this.resumedAt !== index) {
      this.progress.reach('secondWind', ++this.cycles, this.round)
      this.resumedAt = undefined
    }
    this.pausedAt = undefined
  }
  // Keep only the edited settings in memory for this session. The JSON
  // editor can contain unfinished text, which can still be downloaded.
  exported(text: string) {
    this.syncRound()
    this.savedScene = undefined
    const work = this.work()
    if (!work || !sceneChanges(work.loaded, work.now).length) return
    try {
      const settings = JSON.parse(text)?.settings
      // The file omits unused defaults, just as it does on import.
      if (settings && !sceneChanges(work.now, validateSettings(settings)).length) this.savedScene = work.now
    } catch { /* An unfinished document cannot qualify. */ }
  }
  restored(text: string, actual: Settings) {
    this.syncRound()
    const saved = this.savedScene
    if (!saved) return
    const settings = JSON.parse(text)?.settings
    if (!settings || sceneChanges(saved, actual).length) return
    this.progress.reach('timeTraveler', 1, this.round)
    this.savedScene = undefined
  }
  /** Compare the scene with how it was given. */
  readonly measure = (at = performance.now()) => {
    this.syncRound()
    this.tick(at)
    const work = document.hidden ? undefined : this.work()
    if (!work) {
      this.streak = undefined
      this.level = undefined
      return
    }
    this.session(work, at)
    const { now, loaded, live } = work
    // This runs every second. Copy the scene only if a recipe added to it.
    const given = this.given.get(loaded)
    const start = given ? { ...loaded, ...given } : loaded
    const baseline = this.baseline?.loaded === loaded ? this.baseline.settings : start
    for (const name of craftNames) this.progress.reach(name, crafts[name](now, baseline, live), this.round)
    const signals = signalProgress(now, baseline, live)
    for (const name of signalGoals) this.progress.reach(name, signals[name], this.round)
    // Slow motion and a pause must not make holding the level easier, and
    // neither must fast motion.
    const previous = this.level?.loaded === loaded && live.time >= this.level.time ? this.level : undefined
    const passed = previous ? Math.min(1, live.time - previous.time) : 0
    // Only count an interval when the readings at both ends qualify.
    const elapsed = (held?: number) => held === undefined ? 0 : held + passed
    const level: NonNullable<typeof this.level> = { loaded, time: live.time }
    if (gateHolds(now, start, live)) level.gate = elapsed(previous?.gate)
    if (splitHolds(now, start, live)) level.split = elapsed(previous?.split)
    this.level = level
    this.progress.reach('gateSeconds', Math.floor(level.gate ?? 0), this.round)
    this.progress.reach('splitSeconds', Math.floor(level.split ?? 0), this.round)
  }
  hostConnected() {
    this.measuring = window.setInterval(this.measure, second)
    document.addEventListener('visibilitychange', this.interrupt)
    addEventListener('storage', this.receive)
    this.stopKeys = inputDispatcher.register('observe', this.touch)
    for (const event of ['pointerdown', 'pointermove', 'wheel'] as const)
      addEventListener(event, this.touch, { capture: true, passive: true })
  }
  hostDisconnected() {
    clearInterval(this.measuring)
    document.removeEventListener('visibilitychange', this.interrupt)
    this.interrupt()
    removeEventListener('storage', this.receive)
    this.stopKeys?.()
    for (const event of ['pointerdown', 'pointermove', 'wheel'] as const)
      removeEventListener(event, this.touch, { capture: true })
  }

  did(deed: Deed) {
    this.progress.did(deed)
  }
  /** For something that stays true, such as a slider held at its end. */
  private once(deed: Deed) {
    if (this.held.has(deed)) return
    this.held.add(deed)
    this.did(deed)
  }
  played(play: Play, live: Settings, body?: Body) {
    if (play === 'splash' || play === 'skip') this.did(play)
    this.syncRound()
    if (play === 'skip') this.stone = body && { body, low: live.gravity, high: live.gravity, recorded: 0 }
    if (play === 'drop') {
      this.progress.collect('object', live.ball)
      if (live.ball === 'Rubber duck') this.did('duck-dive')
    }
    if ((play === 'splash' || play === 'pour') && live.inverted) this.did('ceiling')
  }
  /** Follow the last stone. It keeps the range of gravity it flew through, so
   * a change halfway doesn't make a hard throw easy. */
  follow({ gravity }: Settings) {
    this.syncRound()
    const { stone } = this
    if (!stone) return
    const { skips } = stone.body
    stone.low = Math.min(stone.low, gravity)
    stone.high = Math.max(stone.high, gravity)
    if (skips <= stone.recorded) return
    this.progress.reach('skips', skips, this.round)
    if (stone.high <= moonGravity) this.progress.reach('moonSkips', skips, this.round)
    if (stone.low >= heavyGravity) this.progress.reach('heavySkips', skips, this.round)
    if (skips >= goodStone && stone.recorded < goodStone) this.progress.did('good-stone', this.round)
    // The shape belongs to the stone at release, even if the next throw
    // is being set up while this one is still in flight.
    if (skips >= shapeSkips && stone.recorded < shapeSkips && stone.body.stone)
      this.progress.collectInRound(this.round, 'stoneShape', stone.body.stone.skipShape)
    stone.recorded = skips
  }
  /** Follow the stick. It counts when it goes from the fire to the river while
   * it still glows. */
  warm({ atFire, heat, state }: Pick<Hearth, 'atFire' | 'heat' | 'state'>) {
    this.syncRound()
    if (atFire && heat >= 0.5) this.glowing = true
    else if (state === 'Floating') {
      if (this.glowing) this.did('quench')
      this.glowing = false
    } else if (heat < 0.2) this.glowing = false
  }
  /** Returns what a recipe or a macro set, which is no work by hand. */
  tuned(patch: Partial<Settings>, base: Settings, loaded: Settings | undefined, next: Settings) {
    this.syncRound()
    const recipe = choices(base, patch) > byHand
    const followers = movedTargets(next, base).filter(key => patch[key] === undefined && next[key] !== base[key])
    const given: Partial<Settings> = recipe ? { ...patch } : {}
    for (const key of followers) given[key] = next[key]
    // The scene is still loading, and this is part of it.
    if (!loaded) return given
    if (recipe || followers.length) {
      if (this.baseline?.loaded === loaded) Object.assign(this.baseline.settings, given)
      this.given.set(loaded, { ...this.given.get(loaded), ...given })
      if (recipe) return given
    }
    // A socket and an amount connect a setting without the menu of the LFOs.
    const { routes } = patch
    if (routes && Object.entries(routes).some(([key, bits]) => bits & ~(base.routes[key as keyof typeof routes] ?? 0))) this.did('route')
    // The rest hold a whole macro map or a set of connections.
    this.progress.collect('setting', ...Object.keys(patch).filter((key) => typeof patch[key as keyof Settings] !== 'object'))
    for (const [key, reached, deed] of extremes) {
      const value = patch[key]
      if (typeof value === 'number' && reached(value)) this.once(deed)
    }
    return given
  }
  /** What recipes have set in a scene since it loaded. */
  givenTo(loaded: Settings) {
    return this.given.get(loaded)
  }
  /** Undo, Redo or the history put a scene back as it was. What recipes had
   * set by then is not work by hand, and neither is going back. */
  returned(loaded: Settings | undefined, given: Partial<Settings> | undefined, patch: Partial<Settings> = {}) {
    this.syncRound()
    if (!loaded) return
    if (given) this.given.set(loaded, given)
    else this.given.delete(loaded)
    if (this.baseline?.loaded === loaded) Object.assign(this.baseline.settings, patch)
  }
  pictured({ region, look }: Settings) {
    this.did('picture')
    this.progress.collect('postcard', region)
    this.progress.collect('style', look)
  }
  toured(tour: Tour) {
    for (const [feat, value] of Object.entries(tourCraft(tour)) as [Feat, number][]) this.progress.reach(feat, value)
  }
  visited(name: string | undefined, { region }: Settings) {
    if (name) this.progress.collect('scene', name)
    this.progress.collect('region', region)
  }
}
