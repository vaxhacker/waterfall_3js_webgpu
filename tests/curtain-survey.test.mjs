import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { observeCurtains, startSurvey, writeSurvey } from './curtain-survey.mjs'

async function output(t) {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/curtain-test-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

const record = {
  index: 32, title: 'Test', status: 'quiet', score: 0, frames: 36,
  width: 512, height: 288, quality: 'High', variant: 'base', settings: {},
  streams: [], sequence: '0'.repeat(64), luma: 'a'.repeat(64),
}

test('a review uses this run only and embeds titles safely in an offline page', async t => {
  const dir = await output(t)
  await writeFile(join(dir, '101.json'), JSON.stringify({ ...record, index: 101 }))
  const title = 'Falls </script><script>alert(1)</script> & $&'
  const scans = [{ ...record, title }, { ...record, folder: 'phone/', title, status: 'possible' }]
  await writeSurvey(dir, scans, 'Two views')
  const body = JSON.parse(await readFile(join(dir, 'curtains.json'), 'utf8'))
  assert.deepEqual(body, { caption: 'Two views', totals: { quiet: 1, possible: 1 }, scans })
  const page = await readFile(join(dir, 'curtains.html'), 'utf8')
  assert.equal(page.match(/<\/script>/g)?.length, 1)
  assert.ok(!page.includes(title))
  const script = page.split('<script type="module">')[1].split('</script>')[0]
  const payload = script.match(/const \{ scans, caption \} = (.*)/)[1]
  assert.deepEqual(JSON.parse(payload), body)
  assert.doesNotThrow(() => new Script(script))
  await startSurvey(dir)
  assert.deepEqual(await readdir(dir), ['101.json'], 'an interrupted rerun cannot retain an old summary')
  await startSurvey(dir)
})

test('invalid or repeated records cannot inflate survey coverage', async t => {
  const dir = await output(t)
  for (const scans of [[], [record, record], [{ ...record, folder: '../' }],
    [{ ...record, index: -1 }], [{ ...record, sequence: '' }], [{ ...record, luma: 'old' }]]) {
    await assert.rejects(writeSurvey(dir, scans))
  }
  assert.deepEqual(await readdir(dir), [])
})

test('a capture with missing frames or invalid camera data cannot report success', () => {
  const scan = observeCurtains(30, 20, 9)
  assert.throws(() => scan.report(), /Incomplete/)
  assert.throws(() => scan.sample(new Uint8Array(2400), {}, { vp: { elements: Array(16).fill(NaN) } }, {}),
    /Invalid curtain camera/)
})

test('the scan CLI lists only requested scenes and refuses ambiguous selections without a GPU', () => {
  const list = (...args) => spawnSync(process.execPath,
    ['tests/gallery-native.mjs', '--scan-curtains', '--list', ...args], { encoding: 'utf8' })
  const selected = list('--indices=0,333')
  assert.equal(selected.status, 0, selected.stderr)
  assert.deepEqual(selected.stdout.trim().split('\n'), ['0 Hidden Sanctuary 1', '333 Carmine Returns 1'])
  for (const [args, message] of [
    [['--indices=0', '--indices=all'], /Duplicate curtain scan option/],
    [['--indices=0-2,2'], /Duplicate curtain scan index/],
    [['--frames=8'], /three time windows/],
    [['--check-crest'], /Unexpected --check-crest/],
  ]) {
    const failed = list(...args)
    assert.notEqual(failed.status, 0)
    assert.match(failed.stderr, message)
  }
})
