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
export function resolvePath(nodes: readonly SongNode[], input: string) {
  const path = input.trim()
  const exact = songRow(nodes, path)
  if (exact) return exact
  const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
  const parts = path
    .split(/[›>/\\]/)
    .map(normalize)
    .filter(Boolean)
  const named = (node: SongNode, part: string) =>
    normalize(node.label) === part ||
    normalize(node.field?.key ?? '') === part ||
    normalize(node.label.split(' · ')[0]!) === part
  let match: SongNode | undefined
  for (const part of parts) {
    let candidates = nodes.filter(node => named(node, part))
    // A strip's own controls can also be addressed as e.g. MIDI 1 / Pan.
    if (!candidates.length && match?.place !== undefined)
      candidates =
        nodes
          .find(node => node.id === match!.id + '/controls')
          ?.children?.filter(node => named(node, part)) ?? []
    if (!candidates.length && parts.length === 1) {
      const collect = (node: SongNode) => {
        if (node.id.startsWith('~') || node.id.endsWith('/destinations')) return
        if (named(node, part)) candidates.push(node)
        else node.children?.forEach(collect)
      }
      nodes.forEach(collect)
    }
    if (candidates.length !== 1) return
    match = candidates[0]
    nodes = match?.children ?? []
  }
  return match
}
