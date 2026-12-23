// Keep MP3s out of the startup bundle and out of the field recording's
// data map. Even offline only the requested recording is unwrapped and decoded.
export async function readRecording(
  folder: string, file: string, signal: AbortSignal, decoder: BaseAudioContext, type: 'mp3' | 'flac' = 'mp3',
) {
  const data = document.getElementById(`${folder}-${file}`)?.textContent
  const url = data ? `data:audio/${type === 'mp3' ? 'mpeg' : type};base64,${data}` : `audio/${folder}/${file}.${type}`
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(`Missing ${folder} recording ${file}`)
  const bytes = await response.arrayBuffer()
  signal.throwIfAborted()
  const buffer = await decoder.decodeAudioData(bytes)
  signal.throwIfAborted()
  return buffer
}

// One shelf per SoundMixer. Both scene decks can share an in-flight read.
// Decode at the archive rate even on high sample rate output devices.
export function recordingShelf(folder: string, archive: readonly { file: string }[], rate: number) {
  let decoder: OfflineAudioContext | undefined
  const resident = new Map<number, AudioBuffer>()
  const pending = new Map<number, { reader: AbortController; ready: Promise<AudioBuffer>; count: number }>()
  function borrow(index: number) {
    const buffer = resident.get(index)
    if (buffer) {
      resident.delete(index)
      resident.set(index, buffer)
      return { ready: Promise.resolve(buffer), release() {} }
    }
    let item = pending.get(index)
    if (!item) {
      const file = archive[index]?.file
      if (!file) throw RangeError(`Unknown ${folder} recording ${index}`)
      decoder ??= new OfflineAudioContext(1, 1, rate)
      const reader = new AbortController()
      const ready = readRecording(folder, file, reader.signal, decoder)
        .then(decoded => {
          reader.signal.throwIfAborted()
          resident.set(index, decoded)
          if (resident.size > 2) {
            const oldest = resident.keys().next().value
            if (oldest !== undefined) resident.delete(oldest)
          }
          return decoded
        })
        .finally(() => {
          if (pending.get(index)?.reader === reader) pending.delete(index)
        })
      item = { reader, ready, count: 0 }
      pending.set(index, item)
    }
    const request = item
    request.count++
    return {
      ready: request.ready,
      release() {
        if (--request.count === 0 && pending.get(index) === request) {
          pending.delete(index)
          request.reader.abort()
        }
      },
    }
  }
  return { borrow, clear() { resident.clear() } }
}
