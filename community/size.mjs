// Offline capacity exercise. This program never opens a real player database.
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, randomUUID } from 'node:crypto'
import { CameraRig, preset, presets, publicScene, sceneJSON, Simulation } from './scene-fixture.mjs'
import { validateBody } from './validate.mjs'
import * as q from './queries.mjs'
import pkg from '../package.json' with { type: 'json' }

const db = new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
const bytes = () => db.prepare('PRAGMA page_size').get().page_size * db.prepare('PRAGMA page_count').get().page_count
const publish = db.prepare(q.post), store = db.prepare(q.storeBody), rate = db.prepare(q.rate)
const digest = () => randomBytes(32).toString('hex')
const sizes = [], ids = []
let exportsBytes = 0
const emptyBytes = bytes()
try {
  for (const [i, { name }] of presets.entries()) {
    const settings = preset(i), camera = new CameraRig(), sim = new Simulation()
    camera.frame(settings)
    const json = sceneJSON(settings, camera, sim, i)
    const body = await publicScene(json)
    await validateBody(body)
    const id = 'pub-' + randomUUID()
    publish.run(id, digest(), name, pkg.version, Date.now(), name, 'forest river dusk')
    store.run(id, body)
    ids.push(id)
    exportsBytes += Buffer.byteLength(json)
    sizes.push(Buffer.byteLength(body))
  }
  assert.equal(sizes.length, presets.length)
  const sceneDatabaseBytes = bytes()
  db.exec('BEGIN')
  for (const id of ids) for (let i = 0; i < 10; i++)
    rate.run('overall', digest(), i % 5 + 1, id)
  db.exec('COMMIT')
  sizes.sort((a,b) => a - b)
  console.log(JSON.stringify({
    version: pkg.version, scenes: ids.length, exportsBytes,
    bodyBytes: sizes.reduce((a,b) => a + b, 0), medianBodyBytes: sizes[Math.floor(ids.length / 2)],
    largestBodyBytes: sizes.at(-1), emptyBytes, sceneDatabaseBytes,
    simulatedVotes: ids.length * 10, ratedDatabaseBytes: bytes(),
    maxPossibleBodyBytes: ids.length * 32768,
  }, null, 2))
} finally { db.close() }
