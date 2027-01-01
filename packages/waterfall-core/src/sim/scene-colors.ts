import { colorTargets, tintEdit } from '@waterfallsim/studio/scene/color'
import { paletteEdit } from '@waterfallsim/studio/scene/color-recipes'
import { crayonEdit, localColorKeys } from '@waterfallsim/studio/scene/material-edits'
import { once } from '@waterfallsim/studio/scene/once'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { stops, zoneLabels, zones } from '@waterfallsim/studio/scene/zones'

interface Hsl {
  readonly hue: number
  readonly saturation: number
  readonly lightness: number
}
/** A color that three settings hold together. */
export interface SceneColor {
  /** As its own window calls it. */
  readonly name: string
  readonly hue: Parameter
  readonly saturation: Parameter
  readonly lightness: Parameter
  /** All that changes when someone picks another. The first one also gives the
   * effect some strength, or nobody would see it. */
  edit(scene: Settings, color: Hsl): Partial<Settings>
}

const tints = colorTargets.map((id): SceneColor => {
  const hue = `tint${id}Hue` as const, saturation = `tint${id}Saturation` as const, lightness = `tint${id}Lightness` as const
  return { name: id, hue, saturation, lightness,
    edit: (scene, color) => tintEdit(scene, id, { [hue]: color.hue, [saturation]: color.saturation, [lightness]: color.lightness }) }
})
const palette = stops.map((id): SceneColor => {
  const hue = `palette${id}Hue` as const, saturation = `palette${id}Saturation` as const, lightness = `palette${id}Lightness` as const
  return { name: `Stop ${id}`, hue, saturation, lightness,
    edit: (scene, color) => paletteEdit(scene, !!scene.routes.paletteAmount, { [hue]: color.hue, [saturation]: color.saturation, [lightness]: color.lightness }, id) }
})
const materials = zones.map((id): SceneColor => {
  const [, , , , hue, saturation, lightness] = localColorKeys(id)
  return { name: zoneLabels[id], hue, saturation, lightness, edit: (scene, color) => crayonEdit(scene, id, color) ?? {} }
})

const byPart = once(() => new Map([...tints, ...palette, ...materials].flatMap((color) =>
  [color.hue, color.saturation, color.lightness].map((key): readonly [string, SceneColor] => [key, color]))))
/** The color that a setting is a part of. */
export const colorOf = (key: string) => byPart().get(key)
