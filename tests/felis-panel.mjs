// Local only. Distribute each numbered directory separately, never the key.
// Usage and scoring policy are in docs/cats/README.md.
import assert from 'node:assert/strict'
import { createHash, randomInt, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const plates = {
  body: ['silhouette', 'coat pattern'],
  front: ['eye placement', 'expression'],
  eye: ['iris detail', 'lid integration'],
  profile: ['depth and occlusion', 'whisker attachment'],
  foot: ['pad separation', 'claw placement'],
  rig: ['joint continuity', 'skeletal readability'],
  side: ['posture', 'limb volume'],
  socks: ['marking continuity', 'coat texture'],
}
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const json = obj => JSON.stringify(obj, null, 2) + '\n'
const save = (path, body) => writeFile(path, body, { flag: 'wx' })
const data = async path => JSON.parse(await readFile(path, 'utf8'))
function size(bytes) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Use PNG plates')
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

export async function prepare(before, after, output, maker, revision) {
  assert.ok(maker?.trim() && revision?.trim(), 'A maker and candidate revision are required')
  const key = { id: randomUUID(), maker, revision, plates: {} }
  const ballot = () => ({ id: key.id, judge: '', plates: {} })
  const sheets = [ballot(), ballot()]
  await mkdir(output)
  for (const name of ['1', '2']) await mkdir(join(output, name))
  for (const [name, dimensions] of Object.entries(plates)) {
    const images = await Promise.all([before, after].map(dir => readFile(join(dir, name + '.png'))))
    assert.deepEqual(size(images[0]), size(images[1]), 'Mismatched framing for ' + name)
    const order = [randomInt(2), randomInt(2)]
    key.plates[name] = { order, hashes: images.map(digest) }
    for (const [j, sheet] of sheets.entries()) {
      const row = { note: '' }
      for (const [i, side] of ['A', 'B'].entries()) {
        const bytes = images[i ^ order[j]]
        await save(join(output, String(j + 1), name + '-' + side + '.png'), bytes)
        row[side] = { hash: digest(bytes), scores: Object.fromEntries(dimensions.map(d => [d, null])) }
      }
      sheet.plates[name] = row
    }
  }
  for (const [i, sheet] of sheets.entries()) await save(join(output, String(i + 1), 'ballot.json'), json(sheet))
  await save(join(output, 'key.json'), json(key))
}

export async function tally(output) {
  const key = await data(join(output, 'key.json'))
  const names = new Set([key.maker.trim().toLowerCase()])
  const results = []
  for (const j of [0, 1]) {
    const dir = join(output, String(j + 1))
    const sheet = await data(join(dir, 'ballot.json'))
    assert.equal(sheet.id, key.id, 'Stale ballot')
    const judge = sheet.judge.trim().toLowerCase()
    assert.ok(judge && !names.has(judge), 'Use two independent reviewers, distinct from the maker')
    names.add(judge)
    for (const [name, dimensions] of Object.entries(plates)) {
      const row = sheet.plates[name]
      assert.ok(row.note.trim(), 'Explain the evidence for ' + name)
      for (const [i, side] of ['A', 'B'].entries()) {
        const version = i ^ key.plates[name].order[j]
        const expected = key.plates[name].hashes[version]
        assert.equal(row[side].hash, expected, 'Swapped ' + name)
        assert.equal(digest(await readFile(join(dir, name + '-' + side + '.png'))), expected, 'Changed ' + name)
        for (const dimension of dimensions) {
          const score = row[side].scores[dimension]
          assert.ok(Number.isInteger(score) && score >= 0 && score <= 4, 'Missing or invalid score for ' + dimension)
          results.push({ judge, name, dimension, score, version, note: row.note })
        }
      }
    }
  }
  const scores = []
  for (const [name, dimensions] of Object.entries(plates)) for (const dimension of dimensions) {
    const cases = results.filter(r => r.name === name && r.dimension === dimension)
    const votes = v => cases.filter(r => r.version === v).map(r => r.score)
    const before = votes(0), after = votes(1)
    scores.push({ name, dimension, before, after, decision: Math.min(...after) < 3 ? 'revise' :
      after[0] !== after[1] ? 'discuss' : 'meets still threshold' })
  }
  return { revision: key.revision, id: key.id, scores, results }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, ...args] = process.argv.slice(2)
  if (command === 'prepare') await prepare(...args)
  else if (command === 'tally') {
    const report = await tally(...args)
    process.stdout.write(json(report))
    if (report.scores.some(s => s.decision !== 'meets still threshold')) process.exitCode = 2
  } else throw Error('Expected prepare BEFORE AFTER OUTPUT MAKER REVISION or tally OUTPUT')
}
