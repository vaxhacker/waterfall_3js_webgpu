// Desktop state belongs to this browser and never enters a song file.
import type { SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import { songRow } from '@waterfallmusic/sdk/explorer-nodes'

const storage = 'waterfallmusic.explorer.place.v1'

interface Place {
  at: string
  open: string[]
  tree: number
  about: number
  top: number
}

export function readPlace(): Place | undefined {
  const size = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0)
  try {
    const parsed = JSON.parse(localStorage.getItem(storage) ?? 'null')
    if (!parsed || typeof parsed.at !== 'string' || !Array.isArray(parsed.open)) return
    return {
      at: parsed.at,
      open: parsed.open.filter((id: unknown) => typeof id === 'string').slice(0, 4000),
      tree: size(parsed.tree),
      about: size(parsed.about),
      top: size(parsed.top),
    }
  } catch {
    return
  }
}

export function writePlace(place: Place) {
  try {
    localStorage.setItem(storage, JSON.stringify(place))
  } catch {
    // Private browsing may have no storage.
  }
}

// Accept a copied address or the readable path shown in the Inspector.
// An ambiguous label should never silently take the user to a different track.
const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
const separators = /^[›>/\\\s]+/

/** A row answers to its whole name first, then to its key. "MIDI 1 · Bass" also
 * answers to "MIDI 1", and "Filter · Cutoff" to "Filter" if nothing else does. */
const names = [
  (node: SongNode) => normalize(node.label),
  (node: SongNode) => normalize(node.field?.key ?? ''),
  (node: SongNode) => normalize(node.label.split(' · ')[0]!),
]

/** The rows at the end of this path. A name can hold a slash of its own, like
 * "Low / high pass" or a track called Kick/Snare, so the path is not cut at
 * every slash. Each row takes its name off the front of what is left. */
function along(nodes: readonly SongNode[], path: string): SongNode[] {
  for (const answers of names) {
    const found = new Set<SongNode>()
    for (const node of nodes) {
      const name = answers(node)
      if (!name || !path.startsWith(name)) continue
      const after = path.slice(name.length)
      const rest = after.replace(separators, '')
      if (!rest) found.add(node)
      else if (/^\s*[›>/\\]/.test(after)) {
        const inside = along(node.children ?? [], rest)
        // A strip's own controls can also be addressed as e.g. MIDI 1 / Pan.
        const own = node.children?.find(child => child.id === node.id + '/controls')
        for (const row of inside.length ? inside : along(own?.children ?? [], rest)) found.add(row)
      }
    }
    if (found.size) return [...found]
  }
  return []
}

export function resolvePath(nodes: readonly SongNode[], input: string) {
  const exact = songRow(nodes, input.trim())
  if (exact) return exact
  const path = normalize(input).replace(separators, '')
  if (!path) return
  let found = along(nodes, path)
  // A single name or key can be anywhere, as long as it is there once.
  for (const answers of found.length ? [] : names) {
    const collect = (node: SongNode) => {
      if (node.id.startsWith('~') || node.id.endsWith('/destinations')) return
      if (answers(node) === path) found.push(node)
      else node.children?.forEach(collect)
    }
    nodes.forEach(collect)
    if (found.length) break
  }
  return found.length === 1 ? found[0] : undefined
}
