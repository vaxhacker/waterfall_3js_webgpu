// A local palette follows changes in the scene. Group similar colours in a
// 5-bit RGB histogram, then split the box with the largest weighted error.
// Only the histogram is partitioned, never whole arrays of source pixels.
function quantize(pixels: Uint8ClampedArray) {
  const bins = new Uint16Array(pixels.length / 4)
  const count = new Uint32Array(32768)
  const red = new Uint32Array(count.length)
  const green = new Uint32Array(count.length)
  const blue = new Uint32Array(count.length)
  const colours: number[] = []
  for (let i = 0; i < bins.length; i++) {
    const r = pixels[i * 4]!
    const g = pixels[i * 4 + 1]!
    const b = pixels[i * 4 + 2]!
    // The top five bits choose a bin, but the palette averages all eight bits.
    // With green and blue fixed, red values 0 and 7 share a bin while 8 starts
    // another. A three-pixel strip of 0,7,8 decodes to 4,4,8.
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
    bins[i] = key
    if (!count[key]) colours.push(key)
    count[key]!++
    red[key]! += r
    green[key]! += g
    blue[key]! += b
  }
  function box(keys: number[]) {
    let population = 0
    for (const key of keys) population += count[key]!
    let error = 0
    let axis = 0
    let split = 0
    for (const shift of [10, 5, 0]) {
      let sum = 0
      let squares = 0
      for (const key of keys) {
        const level = (key >> shift) & 31
        sum += count[key]! * level
        squares += count[key]! * level * level
      }
      // Expanding Σ(x−mean)² gives Σx²−(Σx)²/N. This is the total error for a
      // whole box, so twice as many pixels at the same spread count twice as much.
      // Green, red and blue use weights 3, 2 and 1.
      const weight = shift === 10 ? 2 : shift === 5 ? 3 : 1
      const cost = weight * (squares - (sum * sum) / population)
      if (cost > error) {
        error = cost
        axis = shift
        split = Math.floor(sum / population)
      }
    }
    return { keys, population, error, axis, split }
  }
  const boxes = [box(colours)]
  while (boxes.length < 256) {
    let largest = 0
    for (let i = 1; i < boxes.length; i++) {
      if (boxes[i]!.error > boxes[largest]!.error) largest = i
    }
    const { keys, error, axis, split } = boxes[largest]!
    if (error === 0) break
    const low: number[] = []
    const high: number[] = []
    for (const key of keys) {
      if (((key >> axis) & 31) <= split) low.push(key)
      else high.push(key)
    }
    boxes[largest] = box(low)
    boxes.push(box(high))
  }
  const palette = new Uint8Array(256 * 3)
  const lookup = new Uint8Array(count.length)
  boxes.forEach(({ keys, population }, index) => {
    let r = 0
    let g = 0
    let b = 0
    for (const key of keys) {
      lookup[key] = index
      r += red[key]!
      g += green[key]!
      b += blue[key]!
    }
    palette[index * 3] = Math.round(r / population)
    palette[index * 3 + 1] = Math.round(g / population)
    palette[index * 3 + 2] = Math.round(b / population)
  })
  const indices = new Uint8Array(bins.length)
  for (let i = 0; i < bins.length; i++) indices[i] = lookup[bins[i]!]!
  return { palette, indices }
}

// GIF LZW uses little-endian bit packing and size-prefixed blocks of up to
// 255 bytes. The decoder adds each dictionary entry one code later than us.
function lzw(indices: Uint8Array) {
  const clear = 256
  const end = 257
  const dictionary = new Map<number, number>()
  let next = end + 1
  let width = 9
  let pending = 0
  let length = 0
  const data = new Uint8Array(indices.length * 2 + 8)
  data[0] = 8 // minimum code size
  let block = 1
  let offset = 2
  function byte(value: number) {
    if (offset === block + 256) {
      data[block] = 255
      block = offset++
    }
    data[offset++] = value
  }
  function emit(code: number) {
    // The low bits leave first. A 255-byte sub-block can end in the middle of a
    // code, so byte() inserts the next length byte without flushing pending.
    pending |= code << length
    length += width
    while (length >= 8) {
      byte(pending & 255)
      pending >>>= 8
      length -= 8
    }
    // The reader learns a phrase one code later, when it sees the next first byte.
    // After a clear, 255 data codes still fit in 9 bits. With the clear that's 256
    // × 9 = 2304 bits before the first 10-bit code.
    if (next === 1 << width && width < 12) width++
  }
  emit(clear)
  let prefix = indices[0]!
  for (let i = 1; i < indices.length; i++) {
    const value = indices[i]!
    // A phrase is a previous dictionary code followed by one palette index. Eight low
    // bits hold the index, leaving the upper bits for the variable-width prefix.
    const pair = (prefix << 8) | value
    const code = dictionary.get(pair)
    if (code !== undefined) {
      prefix = code
      continue
    }
    emit(prefix)
    if (next < 4096) dictionary.set(pair, next++)
    else {
      emit(clear)
      dictionary.clear()
      next = end + 1
      width = 9
    }
    prefix = value
  }
  emit(prefix)
  emit(end)
  if (length) byte(pending)
  data[block] = offset - block - 1
  return data.subarray(0, offset + 1) // include zero-length terminator
}

export function gifEncoder(width: number, height: number) {
  const size = [width, width >> 8, height, height >> 8]
  return {
    type: 'image/gif',
    ticksPerSecond: 100,
    header: new Blob([
      'GIF89a',
      new Uint8Array([...size, 0x70, 0, 0, 0x21, 0xff, 11]),
      'NETSCAPE2.0',
      new Uint8Array([3, 1, 0, 0, 0]), // loop forever
    ]),
    frame(pixels: Uint8ClampedArray, delay: number) {
      const { palette, indices } = quantize(pixels)
      return new Blob([
        new Uint8Array([0x21, 0xf9, 4, 4, delay, delay >> 8, 0, 0]),
        new Uint8Array([0x2c, 0, 0, 0, 0, ...size, 0x87]),
        palette,
        lzw(indices),
      ])
    },
    end: new Blob([new Uint8Array([0x3b])]),
  }
}
