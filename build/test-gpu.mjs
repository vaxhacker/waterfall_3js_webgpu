import { spawnSync } from 'node:child_process'
import { access, readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { limitTestCores, requireTestSlot } from '../tests/cores.mjs'
import { gpuLanes } from '../tests/test-plan.mjs'

requireTestSlot()

// The native driver owns device and pipeline caches for the lifetime of a
// process. Release them between suites so small machines can run the lot.
const root = fileURLToPath(new URL('../', import.meta.url))
const binding = resolve(process.env.CASCADE_DAWN || '.cache/dawn.node')
const maps = resolve(process.env.CASCADE_MAPS || '.cache')
try {
  await access(binding)
} catch {
  throw new Error(
    'Set CASCADE_DAWN to the path of a local Dawn Node binding. See docs/reviews/TEST-AUDIT-14.md.',
  )
}

limitTestCores()
const lanes = gpuLanes()
const suites = []
const tests = resolve(root, 'tests')
for (const name of (await readdir(tests, { recursive: true })).sort()) {
  if (!name.endsWith('.test.mjs')) continue
  const file = resolve(tests, name)
  if ((await readFile(file, 'utf8')).includes('process.env.CASCADE_DAWN') && name !== 'runner.test.mjs')
    suites.push(`tests/${name.replaceAll('\\', '/')}`)
}
if (!suites.length) throw new Error('No WebGPU suites found')
console.log(`Running ${suites.length} WebGPU suites in separate processes (${lanes} concurrent)`)
const args = lanes === 1 ? ['--test', '--test-concurrency=1'] : ['tests/parallel.mjs', '--gpu']
const { status, error, signal } = spawnSync(process.execPath, [...args, ...suites], {
  cwd: root,
  env: { ...process.env, CASCADE_DAWN: binding, CASCADE_MAPS: maps },
  stdio: 'inherit',
})
if (error) throw error
if (signal) throw new Error(`WebGPU tests stopped by ${signal}`)
process.exitCode = status ?? 1
