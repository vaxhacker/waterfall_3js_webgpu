// Glass values have the same order as every user palette. The paper
// lightness is separate so a blue title bar can sit above a warm dialog.
type Glass = readonly [number, number, number, number, number, number, number, number]
export type Workstation = 'cde' | 'openlook' | 'news' | 'mwm' | 'nextstep' | 'irix'
type Chrome =
  | Workstation
  | 'dos' | 'warp' | 'workbench' | 'gem' | 'geos' | 'motif'
  | 'win1' | 'win2' | 'win3' | 'classic' | 'luna' | 'aero' | 'metro' | 'fluent'
  | 'system' | 'platinum' | 'aqua' | 'brushed' | 'dark'
type Era = 'Early desktops' | 'Windows' | 'Macintosh' | 'Workstations'

const desktop = (
  group: Era, glass: Glass, chrome: Chrome, paper: number, bar: string, ink: string, stripes = false,
) => ({ group, glass, chrome, paper, bar, ink, stripes })
const early = desktop.bind(null, 'Early desktops')
const win = desktop.bind(null, 'Windows')
const mac = desktop.bind(null, 'Macintosh')
const workstation = (glass: Glass, chrome: Workstation, paper: number, bar: string, ink: string) =>
  desktop('Workstations', glass, chrome, paper, bar, ink)
const black = '#000'
const white = '#fff'
const navy = '#000080'
// The 16-colour palette uses #c0c0c0. Rounding to 75% loses a step.
const gray = 192 / 255 * 100
const silver = [220, 240, 0, 0, 100, 100, 0, 0] as const
const monochrome = [210, 215, 0, 0, 100, 100, 0, 0] as const
const platinum = 'linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)'
const aqua = 'linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)'
const gleam = 'linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)'
export const desktops = {
  'Amiga Workbench': early([210, 33, 100, 0, 100, 100, 0, 0], 'workbench', 33, white, '#0055aa', true),
  'Atari ST': early([150, 140, 0, 0, 100, 100, 0, 0], 'gem', 100, white, black, true),
  'GEOS 64': early([238, 235, 0, 0, 100, 100, 0, 0], 'geos', 99, '#fdfdfd', black, true),
  'PC/GEOS': early([185, 187, 7, 0, 100, 100, 0, 0], 'motif', 78, '#00676b', white, true),
  'Windows 1.0': win([186, 235, 0, 0, 100, 100, 0, 0], 'win1', 100, '#0000aa', white),
  'Windows 2.0': win([227, 240, 0, 0, 100, 100, 0, 0], 'win2', 100, black, white),
  'Windows 3.0': win(silver, 'win3', 76, '#000080', white),
  'Windows 3.1': win(silver, 'win3', gray, navy, white),
  'Windows 3.11': win(silver, 'win3', gray, navy, white),
  'Windows 3.11 Rainy Day': win([204, 215, 24, 0, 100, 100, 0, 0], 'win3', 75, '#40566d', white),
  'Windows 3.11 Hot Dog': win([60, 0, 100, 0, 100, 100, 0, 0], 'win3', 56, '#a00000', '#ffff00'),
  'Windows 3.11 Ocean': win([180, 189, 31, 0, 100, 100, 0, 0], 'win3', 76, '#005b61', white),
  'Windows NT 3.51': win([182, 186, 11, 0, 100, 100, 0, 0], 'win3', 76, '#004f58', white),
  'Windows 95': win(silver, 'classic', gray, navy, white),
  'Windows NT 4.0': win(silver, 'classic', gray, navy, white),
  'Windows 98': win(silver, 'classic', gray, 'linear-gradient(90deg,#000080,#1084d0)', white),
  'Windows 2000': win([45, 224, 9, 0, 100, 100, 0, 0], 'classic', 83, 'linear-gradient(90deg,#0a246a,#a6caf0)', white),
  'Windows Me': win([44, 211, 7, 0, 100, 100, 0, 0], 'classic', 81, 'linear-gradient(90deg,#0a246a 12%,#a6caf0)', white),
  'Windows XP': win(
    [51, 219, 34, 0, 100, 100, 0, 8], 'luna', 89,
    'linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)', white,
  ),
  'Windows XP Olive': win(
    [64, 80, 24, 0, 100, 100, 0, 8], 'luna', 89,
    'linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)', white,
  ),
  'Windows Vista': win(
    [194, 209, 36, 42, 91, 81, 16, 8], 'aero', 90,
    gleam + ',linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)', '#091b31',
  ),
  'Windows 7': win(
    [210, 207, 45, 45, 95, 84, 14, 7], 'aero', 92,
    gleam + ',linear-gradient(#daf4ff77,#73b9ec97)', '#091627',
  ),
  'Windows 8': win([210, 202, 0, 0, 48, 100, 0, 0], 'metro', 94, '#74b6e6', black),
  'Windows 10': win([213, 207, 0, 0, 25, 100, 0, 0], 'fluent', 97, white, black),
  'Windows 11': win([231, 199, 20, 6, 18, 94, 28, 9], 'fluent', 18, '#272a36', white),
  'Mac System 1': mac(monochrome, 'system', 100, white, black, true),
  'Mac System 6': mac(monochrome, 'system', 100, white, black, true),
  'Mac System 7': mac([226, 226, 3, 0, 100, 100, 0, 0], 'system', 92, '#ddd', black, true),
  'Mac OS 8': mac([235, 240, 0, 0, 100, 100, 0, 0], 'platinum', 87, platinum, black, true),
  'Mac OS 9 Platinum': mac([234, 238, 0, 0, 100, 100, 0, 0], 'platinum', 87, platinum, black, true),
  'Mac OS X Aqua': mac([215, 213, 12, 12, 95, 98, 5, 10], 'aqua', 96, aqua, '#121516', true),
  'Mac OS X Brushed': mac([215, 214, 1, 16, 87, 100, 0, 9], 'brushed', 77,
    'linear-gradient(#ededed8c,transparent)', '#111'),
  'macOS Dark': mac([237, 210, 6, 5, 25, 91, 23, 12], 'dark', 17, 'linear-gradient(#424246,#37373b)', white),
  // Keep existing theme ordinals stable in earlier URLs. The picker groups by era.
  'DOS ASCII': early([240, 180, 100, 0, 100, 100, 0, 0], 'dos', 100 / 3, '#0000aa', '#ffff55'),
  // Append new desktop IDs. Saved scenes use the positions of earlier entries.
  'CDE': workstation([236, 233, 15, 0, 100, 100, 0, 0], 'cde', 73, '#686d9d', white),
  'Solaris OpenWindows': workstation([204, 211, 4, 0, 100, 100, 0, 0], 'openlook', 82, '#d5d8da', black),
  'Sun NeWS': workstation([211, 210, 0, 0, 100, 100, 0, 0], 'news', 96, white, black),
  'OSF/Motif': workstation([188, 188, 7, 0, 100, 100, 0, 0], 'mwm', 77, '#165c68', white),
  'NeXTSTEP': workstation([210, 210, 0, 0, 100, 100, 0, 0], 'nextstep', 67, black, white),
  'SGI IRIX': workstation([248, 264, 9, 5, 100, 100, 0, 0], 'irix', 78,
    'linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)', '#151024'),
  'OS/2 Warp': desktop('Workstations', [226, 231, 0, 0, 100, 100, 0, 0], 'warp', 80,
    'linear-gradient(#3f63cf,#1b379f 48%,#10218c)', white),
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
