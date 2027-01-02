// Studio fields also appear on instrument and mixer faces outside Explorer.
// Store their Music addresses in the desk library, separate from Sim's pins.
import { ExplorerCollections, collectionStorage } from '@waterfallmusic/sdk/explorer-collections'
import { songNodes, type SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicHistory } from '@waterfallmusic/sdk/history'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { manualField } from '@waterfallsim/studio/ui/recent-settings'
import type { LitElement } from 'lit'

/** The devices on each strip, without reading a single dial. */
const installed = (rows: readonly SongNode[]) =>
  rows.flatMap(row => (row.id === 'modulation' ? [] : (row.children ?? []).map(child => child.id))).join()

export function ownerBookmarks(
  shell: LitElement,
  project: MusicProject,
  history: MusicHistory,
  signal: AbortSignal,
) {
  const library = new ExplorerCollections()
  let addresses: Map<Field, string> | undefined
  let devices = ''
  function index() {
    if (addresses) return addresses
    const entries = new Map<Field, string>()
    const rows = songNodes(project)
    devices = installed(rows)
    const walk = (node: SongNode) => {
      if (node.id.endsWith('/destinations')) return
      if (node.field?.studioKey) entries.set(node.field.studioKey, node.id)
      else node.children?.forEach(walk)
    }
    rows.forEach(walk)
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
  // A device comes, goes or changes places on a track that stays, so there is
  // no 'tracks' event. Look once per step, never on each edit of a drag.
  history.addEventListener(
    'change',
    e => {
      if (!addresses || devices === installed(songNodes(project))) return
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
      const before = project.readAuthored(field)
      const scene = project.scene
      queueMicrotask(() => {
        if (signal.aborted || project.scene !== scene || before === project.readAuthored(field)) return
        const id = index().get(field)
        if (id) library.record(id)
      })
    },
    { capture: true, signal },
  )
  return marks
}
