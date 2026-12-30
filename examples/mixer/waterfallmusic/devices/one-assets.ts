import { normalizeWave, type WaveAudio, type WaveRow, waveDials } from '@waterfallmusic/sdk/devices/one-model'

const rate = 48000
const mib = 1024 * 1024
const validId = /^lw-[0-9a-f]{16}$/

export function localWavesAvailable() {
  return (
    typeof document !== 'undefined' &&
    !!document.querySelector('meta[name="one-wave-local"]') &&
    ['http:', 'https:'].includes(location.protocol) &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  )
}

async function readLocal(path: string, limit: number) {
  if (!localWavesAvailable()) throw new Error('One Wave needs the local library launcher.')
  const response = await fetch(new URL(path, location.href), {
    mode: 'same-origin',
    redirect: 'error',
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error('Local sound library unavailable.')
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new RangeError('Local library file too large.')
  }
  const bytes = await response.arrayBuffer()
  if (!bytes.byteLength || bytes.byteLength > limit) throw new RangeError('Invalid local library file size.')
  return bytes
}

// Catalog programs may set sound controls. The recording ID belongs to the row.
const programDials = new Map(
  waveDials.filter(d => d.key !== 'assetHi' && d.key !== 'assetLo').map(d => [d.key, d]),
)

function validProgram(program: WaveRow['program']) {
  if (program === undefined) return true
  if (!program || typeof program !== 'object' || Array.isArray(program)) return false
  for (const [key, value] of Object.entries(program)) {
    const dial = programDials.get(key)
    if (!dial || !Number.isFinite(value) || value < dial.min || value > dial.max) return false
  }
  const normalized = normalizeWave(program)
  return waveDials.every(dial => (program[dial.key] ?? dial.value) === normalized[dial.key])
}

function validRow(row: WaveRow) {
  return (
    row &&
    typeof row.id === 'string' &&
    validId.test(row.id) &&
    [row.title, row.pack, row.family, row.credit].every(
      s => typeof s === 'string' && s.trim() && s.length <= 256,
    ) &&
    typeof row.pick === 'string' &&
    (row.bank === undefined || typeof row.bank === 'string') &&
    Number.isInteger(row.root) &&
    row.root >= 12 &&
    row.root <= 108 &&
    Number.isFinite(row.cents) &&
    Math.abs(row.cents) <= 100 &&
    Number.isFinite(row.seconds) &&
    row.seconds > 0 &&
    row.seconds <= 30 &&
    (row.channels === 1 || row.channels === 2) &&
    validProgram(row.program)
  )
}

async function readCatalog(): Promise<WaveRow[]> {
  const data: unknown = JSON.parse(new TextDecoder().decode(await readLocal('catalog', 4 * mib)))
  if (!Array.isArray(data) || !data.length || data.length > 16384)
    throw new Error('Invalid One Wave catalog.')
  const ids = new Set<string>()
  for (const row of data) {
    if (!validRow(row) || ids.has(row.id)) throw new Error('Invalid One Wave preset.')
    ids.add(row.id)
    if (row.program) Object.freeze(row.program)
    Object.freeze(row)
  }
  Object.freeze(data)
  return data
}

let catalog: Promise<WaveRow[]> | undefined
export function loadCatalog(): Promise<WaveRow[]> {
  catalog ??= readCatalog().catch(error => {
    catalog = undefined
    throw error
  })
  return catalog
}

// Active channels keep their sounds. Browsing uses at most another 64 MiB and 32 entries.
const pins = new Map<WeakRef<object>, string>()
const cache = new Map<string, WaveAudio>()

function trim() {
  const active = new Set<string>()
  for (const [ref, id] of pins) {
    if (ref.deref()) active.add(id)
    else pins.delete(ref)
  }
  let count = 0
  let bytes = 0
  for (const [id, audio] of [...cache].reverse()) {
    if (active.has(id)) continue
    for (const channel of audio) bytes += channel.byteLength
    if (++count > 32 || bytes > 64 * mib) cache.delete(id)
  }
}

export function holdWave(owner: object, id: string | undefined): void {
  for (const ref of pins.keys()) if (ref.deref() === owner) pins.delete(ref)
  if (id) pins.set(new WeakRef(owner), id)
  trim()
}

/** Channels share read-only PCM. Keep the most recently used sounds last. */
export function getWave(id: string): WaveAudio | undefined {
  const audio = cache.get(id)
  if (audio) {
    cache.delete(id)
    cache.set(id, audio)
  }
  return audio
}

let decoder: OfflineAudioContext | undefined
async function decode(row: WaveRow): Promise<WaveAudio> {
  const bytes = await readLocal(`audio/${row.id}`, 32 * mib)
  const tag = String.fromCharCode(...new Uint8Array(bytes.slice(0, 12)))
  if (!tag.startsWith('RIFF') || tag.slice(8) !== 'WAVE') throw new Error('Invalid WAV recording.')
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes), 0, 8)
  const prefix = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('')
  if (`lw-${prefix}` !== row.id) throw new Error('The WAV does not match the selected preset.')
  decoder ??= new OfflineAudioContext(2, 1, rate)
  const buffer = await decoder.decodeAudioData(bytes)
  if (
    buffer.sampleRate !== rate ||
    buffer.numberOfChannels !== row.channels ||
    buffer.length < 1 ||
    buffer.length > 30 * rate ||
    Math.abs(buffer.length / rate - row.seconds) > 0.01
  )
    throw new Error('The decoded WAV does not match the catalog.')
  const audio = Array.from({ length: row.channels }, (_, i) => buffer.getChannelData(i))
  for (const channel of audio) {
    for (let i = 0; i < channel.length; i++) {
      if (!Number.isFinite(channel[i])) throw new Error('Invalid WAV samples.')
    }
  }
  cache.set(row.id, audio)
  trim()
  return audio
}

// Share duplicate requests. Two slots let a new choice finish ahead of a slow load.
// Queue metadata only, dropping the oldest waiting choice during rapid browsing.
const pending = new Map<string, Promise<WaveAudio>>()
const waiting: { id: string; run: () => void; reject: (reason: Error) => void }[] = []
let running = 0

export async function loadWave(id: string): Promise<WaveAudio> {
  const ready = getWave(id)
  if (ready) return ready
  const row = (await loadCatalog()).find(item => item.id === id)
  if (!row) throw new Error('Recording missing from the local catalog.')
  const current = pending.get(id)
  if (current) return current
  const request = new Promise<WaveAudio>((resolve, reject) => {
    const run = () => {
      running++
      resolve(
        decode(row).finally(() => {
          pending.delete(id)
          running--
          waiting.shift()?.run()
        }),
      )
    }
    if (running < 2) run()
    else {
      const oldest = waiting.length >= 32 ? waiting.shift() : undefined
      if (oldest) {
        pending.delete(oldest.id)
        oldest.reject(new Error('Sound selection superseded.'))
      }
      waiting.push({ id, run, reject })
    }
  })
  pending.set(id, request)
  return request
}
