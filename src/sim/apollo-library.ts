import { apolloReels } from './apollo-design'

// Keep MP3s out of the startup bundle and out of the field recording's
// data map. Even offline only the requested reel is unwrapped and decoded.
async function decode(file: string, signal: AbortSignal, decoder: OfflineAudioContext) {
  const data = document.getElementById('apollo-' + file)?.textContent
  const url = data ? 'data:audio/mpeg;base64,' + data : 'audio/apollo/' + file + '.mp3'
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Missing APOLLO reel ' + file)
  const bytes = await response.arrayBuffer()
  signal.throwIfAborted()
  const buffer = await decoder.decodeAudioData(bytes)
  signal.throwIfAborted()
  return buffer
}

// One shelf per SoundMixer. Both scene decks can share an in-flight read.
// Decode at the archive rate (16 kHz mono), even on 96 kHz devices.
export function apolloShelf() {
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
      decoder ??= new OfflineAudioContext(1, 1, 16000)
      const reader = new AbortController()
      const ready = decode(apolloReels[index]!.file, reader.signal, decoder)
        .then(decoded => {
          resident.set(index, decoded)
          if (resident.size > 2) resident.delete(resident.keys().next().value!)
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
