// Match the song's own parameter names, options and paths. Searching never
// needs to open an editor, read a live dial or enumerate unrelated scenes.
import { original } from '@waterfallmusic/sdk/explorer-collections'
import { effectInfo } from '@waterfallmusic/sdk/strip-effects'
import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { deviceKeys, insertOwners, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { SongControl } from '@waterfallmusic/sdk/explorer-controls'
import type { SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import { isField, settingEditor, settingLabel } from '@waterfallsim/studio/ui/catalog'

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.]+/gu, ' ')
    .trim()

// Keep the normalized words with the control snapshot across keystrokes.
// A shortcut may have its own label, so its path still comes from the row.
interface Description {
  text: string
  label: string
  key?: string
}
const descriptions = new WeakMap<SongControl, Description>()
function describe(field: SongControl): Description {
  const saved = descriptions.get(field)
  if (saved !== undefined) return saved
  const words = [field.key, field.key.replace(/([a-z])([A-Z])/g, '$1 $2'), field.label]
  if (field.studioKey) {
    const editor = settingEditor(field.studioKey)
    words.push(settingLabel(field.studioKey))
    if ('options' in editor) words.push(editor.options.join(' '))
  }
  const choices = field.choices
  if (choices?.length) words.push(choices.join(' '))
  const description = { text: normalize(words.join(' ')), label: normalize(field.label) }
  descriptions.set(field, description)
  return description
}

function tagsById(nodes: readonly SongNode[]) {
  const tags = new Map<string, string[]>()
  for (const folder of nodes.find(row => row.id === '~tags')?.children ?? []) {
    for (const row of folder.children ?? []) {
      const id = original(row)
      const names = tags.get(id) ?? []
      names.push(folder.label.toLowerCase())
      tags.set(id, names)
    }
  }
  return tags
}

// Match a missing effect once per compatible strip, even when several
// settings match. A preview has no value, route, favorite or folder address.
const vocabulary = new Map<TrackId, Map<string, string[]>>()
function insertTerms(track: TrackId) {
  const saved = vocabulary.get(track)
  if (saved) return saved
  const bank = new Map<string, string[]>()
  // The strip already owns an ordered index of its insert addresses.
  // Narrow from a string to avoid comparing every Binding with every Field.
  for (const key of Object.values<string | undefined>(deviceKeys(track))) {
    if (!key || !isField(key)) continue
    const owner = insertOwners.get(key)
    if (!owner) continue
    const id = 'strip:' + owner.device
    const words = bank.get(id) ?? []
    const text = normalize(key + ' ' + settingLabel(key))
    words.push(` ${text} `)
    bank.set(id, words)
  }
  vocabulary.set(track, bank)
  return bank
}

export interface SongMatches {
  readonly found: SongNode[]
  readonly expanded: Set<string>
  readonly first: SongNode | undefined
  readonly results: SongNode[]
  readonly previews: number
  readonly count: number
}

export function searchSong(nodes: readonly SongNode[], query: string, picked: ReadonlySet<string>) {
  return query.trim() || picked.size ? findRows(nodes, query, picked, true) : undefined
}

/** Preserve the tree's signal order. The results list ranks each address
 * once, even if several bookmarks point to it. A whole word of a personal
 * tag takes priority, as it does in Sim. Picking several tags means any. */
export function findRows(
  nodes: readonly SongNode[],
  query: string,
  picked: ReadonlySet<string> = new Set(),
  preview = false,
): SongMatches {
  const address = query.normalize('NFC').trim().toLowerCase()
  const value = normalize(query)
  const words = value
    .split(' ')
    .filter(word => word && (value === 'and' || word !== 'and'))
    .map(word => (word === 'sc' ? 'sidechain' : word))
  // In "LFO B rate" and "MIDI 1 pan", match the lane or track as a word.
  const terms = words.map(word => (word.length === 1 && words.length > 1 ? ' ' + word + ' ' : word))
  const phrase = words.join(' ')
  // Keep symbols and emoji in a tag if stripping punctuation would leave
  // nothing for the text search. An empty term must never match every dial.
  const symbols = !!address && !terms.length
  const matches = (text: string) => !symbols && terms.every(term => text.includes(term))
  const tags = tagsById(nodes)
  const expanded = new Set<string>()
  const hits = new Map<string, { row: SongNode; score: number }>()
  let first: SongNode | undefined
  let best = Infinity
  let previews = 0

  function consider(row: SongNode, score: number) {
    if (score < best) {
      first = row
      best = score
    }
    if (!row.field) return
    const id = original(row)
    if ((hits.get(id)?.score ?? Infinity) > score) hits.set(id, { row, score })
  }

  function rank(label: string, key: string, place: string, own: string) {
    if (label === phrase || key === phrase || place.endsWith(' ' + phrase + ' ')) return 0
    if (matches(place + key + ' ') && (phrase.endsWith(' ' + label) || phrase.endsWith(' ' + key))) return 1
    if (label.startsWith(phrase + ' ')) return 1
    if ((' ' + label + ' ').includes(' ' + phrase + ' ')) return 2
    if (own.includes(' ' + phrase + ' ')) return 3
    if (label.startsWith(phrase)) return 4
    if (label.includes(phrase)) return 5
    return matches(own) ? 6 : 7
  }

  function visit(row: SongNode, path: string): SongNode[] {
    const alias = row.id.startsWith('~')
    const field = row.field
    if (field) {
      const id = original(row)
      const names = tags.get(id)
      if (address.includes('#') && id.toLowerCase() === address) {
        consider(row, alias ? 10 : -4)
        return [row]
      }
      if (picked.size) {
        if (!names?.some(tag => picked.has(tag))) return []
        consider(row, alias ? 1 : 0)
        return [row]
      }
      if (symbols) {
        if (!names?.some(name => name.includes(address))) return []
        consider(row, alias ? 1 : 0)
        return [row]
      }
      const description = describe(field)
      const label = row.label === field.label ? description.label : normalize(row.label)
      const place = path + label + ' '
      const own = place + description.text + ' '
      const tagged = names?.map(normalize)
      if (!matches(tagged ? own + tagged.join(' ') + ' ' : own) && !tagged?.includes(value)) return []
      const wholeTag = tagged?.some(tag => tag === value || tag.split(' ').includes(value))
      description.key ??= normalize(field.key)
      const score = wholeTag ? -2 : rank(label, description.key, place, own)
      consider(row, score + (alias ? 10 : 0))
      return [row]
    }

    const label = normalize(row.label)
    const context = path + label + ' ' + (row.app ? row.app + ' ' : '')
    const tag = row.id.startsWith('~tags/')
    const exact = symbols ? row.label.toLowerCase() === address : label === (tag ? value : phrase)
    const hit = !picked.size && (matches(context) || (tag && exact))
    const children = (row.children ?? []).flatMap(child => visit(child, context))
    if (
      preview &&
      typeof row.place === 'string' &&
      row.place === row.id &&
      !picked.size &&
      !symbols &&
      !hit &&
      value.length > 1 &&
      !address.includes('#')
    ) {
      const available = availableEffects(row.place)
      const present = new Set(row.children?.map(node => node.device?.entry.key))
      const bank = insertTerms(row.place)
      for (const effect of available) {
        const key = 'strip:' + effect
        const [title] = effectInfo[effect]
        if (present.has(key)) continue
        const names = context + normalize(title + ' ' + effect) + ' '
        // Test the shared path once. Any remaining words must belong to
        // one setting, even when this effect has hundreds of parameters.
        const missing = terms.filter(term => !names.includes(term))
        if (missing.length && !bank.get(key)?.some(text => missing.every(term => text.includes(term))))
          continue
        const link: SongNode = {
          id: row.id + '/unused/' + key,
          place: row.place,
          preview: key,
          label: title,
          note: 'Not in use',
          dim: 'soft',
          controls: [],
          tip: 'Follow the arrow to preview this effect. Choose Add device in the mixer to put it on this strip.',
        }
        children.push(link)
        consider(link, 20)
        previews++
      }
    }
    if (!children.length && !hit) return []
    const count = children.reduce(
      (sum, child) => sum + (child.field || child.preview ? 1 : (child.count ?? 0)),
      0,
    )
    // Track rows share their strip controls with a child named Controls.
    // Selecting a branch during a search must only expose its matching dials.
    const visible = new Set(children.flatMap(child => child.controls))
    const controls = row.controls.filter(control => visible.has(control))
    const branch: SongNode = { ...row, controls, children, count, hasChildren: !!children.length }
    if (hit) {
      // A search for a tag by its full name opens that tag's controls.
      consider(branch, tag && exact ? -3 : exact ? -1 : matches(' ' + label + ' ') ? 2 : 8)
    }
    if (children.length) expanded.add(row.id)
    return [branch]
  }
  const found = nodes.flatMap(node => visit(node, ' '))
  const results = [...hits.values()].sort((a, b) => a.score - b.score).map(hit => hit.row)
  return { found, expanded, first, results, previews, count: results.length }
}
