/** One set of removable sounds per instrument and tab. Both scene decks and
 * every view see the same card. No file or filename enters a scene or URL. */
export const sampleRate = 32000

export interface LocalSample {
  readonly name: string
  readonly pcm: Float32Array<ArrayBuffer>
  readonly pitch: number
  readonly estimated: boolean
}

export class SampleCard {
  private readonly changes = new Set<() => void>()
  private readonly slots: (LocalSample | undefined)[]
  private pending = 0
  private bypass = false

  constructor(readonly labels: readonly string[], readonly tunedFrom = 0) {
    this.slots = Array(labels.length).fill(undefined)
  }

  watch(update: () => void) {
    this.changes.add(update)
    return () => { this.changes.delete(update) }
  }

  private changed() {
    this.pending++
    for (const update of this.changes) update()
  }

  get loaded() { return this.slots.filter(Boolean).length }
  get bypassed() { return this.bypass }
  at(index: number) { return this.slots[index] }
  playing(index: number) { return this.bypass ? undefined : this.at(index) }

  compare() {
    if (!this.loaded) return
    this.bypass = !this.bypass
    this.changed()
  }

  eject() {
    this.slots.fill(undefined)
    this.bypass = false
    this.changed()
  }

  replace(index: number, sound?: LocalSample) {
    if (!Number.isInteger(index) || index < 0 || index >= this.slots.length) throw RangeError('No such slot')
    this.slots[index] = sound
    if (sound || !this.loaded) this.bypass = false
    this.changed()
  }

  /** Decode one at a time. Install a whole selection or leave the old card
   * intact. A newer selection, a tuning edit or Eject wins any race. */
  async load(files: readonly File[], start = 0, decode = readSample) {
    const ticket = ++this.pending
    if (!Number.isInteger(start) || start < 0 || !files.length || start + files.length > this.slots.length)
      throw Error(`Choose up to ${this.slots.length - start} WAV files.`)
    const ready: LocalSample[] = []
    for (const file of files) {
      try {
        ready.push(await decode(file))
      } catch (error) {
        if (ticket !== this.pending) return
        throw error
      }
      if (ticket !== this.pending) return
    }
    this.slots.splice(start, ready.length, ...ready)
    this.bypass = false
    this.changed()
  }
}

/** Estimate a root from a short, loud section. Compare periods at 32 kHz.
 * The earliest strong repetition wins over integer multiples of the period. */
function fundamental(pcm: Float32Array, start: number) {
  const size = Math.min(4096, pcm.length)
  const lo = Math.max(0, Math.min(start, pcm.length - size))
  const data = pcm.subarray(lo, lo + size)
  const max = Math.min(800, Math.floor(size / 2))
  const score = new Float64Array(max + 2)
  // A bright note can repeat half way between two samples, while its
  // second period lands exactly on a sample. Compare the interpolated
  // maxima so that the latter does not win just because of the grid.
  const height = new Float64Array(max + 1)
  let best = 0
  for (let lag = 16; lag <= max + 1; lag++) {
    let ab = 0, power = 0
    for (let i = lag; i < size; i += 2) {
      const a = data[i]!, b = data[i - lag]!
      ab += a * b
      power += a * a + b * b
    }
    score[lag] = 2 * ab / (power + 1e-12)
    if (lag < 18) continue
    const a = score[lag - 2]!, b = score[lag - 1]!, c = score[lag]!
    if (b <= a || b < c) continue
    const shift = (a - c) / (2 * (a - 2 * b + c))
    const peak = b + 0.25 * shift * (c - a)
    height[lag - 1] = peak
    best = Math.max(best, peak)
  }
  if (best < 0.58) return
  for (let i = 17; i <= max; i++) {
    if (height[i]! < best * 0.9) continue
    const a = score[i - 1]!, b = score[i]!, c = score[i + 1]!
    const shift = (a - c) / (2 * (a - 2 * b + c))
    return Math.round(320000 / (i + shift)) / 10
  }
}

/** One voice per slot. Collapse a stereo file to its centre, keeping the
 * stronger ear if the two cancel. Remove DC and trim only exterior silence. */
export function prepareSample(name: string, left: Float32Array, right = left): LocalSample {
  if (left.length !== right.length || left.length < sampleRate * 0.02 || left.length > sampleRate * 30)
    throw Error('Pick a sound from 20 ms to 30 seconds long.')
  let sum = 0, peak = 0, l = 0, r = 0
  const mix = new Float32Array(left.length)
  for (let i = 0; i < mix.length; i++) {
    const a = left[i]!, b = right[i]!
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw Error('Invalid audio samples.')
    l = Math.max(l, Math.abs(a))
    r = Math.max(r, Math.abs(b))
    mix[i] = (a + b) * 0.5
    peak = Math.max(peak, Math.abs(mix[i]!))
  }
  if (peak < 0.1 * Math.max(l, r)) mix.set(l >= r ? left : right)
  for (const value of mix) sum += value
  const dc = sum / mix.length
  peak = 0
  let loud = 0
  for (let i = 0; i < mix.length; i++) {
    mix[i] = mix[i]! - dc
    const value = Math.abs(mix[i]!)
    if (value > peak) { peak = value; loud = i }
  }
  if (!Number.isFinite(peak) || peak < 0.00001) throw Error('Choose a sound with an audible signal.')
  let first = 0, last = mix.length
  while (Math.abs(mix[first]!) < peak * 0.002) first++
  while (Math.abs(mix[last - 1]!) < peak * 0.002) last--
  first = Math.max(0, first - 64)
  const pcm = mix.slice(first, Math.min(mix.length, Math.max(last + 128, first + 640)))
  if (pcm.length < 320) throw Error('Too little sound to play.')
  for (let i = 0; i < pcm.length; i++) pcm[i] = pcm[i]! * (0.84 / peak)
  // Detuned layers and pitched attacks can fool a single window. Keep a
  // median of agreeing estimates, or use the loud section on a short hit.
  const loudest = fundamental(pcm, Math.max(0, loud - first - 512))
  const estimates = pcm.length < sampleRate / 2 ? [] : [0.08, 0.21, 0.35, 0.49, 0.63]
    .map(x => fundamental(pcm, Math.floor(pcm.length * x)))
    .filter((v): v is number => v !== undefined).sort((a, b) => a - b)
  const median = estimates[Math.floor(estimates.length / 2)]
  const pitch = median && estimates.filter(v => Math.abs(v / median - 1) <= 0.04).length >= 3 ? median : loudest
  return { name, pcm, pitch: pitch ?? 220, estimated: pitch !== undefined }
}

export async function readSample(file: File) {
  if (file.size > 16 * 1024 * 1024) throw Error('Choose a WAV under 16 MiB.')
  const bytes = await file.arrayBuffer()
  const view = new DataView(bytes)
  const invalid = () => Error('Use a mono or stereo PCM WAV, up to 30 seconds.')
  if (view.byteLength < 44 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57415645) throw invalid()
  // Bound the duration before asking a browser to allocate decoded audio.
  let rate = 0, stride = 0, length = 0
  const end = view.getUint32(4, true) + 8
  if (end > bytes.byteLength) throw invalid()
  for (let at = 12, chunks = 0; at + 8 <= end && chunks < 128; chunks++) {
    const id = view.getUint32(at), size = view.getUint32(at + 4, true)
    at += 8
    if (at + size > end) throw invalid()
    if (id === 0x666d7420) {
      if (rate || size < 16) throw invalid()
      let format = view.getUint16(at, true)
      if (format === 65534 && size >= 40) format = view.getUint32(at + 24, true)
      const channels = view.getUint16(at + 2, true), bits = view.getUint16(at + 14, true)
      rate = view.getUint32(at + 4, true)
      stride = view.getUint16(at + 12, true)
      if (channels < 1 || channels > 2 || rate < 8000 || rate > 192000 || stride !== channels * bits / 8 ||
        (format === 1 ? ![8, 16, 24, 32].includes(bits) : format !== 3 || bits !== 32)) throw invalid()
    } else if (id === 0x64617461) {
      if (!stride || length || size % stride) throw invalid()
      length = size / stride
    }
    at += size + (size & 1)
  }
  if (!rate || length < rate * 0.02 || length > rate * 30) throw invalid()
  const decoder = new OfflineAudioContext(1, 1, sampleRate)
  const decoded = await decoder.decodeAudioData(bytes).catch(() => { throw invalid() })
  if (decoded.numberOfChannels > 2) throw invalid()
  return prepareSample(file.name.replace(/\.wav$/i, ''), decoded.getChannelData(0), decoded.getChannelData(decoded.numberOfChannels - 1))
}
