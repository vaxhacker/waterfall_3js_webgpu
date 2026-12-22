import { parseGist, readGist, readGistHash, type Fetcher, type GistRef } from './gist'
import { pngSignature, sceneFromPNG } from './png'
import { readShare, readTourLink } from './share'
import { maxDocument, plainText, readCredit, readDocument, SharingError, tooLarge, type SharedDocument } from './shared-document'

export type Incoming =
  | { kind: 'gist'; gist: GistRef }
  | { kind: 'link'; hash: string }
  | { kind: 'json' }
  | { kind: 'unknown' }

function readAddress(word: string): Incoming | undefined {
  const gist = parseGist(word)
  if (gist) return { kind: 'gist', gist }
  // Which site a link was made on does not matter. Everything it holds is
  // after the #, and that is all this reads.
  const hash = /#(?:gist|scene|p|t|tour)=.+$/.exec(word)?.[0]
  if (!hash) return
  if (!hash.startsWith('#gist=')) return { kind: 'link', hash }
  const named = readGistHash(hash)
  return named && { kind: 'gist', gist: named }
}

/** Tell apart whatever lands in the Open box. Contacts nobody. */
export function recognise(text: string): Incoming {
  const start = text.trimStart()
  if (/^[{[]/.test(start)) return { kind: 'json' }
  const words = start.slice(0, 100_000).split(/\s+/)
  for (const word of words) {
    // A link copied out of a sentence brings its punctuation along.
    const found = readAddress(word.replace(/^[<("'“]+|[>)"'”.,;:!?]+$/g, ''))
    if (found) return found
  }
  const [id = '', ...rest] = words.filter(Boolean)
  return !rest.length && /^[0-9a-f]{32}$/i.test(id) ? { kind: 'gist', gist: { id: id.toLowerCase() } } : { kind: 'unknown' }
}

async function readLink(hash: string): Promise<SharedDocument> {
  try {
    if (!/^#(?:t|tour)=/.test(hash)) return readDocument(await readShare(hash))
    const { tour, title, by } = await readTourLink(hash)
    const name = plainText(tour.name, 120) || 'Untitled tour'
    return { ...readCredit(title, by), tours: [name === tour.name ? tour : { ...tour, name }], favorites: [], unreadable: 0 }
  } catch {
    throw new SharingError('This link is incomplete or out of date.')
  }
}

export async function openText(text: string, signal?: AbortSignal, fetcher?: Fetcher): Promise<SharedDocument> {
  const found = recognise(text)
  if (found.kind === 'gist') return readGist(found.gist, signal, fetcher)
  if (found.kind === 'link') return readLink(found.hash)
  if (found.kind === 'json') return readDocument(text)
  throw new SharingError('Paste a gist address, a WaterfallSim link or the text of a scene or tour.')
}

/** A saved file or a photo, told apart by content instead of by name. */
export async function openFile(file: Blob): Promise<SharedDocument> {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  if (pngSignature.every((byte, i) => head[i] === byte)) {
    let scene: string
    try {
      scene = await sceneFromPNG(file)
    } catch {
      throw new SharingError('There is no scene inside this picture. Sending a photo through chat often removes it. Ask for the original file.')
    }
    return readDocument(scene)
  }
  if (file.size > maxDocument) throw tooLarge()
  const text = await file.text()
  if (!/^\s*\{/.test(text)) throw new SharingError('This file is not a WaterfallSim scene, tour or photo.')
  return readDocument(text)
}
