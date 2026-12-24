/** How a scene's Macros panel is dressed. These names are saved in scenes and
 * links, so keep them when a drawing changes. */
export const wallpapers = [
  'Plain', 'Graphite', 'Champagne', 'Crimson', 'Tropical', 'Space', 'Ice', 'Lava', 'Ruins', 'Neon',
] as const
export const controlStyles = ['Slider', 'Light ring', 'Machined knob', 'Gloss knob'] as const
export const labelStyles = ['Plain', 'Print', 'Engraved', 'Masking tape'] as const

export type Wallpaper = (typeof wallpapers)[number]
export type ControlStyle = (typeof controlStyles)[number]
export type LabelStyle = (typeof labelStyles)[number]

export interface MacroLook {
  readonly wallpaper: Wallpaper
  readonly control: ControlStyle
  readonly label: LabelStyle
}

/** Accept a saved look, or nothing at all, which means automatic. */
export function readMacroLook(value: unknown): MacroLook | undefined {
  if (value === undefined || value === null) return
  const bad = () => Error('Scene contains an invalid macro panel look')
  if (typeof value !== 'object') throw bad()
  const { wallpaper, control, label } = value as Record<string, unknown>
  const from = <T extends string>(names: readonly T[], name: unknown): T => {
    const found = names.find(item => item === name)
    if (found === undefined) throw bad()
    return found
  }
  return {
    wallpaper: from(wallpapers, wallpaper),
    control: from(controlStyles, control),
    label: from(labelStyles, label),
  }
}

export function sameLook(a: MacroLook | undefined, b: MacroLook | undefined) {
  return a === b || !!a && !!b && a.wallpaper === b.wallpaper && a.control === b.control && a.label === b.label
}
