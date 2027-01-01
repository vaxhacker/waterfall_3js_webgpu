import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { buildPlayer, openingAssets } from '../build/player.mjs'

test('the standalone player has a bounded indexed bank and moving water without editor resources', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/player-test-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { files } = await buildPlayer(dir, true)
  assert.equal(files.length, 3)
  const [page, script, bank] = await Promise.all(files.map(name => readFile(dir + '/' + name)))
  assert.ok(page.includes(files[1]))
  assert.ok(script.includes(files[2]))
  assert.ok(!page.includes('Open editor'))
  assert.ok(!page.includes('app-'))
  assert.ok(gzipSync(script).length + bank.length + page.length < 750000, 'Keep the opening below 750 kB')
  const bytes = Uint8Array.from(gunzipSync(bank)).buffer
  const [land, count, water, version] = new Uint32Array(bytes, 0, 4)
  assert.equal(version, 1)
  assert.equal(bytes.byteLength, (40 + land + count + water) * 4)
  assert.ok(land > 0 && land % 8 === 0)
  assert.ok(count > 0 && count % 3 === 0)
  assert.ok(water > 72 && water % 24 === 0)
  assert.ok(new Uint32Array(bytes, 160 + land * 4, count).every(i => i < land / 8))
  const view = new Float32Array(bytes, 16, 36)
  assert.ok(view.every(Number.isFinite))
  assert.ok(view[3] > 0 && view[3] < 180)
  assert.ok(view[19] > 0, 'Positive flight speed')
  assert.ok(new Float32Array(bytes, 160, land).every(Number.isFinite))
  assert.ok(new Float32Array(bytes, 160 + (land + count) * 4, water).every(Number.isFinite))
})

test('a hosted opening only needs a small bank and renderer, without a player page', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/opening-test-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { files, file, script } = await openingAssets(dir, false)
  assert.deepEqual(files, [script, file])
  assert.match(file, /^ravine-[0-9a-f]{16}\.bin$/)
  assert.match(script, /^opening-[0-9a-f]{16}\.js$/)
  const [bank, code] = await Promise.all([file, script].map(name => readFile(dir + '/' + name)))
  assert.ok(bank.length + code.length < 150000)
  const bytes = Uint8Array.from(gunzipSync(bank)).buffer
  const [land, count, water, version] = new Uint32Array(bytes, 0, 4)
  assert.equal(version, 1)
  assert.equal(bytes.byteLength, (40 + land + count + water) * 4)
  assert.ok(land > 0 && land % 8 === 0 && count > 0 && count % 3 === 0)
  assert.ok(water > 72 && water % 24 === 0)
  assert.ok(new Uint32Array(bytes, 160 + land * 4, count).every(i => i < land / 8))
})
