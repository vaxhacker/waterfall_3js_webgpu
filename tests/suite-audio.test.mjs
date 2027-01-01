import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { audioAssets, studioAudio } from '@waterfallsuite/core/audio'
import { studioAudio as legacy } from '../build/studio-audio.mjs'

test('the hosted inventory covers each reviewed audio asset exactly once', async () => {
  const assets = await audioAssets()
  const files = await readdir('packages/waterfall-core/public/audio', { recursive: true })
  const recordings = files.filter(path => /\.(wav|mp3|ogg)$/.test(path)).map(path => `audio/${path.replaceAll('\\', '/')}`)
  assert.deepEqual([...assets].sort(), recordings.sort())
  assert.equal(new Set(assets).size, assets.length)
  assert.ok(assets.includes('audio/field/bronx.ogg'))
  assert.ok(assets.includes('audio/aviary/keel.mp3'))
  assert.ok(assets.includes('audio/rivet-kits.wav'))
})

test('both offline hosts preserve the hosted inventory, byte content and lookup IDs', async t => {
  assert.equal(legacy, studioAudio)
  const root = await mkdtemp(join(tmpdir(), 'suite-audio-'))
  t.after(() => rm(root, { force: true, recursive: true }))
  const paths = await audioAssets()
  // Unique tiny payloads catch missing, duplicated or swapped samples.
  const bytes = path => Buffer.from(`fixture for ${path}`)
  const encoded = path => bytes(path).toString('base64')
  for (const path of paths) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), bytes(path))
  }
  await writeFile(join(root, 'audio', 'unlisted.wav'), 'private')
  const { audio, archive, recordings, tag, audioJSON } = await studioAudio(root)
  assert.deepEqual([...Object.keys(audio), ...archive.map(item => item.path)], paths)
  assert.deepEqual(JSON.parse(audioJSON), audio)
  assert.equal(tag, `<script type="application/json" id="cascade-audio">${audioJSON}</script>`)
  for (const [path, url] of Object.entries(audio))
    assert.equal(url, `data:audio/wav;base64,${encoded(path)}`)
  assert.equal(recordings, archive.map(item => item.tag).join(''))
  for (const item of archive) {
    const [, folder, name] = /^audio\/([^/]+)\/([^/]+)\.(?:mp3|ogg)$/.exec(item.path)
    assert.equal(item.tag, `<script type="text/plain" id="${folder}-${name}">${encoded(item.path)}</script>`)
  }
  const missing = archive[0].path
  await rm(join(root, missing))
  await assert.rejects(studioAudio(root), error => error.code === 'ENOENT' && error.path === join(root, missing))
})
