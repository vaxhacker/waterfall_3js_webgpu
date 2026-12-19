// Original interface treatments with period-inspired color and chrome.
// The eight glass values have the same order as every user palette.
type Glass = readonly [number, number, number, number, number, number, number, number]
type Edge = 'mono' | 'flat' | 'raised' | 'etched' | 'pill' | 'glass' | 'slate'
type Era = 'Early desktops' | 'Windows' | 'Macintosh'
const desktop = (group: Era, glass: Glass, edge: Edge, bar: string, ink: string, stripes = false) => ({
  group,
  glass,
  edge,
  bar,
  ink,
  stripes,
})
const early = desktop.bind(null, 'Early desktops')
const win = desktop.bind(null, 'Windows')
const mac = desktop.bind(null, 'Macintosh')
const black = '#121218',
  white = '#fff'
export const desktops = {
  'Amiga Workbench': early([215, 33, 91, 27, 100, 98, 0, 0], 'raised', '#f4faff', '#053691', true),
  'Atari ST': early([184, 154, 11, 11, 100, 97, 0, 0], 'mono', '#eeeede', black, true),
  'GEOS 64': early([245, 56, 44, 0, 100, 100, 0, 0], 'mono', '#e2dfff', '#251747', true),
  'PC/GEOS': early([176, 47, 51, 21, 83, 95, 0, 2], 'raised', '#1c8390 0%,#065763 52%,#084549', white, true),
  'Windows 1.0': win([221, 47, 87, 0, 100, 100, 0, 0], 'flat', '#e5edff', '#001054'),
  'Windows 2.0': win([239, 176, 66, 0, 100, 100, 0, 0], 'flat', '#010190', white, true),
  'Windows 3.0': win([236, 60, 11, 0, 100, 100, 0, 0], 'raised', '#05068a', white),
  'Windows 3.1': win([231, 189, 25, 0, 100, 100, 0, 0], 'raised', '#00006f', white),
  'Windows 3.11': win([225, 240, 0, 0, 100, 100, 0, 0], 'raised', '#000080', white),
  'Windows 3.11 Rainy Day': win([202, 215, 24, 8, 100, 100, 0, 0], 'raised', '#224a62', white),
  'Windows 3.11 Hot Dog': win([49, 1, 99, 0, 100, 100, 0, 0], 'raised', '#9c0000', '#ffff48'),
  'Windows 3.11 Ocean': win([174, 189, 31, 12, 100, 100, 0, 0], 'raised', '#005b61', white),
  'Windows NT 3.51': win([183, 180, 24, 10, 100, 100, 0, 0], 'raised', '#015759', white),
  'Windows 95': win([189, 184, 15, 2, 100, 100, 0, 0], 'raised', '#000080', white),
  'Windows NT 4.0': win([211, 169, 17, 0, 100, 100, 0, 0], 'raised', '#141875', white),
  'Windows 98': win([201, 199, 13, 6, 100, 100, 0, 0], 'raised', '#000080,#2064b0 72%,#73b9da', white),
  'Windows 2000': win([228, 207, 16, 9, 98, 99, 0, 0], 'etched', '#082468,#5987c3', white),
  'Windows Me': win([196, 85, 23, 18, 100, 98, 0, 1], 'etched', '#07549a,#1689ab', white),
  'Windows XP': win(
    [220, 87, 65, 32, 81, 96, 0, 8],
    'pill',
    '#5092ff,#0959dc 24%,#0646c6 85%,#003baf',
    white,
  ),
  'Windows XP Olive': win(
    [83, 44, 36, 27, 91, 96, 0, 8],
    'pill',
    '#b9c090,#616b22 32%,#536222 88%,#758142',
    white,
  ),
  'Windows Vista': win(
    [193, 192, 49, 88, 84, 65, 18, 9],
    'glass',
    '#d2faff9c,#544f582f 48%,#00172c7a 52%,#6ec0dc70',
    white,
  ),
  'Windows 7': win(
    [208, 191, 64, 77, 88, 64, 17, 8],
    'glass',
    '#afdfff,#eef5fd 48%,#9fcefa 52%,#97d5ff',
    '#072746',
  ),
  'Windows 8': win([211, 193, 41, 0, 33, 97, 0, 0], 'slate', '#2587b7', white),
  'Windows 10': win([212, 201, 18, 4, 33, 94, 4, 0], 'slate', '#0965a0', white),
  'Windows 11': win([228, 210, 30, 17, 24, 88, 24, 9], 'slate', '#263247,#1c2945', white),
  'Mac System 1': mac([209, 210, 0, 0, 100, 100, 0, 0], 'mono', white, black, true),
  'Mac System 6': mac([218, 48, 3, 0, 100, 100, 0, 1], 'mono', '#f6f6f2', black, true),
  'Mac System 7': mac([218, 222, 6, 4, 100, 100, 0, 3], 'etched', '#dddde4', black, true),
  'Mac OS 8': mac([255, 252, 9, 9, 100, 100, 0, 4], 'etched', '#e9e7e2,#a7a6b2', black, true),
  'Mac OS 9 Platinum': mac([234, 238, 7, 14, 100, 100, 0, 5], 'etched', '#f6f8ff,#bcbec1', black, true),
  'Mac OS X Aqua': mac(
    [214, 201, 29, 67, 95, 92, 9, 11],
    'pill',
    '#ffffff,#c1daf7 52%,#d8e8fa',
    '#183357',
    true,
  ),
  'Mac OS X Brushed': mac([210, 212, 8, 34, 85, 96, 1, 10], 'raised', '#f4f4f4,#a1a1a4', '#111316'),
  'macOS Dark': mac([230, 211, 14, 17, 32, 77, 25, 13], 'slate', '#424248,#303039', white),
} as const
export type DesktopName = keyof typeof desktops
export type Desktop = (typeof desktops)[DesktopName]
export const desktopNames = Object.keys(desktops) as DesktopName[]
export function desktopFor(name: string): Desktop | undefined {
  return Object.hasOwn(desktops, name) ? desktops[name as DesktopName] : undefined
}
export const desktopGlass = Object.fromEntries(desktopNames.map((k) => [k, desktops[k].glass])) as Record<
  DesktopName,
  Glass
>
