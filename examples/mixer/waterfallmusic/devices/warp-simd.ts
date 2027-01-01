// Generated from tools/warp-wasm/kernel.wat. Audio worklets lack atob.
const encoded =
  '0061736d0100000001090160057c7c7f7f7f0003020100050401010101071202066d656d6f727902000573636f726500000afb0201f80203027c057f077b2003410574210820002105034020052001a0210641002107fd0c000000000000000000000000000000002110fd0c0000000000000000000000000000000021110340200520072b03808002a0ab20026b410274210a200620072b03808002a0ab20026b410274210b200b200afd5c0200fd56020001fd5f210c200b200afd5c02808001fd560280800101fd5f210d2007fd0a03888002200cfdf101210e2007fd0a03908002200dfdf101210f2010200e200efdf201200f200ffdf201fdf001fdf001211020112007fd0a03988002200c200cfdf201fdf001200d200dfdf201fdf001fdf0012111200741206a22072008490d000b2003411046044020102011fd0c11ea2d819997713d11ea2d819997713dfdf001fdf301211205fd0c000000000000f03f000000000000f03f20102011fdf3012011fd0c3a8c30e28e79453e3a8c30e28e79453efd49fd5221120b20092012fd0b04808c02200941106a210920062001a02105200441016b22040d000b0b'

// The two searches use the same one-page scratch. Only the samples in the
// current trim and the 16 or 48 probes used in this call cross into Wasm.
// A whole search, including the scan for its minimum, runs synchronously.
function kernel(
  bytes: ArrayBuffer,
  score: (start: number, stride: number, base: number, probes: number, pairs: number) => void,
) {
  const l = new Float32Array(bytes, 0, 4096)
  const r = new Float32Array(bytes, 16384, 4096)
  const points = new Float64Array(bytes, 32768, 48 * 4)
  const scores = new Float64Array(bytes, 34304, 1024)

  function copy(left: Float32Array, right: Float32Array, first: number, direction: number, size: number) {
    if (left === right) {
      for (let i = 0, frame = first; i < size; i++, frame += direction) {
        const value = left[frame]!
        l[i] = value
        r[i] = value
      }
      return
    }
    for (let i = 0, frame = first; i < size; i++, frame += direction) {
      l[i] = left[frame]!
      r[i] = right[frame]!
    }
  }
  function point(index: number, offset: number, a: number, b: number) {
    const at = index * 4
    points[at] = offset
    points[at + 1] = a
    points[at + 2] = b
    points[at + 3] = a * a + b * b
  }

  // A tonal sample often finds a match long before the end of the search.
  // Score only 32 lags at a time and leave the final odd lag to the caller.
  let base = 0,
    through = 0,
    limit = 0
  function distance(lag: number) {
    if (lag > through) {
      const pairs = Math.min(16, (limit - through) / 8)
      score(through + 4, 4, base, 48, pairs)
      through += pairs * 8
    }
    return scores[((lag - 4) / 4) % 32]!
  }
  // Once the coarse scan has picked a neighborhood, the exact same
  // samples and probes can score adjacent frames. Consume the returned
  // lanes synchronously. Any new search overwrites this one private page.
  let staged = 0
  let lastCandidate = 0
  function refine(start: number, pairs: number) {
    if (
      !staged ||
      !Number.isInteger(start) ||
      !Number.isInteger(pairs) ||
      pairs < 1 ||
      pairs > scores.length / 2 ||
      start < (staged === 48 ? 0 : base) ||
      start + pairs * 2 - 1 > lastCandidate
    )
      return
    score(start, 1, base, staged, pairs)
    return scores
  }

  function pitch(
    left: Float32Array,
    right: Float32Array,
    origin: number,
    direction: number,
    start: number,
    width: number,
    probes: Float64Array,
  ) {
    staged = 0
    if (
      width < 256 ||
      width > l.length ||
      !Number.isInteger(width) ||
      !Number.isInteger(start) ||
      start + width > 0xffffffff ||
      probes.length !== 48
    )
      return
    copy(left, right, origin + start * direction, direction, width)
    for (let i = 0; i < 48; i++) {
      const x = probes[i]!
      point(i, (x - origin) * direction, left[x]!, right[x]!)
    }
    base = start
    staged = 48
    lastCandidate = Math.floor(width / 2)
    through = 0
    limit = Math.floor(width / 16) * 8
    return distance
  }

  function splice(
    left: Float32Array,
    right: Float32Array,
    origin: number,
    direction: number,
    a: number,
    step: number,
    lo: number,
    stride: number,
    pairs: number,
  ) {
    staged = 0
    if (pairs < 8 || pairs > 512 || !Number.isInteger(lo)) return
    const last = lo + (2 * pairs - 1) * stride
    const end = Math.floor(last + 15 * step) + 1
    if (end - lo > l.length || end > 0xffffffff) return
    copy(left, right, origin + lo * direction, direction, end - lo)
    for (let i = 0; i < 16; i++) {
      const x = origin + Math.floor(a + i * step) * direction
      point(i, i * step, left[x]!, right[x]!)
    }
    base = lo
    staged = 16
    lastCandidate = last
    score(lo, stride, lo, 16, pairs)
    return scores
  }
  return { pitch, splice, refine }
}

let compiled: Promise<WebAssembly.Module> | undefined
/** Prepare once per scope. A first voice can play in JS while it loads. */
export async function prepareWarpSearch() {
  try {
    if (!compiled) {
      const bytes = new Uint8Array(encoded.length / 2)
      for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(encoded.slice(2 * i, 2 * i + 2), 16)
      compiled = WebAssembly.compile(bytes)
    }
    const { memory, score } = new WebAssembly.Instance(await compiled).exports
    if (!(memory instanceof WebAssembly.Memory) || typeof score !== 'function') return
    return kernel(memory.buffer, score as Parameters<typeof kernel>[1])
  } catch {
    // The ordinary reader is always available, including under a strict CSP.
    return
  }
}
