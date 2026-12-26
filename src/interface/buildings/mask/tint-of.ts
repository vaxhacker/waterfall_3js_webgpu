/** The colors that mask.wgsl gives a hue in degrees at a saturation from 0 to
 * 1, as CSS. hallTint in the shaders is the same. */
export function tintOf(hue: number, saturation: number, light = 1) {
  const parts = [0, -2.0944, 2.0944].map((turn) => {
    const dye = .5 + .5 * Math.cos(hue * Math.PI / 180 + turn)
    return Math.round(255 * Math.min(1, light * (1 + saturation * (dye * dye - 1))) ** (1 / 2.2))
  })
  return `rgb(${parts.join(' ')})`
}
