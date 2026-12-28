import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { prepare, tally } from './felis-panel.mjs'

test('blind review requires two complete independent ballots and checks the files again', async t => {
  await mkdir('.cache', { recursive: true })
  const scratch = await mkdtemp('.cache/felis-panel-')
  t.after(() => rm(scratch, { recursive: true, force: true }))
  const out = join(scratch, 'ballots')
  const dirs = [join(scratch, 'old'), join(scratch, 'new')]
  for (const [i, dir] of dirs.entries()) {
    await mkdir(dir)
    // Two distinct 1x1 fixtures. The test exercises identity, not decoding.
    const bytes = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000100', 'hex')
    bytes[24] = i
    for (const name of ['body', 'front', 'eye', 'profile', 'foot', 'rig', 'side', 'socks'])
      await writeFile(join(dir, name + '.png'), bytes)
  }
  await prepare(...dirs, out, 'maker', 'r1')
  await assert.rejects(tally(out), /independent/)
  const load = async name => JSON.parse(await readFile(join(out, name), 'utf8'))
  const ballot = n => join(out, String(n), 'ballot.json')
  const a = await load('1/ballot.json'), b = await load('2/ballot.json')
  for (const [i, sheet] of [a, b].entries()) {
    sheet.judge = 'first'
    for (const row of Object.values(sheet.plates)) {
      row.note = 'A and B show the same placement'
      for (const face of [row.A, row.B]) for (const k in face.scores) face.scores[k] = 3
    }
    await writeFile(ballot(i + 1), JSON.stringify(sheet))
  }
  await assert.rejects(tally(out), /independent/)
  b.judge = 'second'
  await writeFile(ballot(2), JSON.stringify(b))
  assert.ok((await tally(out)).scores.every(x => x.decision === 'meets still threshold'))
  const key = await load('key.json')
  const side = key.plates.body.order[1] === 0 ? 'B' : 'A'
  b.plates.body[side].scores.silhouette = 1
  await writeFile(ballot(2), JSON.stringify(b))
  assert.equal((await tally(out)).scores[0].decision, 'revise')
  b.plates.body[side].scores.silhouette = null
  await writeFile(ballot(2), JSON.stringify(b))
  await assert.rejects(tally(out), /Missing/)
  b.plates.body[side].scores.silhouette = 3
  await writeFile(ballot(2), JSON.stringify(b))
  await writeFile(join(out, '1/body-A.png'), 'changed')
  await assert.rejects(tally(out), /Changed/)
})
