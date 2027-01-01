const storageKey = 'cascade.explorer.v1'
const most = 4000

/** Where someone was in Explorer, and how wide they made its columns. */
export interface ExplorerPlace {
  readonly open: readonly string[]
  readonly at: string
  readonly tree: number
  readonly about: number
}
export const firstPlace: ExplorerPlace = { open: [], at: '', tree: 0, about: 0 }

const width = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0

/** Another version may have written this. Take what makes sense. */
export function readPlace(): ExplorerPlace {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!saved || typeof saved !== 'object') return firstPlace
    const { open, at, tree, about } = saved as Partial<Record<keyof ExplorerPlace, unknown>>
    return {
      open: Array.isArray(open) ? open.filter((id): id is string => typeof id === 'string').slice(0, most) : [],
      at: typeof at === 'string' ? at : '', tree: width(tree), about: width(about),
    }
  } catch {
    return firstPlace
  }
}
export function writePlace(place: ExplorerPlace) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(place))
  } catch {
    // Private windows and full disks refuse. It still works until reload.
  }
}
