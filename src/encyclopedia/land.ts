import data from './land.json'

/** Coastlines as open rings of longitude and latitude in degrees, largest
 * first. They are unpacked when a map is first drawn. */
let rings: readonly Float32Array[] | undefined
export function coasts() {
  rings ??= (data as readonly (readonly number[])[]).map((packed) => {
    const ring = new Float32Array(packed.length)
    let x = 0
    let y = 0
    for (let i = 0; i < packed.length; i += 2) {
      x += packed[i]!
      y += packed[i + 1]!
      ring[i] = x / 10
      ring[i + 1] = y / 10
    }
    return ring
  })
  return rings
}
