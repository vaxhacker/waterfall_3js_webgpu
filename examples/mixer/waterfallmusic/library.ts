/** No File, pathname or audio data is retained in published bank descriptions. */
export interface SamplePreset {
  readonly role: string
  readonly pack: string
  readonly credit: string
  readonly bytes: number
  readonly sha256: string
  readonly root: number
  readonly cents: number
  readonly choke?: string
  /** Optional initial pad trim in milliseconds and gain in percent. */
  readonly startMs?: number
  readonly level?: number
}

export interface SampleBank {
  readonly id: string
  readonly name: string
  readonly sounds: readonly SamplePreset[]
}

export interface SampleMatch {
  readonly preset: SamplePreset
  readonly buffer: AudioBuffer
}

const maxBytes = 32 * 1024 * 1024
const maxDecoded = 64 * 1024 * 1024
const rate = 48000

function decodedSize(buffer: AudioBuffer) {
  const { sampleRate, length, numberOfChannels } = buffer
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    length < 1 ||
    length > sampleRate * 30 ||
    ![1, 2].includes(numberOfChannels) ||
    length * numberOfChannels * 4 > maxBytes
  )
    throw new RangeError('Use a mono or stereo sample up to 30 seconds and 32 MiB of decoded audio.')
  return length * numberOfChannels * 4
}

/** A user-selected file stays in memory only for decoding. */
export async function decodeSample(file: Blob): Promise<AudioBuffer> {
  if (!file.size || file.size > maxBytes) throw new RangeError('Choose an audio file up to 32 MiB.')
  const bytes = await file.arrayBuffer()
  const decoded = await new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes)
  decodedSize(decoded)
  return decoded
}

/** Link selected files by content, even after a pack or a file is renamed.
 * Filter by byte count first. Decode verified matches serially and publish them
 * together, so a failed import cannot displace the musician's previous sounds. */
export class SampleLibrary extends EventTarget {
  readonly banks: readonly SampleBank[]
  private candidates = new Map<number, Set<string>>()
  private buffers = new Map<string, AudioBuffer>()
  private bytes = 0
  private generation = 0

  constructor(banks: readonly SampleBank[]) {
    super()
    const ids = new Set<string>()
    this.banks = Object.freeze(
      banks.map(({ id, name, sounds }) => {
        if (
          !/^[a-z][a-z0-9-]{0,47}$/.test(id) ||
          ids.has(id) ||
          !name ||
          !sounds.length ||
          sounds.length > 16
        )
          throw new RangeError('Use a distinct bank ID and 1–16 sounds.')
        ids.add(id)
        const entries = sounds.map(s => {
          if (
            !s.role ||
            !s.credit ||
            !s.pack ||
            !/^[a-f0-9]{64}$/.test(s.sha256) ||
            !Number.isInteger(s.bytes) ||
            s.bytes < 1 ||
            s.bytes > maxBytes ||
            !Number.isInteger(s.root) ||
            s.root < 0 ||
            s.root > 127 ||
            !Number.isInteger(s.cents) ||
            Math.abs(s.cents) > 2400 ||
            (s.startMs !== undefined &&
              (!Number.isFinite(s.startMs) || s.startMs < 0 || s.startMs >= 30000)) ||
            (s.level !== undefined && (!Number.isInteger(s.level) || s.level < 0 || s.level > 100))
          )
            throw new RangeError('Invalid sample preset in ' + name)
          let hashes = this.candidates.get(s.bytes)
          if (!hashes) {
            hashes = new Set()
            this.candidates.set(s.bytes, hashes)
          }
          hashes.add(s.sha256)
          return Object.freeze({ ...s })
        })
        return Object.freeze({ id, name, sounds: Object.freeze(entries) })
      }),
    )
  }

  async link(files: Iterable<Blob>, signal?: AbortSignal) {
    const generation = ++this.generation
    const check = () => {
      signal?.throwIfAborted()
      if (this.generation !== generation) throw new DOMException('Sample link superseded.', 'AbortError')
    }
    const imported = new Map<string, AudioBuffer>()
    let bytes = this.bytes
    for (const file of files) {
      check()
      const hashes = this.candidates.get(file.size)
      if (!hashes) continue
      if (!globalThis.crypto?.subtle) throw new Error('Use HTTPS or a local file to verify samples.')
      const audio = await file.arrayBuffer()
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', audio))
      const id = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('')
      if (!hashes.has(id) || this.buffers.has(id) || imported.has(id)) continue
      check()
      const buffer = await new OfflineAudioContext(2, 1, rate).decodeAudioData(audio)
      bytes += decodedSize(buffer)
      if (bytes > maxDecoded) throw new RangeError('Link up to 64 MiB of decoded library audio.')
      imported.set(id, buffer)
    }
    check()
    this.bytes = bytes
    for (const [id, buffer] of imported) this.buffers.set(id, buffer)
    if (imported.size) this.dispatchEvent(new Event('change'))
    return { added: imported.size, linked: this.buffers.size }
  }

  clear() {
    this.generation++
    this.buffers.clear()
    this.bytes = 0
    this.dispatchEvent(new Event('change'))
  }

  describe() {
    return this.banks.map(({ id, name, sounds }) => ({
      id,
      name,
      total: sounds.length,
      linked: sounds.filter(s => this.buffers.has(s.sha256)).length,
    }))
  }

  private bank(id: string) {
    const bank = this.banks.find(b => b.id === id)
    if (!bank) throw new RangeError('Choose a bank from sample_banks.')
    return bank
  }

  sounds(id: string) {
    return this.bank(id).sounds.map(({ role, pack, credit, root, cents, sha256, choke }, i) => ({
      slot: i + 1,
      role,
      pack,
      credit,
      root,
      cents,
      choke: choke ?? '',
      linked: this.buffers.has(sha256),
    }))
  }

  /** Return independent PCM so even an embedding client cannot retune a shared sound in place. */
  sample(id: string, slot: number): SampleMatch {
    const preset = this.bank(id).sounds[slot - 1]
    if (!preset || !Number.isInteger(slot)) throw new RangeError('Choose a sound from this bank.')
    const source = this.buffers.get(preset.sha256)
    if (!source) throw new RangeError('Link the pack for ' + preset.role + ' in Sampler first.')
    const { numberOfChannels, length, sampleRate } = source
    const buffer = new AudioBuffer({ numberOfChannels, length, sampleRate })
    for (let i = 0; i < numberOfChannels; i++) buffer.getChannelData(i).set(source.getChannelData(i))
    return { preset, buffer }
  }
}
