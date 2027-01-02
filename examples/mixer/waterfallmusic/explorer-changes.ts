// Compare authored values, never a controller hold or a playback frame.
// A song keeps its comparison point when History or Swap back returns to it.
import { type SongControl, type SongValue, controlText } from '@waterfallmusic/sdk/explorer-controls'
import { songNodes, songRow, type SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicDocuments } from '@waterfallmusic/sdk/documents'
import type { MusicHistory } from '@waterfallmusic/sdk/history'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { rewired } from '@waterfallsim/studio/scene/scene-changes'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sameFields } from '@waterfallmusic/sdk/receiver'

interface Reading {
  value: SongValue
  snapshot?: unknown
}

function visit(
  rows: readonly SongNode[],
  read: (id: string, field: SongControl, trail: string[]) => void,
  trail: string[] = [],
) {
  for (const row of rows) {
    if (row.field?.sessionOnly) continue
    if (row.field) read(row.id, row.field, trail)
    else if (row.children?.length) visit(row.children, read, [...trail, row.id])
  }
}

function capture(project: MusicProject, documents: MusicDocuments) {
  const settings = project.settings
  const values = new Map<string, Reading>()
  visit(songNodes(project), (id, field) => {
    values.set(id, { value: field.value, snapshot: field.snapshot?.() })
  })
  return { settings, values, song: documents.historySong(), state: project.editState() }
}
type Origin = ReturnType<typeof capture>

const wiring = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'] as const
function restoreWiring(origin: Settings, current: Settings, key: string) {
  const patch: Partial<Settings> = {}
  for (const part of wiring) {
    const restored: Record<string, unknown> = { ...current[part] }
    const saved = (origin[part] as Record<string, unknown> | undefined)?.[key]
    if (saved === undefined) delete restored[key]
    else restored[key] = saved
    Object.assign(patch, { [part]: restored })
  }
  return patch
}

export class SongComparison {
  private readonly origins = new WeakMap<object, Origin>()
  readonly changed = new Set<string>()
  readonly counts = new Map<string, number>()
  readonly recipe: string[] = []
  private readonly project: MusicProject
  private kept: ReturnType<MusicDocuments['historySong']> | undefined

  constructor(
    private readonly documents: MusicDocuments,
    signal: AbortSignal,
    /** Tells when a drag or a held key has ended. Without it, every edit is compared at once. */
    readonly history?: MusicHistory,
  ) {
    this.project = documents.project
    this.start()
    documents.addEventListener('change', this.start, { signal })
  }

  private readonly start = () => {
    const { scene } = this.project
    if (!this.origins.has(scene)) this.origins.set(scene, capture(this.project, this.documents))
  }

  /** What Save would write now. It stays the same object until the song itself
   * changes, so a held pitch wheel can be told from an edit. */
  get song() {
    const now = this.documents.historySong()
    if (!sameFields(this.kept, now)) this.kept = now
    return this.kept!
  }

  compare(rows: readonly SongNode[]) {
    this.start()
    const { scene, settings } = this.project
    const origin = this.origins.get(scene)!
    this.changed.clear()
    this.counts.clear()
    this.recipe.length = 0
    visit(rows, (id, field, parents) => {
      // An address that did not exist in the file starts at its first patch.
      const saved = origin.values.get(id)
      if (!saved) origin.values.set(id, { value: field.value, snapshot: field.snapshot?.() })
      const key = field.studioKey
      const mapped = key && settings.routes[key as keyof typeof settings.routes]
      const alias = id.includes('/destinations#')
      if (!alias && (field.value !== field.initial || mapped)) this.recipe.push(id)
      if ((!saved || saved.value === field.value) && !(key && rewired(origin.settings, settings, key))) return
      this.changed.add(id)
      for (const parent of parents) this.counts.set(parent, (this.counts.get(parent) ?? 0) + 1)
    })
  }

  original(id: string, field: SongControl) {
    const saved = this.origins.get(this.project.scene)?.values.get(id)
    return saved && controlText(field, saved.value)
  }

  restore(id: string) {
    const { project } = this
    const origin = this.origins.get(project.scene)
    const saved = origin?.values.get(id)
    const field = songRow(songNodes(project), id)?.field
    if (!origin || !saved || !field) return
    const key = field.studioKey
    project.batch(() => {
      if (saved.value !== field.value) field.restore(saved.value, saved.snapshot)
      if (key && rewired(origin.settings, project.settings, key))
        project.tune(restoreWiring(origin.settings, project.settings, key), { keepClock: true })
    })
  }

  // Revision application is the same checked, live path used by Undo. Keep
  // the listener level, transport session, recordings and local library.
  get differs() {
    return !sameFields(this.origins.get(this.project.scene)?.song, this.documents.historySong())
  }

  restoreAll() {
    const origin = this.origins.get(this.project.scene)
    if (!origin) return false
    return this.documents.prepareRevision(origin.song, origin.state, false, () => {})()
  }
}
