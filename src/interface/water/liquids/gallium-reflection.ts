import reference from '../../picture/demo/demo-modes.webp'

// The front of a unit sphere is a lookup table indexed by the surface normal.
// The studio lights and reflected waterfall can be filtered once for all drops.
export const side = 416
const width = 320, height = 180

function ramp(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

async function waterfall() {
  const image = new Image()
  image.src = reference
  await image.decode()
  const plate = new OffscreenCanvas(width, height).getContext('2d')
  if (!plate) return
  // The first exposure in the demo strip is the camera before post effects.
  plate.drawImage(image, 0, 0, image.width, image.width * 9 / 16, 0, 0, width, height)
  return plate.getImageData(0, 0, width, height).data
}

async function makeMirror() {
  const source = await waterfall().catch(() => undefined)
  const canvas = new OffscreenCanvas(side, side)
  const context = canvas.getContext('2d')
  const plate = new ImageData(side, side)
  const data = plate.data
  let deadline = performance.now() + 5
  for (let row = 0, i = 0; row < side; row++) {
    // Opening a device while the waterfall runs must leave room for input
    // and rendering, even during the first (uncached) polish of the mirror.
    if (!(row % 8) && performance.now() >= deadline) {
      await new Promise(resolve => setTimeout(resolve, 0))
      deadline = performance.now() + 5
    }
    const y = 1 - (row + .5) * 2 / side
    for (let col = 0; col < side; col++, i += 4) {
      const x = (col + .5) * 2 / side - 1
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
      // Reflect the eye about the normal, then unwrap the direction to the walls.
      const rx = 2 * x * z, ry = 2 * y * z, rz = 2 * z * z - 1
      const lon = Math.atan2(rx, rz), lat = Math.asin(ry)
      const az = Math.abs(lon)
      const h = lat - .16 * rx + .065 * rz
      const sky = ramp(-.22, .91, h) * (1 - .38 * ramp(.42, 1.21, h))
      const wall = ramp(.85, 1.75, az) * ramp(3.12, 2.55, az) * ramp(1, .9, Math.abs(ry))
      const floor = ramp(-.46, -1.2, h) * ramp(-1.32, -.49, h)
      let silver = 5 + 174 * sky + (26 + 47 * rx) * wall + (166 - 49 * rx) * floor
      let blue = 8 + 17 * sky + 26 * floor + 13 * wall
      let warm = 0
      if (source && az < 1.84 && Math.abs(lat) < 1.2) {
        const u = .48 - lon / 3.9
        const v = .58 - lat / 2.17
        const offset = 4 * (Math.floor(u * width) + Math.max(0, Math.min(height - 1, Math.floor(v * height))) * width)
        const mask = ramp(1.84, 1.25, az) * ramp(.005, .14, v) * ramp(1, .89, v)
        const r = source[offset] ?? 0, g = source[offset + 1] ?? 0, b = source[offset + 2] ?? 0
        const luma = Math.max(2, (r * .28 + g * .61 + b * .11 - 28) * 1.07)
        silver += mask * (luma - silver)
        blue += mask * ((b + g - 2 * r) * .23 - blue * .22)
        warm = mask * Math.max(0, r - b) * .26
      }
      // A bank of white softboxes and one narrow warm strip give the highly
      // curved sides and the saddle a readable outline against black.
      const strip = h - .16 - .015 * rx
      const roof = ramp(.71, .92, ry - .48 * rx + .11 * rz) * ramp(-.72, -.29, rz) * ramp(-.27, -.48, rx)
      const ceiling = ramp(.05, .015, Math.abs(rz + .12 * rx - .31)) * ramp(.51, .85, ry)
      const catchLight = ramp(.14, .065, Math.abs(rz + .14 * rx + .48)) * ramp(.49, .74, ry) * ramp(.7, .51, rx)
      const edge = ramp(.94, 1.18, az) * ramp(2.88, 2.3, az) * ramp(-.38, -.19, h)
      const box = ramp(.91, .73, strip) * ramp(.02, .055, strip) * edge * (.87 - .21 * rx)
      const light = ramp(.049, .014, Math.abs(h + .32)) * ramp(1.13, 1.87, az)
      const under = ramp(.24, .04, Math.abs(h + .92 + .38 * rx)) * ramp(1.53, 2.23, az)
      const rim = ramp(.29, .09, z)
      silver += 202 * roof + 88 * ceiling + 84 * catchLight + 145 * box + 184 * light + 95 * under + 122 * rim
      warm += (193 * ramp(.053, .018, Math.abs(h + .48)) + 53 * ramp(.32, 0, Math.abs(h + .48))) * ramp(-.92, -.47, rx) * wall
      data[i] = silver - blue * .66 + warm * 1.26
      data[i + 1] = silver + blue * .34 + warm * .67
      data[i + 2] = silver + blue + warm * .28
      data[i + 3] = 255
    }
  }
  const filtered = new OffscreenCanvas(side, side).getContext('2d')
  if (!context || !filtered) return [data, data, data] as const
  context.putImageData(plate, 0, 0)
  const blur = (radius: number) => {
    filtered.filter = `blur(${radius}px)`
    filtered.drawImage(canvas, 0, 0)
    return filtered.getImageData(0, 0, side, side).data
  }
  return [data, blur(5), blur(29)] as const
}

export type Mirror = Awaited<ReturnType<typeof makeMirror>>
let studio: Promise<Mirror> | undefined
export function galliumMirror() {
  studio ??= makeMirror()
  return studio
}
