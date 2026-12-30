import { parseGist, readGist, readGistHash, type Fetcher, type GistRef } from '@waterfallsim/studio/scene/gist'
import { pngSignature, sceneFromPNG } from '@waterfallsim/studio/scene/png'
import { readShare, readTourLink } from '@waterfallsim/studio/scene/share'
import { checkSize, SharingError } from '@waterfallsim/studio/scene/document-size'
import { plainNames, readCredit, readDocument, type SharedDocument } from '@waterfallsim/studio/scene/shared-document'

export type Incoming =
  | { kind: 'gist'; gist: GistRef }
  | { kind: 'link'; hash: string }
  | { kind: 'json' }
  | { kind: 'unknown' }

// Punctuation around a link in a sentence. Counted from each end: a pattern
// tied to the end of the text takes forever on thousands of brackets.
function bare(word: string) {
  let start = 0
  let end = word.length
  while (start < end && '<("\'“'.includes(word[start]!)) start++
  while (end > start && '>)"\'”.,;:!?'.includes(word[end - 1]!)) end--
  return word.slice(start, end)
}

const gistHost = /gist\.github/i
function readAddress(word: string): Incoming | undefined {
  const gist = gistHost.test(word) ? parseGist(word) : undefined
  if (gist) return { kind: 'gist', gist }
  // Which site a link was made on does not matter. Everything it holds is
  // after the #, and that is all this reads.
  // Older greeting cards use the same payload as a tour link.
  const hash = /#(?:gist|scene|p|t|tour|card)=.+$/.exec(word)?.[0].replace(/^#card=/, '#tour=')
  if (!hash) return
  if (!hash.startsWith('#gist=')) return { kind: 'link', hash }
  const named = readGistHash(hash)
  return named && { kind: 'gist', gist: named }
}

// Discard the whole label before splitting words. A label can span lines,
// contain brackets or mention a different waterfall from its destination.
function withoutLabels(text: string) {
  if (!text.includes('](')) return text
  const parts: string[] = []
  let depth = 0, label = 0, start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\') { i++; continue }
    if (text[i] === '[') {
      if (depth === 0) label = i
      depth++
    } else if (text[i] === ']' && depth > 0) {
      depth--
      if (depth || text[i + 1] !== '(') continue
      parts.push(text.slice(start, label))
      start = i + 2
    }
  }
  parts.push(text.slice(start))
  return parts.join(' ')
}

/** Tell apart whatever lands in the Open box. Contacts nobody. */
export function recognise(text: string): Incoming {
  const start = text.trimStart().slice(0, 100_000)
  if (start[0] === '{') return { kind: 'json' }
  const plain = withoutLabels(start)
  if (start[0] === '[' && plain === start) return { kind: 'json' }
  if (start[0] === '[' && start.trimEnd().endsWith(']')) {
    // A list may itself contain Markdown. A link can also have a note after it.
    try {
      JSON.parse(start)
      return { kind: 'json' }
    } catch { /* Read the link below. */ }
  }
  // Pasted prose can contain tens of thousands of words. Only a gist
  // host or a nonempty fragment needs a search through individual words.
  if (!gistHost.test(plain) && !/#\S/.test(plain)) {
    const id = plain.trim()
    return /^[0-9a-f]{32}$/i.test(id) ? { kind: 'gist', gist: { id: id.toLowerCase() } } : { kind: 'unknown' }
  }
  for (const word of plain.split(/\s+/)) {
    const found = readAddress(bare(word))
    if (found) return found
  }
  return { kind: 'unknown' }
}

async function readLink(hash: string): Promise<SharedDocument> {
  try {
    if (!/^#(?:t|tour)=/.test(hash)) return readDocument(await readShare(hash))
    const { tour, title, by } = await readTourLink(hash)
    return { ...readCredit(title, by), tours: [plainNames(tour)], favorites: [], unreadable: 0 }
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
  checkSize(file)
  const text = await file.text()
  if (!/^\s*\{/.test(text)) throw new SharingError('This file is not a WaterfallSim scene, tour or photo.')
  return readDocument(text)
}
