import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel } from '@waterfallsim/studio/scene/macros'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { inspectorPath, sharedWater } from '@waterfallsim/studio/ui/paths'
import { missingInsert } from '@waterfallsim/studio/ui/setting-availability'
import { shortLabel } from '@waterfallsim/studio/ui/setting-facts'
import { folderTrail, SettingTree, type SettingFolder } from '@waterfallsim/studio/ui/setting-tree'
import { folderPieces, type ScenePlace } from '@waterfallsim/studio/ui/scene-folders'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'

export type Folder = SettingFolder<ScenePlace>

/** A row of Explorer's tree: a branch, a folder in one, or a single setting.
 * A setting can be in several branches, so ids name the whole way down. */
export interface ExplorerNode extends TreeNode {
  readonly children?: readonly ExplorerNode[]
  /** The setting this row stands for. */
  readonly field?: Field
  /** The folder whose name and icon this row has. */
  readonly folder?: Folder
  /** The controls of a whole folder in one place, tools and pictures too. */
  readonly whole?: Folder
  /** An effect outside its mixer chain, with the settings it would have. */
  readonly unused?: Field | undefined
}
/** What people collect, above the folders. The marks keep these ids apart
 * from the names of folders. */
export const branches = { scene: '~scene', changed: '~changed', favorites: '~favorites', tags: '~tags', recent: '~recent' } as const
export interface TagBranch {
  readonly name: string
  readonly keys: readonly Field[]
}

const none: ReadonlySet<Field> = new Set()
const below = ' › '
const leafId = (parent: string, key: Field) => `${parent}#${key}`
/** Tags are free text. Nothing in one may look like a step down the tree. */
export const tagId = (name: string) => branches.tags + below + encodeURIComponent(name.toLowerCase())
export const isBranch = (id: string) => id.startsWith('~')

/** The nodes from the top down to `id`. It stops early at what is gone, and
 * opens no other folder on the way. */
export function trailTo(nodes: readonly ExplorerNode[], id: string): ExplorerNode[] {
  const next = nodes.find((node) => id === node.id || id.startsWith(node.id + below) || id.startsWith(`${node.id}#`))
  return next ? [next, ...(next.id === id ? [] : trailTo(next.children ?? [], id))] : []
}
/** Every setting at or below a node, once. */
export function fieldsIn(node: ExplorerNode): readonly Field[] {
  const all = (at: ExplorerNode): readonly Field[] => at.field ? [at.field] : (at.children ?? []).flatMap(all)
  return [...new Set(all(node))]
}
/** The ids of a node and all folders below it. */
export function foldersIn(node: ExplorerNode): string[] {
  return node.children?.length ? [node.id, ...node.children.flatMap(foldersIn)] : []
}
/** Only what leads to these settings, with the number found in each folder.
 * The folder `kept` stays for other controls that it has. */
export function pruned(nodes: readonly ExplorerNode[], keys: ReadonlySet<Field>, scene: Settings, kept?: string): ExplorerNode[] {
  const inserts = new Set([...keys].map((key) => missingInsert(scene, key)))
  const visit = (node: ExplorerNode): ExplorerNode | undefined => {
    if (node.field) return keys.has(node.field) ? node : undefined
    if (node.unused) return inserts.has(missingInsert(scene, node.unused)) ? node : undefined
    const children = (node.children ?? []).map(visit).filter((child) => !!child)
    const { id, label, folder } = node
    if (!children.length) return id === kept ? { id, label, ...(folder && { folder }) } : undefined
    return { id, label, children, count: children.reduce((n, child) => n + (child.count ?? 1), 0), ...(folder && { folder }) }
  }
  return nodes.map(visit).filter((node) => !!node)
}

const leaf = (parent: string, key: Field, label: string): ExplorerNode => ({ id: leafId(parent, key), label, field: key, filled: parent !== branches.recent })
const nameOf = (scene: Settings, key: Field, name: (key: Field) => string) => isMacro(key) ? macroLabel(scene, key) : name(key)

/** The row with the controls that a folder has besides its settings. */
export const wholeId = (folder: string) => `${folder}#`
function wholeLabel({ label, pieces }: Folder) {
  const place = pieces[0]?.place
  return place === 'Sound' ? `Open ${label}` : place === 'Mix' ? 'Mix controls' : 'All controls together'
}

/** Thousands of settings have a row, but few are ever opened. A folder makes
 * the rows inside it when something first asks for them. */
class FolderNode implements ExplorerNode {
  readonly id: string
  readonly label: string
  readonly note: string | undefined
  readonly count: number | undefined
  private inside?: readonly ExplorerNode[]
  constructor(readonly folder: Folder, private readonly scene: Settings, private readonly tools: boolean) {
    this.id = folder.id
    this.label = folder.label
    this.note = folder.note
    this.count = folder.count
  }
  get unused() {
    return this.folder.unused
  }
  get children(): readonly ExplorerNode[] {
    const { folder, scene, tools } = this
    this.inside ??= [
      ...(tools && folder.pieces.length ? [{ id: wholeId(folder.id), whole: folder, filled: true,
        label: wholeLabel(folder) }] : []),
      ...folder.named.map((key) => leaf(folder.id, key, nameOf(scene, key, shortLabel))),
      ...folder.children.map((child) => new FolderNode(child as Folder, scene, tools)),
    ]
    return this.inside
  }
}

interface Draft {
  id: string
  label: string
  folder?: Folder
  keys: Field[]
  children: Map<string, Draft>
}
/** Settings from anywhere, under the folders they live in. Rows in `held` only
 * wait for someone to let go of them, so no number includes them. */
function placed(id: string, label: string, keys: readonly Field[], folders: readonly Folder[], scene: Settings, held?: ReadonlySet<Field>): ExplorerNode {
  const root: Draft = { id, label, keys: [], children: new Map() }
  for (const key of keys) {
    let at = root
    for (const folder of folderTrail(folders, key)) {
      let next = at.children.get(folder.label)
      if (!next) {
        next = { id: at.id + below + folder.label, label: folder.label, folder, keys: [], children: new Map() }
        at.children.set(folder.label, next)
      }
      at = next
    }
    at.keys.push(key)
  }
  const node = (draft: Draft): ExplorerNode => {
    const children = [...draft.keys.map((key) => leaf(draft.id, key, nameOf(scene, key, shortLabel))), ...[...draft.children.values()].map(node)]
    const count = children.reduce((n, { count, field }) => n + (count ?? (field && held?.has(field) ? 0 : 1)), 0)
    return { id: draft.id, label: draft.label, children, count,
      ...(draft.folder && { folder: draft.folder }) }
  }
  return node(root)
}
const listed = (id: string, label: string, keys: readonly Field[], scene: Settings): ExplorerNode =>
  ({ id, label, count: keys.length, children: keys.map((key) => leaf(id, key, nameOf(scene, key, settingLabel))) })

export interface ExplorerInput {
  /** Authored values. */
  readonly base: Settings
  readonly scene: readonly Field[]
  readonly changed: readonly Field[]
  /** Settings in `changed` that are back at their loaded values. */
  readonly restored?: ReadonlySet<Field>
  readonly custom?: readonly ExplorerNode[]
  readonly recent?: readonly Field[]
  readonly favorites: readonly Field[]
  readonly tags: readonly TagBranch[]
  /** Give each folder a row with all its controls, for a view that has no
   * other place to show them. */
  readonly whole: boolean
}

/** Everything in Explorer as one tree. A branch keeps its nodes until what
 * is in it changes, so ordinary edits and live values draw nothing again. */
export class ExplorerTree {
  private readonly settings = new SettingTree<ScenePlace>(folderPieces)
  private readonly made = new Map<string, { from: readonly unknown[]; node: ExplorerNode }>()
  private current: readonly ExplorerNode[] = []

  folders(base: Settings): readonly Folder[] {
    return this.settings.nodes(base)
  }
  /** The folder that shows a setting. The one of the river does not have the
   * controls it shares with the falls while there is no linked river. */
  home(base: Settings, key: Field): Folder | undefined {
    const path = sharedWater.includes(key) ? inspectorPath(key, base.riverLinked, base.riverEnabled) : undefined
    return folderTrail(this.folders(base), key, path).at(-1)
  }
  /** How many of these settings live in each folder. */
  inside(base: Settings, keys: Iterable<Field>): ReadonlyMap<string, number> {
    const counts = new Map<string, number>()
    for (const key of keys) for (const { id } of folderTrail(this.folders(base), key)) counts.set(id, (counts.get(id) ?? 0) + 1)
    return counts
  }
  private keep(id: string, from: readonly unknown[], make: () => ExplorerNode) {
    const known = this.made.get(id)
    if (known && known.from.length === from.length && known.from.every((item, i) => item === from[i])) return known.node
    const node = make()
    this.made.set(id, { from, node })
    return node
  }
  nodes({ base, scene, changed, restored = none, custom = [], recent = [], favorites, tags, whole }: ExplorerInput): readonly ExplorerNode[] {
    const folders = this.folders(base)
    // Folders are new objects when a macro or an effect comes or goes.
    const named = folders.find(({ id }) => id === 'Macros')
    const next = [
      this.keep(branches.scene, [folders, ...scene], () => placed(branches.scene, 'This scene', scene, folders, base)),
      this.keep(branches.changed, [folders, ...changed, '', ...restored], () => placed(branches.changed, 'Changed', changed, folders, base, restored)),
      this.keep(branches.favorites, [named, ...favorites], () => listed(branches.favorites, 'Favorites', favorites, base)),
      this.keep(branches.tags, [named, ...tags.flatMap(({ name, keys }) => [name, ...keys])], () => ({
        id: branches.tags, label: 'Tags', count: tags.length, children: tags.map(({ name, keys }) => listed(tagId(name), name, keys, base)),
      })),
      this.keep(branches.recent, [named, ...recent], () => listed(branches.recent, 'Recent', recent, base)),
      ...custom,
      ...folders.map((folder) => this.keep(folder.id, [folder, whole], () => new FolderNode(folder, base, whole))),
    ]
    if (next.length !== this.current.length || next.some((node, i) => node !== this.current[i])) this.current = next
    return this.current
  }
}
