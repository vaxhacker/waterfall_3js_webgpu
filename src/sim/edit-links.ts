import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

type Patch = Partial<Settings>
type Key = keyof Settings
type Side = 'before' | 'after'

/** The values outside a cached editor that can retire its local history.
 * A linked control can be re-anchored without changing any visible dial. */
export function linkDependencies(base: Settings, members: ReadonlySet<string>) {
  const { octopus, macroMap } = base
  if (!octopus?.targets.length && !macroMap?.length) return []
  const drives = !!octopus?.targets.length && members.has(octopus.source)
  const linked = drives || octopus?.targets.some(t => members.has(t.key))
  const bank = macroMap?.some(slot => slot.targets.some(t =>
    members.has(t.key) || (drives && octopus.targets.some(arm => arm.key === t.key))))
  if (!linked && !bank) return []
  return [
    bank && macroMap,
    linked && octopus,
    linked && base[octopus.source],
    ...(drives ? octopus.targets.map(t => base[t.key]) : []),
  ]
}

/** Local histories own their direct edit. Record its consequences only once
 * the scene returns the accepted settings. Replaying the input backwards
 * would move arms that were held still and lose hand-adjusted pivots. */
export class EditLinks {
  private pending: Patch | undefined
  private latest: Patch | undefined
  private readonly fields = new Set<Key>()
  private readonly before: Patch = {}
  private readonly after: Patch = {}
  private readonly restore = new Set<Key>()

  /** Reuse an instance across the points of a single stroke. Several
   * events may be folded into one render by the owner. */
  record(base: Patch, detail: Patch) {
    this.pending ??= base
    this.latest = detail
    for (const key of Object.keys(detail) as Key[]) this.fields.add(key)
  }

  /** Check the whole direct edit before accepting a rendered scene.
   * In an XY gesture an earlier direct axis may since have followed
   * the other. The last event still wins over any automatic change. */
  current(scene: Patch, direct: Patch) {
    const arms = this.pending?.octopus
    for (const key of Object.keys(direct) as Key[]) {
      if (scene[key] === direct[key]) continue
      if (this.latest && Object.hasOwn(this.latest, key)) return false
      if (this.restore.has(key) && this.after[key] === scene[key]) continue
      if (!arms || !this.latest || !Object.hasOwn(this.latest, arms.source) ||
          !arms.targets.some(t => t.key === key)) return false
    }
    this.accept(scene)
    return this.matches(scene)
  }

  /** For editors with custom comparison rules. The caller verifies the
   * direct values and visit before accepting. */
  accept(applied: Patch) {
    const base = this.pending
    if (!base) return
    this.pending = this.latest = undefined
    const track = (key: Key, write: boolean) => {
      if (!Object.hasOwn(this.before, key)) Object.assign(this.before, { [key]: base[key] })
      Object.assign(this.after, { [key]: applied[key] })
      if (write) this.restore.add(key)
    }
    const arms = base.octopus
    if (arms?.targets.length) {
      const input = this.fields.has(arms.source)
      if (input || arms.targets.some(t => this.fields.has(t.key))) {
        // Include the assignments even if they did not change. This tells
        // the scene it is restoring a set of values, not driving the input.
        track('octopus', true)
        track(arms.source, false)
        for (const { key } of arms.targets) {
          // Keep the original value across changes of axis. When an arm
          // stayed still under another hand, guard it without writing it.
          if (this.fields.has(key)) track(key, true)
          else if (input) track(key, base[key] !== applied[key])
        }
      }
    }
    // A restored arm can itself be the destination of a macro. Avoid
    // anchoring it twice when restoring it as an explicit patch.
    if (base.macroMap && (base.macroMap !== applied.macroMap || this.touchesBank(base))) track('macroMap', true)
  }

  private touchesBank(scene: Patch) {
    return scene.macroMap?.some(slot => slot.targets.some(t => this.fields.has(t.key) || this.restore.has(t.key)))
  }

  /** A stroke can contain both linked and independent fields. If another
   * editor changes a connection, keep the independent part reversible. */
  related(scene: Patch, key: Key) {
    const uses = (s: Patch) => {
      const arms = s.octopus
      return !!(arms?.targets.length && (arms.source === key || arms.targets.some(t => t.key === key))) ||
        !!s.macroMap?.some(slot => slot.targets.some(t => t.key === key))
    }
    return uses(scene) || uses(this.before) || uses(this.after) || (!!this.pending && uses(this.pending))
  }

  /** Reject a changed pivot, a newer arm edit or a newly linked field. */
  matches(scene: Patch, side: Side = 'after') {
    if (this.pending) return false
    const expected = this[side]
    for (const key of Object.keys(expected) as Key[]) if (scene[key] !== expected[key]) return false
    const arms = scene.octopus
    if (!expected.octopus && arms?.targets.length &&
        (this.fields.has(arms.source) || arms.targets.some(t => this.fields.has(t.key)))) return false
    return !!expected.macroMap || !this.touchesBank(scene)
  }

  get changed() {
    for (const key of this.restore) if (this.before[key] !== this.after[key]) return true
    return false
  }

  include(patch: Patch, side: Side = 'before'): Patch {
    if (!this.restore.size) return patch
    const out = { ...patch }
    for (const key of this.restore) Object.assign(out, { [key]: this[side][key] })
    return out
  }
}

/** Painted rows can lose individual columns to a newer edit. Give up a
 * linked group together while retaining the other columns of the stroke. */
export function reconcileStroke<K extends Parameter>(
  keys: readonly K[], scene: Patch, after: Patch, links: EditLinks, retire: (key: K) => void,
) {
  const drop = (key: K) => {
    delete after[key]
    retire(key)
  }
  for (const key of keys) {
    if (after[key] !== undefined && after[key] !== scene[key] && !links.related(scene, key)) drop(key)
  }
  if (!links.current(scene, after)) {
    for (const key of keys) if (after[key] !== undefined && links.related(scene, key)) drop(key)
    return new EditLinks()
  }
  // A previously touched column may have followed a later input.
  for (const key of keys) if (after[key] !== undefined) Object.assign(after, { [key]: scene[key] })
  return links
}
