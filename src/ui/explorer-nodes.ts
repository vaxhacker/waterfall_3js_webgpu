import { isMacro } from '../sim/macro-dials'
import { macroLabel } from '../sim/macros'
import type { Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import type { Field } from './fields'
import { sectionHint } from './parameter-help'
import { missingInsert } from './setting-availability'
import { shortLabel } from './setting-facts'
import { folderTrail, SettingTree, type SettingFolder } from './setting-tree'
import { simulationPieces, type SimulationPlace } from './simulation-folders'
import type { TreeNode } from './tree-view'

export type Folder = SettingFolder<SimulationPlace>

/** A row of Explorer's tree: a branch, a folder in one, or a single setting.
 * A setting can be in several branches, so ids name the whole way down. In one
 * column the rows end at the folders, whose controls are right under them. */
export interface ExplorerNode extends TreeNode {
  readonly children?: readonly ExplorerNode[]
  /** The setting this row stands for. */
  readonly field?: Field
  /** The folder whose name and icon this row has. */
  readonly folder?: Folder
  /** The settings of a branch, for the list under its row in one column. */
  readonly every?: readonly Field[]
  /** An effect outside its mixer chain, with the settings it would have. */
  readonly unused?: Field | undefined
}
/** What people collect, above the folders. The marks keep these ids apart
 * from the names of folders. */
export const branches = { scene: '~scene', changed: '~changed', favorites: '~favorites', tags: '~tags' } as const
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
  const all = (at: ExplorerNode): readonly Field[] => at.every ?? (at.field ? [at.field] : (at.children ?? []).flatMap(all))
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

const leaf = (parent: string, key: Field, label: string): ExplorerNode => ({ id: leafId(parent, key), label, field: key })
const nameOf = (scene: Settings, key: Field, name: (key: Field) => string) => isMacro(key) ? macroLabel(scene, key) : name(key)

/** Thousands of settings have a row, but few are ever opened. A folder makes
 * the rows inside it when something first asks for them. */
class FolderNode implements ExplorerNode {
  readonly id: string
  readonly label: string
  readonly note: string | undefined
  readonly count: number | undefined
  readonly filled: boolean
  readonly trailing: boolean
  readonly tip: string | undefined
  private inside?: readonly ExplorerNode[]
  constructor(readonly folder: Folder, private readonly scene: Settings, private readonly single: boolean) {
    this.id = folder.id
    this.label = folder.label
    this.note = folder.note
    this.count = folder.count
    this.filled = single && !!folder.filled
    this.trailing = !!folder.trailing
    // Beside the tree the settings themselves say it.
    this.tip = single ? sectionHint(folder.label, 'group') : undefined
  }
  get unused() {
    return this.folder.unused
  }
  get children(): readonly ExplorerNode[] {
    const { folder, scene, single } = this
    this.inside ??= [
      ...(single ? [] : folder.named.map((key) => leaf(folder.id, key, nameOf(scene, key, shortLabel)))),
      // The controls of a folder already include the sections inside it.
      ...folder.children.filter(({ inner }) => !single || !inner).map((child) => new FolderNode(child as Folder, scene, single)),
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
/** A branch with its controls under it. */
const filled = (id: string, label: string, every: readonly Field[], count = every.length): ExplorerNode => ({ id, label, every, count, filled: true })
const listed = (id: string, label: string, keys: readonly Field[], scene: Settings): ExplorerNode =>
  ({ id, label, count: keys.length, children: keys.map((key) => leaf(id, key, nameOf(scene, key, settingLabel))) })

export interface ExplorerInput {
  /** Authored values. */
  readonly base: Settings
  readonly scene: readonly Field[]
  readonly changed: readonly Field[]
  /** Settings in `changed` that are back at their loaded values. */
  readonly restored?: ReadonlySet<Field>
  readonly favorites: readonly Field[]
  readonly tags: readonly TagBranch[]
  /** One column: the controls are under the rows of the folders. */
  readonly single: boolean
}

/** Everything in Explorer as one tree. A branch keeps its nodes until what
 * is in it changes, so ordinary edits and live values draw nothing again. */
export class ExplorerTree {
  private readonly settings = new SettingTree<SimulationPlace>(simulationPieces)
  private readonly made = new Map<string, { from: readonly unknown[]; node: ExplorerNode }>()
  private current: readonly ExplorerNode[] = []

  folders(base: Settings): readonly Folder[] {
    return this.settings.nodes(base)
  }
  /** The folder that shows a setting. In one column a `single` folder has the
   * sections inside it on show as well. */
  home(base: Settings, key: Field, single = false): Folder | undefined {
    return folderTrail(this.folders(base), key).filter(({ inner }) => !single || !inner).at(-1)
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
  nodes({ base, scene, changed, restored = none, favorites, tags, single }: ExplorerInput): readonly ExplorerNode[] {
    const folders = this.folders(base)
    // Folders are new objects when a macro or an effect comes or goes.
    const named = folders.find(({ id }) => id === 'Macros')
    const { scene: own, changed: edits, favorites: pinned, tags: marked } = branches
    const next = [
      this.keep(own, [folders, single, ...scene], () => single ? filled(own, 'This scene', scene) : placed(own, 'This scene', scene, folders, base)),
      this.keep(edits, [folders, single, ...changed, '', ...restored], () => single
        ? filled(edits, 'Changed', changed, changed.filter((key) => !restored.has(key)).length)
        : placed(edits, 'Changed', changed, folders, base, restored)),
      this.keep(pinned, [named, single, ...favorites], () => single ? filled(pinned, 'Favorites', favorites) : listed(pinned, 'Favorites', favorites, base)),
      this.keep(marked, [named, single, ...tags.flatMap(({ name, keys }) => [name, ...keys])], () => ({
        id: marked, label: 'Tags', count: tags.length, filled: single,
        children: tags.map(({ name, keys }) => single ? filled(tagId(name), name, keys) : listed(tagId(name), name, keys, base)),
      })),
      ...folders.map((folder) => this.keep(folder.id, [folder, single], () => new FolderNode(folder, base, single))),
    ]
    if (next.length !== this.current.length || next.some((node, i) => node !== this.current[i])) this.current = next
    return this.current
  }
}
