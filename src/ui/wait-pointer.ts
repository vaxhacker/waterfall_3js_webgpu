import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { windowTokens } from '@waterfallsim/studio/ui/window-theme'

/** Desktops that draw smooth lines. The older ones are made of whole pixels. */
const smooth = new Set(['luna', 'aero', 'metro', 'fluent', 'aqua', 'brushed', 'dark'])

// Outline #, glass . and sand s.
const pixels = `
###############
#.............#
###############
 #...........#
 #...........#
 #...........#
 #s.s.s.s.s.s#
 ##sssssssss##
  ##sssssss##
   ##sssss##
    ##sss##
     ##s##
     ##s##
    ##.s.##
   ##..s..##
  ##...s...##
 ##....s....##
 #.....s.....#
 #....sss....#
 #...sssss...#
 #.sssssssss.#
###############
#.............#
###############`.trim().split('\n')

type Inks = { line: string; glass: string; sand: string; edge: string }

function dots({ line, glass, sand }: Inks) {
  const paths = { '#': '', '.': '', s: '' }
  pixels.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/#+|\.+|s+/g))
      paths[run[0] as keyof typeof paths] += `M${x + 8} ${y + 4}h${run.length}v1h-${run.length}z`
  })
  return `<g shape-rendering="crispEdges"><path fill="${line}" d="${paths['#']}"/>` +
    `<path fill="${glass}" d="${paths['.']}"/><path fill="${sand}" d="${paths.s}"/></g>`
}

function lines({ line, glass, sand, edge }: Inks) {
  const frame = 'M8 4h16M8 28h16M10 4v4q0 3 6 8q-6 5-6 8v4M22 4v4q0 3-6 8q6 5 6 8v4'
  return `<g stroke-linecap="round" stroke-linejoin="round"><path fill="none" stroke="${edge}" stroke-width="4.5" d="${frame}"/>` +
    `<path fill="${glass}" d="M10 4h12v4q0 3-6 8q6 5 6 8v4H10v-4q0-3 6-8q-6-5-6-8z"/>` +
    `<path fill="${sand}" d="M11.5 9.5h9q-1 2-4.5 5q-3.5-3-4.5-5zM11.5 26.5q.5-2.5 4.5-4q4 1.5 4.5 4z"/>` +
    `<path fill="none" stroke="${line}" stroke-width="1.75" d="${frame}"/></g>`
}

const made = new Map<string, string>()

/** An hourglass in the style and colors of the chosen interface, for the
 * time a scene change keeps the last picture on the screen. */
export function waitPointer(s: Settings) {
  const chrome = desktopFor(s.theme)?.chrome
  const tokens: Record<string, string | number> = windowTokens(s)
  const dark = !chrome || tokens['desk-style'] === 'dark'
  const inks: Inks = {
    line: dark ? '#fff' : '#000',
    glass: chrome ? String(dark ? tokens['desk-select'] : '#fff') : '#031419b0',
    sand: String(tokens['desk-color'] ?? tokens['window-accent']),
    edge: dark ? '#031419' : '#fff',
  }
  const pixel = !!chrome && !smooth.has(chrome)
  const key = [pixel, ...Object.values(inks)].join()
  let pointer = made.get(key)
  if (!pointer) {
    const art = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${pixel ? dots(inks) : lines(inks)}</svg>`
    pointer = `url("data:image/svg+xml,${encodeURIComponent(art)}") 16 16, wait`
    made.set(key, pointer)
  }
  return pointer
}
