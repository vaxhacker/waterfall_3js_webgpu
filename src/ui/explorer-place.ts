const storageKey = 'cascade.explorer.v1'
const most = 4000

/** Where someone was in Explorer, and how they left its window. */
export interface ExplorerPlace {
  /** Open rows of the tree beside the settings. */
  readonly open: readonly string[]
  /** Open rows in one column, where the controls are under them. Nothing here
   * means that nobody has used it yet. */
  readonly single?: readonly string[] | undefined
  readonly at: string
  readonly tree: number
  readonly about: number
  /** One narrow column at the right, beside the falls, for whoever asks for it. */
  readonly column: boolean
  /** Whether its window was closed. Nothing here means nobody has said. */
  readonly closed?: boolean | undefined
}
export const firstPlace: ExplorerPlace = { open: [], at: '', tree: 0, about: 0, column: false }

const width = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
const ids = (value: unknown) => Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string').slice(0, most) : undefined

/** Another version may have written this. Take what makes sense. */
export function readPlace(): ExplorerPlace {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!saved || typeof saved !== 'object') return firstPlace
    const { open, single, at, tree, about, column, closed } = saved as Partial<Record<keyof ExplorerPlace, unknown>>
    return {
      open: ids(open) ?? [], single: ids(single), at: typeof at === 'string' ? at : '', tree: width(tree), about: width(about),
      column: column === true, closed: typeof closed === 'boolean' ? closed : undefined,
    }
  } catch {
    return firstPlace
  }
}
/** Save a part of it. The window and what is in it know different parts. */
export function writePlace(part: Partial<ExplorerPlace>) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...readPlace(), ...part }))
  } catch {
    // Private windows and full disks refuse. It still works until reload.
  }
}
