import { allowedTitle } from './title.mjs'
import * as q from './queries.mjs'
import { validateBody } from './validate.mjs'

const validId = id => /^[\w-]{1,80}$/.test(id)
const uuid = value => typeof value === 'string' && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(value)
const criteria = ['overall', 'picture', 'water', 'camera', 'sound', 'originality']

class Problem extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
function requireInput(valid, message = 'Invalid request.') {
  if (!valid) throw new Problem(400, message)
}
function found(row) {
  if (!row) throw new Problem(404, 'This item is unavailable.')
  return row
}

// Bound the stream even when the client omits Content-Length.
async function read(request, keys, limit = 512, optional = []) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? ''))
    throw new Problem(415, 'Expected JSON.')
  const tooLarge = new Problem(413, 'This submission is too large.')
  if (Number(request.headers.get('Content-Length')) > limit) throw tooLarge
  requireInput(request.body)
  const bytes = new Uint8Array(limit)
  const reader = request.body.getReader()
  let size = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if (size + value.length > limit) {
      await reader.cancel()
      throw tooLarge
    }
    bytes.set(value, size)
    size += value.length
  }
  let data
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)))
  } catch {
    throw new Problem(400, 'Invalid JSON.')
  }
  requireInput(data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).every(key => keys.includes(key) || optional.includes(key)) &&
    keys.every(key => Object.hasOwn(data, key)))
  return data
}

// Each receipt authorizes only one operation on one object, even if reused.
async function digest(id, operation, criterion, secret) {
  requireInput(typeof secret === 'string' && /^[\da-f]{64}$/.test(secret), 'Invalid receipt.')
  const bytes = new TextEncoder().encode(JSON.stringify([id, operation, criterion, secret]))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function checkPublisher(request, env) {
  const token = request.headers.get('X-Turnstile-Token')
  // Only the explicit local preview on both loopback hosts can skip the check.
  const local = env.LOCAL_PREVIEW === true && new URL(env.ORIGIN).hostname === '127.0.0.1' &&
    new URL(request.url).hostname === '127.0.0.1'
  if (local && env.TURNSTILE_SECRET === undefined && token === null) return
  if (!env.TURNSTILE_SECRET?.trim()) throw new Problem(503, 'Publishing check unavailable.')
  const denied = new Problem(403, 'Complete the publishing check and try again.')
  if (!token || token.length > 2048) throw denied
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
    body: new URLSearchParams({secret: env.TURNSTILE_SECRET, response: token}),
  })
  if (!result.ok) throw new Problem(503, 'Publishing check unavailable.')
  const verified = await result.json()
  if (verified.success !== true || verified.action !== 'publish_scene' ||
      verified.hostname !== new URL(env.ORIGIN).hostname) throw denied
}

function metadata(data) {
  const title = typeof data.title === 'string' ? data.title.trim() : ''
  requireInput(title && [...title].length <= 80 && !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(title),
    'Choose a scene title of 1–80 characters.')
  if (!allowedTitle(title)) throw new Problem(422, 'Choose a different scene title.')
  const words = data.tags ?? []
  if (!Array.isArray(words) || words.length > 5 || words.some(word => typeof word !== 'string' ||
      !/^[\p{L}\p{N}][\p{L}\p{N}\p{M}-]{0,23}$/u.test(word) || !allowedTitle(word)))
    throw new Problem(422, 'Choose up to five short tags.')
  const tags = [...new Set(words.map(t => t.toLowerCase()))].join(' ')
  if (tags && (!allowedTitle(tags) || tags.length > 128)) throw new Problem(422, 'Choose different tags.')
  return { title, tags }
}

async function publish(request, env) {
  const db = env.DB
  const data = await read(request, ['id', 'title', 'app_version', 'body', 'secret'], 35000, ['tags'])
  const { id, body, app_version: version } = data
  requireInput(typeof id === 'string' && id.startsWith('pub-') && uuid(id.slice(4)))
  requireInput(typeof version === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version), 'Invalid release.')
  const { title, tags } = metadata(data)
  const receipt = await digest(id, 'remove', '', data.secret)
  requireInput(typeof body === 'string' && body.length <= 32768)
  await checkPublisher(request, env)
  let base
  try {
    base = await validateBody(body)
  } catch {
    throw new Problem(400, 'This scene cannot be shared. Check its format and private settings.')
  }
  if (await db.prepare(q.recentDuplicate).bind(Date.now() - 60_000, title, body, id).first())
    throw new Problem(429, 'This scene was just published.')
  let row
  try {
    const [, , result] = await db.batch([
      db.prepare(q.post).bind(id, receipt, title, version, Date.now(), base, tags),
      db.prepare(q.storeBody).bind(id, body),
      db.prepare(q.detail).bind(id),
    ])
    row = { ...result.results[0], scores: [] }
  } catch (error) {
    // A retry may race the first request or follow a lost response. Never
    // replace an existing publication or bring a withdrawn one back.
    if (!await db.prepare('SELECT id FROM presets WHERE id = ?').bind(id).first()) throw error
    row = await db.prepare(q.detail + ' AND removal_digest = ?').bind(id, receipt).first()
    if (!row || row.body !== body || row.title !== title || row.tags !== tags || row.app_version !== version)
      throw new Problem(409, 'This publication ID is already in use.')
    row.scores = (await db.prepare(q.breakdown).bind(id).all()).results
  }
  delete row.body
  return row
}

async function route(request, env) {
  const db = env.DB
  const { method } = request
  const { pathname, searchParams: params } = new URL(request.url)
  if (pathname === '/v1/stats' && method === 'GET') {
    const ids = (params.get('ids') ?? '').split(',')
    requireInput(ids.length <= 20 && ids.every(validId))
    if (params.has('scores')) {
      requireInput(ids.length === 1 && params.get('scores') === '1')
      const [summary, scores] = await db.batch([
        db.prepare(q.summaries(1)).bind(ids[0]),
        db.prepare(q.breakdown).bind(ids[0]),
      ])
      return summary.results.map(row => ({ ...row, scores: scores.results }))
    }
    return (await db.prepare(q.summaries(ids.length)).bind(...ids).all()).results
  }
  if (pathname === '/v1/presets') {
    if (method === 'POST') return publish(request, env)
    if (method === 'GET') {
      const order = params.get('sort') ?? 'new'
      requireInput(order === 'new' || order === 'top', 'Unknown order.')
      const cursor = []
      if (params.has('after') || params.has('id')) {
        const key = params.get('after') ?? ''
        const id = params.get('id') ?? ''
        requireInput(/^\d+$/.test(key) && Number.isSafeInteger(Number(key)) && validId(id), 'Invalid cursor.')
        cursor.push(Number(key), id)
      }
      return (await db.prepare(q.browse(order, cursor.length > 0)).bind(...cursor).all()).results
    }
    throw new Problem(405, 'Unsupported method.')
  }

  const match = /^\/v1\/presets\/([\w-]{1,80})(?:\/(actions|ratings)(?:\/([a-z]{1,16}))?)?$/.exec(pathname)
  if (!match?.[1].startsWith('pub-') || !uuid(match[1].slice(4))) throw new Problem(404, 'Unknown route.')
  const [, id, section, criterion] = match
  if (!section && method === 'GET') {
    const [scene, scores] = await db.batch([
      db.prepare(q.detail).bind(id),
      db.prepare(q.breakdown).bind(id),
    ])
    return { ...found(scene.results[0]), scores: scores.results }
  }
  if (!section && method === 'PUT') {
    const data = await read(request, ['title', 'tags', 'secret'], 1400)
    const { title, tags } = metadata(data)
    const receipt = await digest(id, 'remove', '', data.secret)
    await checkPublisher(request, env)
    const [change, current] = await db.batch([
      db.prepare(q.edit).bind(title, tags, id, receipt),
      db.prepare(q.detail).bind(id),
    ])
    if (!change.meta.changes) throw new Problem(404, 'This listing cannot be edited.')
    const row = found(current.results[0])
    delete row.body
    return row
  }
  if (!section && method === 'DELETE') {
    const { secret } = await read(request, ['secret'])
    const receipt = await digest(id, 'remove', '', secret)
    const result = await db.prepare(q.unpublish).bind(id, receipt).run()
    if (!result.meta.changes) {
      // A previous attempt with the same receipt may already have succeeded.
      found(await db.prepare('SELECT id FROM presets WHERE id = ? AND removal_digest = ?').bind(id, receipt).first())
    }
    return {}
  }
  if (section === 'actions' && !criterion && method === 'POST') {
    const { event, action_id: action } = await read(request, ['event', 'action_id'])
    requireInput((event === 'use' || event === 'download') && uuid(action))
    const [, current] = await db.batch([
      db.prepare(q.count).bind(event, action, Date.now(), id),
      db.prepare(q.summary).bind(id),
    ])
    const { uses, downloads } = found(current.results[0])
    return { uses, downloads }
  }
  if (section === 'ratings') {
    found(await db.prepare('SELECT id FROM presets WHERE id = ? AND visible = 1').bind(id).first())
    if (!criterion && method === 'GET') return (await db.prepare(q.breakdown).bind(id).all()).results
    if (criterion && (method === 'PUT' || method === 'DELETE')) {
      requireInput(criteria.includes(criterion), 'Unknown rating category.')
      const clear = method === 'DELETE'
      const { secret, stars } = await read(request, clear ? ['secret'] : ['secret', 'stars'])
      requireInput(clear || (Number.isInteger(stars) && stars >= 1 && stars <= 5), 'Choose one to five stars.')
      const receipt = await digest(id, 'rating', criterion, secret)
      const [, current, scores] = await db.batch([
        clear ? db.prepare(q.clear).bind(id, criterion, receipt) : db.prepare(q.rate).bind(criterion, receipt, stars, id),
        db.prepare(q.summaries(1)).bind(id),
        db.prepare(q.breakdown).bind(id),
      ])
      return { ...found(current.results[0]), scores: scores.results }
    }
  }
  throw new Problem(405, 'Unsupported method.')
}

export async function handle(request, env) {
  const origin = request.headers.get('Origin')
  const allowed = !!origin && origin === env.ORIGIN
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' }
  if (allowed) headers['Access-Control-Allow-Origin'] = origin
  try {
    if (!allowed && request.method !== 'GET') throw new Problem(403, 'Unrecognized origin.')
    if (request.method === 'OPTIONS') {
      headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
      headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Turnstile-Token'
      headers['Access-Control-Max-Age'] = '600'
      return new Response(null, { status: 204, headers })
    }
    if (request.url.length > 4096) throw new Problem(414, 'Request URL is too long.')
    return Response.json(await route(request, env), { headers })
  } catch (error) {
    const problem = error instanceof Problem ? error : new Problem(503, 'Waterfall Metadata Service is temporarily unavailable.')
    return Response.json({ error: problem.message }, { status: problem.status, headers })
  }
}

export default {
  fetch: handle,
  async scheduled(_event, env) {
    await env.DB.prepare(q.expireReceipts).bind(Date.now() - 86400000).run()
  },
}
