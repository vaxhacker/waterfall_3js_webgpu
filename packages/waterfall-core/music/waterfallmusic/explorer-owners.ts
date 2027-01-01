// Studio fields also appear on instrument and mixer faces outside Explorer.
// Store their Music addresses in the desk library, separate from Sim's pins.
import { ExplorerCollections, collectionStorage } from '@waterfallmusic/sdk/explorer-collections'
import { songNodes, type SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { manualField } from '@waterfallsim/studio/ui/recent-settings'
import type { LitElement } from 'lit'

export function ownerBookmarks(shell: LitElement, project: MusicProject, signal: AbortSignal) {
  const library = new ExplorerCollections()
  let addresses: Map<Field, string> | undefined
  function index() {
    if (addresses) return addresses
    const entries = new Map<Field, string>()
    const walk = (node: SongNode) => {
      if (node.id.endsWith('/destinations')) return
      if (node.field?.studioKey) entries.set(node.field.studioKey, node.id)
      else node.children?.forEach(walk)
    }
    songNodes(project).forEach(walk)
    addresses = entries
    return entries
  }
  const pinned = () => {
    if (!library.ids('~favorites').length) return []
    return [...index()].filter(([, id]) => library.has(id)).map(([field]) => field)
  }
  const marks = { pins: pinned() }
  function refresh(e: Event) {
    if (e instanceof StorageEvent && e.key && e.key !== collectionStorage) return
    if (!(e instanceof CustomEvent && e.detail === library)) library.reload()
    const next = pinned()
    if (marks.pins.length === next.length && next.every((field, i) => field === marks.pins[i])) return
    marks.pins = next
    shell.requestUpdate()
  }
  window.addEventListener('music-collections-change', refresh, { signal })
  window.addEventListener('storage', refresh, { signal })
  project.addEventListener(
    'tracks',
    e => {
      addresses = undefined
      refresh(e)
    },
    { signal },
  )
  shell.addEventListener(
    'pin-setting',
    e => {
      const field = (e as CustomEvent<Field>).detail
      const id = index().get(field)
      if (id) library.toggle(id)
    },
    { signal },
  )
  // Capture a direct gesture before its editor consumes it. Preset loads,
  // playback, history, library panels and rejected patches are excluded.
  shell.addEventListener(
    'tune',
    event => {
      if (
        event
          .composedPath()
          .some(
            node =>
              node instanceof HTMLElement &&
              node.matches('music-explorer, music-folder-panel, [data-private-effect], preset-picker'),
          )
      )
        return
      const field = manualField(event as CustomEvent<Partial<Settings>>)
      if (!field) return
      const before = project.settings[field]
      const scene = project.scene
      queueMicrotask(() => {
        if (signal.aborted || project.scene !== scene || before === project.settings[field]) return
        const id = index().get(field)
        if (id) library.record(id)
      })
    },
    { capture: true, signal },
  )
  return marks
}
