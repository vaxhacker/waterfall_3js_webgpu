import { link } from '@waterfallsim/studio/scene/share'
import { maxDocument, readDocument, SharingError, tooLarge, type SharedDocument } from '@waterfallsim/studio/scene/shared-document'

/** Where a person pastes text by hand. The app itself never sends anything. */
export const gistPage = 'https://gist.github.com/'
const api = 'https://api.github.com/gists/'
const raw = 'https://gist.githubusercontent.com/'

export interface GistRef {
  id: string
  /** The file to open when the gist has several. */
  file?: string
}
const gistID = /^[0-9a-f]{20,40}$/
const maxFile = 200

/** Read the address of a gist's page or of its raw text. The address is only
 * searched for an ID: requests are always built from that ID. */
export function parseGist(address: string): GistRef | undefined {
  let url: URL
  try {
    url = new URL(/^gist\.github(usercontent)?\.com\//i.test(address) ? 'https://' + address : address)
  } catch {
    return
  }
  if (!/^https?:$/.test(url.protocol) || !['gist.github.com', 'gist.githubusercontent.com'].includes(url.hostname)) return
  const parts = url.pathname.split('/').filter(Boolean)
  const ids = parts.slice(0, 2).map(part => part.toLowerCase().replace(/\.git$/, ''))
  // Either OWNER/ID or ID/REVISION. An owner can look like an ID, but only a
  // revision has 40 digits.
  const [first = '', second = ''] = ids
  const index = gistID.test(second) && !(second.length === 40 && gistID.test(first)) ? 1 : 0
  const id = ids[index]
  if (!id || !gistID.test(id)) return
  // Raw links can include a revision. Use the named file in the current
  // gist, just as for a page link. Never fetch the pasted URL itself.
  if (parts[index + 1] === 'raw') {
    const path = parts.slice(index + 2)
    if (path[0] && /^[0-9a-f]{40}$/i.test(path[0])) path.shift()
    if (!path.length) return { id }
    if (path.length !== 1) return
    try {
      const file = decodeURIComponent(path[0]!)
      return file.length <= maxFile && !file.includes('/') ? { id, file } : undefined
    } catch {
      return
    }
  }
  const file = /^#file-([\w-]+)$/.exec(url.hash)?.[1]
  return { id, ...(file ? { file } : {}) }
}

/** The short link: #gist=ID, with /file-name when the gist has several. */
export function gistURL({ id, file }: GistRef, base: string) {
  return link(base, `#gist=${id}${file ? '/' + encodeURIComponent(file) : ''}`)
}
export function readGistHash(hash: string): GistRef | undefined {
  const [, id, name] = /^#gist=([0-9a-f]{20,40})(?:\/([^/]+))?$/i.exec(hash) ?? []
  if (!id) return
  try {
    const file = decodeURIComponent(name ?? '')
    return file.length > maxFile ? undefined : { id: id.toLowerCase(), ...(file ? { file } : {}) }
  } catch {
    return
  }
}

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>
const offline = () => new SharingError('GitHub could not be reached. Check your connection and try again.')
const byHand = 'Or open the gist in your browser, copy its text and paste it here.'

function refusal(response: Response) {
  const { status, headers } = response
  if (status === 404) return new SharingError('There is no gist at this address. It may have been deleted, or part of the link is missing.')
  if (status === 429 || (status === 403 && headers.get('x-ratelimit-remaining') === '0')) {
    const wait = Number(headers.get('x-ratelimit-reset')) * 1000 - Date.now()
    const time = wait > 0 && wait < 2 * 3600_000
      ? 'after ' + new Date(Date.now() + wait + 60_000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : 'in an hour'
    return new SharingError(`GitHub limits how many gists you can open in an hour. Try again ${time}. ${byHand}`)
  }
  if (status === 403 || status === 451) return new SharingError('GitHub does not allow this gist to be opened here.')
  return new SharingError(`GitHub had a problem (${status}). Try again in a few minutes. ${byHand}`)
}

async function get(url: string, fetcher: Fetcher, signal: AbortSignal | undefined) {
  const timeout = AbortSignal.timeout(20_000)
  let response: Response
  try {
    response = await fetcher(url, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      // Nothing about the person or this page goes along, and an answer that
      // points to another address is refused instead of followed.
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
  } catch {
    throw offline()
  }
  if (!response.ok) throw refusal(response)
  const reader = response.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let text = ''
  let used = 0
  for (;;) {
    let part: ReadableStreamReadResult<Uint8Array>
    try {
      part = await reader.read()
    } catch {
      throw offline()
    }
    if (part.done) return text + decoder.decode()
    used += part.value.byteLength
    if (used > maxDocument) {
      void reader.cancel().catch(() => {})
      throw tooLarge()
    }
    text += decoder.decode(part.value, { stream: true })
  }
}

interface GistFile {
  name: string
  text?: string
  /** Set when GitHub sent only the start of a large file. */
  address?: string
}
// GitHub says where the whole of a large file is. Rebuild that address from
// checked parts, so a changed answer cannot send the request anywhere else.
function rawAddress(value: unknown, id: string) {
  const parts = typeof value === 'string' && value.startsWith(raw) ? value.slice(raw.length).split('/') : []
  const [owner = '', gist, word, version = '', file = '', ...rest] = parts
  if (rest.length || gist !== id || word !== 'raw' || !/^[\w-]{1,60}$/.test(owner) || !/^[0-9a-f]{40}$/.test(version)) return
  try {
    return `${raw}${owner}/${id}/raw/${version}/${encodeURIComponent(decodeURIComponent(file))}`
  } catch {
    return
  }
}
function listFiles(text: string, id: string): GistFile[] {
  let files: unknown
  try {
    files = JSON.parse(text)?.files
  } catch {
    // Reported below, together with an answer that lists no files.
  }
  if (!files || typeof files !== 'object') throw new SharingError(`GitHub sent an answer that makes no sense. ${byHand}`)
  return Object.entries(files).flatMap(([name, file]): GistFile[] => {
    if (!file || typeof file !== 'object') return []
    if (file.truncated !== true) return typeof file.content === 'string' ? [{ name, text: file.content }] : []
    const address = rawAddress(file.raw_url, id)
    return address ? [{ name, address }] : []
  })
}

// The page's own link to one file spells "My tour.json" as my-tour-json.
const slug = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, '-')
const isJSON = (file: GistFile) => /\.json$/i.test(file.name)

/** Fetch one gist and read the first scene, tour or pack in it. */
export async function readGist(ref: GistRef, signal?: AbortSignal, fetcher: Fetcher = (url, init) => fetch(url, init)): Promise<SharedDocument> {
  if (!gistID.test(ref.id)) throw new SharingError('This is not the address of a gist.')
  let files = listFiles(await get(api + ref.id, fetcher, signal), ref.id)
  const { file } = ref
  if (file !== undefined) {
    const named = files.find(({ name }) => name === file) ?? files.find(({ name }) => slug(name) === slug(file))
    if (!named) throw new SharingError('The file this link names is no longer in the gist.')
    files = [named]
  }
  files.sort((a, b) => Number(isJSON(b)) - Number(isJSON(a)))
  let problem: unknown
  let downloads = 0
  for (const { text, address } of files.slice(0, 20)) {
    // A gist of many large files must not turn into many downloads.
    if (text === undefined && ++downloads > 2) continue
    const content = text ?? (await get(address!, fetcher, signal))
    if (!content.trimStart().startsWith('{')) continue
    try {
      return readDocument(content)
    } catch (error) {
      problem ??= error
    }
  }
  throw problem ?? new SharingError('There is no WaterfallSim scene or tour in this gist.')
}
