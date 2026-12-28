// The preview measures short-range optical flow once per decoded pair.
// Fit translation by patch matching on a coarse grid. A failed match
// stays still, and a cut never invents motion between unrelated shots.
const pitch = 8
export function flowField(a: Uint8ClampedArray, b: Uint8ClampedArray, width: number, height: number) {
  const cols = Math.ceil(width / pitch), rows = Math.ceil(height / pitch)
  const vectors = new Int8Array(cols * rows * 2)
  const left = new Uint8Array(width * height), right = new Uint8Array(width * height)
  let change = 0
  for (let i = 0; i < left.length; i++) {
    const j = i * 4
    left[i] = (a[j]! + 2 * a[j+1]! + a[j+2]!) >> 2
    right[i] = (b[j]! + 2 * b[j+1]! + b[j+2]!) >> 2
    change += Math.abs(left[i]! - right[i]!)
  }
  const cut = change > 65 * width * height
  if (!cut) for (let v = 0; v < rows; v++) for (let u = 0; u < cols; u++) {
    const cx = u * pitch + 4, cy = v * pitch + 4
    if (cx+3 >= width || cy+3 >= height) continue
    let dx = 0, dy = 0, best = Infinity
    const check = (x: number, y: number) => {
      if (cx+x-3 < 0 || cx+x+3 >= width || cy+y-3 < 0 || cy+y+3 >= height) return
      const offset = y * width + x
      let error = Math.abs(x) + Math.abs(y)
      for (let j = cy-3; j <= cy+3 && error < best; j+=2) {
        const end = j * width + cx + 3
        for (let i = end-6; i <= end; i+=2) error += Math.abs(left[i]! - right[i+offset]!)
      }
      if (error < best) { best = error; dx = x; dy = y }
    }
    check(0,0)
    if (best < 16) continue
    for (let y = -6; y <= 6; y+=2) for (let x = -6; x <= 6; x+=2) check(x,y)
    const x0 = dx, y0 = dy
    for (let y = y0-1; y <= y0+1; y++) for (let x = x0-1; x <= x0+1; x++) check(x,y)
    if (best > 16 * 32) continue
    const index = (v * cols + u) * 2
    vectors[index] = dx
    vectors[index+1] = dy
  }
  return { vectors, cols, rows, cut, width, height }
}

export function betweenFrames(field: ReturnType<typeof flowField>, a: Uint8ClampedArray, b: Uint8ClampedArray,
  out: Uint8ClampedArray, t: number) {
  const { vectors, cols, rows, cut, width, height } = field
  if (t <= 0 || t >= 1 || cut) {
    out.set(t < .5 ? a : b)
    return
  }
  const edge = (v: number, size: number) => Math.min(size-1, Math.max(0, v))
  for (let y = 0; y < height; y++) {
    const row = edge(y / pitch - .5, rows), v = Math.floor(row), fy = row - v
    const line = v * cols * 2, below = Math.min(v+1,rows-1) * cols * 2
    for (let x = 0; x < width; x++) {
      const column = edge(x / pitch - .5, cols), u = Math.floor(column), fx = column-u
      const l = u * 2, r = Math.min(u+1,cols-1) * 2
      const component = (k: number) => (1-fy) * ((1-fx)*vectors[line+l+k]! + fx*vectors[line+r+k]!) +
        fy * ((1-fx)*vectors[below+l+k]! + fx*vectors[below+r+k]!)
      const dx = component(0), dy = component(1)
      const at = (fraction: number) => 4 * (edge(Math.round(y + fraction*dy), height) * width + edge(Math.round(x + fraction*dx), width))
      const i = at(-t), j = at(1-t), dest = (y * width + x) * 4
      for (let k = 0; k < 3; k++) out[dest+k] = a[i+k]! * (1-t) + b[j+k]! * t
      out[dest+3] = 255
    }
  }
}
