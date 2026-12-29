// Fail early on the combined source. These diagnostics never replace a release suite.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

assert.deepEqual(process.argv.slice(2), [])
const env = { ...process.env, CASCADE_BROWSER_WORKERS: '1' }
for (const key of ['CASCADE_AUDIO_BROWSER', 'CASCADE_MIXER_PREFLIGHT', 'NODE_TEST_CONTEXT']) delete env[key]

function run(args, extra = {}) {
  const child = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  if (child.stdout) process.stdout.write(child.stdout)
  if (child.stderr) process.stderr.write(child.stderr)
  if (child.error) throw child.error
  assert.equal(child.status, 0, child.signal ?? args.join(' '))
  return child.stdout
}

function select(files, titles, extra) {
  const pattern = '^(' + titles.join('|') + ')'
  const output = run(['--test', '--test-reporter=tap', '--test-concurrency=1', '--test-name-pattern=' + pattern, ...files], extra)
  const passed = [...output.matchAll(/^ok \d+ - (.+)$/gm)].map(match => match[1]).filter(name => !/ # (SKIP|TODO)/.test(name))
  for (const title of titles) assert.equal(passed.filter(name => name.startsWith(title)).length, 1, title)
}

const files = ['tests/sharing.test.mjs']
const titles = ['pre-insert file, link, A/B and tour']
// The mastering suite arrived after the original saved-mix regression.
if (existsSync('tests/mastering-settings.test.mjs')) {
  files.push('tests/mastering-settings.test.mjs')
  titles.push('relative EQ routes keep their old travel', 'a mapped EQ can reach the new stops')
}
files.push('tests/spectra.test.mjs')
titles.push('production spectra always', 'internal stereo FFT reports', 'gain, power, full scale')
files.push('tests/sidechain.test.mjs', 'tests/webmcp.test.mjs')
titles.push('route units distinguish', 'every strip uses the same level', 'automation can require the advertised')
files.push('tests/squirts.test.mjs')
titles.push('every preset matches its reviewed response')
select(files, titles)
const menu = run(['tests/toolbar.mjs', '--release-preflight'])
assert.deepEqual([...menu.matchAll(/^Passed “(.+?)” in \d+ s$/gm)].map(m => m[1]), ['directory'])
const result = run(['tests/interface.mjs', '--release-preflight'])
assert.deepEqual([...result.matchAll(/^Passed “(.+?)” in \d+ s$/gm)].map(m => m[1]), ['Explorer folders', 'macros', 'forest'])
select(['tests/audio.test.mjs'], ['the mixer preflight checks insert ownership'], { CASCADE_MIXER_PREFLIGHT: '1' })
console.log('Release diagnostics passed. Run full verification on this candidate.')
