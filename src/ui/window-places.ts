import type { Layout } from './layout'

/** Where a window stands on a touch screen. A sheet lies over the lower half
 * of a phone, `side` is the right half of a phone held sideways. Tablets dock
 * windows left, right or along the bottom, or give one the whole page. */
export type Place = 'sheet' | 'side' | 'left' | 'right' | 'bottom' | 'page'

export interface OpenWindow {
  readonly id: string
  /** Where it stands already. */
  readonly place?: Place | undefined
  /** Someone pulled it off its edge. */
  readonly floating?: boolean
  /** Grows with every use, so the smallest was left alone longest. */
  readonly used: number
}

/** These open over the whole phone: they are read, or played with several
 * fingers, and half a screen has no room for that. */
const whole: ReadonlySet<string> = new Set(['encascada', 'achievements', 'timeline', 'steel', 'agate'])
export const opensWhole = (id: string) => whole.has(id)

/** On a phone their picture is the main control, so it comes first. Every
 * other sheet starts at its first slider or knob. */
const pictureFirst: ReadonlySet<string> = new Set(['caldera', 'liquid'])
export const startsAtPicture = (id: string) => pictureFirst.has(id)

const along: ReadonlySet<string> = new Set(['mixer', 'timeline'])
const pages: ReadonlySet<string> = new Set(['encascada'])

/** The width of a panel, and what has to stay free between two of them. */
export const panelWidth = 400
const between = 360, edge = 8

/** A place for every open window, and the windows that have to go. `open` is
 * in the order they were opened. A window that stands somewhere stays there. */
export function placeWindows(layout: Layout, width: number, height: number, open: readonly OpenWindow[],
  first: 'left' | 'right' = 'right') {
  const places = new Map<string, Place>(), leaving: string[] = []
  if (layout === 'desktop') return { places, leaving }
  if (layout === 'phone') {
    const [front, ...others] = [...open].sort((a, b) => b.used - a.used)
    if (front) places.set(front.id, width > height ? 'side' : 'sheet')
    return { places, leaving: others.map(({ id }) => id) }
  }
  const two = width >= 2 * (panelWidth + edge) + between
  const docked: { id: string, place: Place, used: number }[] = []
  const free = (place: Place) => !docked.some((window) => window.place === place)
  const drop = (gone: (window: { id: string, place: Place }) => boolean) => {
    for (const window of docked.filter(gone)) {
      docked.splice(docked.indexOf(window), 1)
      leaving.push(window.id)
    }
  }
  const sides = () => docked.filter(({ place }) => place === 'left' || place === 'right')
  const oldest = () => sides().sort((a, b) => a.used - b.used)[0]
  const settled = open.filter(({ place, floating }) => !floating && place && place !== 'sheet' && place !== 'side')
  const arriving = open.filter((window) => !window.floating && !settled.includes(window))
  for (const { id, place, used } of settled) if (place && free(place)) docked.push({ id, place, used })
  else leaving.push(id)
  // The tablet was turned and has room for one side only.
  while (!two && sides().length > 1) {
    const last = oldest()
    drop((window) => window === last)
  }
  for (const { id, used } of arriving) {
    if (pages.has(id)) {
      drop(() => true)
      docked.push({ id, place: 'page', used })
      continue
    }
    drop(({ place }) => place === 'page')
    if (along.has(id)) {
      drop(({ place }) => place === 'bottom')
      docked.push({ id, place: 'bottom', used })
      continue
    }
    const wanted = id === 'explorer' ? 'left' : first, other = wanted === 'left' ? 'right' : 'left'
    let place: Place = wanted
    if (!two) drop((window) => sides().includes(window as typeof docked[number]))
    else if (!free(wanted)) {
      if (free(other)) place = other
      else {
        const last = oldest()
        if (last) place = last.place
        drop((window) => window === last)
      }
    }
    docked.push({ id, place, used })
  }
  for (const { id, place } of docked) places.set(id, place)
  return { places, leaving }
}

export interface Box {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/** What docked windows leave of the screen between the toolbar and the tools.
 * Nothing if they leave too little to look at. */
export function freeBox(width: number, height: number, top: number, bottom: number, windows: readonly (Box & { place: Place })[]): Box | undefined {
  const free = { left: 0, top, right: width, bottom }
  for (const box of windows) switch (box.place) {
    case 'left': free.left = Math.max(free.left, box.right); break
    case 'right': case 'side': free.right = Math.min(free.right, box.left); break
    case 'sheet': case 'bottom': free.bottom = Math.min(free.bottom, box.top); break
    case 'page': return
  }
  return free.right - free.left >= Math.min(160, width / 4) && free.bottom - free.top >= Math.min(120, height / 5) ? free : undefined
}
