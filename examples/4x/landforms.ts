export interface Land {
  height: Float32Array
  moisture: Float32Array
  river: Float32Array
}

function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

export function lattice(seed: number) {
  const values = new Float32Array(32768)
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    values[i] = seed / 2147483648
  }
  return (x: number, y: number, z: number, frequency: number, offset: number) => {
    x *= frequency
    y *= frequency
    z *= frequency
    const a = Math.floor(x),
      b = Math.floor(y),
      c = Math.floor(z)
    const u = smooth(x - a),
      v = smooth(y - b),
      w = smooth(z - c)
    const p = offset + a + 137 * b + 3179 * c
    const q = p + 3179
    const top =
      (values[p & 32767]! * (1 - u) + values[(p + 1) & 32767]! * u) * (1 - v) +
      (values[(p + 137) & 32767]! * (1 - u) + values[(p + 138) & 32767]! * u) * v
    const bottom =
      (values[q & 32767]! * (1 - u) + values[(q + 1) & 32767]! * u) * (1 - v) +
      (values[(q + 137) & 32767]! * (1 - u) + values[(q + 138) & 32767]! * u) * v
    return top * (1 - w) + bottom * w
  }
}

// Flood inland from all seas in order of spill elevation. Bucket queues let a
// basin drain over its lowest pass, with equal levels visited breadth first.
// In reverse order every tributary reaches its outlet before that cell drains.
function drainage(width: number, { height, river }: Land) {
  const n = height.length
  const first = new Int32Array(9001).fill(-1)
  const last = new Int32Array(first.length)
  const next = new Int32Array(n).fill(-1)
  const outlet = new Int32Array(n).fill(-1)
  const order = new Int32Array(n)
  let count = 0
  function push(i: number, to: number, level: number) {
    outlet[i] = to
    if (first[level] === -1) first[level] = i
    else next[last[level]!] = i
    last[level] = i
  }
  for (let i = 0; i < n; i++) if (height[i]! < 0) push(i, i, 0)
  for (let level = 0; level < first.length; level++) {
    while (first[level] !== -1) {
      const i = first[level]!
      first[level] = next[i]!
      if (level > 0) order[count++] = i
      const x = i % width
      for (let j = i - width; j <= i + width; j += width) {
        if (j < 0 || j >= n) continue
        for (let dx = -1; dx <= 1; dx++) {
          const k = j + (x + dx < 0 ? width - 1 : x + dx === width ? 1 - width : dx)
          if (outlet[k] !== -1) continue
          push(k, i, Math.max(level, height[k]!))
        }
      }
    }
  }
  const threshold = Math.max(1.25, (width / 128) ** 2)
  for (let j = count - 1; j >= 0; j--) {
    const i = order[j]!,
      k = outlet[i]!,
      flow = river[i]!
    if (height[k]! > 0) river[k] = river[k]! + flow
    river[i] = Math.max(0, Math.min(1, Math.log2(Math.max(1, flow) / threshold) / 3))
  }
}

export function landforms(seed: number, width: number, water: number): Land {
  if (
    !Number.isInteger(width) ||
    width < 2 ||
    width % 2 ||
    width > 4096 ||
    !Number.isFinite(water) ||
    water < 0 ||
    water > 100
  )
    throw Error('Use an even atlas width from 2 to 4096 and water from 0 to 100 percent.')
  const n = (width * width) / 2
  const height = new Float32Array(n),
    moisture = new Float32Array(n),
    river = new Float32Array(n)
  const land = { height, moisture, river }
  const noise = lattice(seed)
  const step = (2 * Math.PI) / width
  const histogram = new Float64Array(16384)
  let area = 0,
    lowest = histogram.length,
    highest = 0
  // Sample in 3D on the unit sphere so all octaves meet at the date line and poles.
  for (let row = 0; row < width / 2; row++) {
    const angle = (row + 0.5) * step
    const weight = Math.sin(angle)
    const b = Math.cos(angle)
    area += width * weight
    for (let col = 0; col < width; col++) {
      const i = row * width + col
      const lon = (col + 0.5) * step - Math.PI
      const a = weight * Math.cos(lon),
        c = weight * Math.sin(lon)
      const x = a + 0.11 * noise(a, b, c, 3.6, 11)
      const y = b + 0.11 * noise(a, b, c, 3.6, 278)
      const z = c + 0.11 * noise(a, b, c, 3.6, 517)
      const hills = noise(x, y, z, 18, 1882)
      const detail = noise(x, y, z, 38, 7204) + 0.6 * noise(x, y, z, 76, 318)
      const h =
        8192 +
        Math.round(
          3200 * noise(x, y, z, 2.1, 307) +
            1760 * noise(x, y, z, 4.4, 792) +
            960 * noise(x, y, z, 9, 902) +
            520 * hills +
            310 * detail,
        )
      histogram[h] = histogram[h]! + weight
      lowest = Math.min(lowest, h)
      highest = Math.max(highest, h)
      height[i] = h
      // Reuse the runoff buffer for uplift along folded mountain belts.
      const fold = noise(x, y, z, 3, 2184) + 0.22 * hills + 0.09 * detail
      const ridge = Math.max(0, 1 - 3.3 * Math.abs(fold))
      river[i] = ridge * ridge * (3150 + 1350 * hills + 600 * detail)
      moisture[i] = 0.42 + 0.36 * noise(x, y, z, 5, 3264) + 0.1 * hills
    }
  }

  // Quantiles use spherical areas. Rising water submerges the same terrain.
  let sea = lowest - 0.5
  let remaining = (area * water) / 100
  for (let h = lowest; h <= highest; h++) {
    if (remaining < histogram[h]! / 2) break
    remaining -= histogram[h]!
    sea = h + 0.5
  }
  for (let i = 0; i < n; i++) {
    const d = height[i]! - sea
    height[i] =
      d < 0
        ? -Math.min(11500, Math.round(-1.9 * d))
        : Math.min(9000, Math.max(1, Math.round(0.62 * d + river[i]! * Math.min(1, d / 500))))
  }
  if (sea < lowest || sea > highest) {
    moisture.fill(sea < lowest ? 0 : 1)
    river.fill(0)
    return land
  }

  // Blend easterlies and westerlies by latitude. Moist air from the sea
  // loses water on rising slopes and leaves a rain shadow on the far side.
  const supply = Math.min(1, water / 24)
  for (let row = 0; row < width / 2; row++) {
    const start = row * width
    const angle = (row + 0.5) * step
    const weight = Math.sin(angle)
    const west = smooth(0.5 + 0.5 * Math.cos(4 * angle))
    const retention = Math.exp((-18 * weight) / width)
    let source = 0
    while (source < width && height[start + source]! > 0) source++
    if (source < width) {
      for (const wind of [-1, 1]) {
        let x = source,
          air = 1,
          previous = 0
        for (let j = 0; j < width; j++) {
          const i = start + x
          x = (x + wind + width) % width
          const h = Math.max(0, height[i]!)
          const lift = Math.max(0, h - previous) / 2500
          moisture[i] = moisture[i]! + (wind < 0 ? west : 1 - west) * air * (0.45 + 0.35 * lift)
          air = h ? (air * retention) / (1 + lift) : 1
          previous = h
        }
      }
    }
    for (let i = start; i < start + width; i++) {
      const ocean = height[i]! < 0
      moisture[i] = ocean ? 1 : Math.max(0, Math.min(1, moisture[i]! * supply))
      river[i] = ocean ? 0 : moisture[i]! * weight
    }
  }
  drainage(width, land)
  return land
}
