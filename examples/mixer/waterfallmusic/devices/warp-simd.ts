import { audioKernelFailure } from '@waterfallsim/sdk/audio/kernel'

// Generated from tools/warp-wasm/kernel.wat. Audio worklets lack atob.
const encoded =
  '0061736d0100000001090160057c7c7f7f7f0003020100050401010101071202066d656d6f727902000573636f726500000afb0201f80203027c057f077b2003410574210820002105034020052001a0210641002107fd0c000000000000000000000000000000002110fd0c0000000000000000000000000000000021110340200520072b03808002a0ab20026b410274210a200620072b03808002a0ab20026b410274210b200b200afd5c0200fd56020001fd5f210c200b200afd5c02808001fd560280800101fd5f210d2007fd0a03888002200cfdf101210e2007fd0a03908002200dfdf101210f2010200e200efdf201200f200ffdf201fdf001fdf001211020112007fd0a03988002200c200cfdf201fdf001200d200dfdf201fdf001fdf0012111200741206a22072008490d000b2003411046044020102011fd0c11ea2d819997713d11ea2d819997713dfdf001fdf301211205fd0c000000000000f03f000000000000f03f20102011fdf3012011fd0c3a8c30e28e79453e3a8c30e28e79453efd49fd5221120b20092012fd0b04808c02200941106a210920062001a02105200441016b22040d000b0b'

// The two searches use the same one-page scratch. Only the samples in the
// current trim and the 16 or 48 probes used in this call cross into Wasm.
// A whole search, including the scan for its minimum, runs synchronously.
function kernel(
  bytes: ArrayBuffer,
  run: (start: number, stride: number, base: number, probes: number, pairs: number) => void,
) {
  const l = new Float32Array(bytes, 0, 4096)
  const r = new Float32Array(bytes, 16384, 4096)
  const points = new Float64Array(bytes, 32768, 48 * 4)
  const scores = new Float64Array(bytes, 34304, 1024)

  // A trap can leave a partially filled score array. Never consume it,
  // re-run the scan in another engine, or reuse the damaged instance.
  let failure: Error | undefined
  function score(start: number, stride: number, first: number, probes: number, pairs: number) {
    if (failure) throw failure
    try {
      run(start, stride, first, probes, pairs)
    } catch (cause) {
      failure = audioKernelFailure('Warp', 'SIMD search failed', cause)
      throw failure
    }
  }

  function copy(left: Float32Array, right: Float32Array, first: number, direction: number, size: number) {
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
  // Score 32 lags at a time. A zero stride repeats a lone candidate in
  // both lanes. The WAT loop must always receive at least one pair.
  let base = 0,
    through = 0,
    limit = 0
  let spliceStart = 0,
    spliceEnd = -1
  function pitchAt(lag: number) {
    score(lag, 0, base, 48, 1)
    return scores[0]!
  }
  function refine(center: number) {
    // The seven trial lags plus the left interpolation neighbor fit into
    // four pairs. Only a winner on the right edge needs another probe.
    score(center - 4, 1, base, 48, 4)
    return scores
  }
  function distance(lag: number) {
    if (lag > limit) return pitchAt(lag)
    if (lag > through) {
      const pairs = Math.min(16, (limit - through) / 8)
      score(through + 4, 4, base, 48, pairs)
      through += pairs * 8
    }
    return scores[((lag - 4) / 4) % 32]!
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
    spliceEnd = -1
    if (
      width < 64 ||
      width > l.length ||
      !Number.isInteger(width) ||
      !Number.isInteger(start) ||
      start + width > 0xffffffff ||
      probes.length !== 48
    )
      throw RangeError('Invalid Warp pitch window')
    copy(left, right, origin + start * direction, direction, width)
    for (let i = 0; i < 48; i++) {
      const x = probes[i]!
      point(i, (x - origin) * direction, left[x]!, right[x]!)
    }
    base = start
    through = 0
    limit = Math.floor(width / 16) * 8
    return distance
  }

  // A fractional marker, isolated trial or window spanning more than
  // 4096 source frames needs only its 16 exact stereo sample pairs. Pack
  // those contiguously and reuse the same SIMD kernel and summation order.
  function difference(
    left: Float32Array,
    right: Float32Array,
    origin: number,
    direction: number,
    a: number,
    b: number,
    step: number,
  ) {
    spliceEnd = -1
    for (let i = 0; i < 16; i++) {
      const x = origin + Math.floor(a + i * step) * direction
      const y = origin + Math.floor(b + i * step) * direction
      point(i, i, left[x]!, right[x]!)
      l[i] = left[y]!
      r[i] = right[y]!
    }
    score(0, 0, 0, 16, 1)
    return scores[0]!
  }
  // Keep the staged planes and probes intact through both scans. For an
  // odd count, score the last position twice in one pair and save it past
  // the paired results before those overwrite the first two scores.
  function spliceScores(start: number, stride: number, count: number) {
    if (count % 2) {
      score(start + (count - 1) * stride, 0, spliceStart, 16, 1)
      scores[count - 1] = scores[0]!
    }
    const pairs = Math.floor(count / 2)
    if (pairs) score(start, stride, spliceStart, 16, pairs)
    return scores
  }
  function spliceNeighbors(start: number, end: number) {
    // A fractional period match must retain its original stepping order.
    const last = Math.floor(end)
    if (
      !Number.isInteger(start) ||
      !Number.isFinite(last) ||
      start < spliceStart ||
      last > spliceEnd ||
      last < start ||
      last - start >= scores.length
    )
      return
    return spliceScores(start, 1, last - start + 1)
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
    hi?: number,
  ) {
    spliceEnd = -1
    // Only decline windows that need individual gathers. Execution
    // failures always propagate. Each dense call needs at least one pair.
    if (!Number.isInteger(pairs) || pairs < 1 || pairs > 512 || !Number.isInteger(lo) || lo < 0) return
    const last = lo + (2 * pairs - 1) * stride
    // The fine scan may extend past the last coarse pair. Callers that
    // ask for pairs alone still get exactly those pairs.
    const lastFrame = hi === undefined ? last : Math.floor(hi)
    if (lastFrame < last || !Number.isFinite(lastFrame)) return
    const count = 2 * pairs + (hi !== undefined && last + stride <= lastFrame ? 1 : 0)
    if (count > scores.length) return
    const end = Math.floor(lastFrame + 15 * step) + 1
    if (end - lo > l.length || end > 0xffffffff) return
    copy(left, right, origin + lo * direction, direction, end - lo)
    for (let i = 0; i < 16; i++) {
      const x = origin + Math.floor(a + i * step) * direction
      point(i, i * step, left[x]!, right[x]!)
    }
    spliceStart = lo
    spliceEnd = lastFrame
    return spliceScores(lo, stride, count)
  }
  return { pitch, pitchAt, refine, difference, splice, spliceNeighbors }
}

let compiled: WebAssembly.Module | undefined
function instantiate() {
  if (!compiled) {
    const bytes = new Uint8Array(encoded.length / 2)
    for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(encoded.slice(2 * i, 2 * i + 2), 16)
    compiled = new WebAssembly.Module(bytes)
  }
  const { memory, score } = new WebAssembly.Instance(compiled).exports
  if (
    !(memory instanceof WebAssembly.Memory) ||
    memory.buffer.byteLength !== 65536 ||
    typeof score !== 'function'
  )
    throw Error('Invalid Warp kernel exports')
  return kernel(memory.buffer, score as Parameters<typeof kernel>[1])
}

// Compile the small inline program synchronously during module evaluation,
// never from process(). A failed setup leaves ordinary unwarped playback
// available. Every voice requesting a search sees the same explicit result.
let shared: ReturnType<typeof kernel> | undefined
let setupError: unknown
try {
  shared = instantiate()
} catch (cause) {
  // Report when a voice requests alignment, after the desk has subscribed.
  setupError = cause
}

export function warpSearch() {
  if (!shared) throw audioKernelFailure('Warp', 'SIMD setup failed', setupError)
  return shared
}

/** SDK callers get their own scratch, independent of the shared voices. */
export async function prepareWarpSearch() {
  warpSearch()
  return instantiate()
}
