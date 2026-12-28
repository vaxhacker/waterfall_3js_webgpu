// Run one packaged release stage. Worker settings never leak into playback or latency jobs.
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const [stage, workers = '2', ...extra] = process.argv.slice(2)
assert.ok(['interface', 'windows'].includes(stage) && ['1', '2'].includes(workers) && !extra.length,
  'Usage: node tools/release/ui.mjs interface|windows [1|2]')
assert.ok(process.env.WATERFALL_TEST_PACKAGE && process.env.WATERFALL_CHECK_INPUT?.startsWith('package-'),
  'Use the verified release package')

function run(name, flags, count) {
  console.log('Starting', name, 'at', new Date().toISOString())
  const result = spawnSync(process.execPath, ['build.mjs', '--serve', '--test', ...flags], {
    stdio: 'inherit',
    env: { ...process.env, CASCADE_BROWSER_WORKERS: count, CASCADE_BROWSER_TIMINGS: '1' },
  })
  console.log('Finished', name, 'status', result.status ?? result.signal ?? 'error', 'at', new Date().toISOString())
  if (result.error) throw result.error
  assert.equal(result.status, 0, name + ' failed')
}

if (stage === 'interface') run('interface', [], workers)
else {
  run('windows', ['--smoke-only', '--windows'], '1')
  run('toolbar', ['--toolbar'], workers)
}
