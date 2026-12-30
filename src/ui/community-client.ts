import type {} from '@waterfallsim/studio/app/analytics'

/** Only the hosted edition with an explicit endpoint contacts the service. */
const meta = (name: string) => globalThis.document?.querySelector?.<HTMLMetaElement>(`meta[name="${name}"]`)?.content
const standalone = globalThis.location?.protocol === 'file:'
const base = standalone ? undefined : meta('waterfall-community')?.replace(/\/$/, '')
const sitekey = base && meta('waterfall-turnstile')
export const checksPublishing = !!sitekey
export const canPublish = !!base
export const enabled = standalone || !!base
export const offlineMessage = standalone
  ? 'This is the offline edition. Open Waterfall online to use the Waterfall Metadata Service.'
  : 'You’re offline. Waterfall can’t reach the Waterfall Metadata Service. Built-in scenes and saved copies still work.'
const unavailable = 'The Waterfall Metadata Service is temporarily unavailable. Built-in scenes and saved copies still work.'
const missing = 'This item is no longer available.'
const offline = () => standalone || globalThis.navigator?.onLine === false

/** Extract a listing ID only. A pasted URL never supplies the service endpoint. */
export function communityID(input: string) {
  if (!enabled || !input.includes('#community=') || input.length > 4096) return
  const text = input.trim()
  let hash = text
  if (!text.startsWith('#')) {
    try {
      const url = new URL(text)
      if (!/^https?:$/.test(url.protocol) || url.username || url.password || (!standalone && url.origin !== location.origin)) return
      hash = url.hash
    } catch { return }
  }
  return /^#community=(pub-[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12})$/.exec(hash)?.[1]
}

export type Summary = { id: string; total: number; votes: number; uses: number; downloads: number }
export type Card = Summary & { title: string; created_ms: number; score: number; app_version: string; base: string | null; tags: string }
export type Breakdown = { criterion: string; total: number; votes: number }[]
export type Rated = Summary & { scores: Breakdown }
export type Detail = Card & Rated

class CommunityError extends Error {}
export class PublicationError extends CommunityError {}
export function failure(error: unknown): string {
  return error instanceof CommunityError ? error.message : offline() ? offlineMessage : unavailable
}

function checkService() {
  if (offline()) throw new CommunityError(offlineMessage)
  if (!base) throw new CommunityError(unavailable)
}
function path(id: string) {
  if (!/^[\w-]{1,80}$/.test(id)) throw new CommunityError(missing)
  return '/presets/' + id
}

async function request<T>(route: string, method = 'GET', data?: object, token?: string, cancel?: AbortSignal): Promise<T> {
  checkService()
  const timeout = AbortSignal.timeout(8000)
  const response = await fetch(base + route, {
    // Writes need the site origin for the Worker's origin check. Never send a page path.
    method, credentials: 'omit', referrerPolicy: data ? 'strict-origin' : 'no-referrer', redirect: 'error',
    signal: cancel ? AbortSignal.any([cancel, timeout]) : timeout, cache: 'no-store',
    ...(data ? { headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Turnstile-Token': token } : {}) },
      body: JSON.stringify(data) } : {}),
  })
  // Never echo a submitted secret or a server error body in the UI.
  if (response.status === 422) throw new PublicationError('Try a different title or tags. Leave out profanity, links and repeated text.')
  if (response.status === 429 && route === '/presets') throw new PublicationError('This scene may already be listed. Check All scenes or wait a minute.')
  if (response.status === 403 && token) throw new PublicationError('The publishing check failed. Please try again.')
  if (response.status === 404) throw new CommunityError(missing)
  if (response.status === 429) throw new CommunityError('Too many requests. Please try again later.')
  if (response.status === 413) throw new CommunityError('This scene is too large to publish. Save a file instead.')
  if (response.status === 403) throw new CommunityError('This action is unavailable from this browser.')
  if (!response.ok && response.status < 500) throw new CommunityError('Waterfall could not accept this request.')
  if (!response.ok) throw new CommunityError(unavailable)
  return response.json()
}

const get = <T>(route: string, signal?: AbortSignal) => request<T>(route, 'GET', undefined, undefined, signal)

export function list(order: 'new' | 'top', after?: Card, signal?: AbortSignal): Promise<Card[]> {
  const query = new URLSearchParams({ sort: order })
  if (after) {
    query.set('after', String(order === 'new' ? after.created_ms : after.score))
    query.set('id', after.id)
  }
  return get('/presets?' + query, signal)
}
export const getScene = (id: string, signal?: AbortSignal) => get<Detail & { body: string }>(path(id), signal)
export const totals = (ids: string[], signal?: AbortSignal) => get<Summary[]>('/stats?ids=' + ids.join(','), signal)

/** The public average is the same for an author, voter or first-time visitor. */
export const average = ({ total, votes }: Pick<Summary, 'total' | 'votes'>) =>
  votes ? `★ ${(total / votes).toFixed(1)} / 5 · ${votes.toLocaleString()} ${votes === 1 ? 'rating' : 'ratings'}` : '0 ratings'

// Independent receipts for each publication and for each criterion on each item.
// Save before sending so a dropped response never loses the right to undo.
type Receipt = { secret: string; stars: number }
const postKey = (id: string) => 'waterfallsim.community.post.' + id
const voteKey = (id: string, criterion: string) => 'waterfallsim.community.vote.' + id + '.' + criterion
function read(key: string): Receipt | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (value && typeof value.secret === 'string' && /^[0-9a-f]{64}$/.test(value.secret) &&
      Number.isInteger(value.stars) && value.stars >= 0 && value.stars <= 5) return value
  } catch { /* Storage may be blocked. Public browsing still works. */ }
}
function save(key: string, receipt?: Receipt) {
  try {
    if (receipt) localStorage.setItem(key, JSON.stringify(receipt))
    else localStorage.removeItem(key)
  } catch {
    throw new CommunityError('This browser can’t save your private receipt. Allow site storage to post or rate.')
  }
}
function issue(key: string): Receipt {
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('')
  const receipt = { secret, stars: 0 }
  save(key, receipt)
  return receipt
}

// Load the hosted check only after an explicit click on Publish.
type Turnstile = {
  render(target: HTMLElement, options: object): string
  remove(id: string): void
}
let loading: Promise<Turnstile> | undefined
function loadTurnstile() {
  const provider = window as Window & { turnstile?: Turnstile }
  if (provider.turnstile) return Promise.resolve(provider.turnstile)
  if (loading) return loading
  const script = document.createElement('script')
  loading = new Promise<Turnstile>((resolve, reject) => {
    const timer = window.setTimeout(reject, 12000)
    const settle = () => {
      window.clearTimeout(timer)
      if (provider.turnstile) resolve(provider.turnstile)
      else reject()
    }
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.referrerPolicy = 'no-referrer'
    script.onload = script.onerror = settle
    document.head.append(script)
  }).finally(() => {
    script.onload = script.onerror = null
    script.remove()
    loading = undefined
  })
  return loading
}
// The player might have left the editor while the provider was responding.
function reviewing(target: HTMLElement) {
  const host = (target.getRootNode() as ShadowRoot).host
  return target.isConnected && host?.hasAttribute('browser')
}
async function publishCheck(target: HTMLElement, signal: AbortSignal): Promise<string> {
  let widget: string | undefined
  let provider: Turnstile | undefined
  let fail = () => {}
  try {
    return await new Promise<string>((resolve, reject) => {
      fail = () => reject(new PublicationError('Couldn’t complete the publishing check. Please try again.'))
      signal.addEventListener('abort', fail, { once: true })
      void loadTurnstile().then(api => {
        if (signal.aborted || !reviewing(target)) return fail()
        provider = api
        widget = api.render(target, {
          sitekey, action: 'publish_scene', size: 'compact', retry: 'never',
          'response-field': false, 'feedback-enabled': false,
          'refresh-expired': 'never', 'refresh-timeout': 'never',
          callback: (value: string) => value ? resolve(value) : fail(),
          'error-callback': () => { fail(); return true },
          'unsupported-callback': fail, 'expired-callback': fail, 'timeout-callback': fail,
        })
      }).catch(fail)
    })
  } finally {
    signal.removeEventListener('abort', fail)
    try { if (widget) provider?.remove(widget) } catch { /* The editor may already be gone. */ }
  }
}

// Retry the same unconfirmed submission with the original ID and receipt.
let pending: { id: string; title: string; body: string; tags: string } | undefined
export async function publish(title: string, tags: string[], body: string, target: HTMLElement | null,
  signal: AbortSignal, editing?: Detail): Promise<Detail> {
  checkService()
  if (sitekey && !target) throw new PublicationError('Publishing check unavailable.')
  const token = sitekey && target ? await publishCheck(target, AbortSignal.any([signal, AbortSignal.timeout(120000)])) : undefined
  signal.throwIfAborted()
  if (target && !reviewing(target)) throw new PublicationError('Publishing cancelled.')
  if (editing) {
    const receipt = read(postKey(editing.id))
    if (!receipt) throw new PublicationError('This browser no longer has the editing receipt.')
    const changes = await request<Card>(path(editing.id), 'PUT', { title, tags, secret: receipt.secret }, token)
    return { ...editing, ...changes }
  }
  const retry = pending && title === pending.title && body === pending.body && pending.tags === tags.join(' ') && canRemove(pending.id)
  const id = retry && pending ? pending.id : 'pub-' + crypto.randomUUID()
  const { secret } = read(postKey(id)) ?? issue(postKey(id))
  pending = { id, title, body, tags: tags.join(' ') }
  const card = await request<Detail>('/presets', 'POST', { id, title, tags, body, app_version: meta('app-version'), secret }, token)
  if (pending?.id === id) pending = undefined
  return card
}

export const canRemove = (id: string) => !!read(postKey(id))
export async function unpublish(id: string): Promise<void> {
  const key = postKey(id), receipt = read(key)
  if (!receipt) throw new CommunityError('This browser doesn’t have the removal receipt for this scene.')
  await request(path(id), 'DELETE', { secret: receipt.secret })
  save(key)
}

export const myStars = (id: string, criterion: string) => read(voteKey(id, criterion))?.stars ?? 0
export async function rate(id: string, criterion: string, stars: number): Promise<Rated> {
  checkService()
  if (!/^[a-z]{1,16}$/.test(criterion)) throw new CommunityError('Choose a rating category.')
  if (!Number.isInteger(stars) || stars < 0 || stars > 5) throw new CommunityError('Choose 1 to 5 stars.')
  const key = voteKey(id, criterion)
  const previous = read(key)
  if (!previous && !stars) return getScene(id)
  const { secret } = previous ?? issue(key)
  const summary = await request<Rated>(path(id) + '/ratings/' + encodeURIComponent(criterion),
    stars ? 'PUT' : 'DELETE', stars ? { secret, stars } : { secret })
  if (read(key)?.secret === secret) save(key, stars ? { secret, stars } : undefined)
  return summary
}

export async function count(id: string, event: 'use' | 'download') {
  if (!base || offline()) return
  try {
    const mode = globalThis.window?.waterfallAnalytics?.mode ?? localStorage.getItem('waterfallsim.analytics')
    if (mode === 'off' || !id.startsWith('pub-')) return
    return await request<Pick<Summary, 'uses' | 'downloads'>>(path(id) + '/actions', 'POST', { event, action_id: crypto.randomUUID() })
  } catch { /* Counts are best effort. Never delay a scene or replay offline activity. */ }
}
