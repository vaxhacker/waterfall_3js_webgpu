/** Step zero is the starting state. Later steps point to an older parent. */
export interface HistoryStep {
  readonly id: number
  readonly parent: number
}

/** Undo stops at floor. Redo follows the branch ending at tip. */
export interface HistoryCursor {
  at: number
  tip: number
  floor: number
}

/** Navigation is independent of what a step stores or how it is persisted. */
export class HistoryTree<S extends HistoryStep> extends Map<number, S> {
  back({ at, floor }: HistoryCursor) {
    return at === floor ? undefined : this.get(at)?.parent
  }

  ahead({ at, tip }: HistoryCursor) {
    if (at === tip) return
    let step = this.get(tip)
    while (step && step.parent !== at) step = this.get(step.parent)
    return step?.id
  }

  /** Keep the selected branch if it contains this step. */
  go(cursor: HistoryCursor, id: number) {
    cursor.at = id
    if (!this.trail(cursor.tip).includes(id)) cursor.tip = this.newest(id)
  }

  /** The steps that lead here, newest first, down to the start. */
  trail(id: number) {
    const ids: number[] = []
    for (let step = this.get(id); step; step = this.get(step.parent)) ids.push(step.id)
    ids.push(0)
    return ids
  }

  leads(id: number) {
    for (const step of this.values()) if (step.parent === id) return true
    return false
  }

  /** The steps made from each step, oldest first. */
  children() {
    const next = new Map<number, S[]>()
    for (const step of this.values()) {
      const siblings = next.get(step.parent)
      if (siblings) siblings.push(step)
      else next.set(step.parent, [step])
    }
    return next
  }

  /** The latest step made from this one, however far on. Itself if none. */
  newest(id: number, next: ReadonlyMap<number, readonly S[]> = this.children()): number {
    let latest = id
    const open = [id]
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      latest = Math.max(latest, at)
      for (const step of next.get(at) ?? []) open.push(step.id)
    }
    return latest
  }
}
