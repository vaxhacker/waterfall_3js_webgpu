import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { achievementById } from '@waterfallsim/studio/achievements/catalog'

// Tracking is a view preference. Unstarring never writes achievement progress.
const key = 'cascade.achievementStars.v1'
const changed = new EventTarget()
interface Selection { ids: string[]; show: boolean }
const defaults = (): Selection => ({ ids: [], show: true })
function read(fallback: Selection) {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(data?.ids)) {
      const ids = [...new Set<string>(data.ids)].filter(id => achievementById.has(id))
      return { ids, show: data.show !== false }
    }
  } catch { /* A private window can keep a temporary selection. */ }
  return fallback
}
let selection = read(defaults())
let stored = true
function save(value: Selection) {
  selection = value
  try {
    localStorage.setItem(key, JSON.stringify(value))
    stored = true
  } catch { stored = false }
  changed.dispatchEvent(new Event('change'))
}
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return
  selection = read(defaults())
  changed.dispatchEvent(new Event('change'))
})
function current() { return stored ? read(selection) : selection }

export class StarredGoals implements ReactiveController {
  constructor(private readonly host: ReactiveControllerHost) { host.addController(this) }
  private readonly refresh = () => this.host.requestUpdate()
  hostConnected() {
    changed.addEventListener('change', this.refresh)
    this.refresh()
  }
  hostDisconnected() { changed.removeEventListener('change', this.refresh) }
  get ids(): readonly string[] { return selection.ids }
  get show() { return selection.show }
  set show(show: boolean) { save({ ...current(), show }) }
  toggle(id: string) {
    const before = current()
    const ids = before.ids.includes(id) ? before.ids.filter(one => one !== id) : [...before.ids, id]
    save({ ...before, ids })
  }
  clear() {
    const before = current()
    save({ ...before, ids: [] })
    return before.ids
  }
  restore(ids: readonly string[]) {
    const before = current()
    save({ ...before, ids: [...new Set([...ids, ...before.ids])] })
  }
}
