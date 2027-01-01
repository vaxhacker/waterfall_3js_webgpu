// Validate the public subset of packages/waterfall-core/src/sim/share.ts without loading a scene
// catalog in the Worker. The simulator checks every setting again on open.
const prefix = '#scene=1.'
const limit = 65536
const forbidden = new Set([
  'proto', 'constructor', 'prototype', 'crossfader', 'explorerfolders', 'macrolibrary', 'routerbank',
  'title', 'by', 'byline', 'author', 'creator', 'credit', 'email', 'name', 'owner', 'username',
  'userid', 'deviceid', 'devicename', 'secret', 'url', 'token', 'receipt', 'receiptdigest', 'removaldigest',
])
const unsafeText = /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]|(?:https?|file|javascript|data|blob|mailto):|@[\w-]+\./iu
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const only = (value, keys) => object(value) && Object.keys(value).every(key => keys.includes(key))
const range = (value, min = -1e6, max = 1e6) => Number.isFinite(value) && value >= min && value <= max
const vector = (v, length, min, max) => Array.isArray(v) && v.length === length && v.every(n => range(n, min, max))
const invalid = () => new Error('Invalid public scene')

function inspect(value, patch, depth = 0) {
  if (depth > 32 || (typeof value === 'number' && !Number.isFinite(value))) throw invalid()
  if (typeof value === 'string' && unsafeText.test(value)) throw invalid()
  if (Array.isArray(value)) {
    for (const item of value) inspect(item, patch, depth + 1)
  } else if (object(value)) {
    for (const key of Object.keys(value)) {
      if (unsafeText.test(key) || forbidden.has(key.replace(/[-_]/g, '').toLowerCase())) throw invalid()
      if (key === 'macroMap' && value !== patch) throw invalid()
      inspect(value[key], patch, depth + 1)
    }
  }
}

function checkMacros(map) {
  if (!Array.isArray(map) || (map.length && (map.length < 8 || map.length > 12))) throw invalid()
  for (const [i, slot] of map.entries()) {
    if (!only(slot, ['label', 'targets']) || slot.label !== 'Macro ' + (i + 1) ||
        !Array.isArray(slot.targets) || slot.targets.length > 16) throw invalid()
    for (const t of slot.targets) {
      if (!only(t, ['key', 'low', 'high', 'home', 'at', 'curve', 'scale', 'steps']) ||
          typeof t.key !== 'string' || !t.key || ![t.low, t.high, t.home].every(Number.isFinite) ||
          !range(t.at, 0, 100) || !range(t.curve, 0.1, 5) ||
          (t.steps !== undefined && (!Number.isInteger(t.steps) || !range(t.steps, 2, 64))) ||
          (t.scale !== undefined && !['Auto', 'Linear', 'Log', 'S curve', 'Stairs'].includes(t.scale))) throw invalid()
    }
  }
}

function checkCamera(view) {
  if (!only(view, ['target', 'yaw', 'pitch', 'lookPitch', 'lookYaw', 'lookRoll', 'radius',
    'auto', 'clock', 'arrival', 'descent', 'manualLens', 'dive'])) throw invalid()
  const { manualLens: lens, dive } = view
  const turn = 2 * Math.PI
  if (!vector(view.target, 3) || !range(view.yaw) || !range(view.radius, 0.45, 37) ||
      !range(view.pitch, -turn / 4, turn / 4) || !range(view.lookPitch ?? 0, -turn / 4, turn / 4) ||
      !range(view.lookYaw ?? 0, -turn, turn) || !range(view.lookRoll ?? 0, -turn, turn) ||
      typeof view.auto !== 'boolean' || !range(view.clock, 0) ||
      !range(view.arrival ?? 0, 0) || !range(view.descent ?? 0, 0)) throw invalid()
  if (lens !== undefined && (!only(lens, ['roll', 'fov']) ||
      (lens.roll !== undefined && !range(lens.roll)) ||
      (lens.fov !== undefined && !(Number.isFinite(lens.fov) && lens.fov > 0 && lens.fov < 180)))) throw invalid()
  if (dive != null && (!only(dive, ['progress', 'phase', 'age', 'touched']) ||
      !range(dive.progress, 0, 1) || !range(dive.phase, 0, 1) || !range(dive.age, 0) ||
      typeof dive.touched !== 'boolean')) throw invalid()
}

const debrisForms = new Set(['Crates', 'Logs', 'Branches', 'Leaves', 'Driftwood', 'Trash'])
function movingBody(body) {
  return object(body) && vector(body.p, 3) && vector(body.v, 3) && range(body.angle) &&
    range(body.age, 0) && range(body.radius, Number.MIN_VALUE, 2) && Number.isInteger(body.skips) && range(body.skips, 0, 16)
}
function wakes(value) {
  return only(value, ['rings', 'cursor', 'poured']) && vector(value.rings, 32) &&
    Number.isInteger(value.cursor) && range(value.cursor, 0, 7) &&
    (value.poured === undefined || (Number.isInteger(value.poured) && range(value.poured, 0, 255)))
}

// Keep the optional positional fields aligned with shareURL and readShare.
// A length of eight on its own asks readShare to restore an A/B deck.
function checkTail(data) {
  const [mix, transit, air, remainder, checker, impacts, forge, dye, floor, drip, flood, works,
    credit, moss, feed, debris] = data.slice(7)
  if (data.length === 8 || mix != null || credit != null) throw invalid()
  if (transit != null && (!object(transit) || !vector(transit.profile, 16, 0, 24) ||
      !range(transit.seconds, -2e6, 2e6) || !range(transit.cycles, -1e8, 1e8))) throw invalid()
  if (air != null && !vector(air, 16, -1e10, 1e10) && !vector(air, 20, -1e10, 1e10)) throw invalid()
  if (!range(remainder ?? 0, 0, 1 / 120) || !range(drip ?? 0, 0, Number.MAX_SAFE_INTEGER - 8) ||
      !range(moss ?? 0, -100, 100)) throw invalid()
  if (impacts != null && (!Array.isArray(impacts) || impacts.length > 96 ||
      impacts.some(row => !vector(row, 14)))) throw invalid()
  if (forge != null && (!object(forge) || !range(forge.phase, 0, 2 * Math.PI) || !range(forge.age, 0, 10))) throw invalid()
  if (dye != null && (!object(dye) || typeof dye.rows !== 'string' || typeof dye.feeding !== 'boolean')) throw invalid()
  if (floor != null && (!object(floor) || typeof floor.field !== 'string' || !floor.field)) throw invalid()
  if (flood != null && !vector(flood, 72, 0, 1)) throw invalid()
  if (works != null && (!transit || !object(works) || !vector(works.cells, 16, 0, 1e9))) throw invalid()

  if (checker != null && (!Array.isArray(checker) || checker.length !== 2 ||
      !movingBody(checker[0]) || checker[0].kind !== 'Checkerball' || !object(checker[0].drive) ||
      (checker[1] != null && !wakes(checker[1])))) throw invalid()
  if (debris != null && (!Array.isArray(debris) || debris.length > 48 ||
      debris.some(b => !movingBody(b) || b.kind !== 'Crate' || !debrisForms.has(b.debris)))) throw invalid()
  if (feed != null) {
    if (!only(feed, ['fraction', 'sequence', 'checkerIndex', 'wakes']) || !range(feed.fraction, 0, 1) ||
        feed.fraction === 1 || !Number.isSafeInteger(feed.sequence) || feed.sequence < 0) throw invalid()
    const { checkerIndex = 0 } = feed
    if (!Number.isInteger(checkerIndex) || !range(checkerIndex, 0, debris?.length ?? 0) ||
        (checkerIndex && !checker) || (feed.wakes != null && (checker || !debris?.length || !wakes(feed.wakes))))
      throw invalid()
  }
}

async function inflate(text) {
  const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
  const reader = new Response(bytes).body.pipeThrough(new DecompressionStream('deflate')).getReader()
  const out = new Uint8Array(limit)
  let used = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return new TextDecoder('utf-8', { fatal: true }).decode(out.subarray(0, used))
    if (value.byteLength > limit - used) {
      await reader.cancel()
      throw invalid()
    }
    out.set(value, used)
    used += value.byteLength
  }
}

export async function validateBody(body) {
  try {
    if (typeof body !== 'string' || body.length > 32768 || !body.startsWith(prefix)) throw invalid()
    const text = body.slice(prefix.length)
    if (!/^[\w-]+$/.test(text)) throw invalid()
    const raw = await inflate(text)
    const data = JSON.parse(raw)
    if (!Array.isArray(data) || data.length < 7 || data.length > 23) throw invalid()
    const [name, patch, view, time, signal, travel, paused] = data
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || !object(patch) || patch.$mix !== 1 ||
        !range(time, 0) || !range(signal, 0) || !range(travel, -1e8, 1e8) || typeof paused !== 'boolean') throw invalid()
    checkCamera(view)
    checkTail(data)
    if (patch.macroMap !== undefined) checkMacros(patch.macroMap)
    inspect(data, patch)
    // The simulator sends compact JSON. Do not retain shadowed fields that
    // disappeared on parse, e.g. a private macro bank under a duplicate key.
    if (JSON.stringify(data) !== raw) throw invalid()
    return name
  } catch {
    throw invalid()
  }
}
