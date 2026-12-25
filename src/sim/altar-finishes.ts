// On the sculptures the integral part of the vertex shade selects a
// material. The fractional part still carries the sculptor's local tint.
// 0 and 1 are reserved for the original stone and adjustable gilding.
export const offeringColors: Record<number, [number,number,number]> = {
  2: [255,172,52], // polished brass
  3: [255,242,210], // ivory
  4: [255,176,46], // luminous wick
  5: [39,34,49], // iron
  6: [209,17,32], // vermilion
  7: [157,79,34], // oak
  8: [68,147,40], // leaf
  9: [24,71,213], // cobalt
  10: [132,217,255], // pale glass
  11: [149,62,230], // amethyst
  12: [29,199,170], // turquoise
  13: [255,113,19], // citrus
  14: [255,113,174], // rose
  15: [255,211,132], // beeswax
  16: [166,147,118], // sandstone
}
