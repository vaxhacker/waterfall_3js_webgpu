/** A color in linear light as one for the page, brighter or darker by `light`. */
export const pageColor = (color: readonly number[], light = 1) =>
  '#' + color.map((part) => Math.round(255 * Math.min(1, part * light) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')
