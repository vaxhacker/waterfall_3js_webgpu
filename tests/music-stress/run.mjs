import { createHash } from 'node:crypto'
import { stat, mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises'
import { arch, availableParallelism, platform, totalmem } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { runCase } from './case.mjs'
import { plan, usage } from './plan.mjs'
import { formatSummary, summarize } from './report.mjs'

const json = value => JSON.stringify(value, null, 2) + '\n'
async function save(file, data) {
  await writeFile(file + '.part', json(data))
  await rename(file + '.part', file)
}

async function output(out, resume) {
  const root = resolve(out || '.cache/music-stress')
  await mkdir(out ? dirname(root) : root, { recursive: true })
  if (!out) return mkdtemp(join(root, 'run-'))
  if (!resume) await mkdir(root)
  return root
}

async function load(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

async function run({ cases, part, total, expected, out, resume }) {
  const { fixture } = await import('./server.mjs')
  const { openBrowser } = await import('./browser.mjs')
  const root = await output(out, resume)
  console.log('WaterfallMusic · ' + cases.length + ' cases · ' + root)
  const server = await fixture(cases[0].config)
  const abort = new AbortController()
  const stop = () => abort.abort(Error('Interrupted'))
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    const hash = createHash('sha256')
    for (const file of ['run', 'browser', 'gecko', 'case', 'racks', 'churn', 'telemetry', 'server', 'plan', '../firefox-driver'])
      hash.update(await readFile(new URL(file + '.mjs', import.meta.url)))
    const manifest = { build: server.build, harness: hash.digest('hex'), part, total, expected, cases }
    const index = join(root, 'plan.json')
    if (resume) {
      if (json(await load(index)) !== json(manifest)) throw Error('Cannot resume · different build, harness or plan')
    } else await save(index, manifest)
    for (const [file, data] of server.sources) await writeFile(join(root, file), data)
    const host = { node: process.version, platform: platform(), arch: arch(), cpus: availableParallelism(), ram: totalmem() }
    const results = []
    for (const item of cases) {
      abort.signal.throwIfAborted()
      const dir = join(root, item.id)
      const file = join(dir, 'result.json')
      const prefix = '[' + (results.length + 1) + '/' + cases.length + '] ' + item.id
      const saved = resume && await load(file)
      if (saved) {
        if (saved.id !== item.id || saved.build !== server.build || typeof saved.ok !== 'boolean' ||
            json(saved.config) !== json(item.config)) throw Error('Invalid checkpoint ' + file)
        if (saved.profile && !(await stat(join(dir, saved.profile.file))).size)
          throw Error('Missing profile for ' + item.id)
        console.log(prefix + ' · retained')
        results.push(saved)
        continue
      }
      console.log(prefix + ' · starting')
      await mkdir(dir, { recursive: true })
      const started = new Date().toISOString()
      const result = await runCase(item, server.url, dir, openBrowser, abort.signal)
      abort.signal.throwIfAborted()
      if (result.profile) server.locate(result.profile.hotspots)
      Object.assign(result, { started, host, build: server.build })
      await save(file, result)
      results.push(result)
      const glitches = result.metrics?.audio?.underruns
      const status = glitches ? 'completed with ' + glitches + ' underruns' : 'completed'
      console.log(prefix + ' · ' + (result.ok ? status : result.error.split('\n')[0]))
    }
    const summary = summarize(results)
    await save(join(root, 'report.json'), summary)
    console.log(formatSummary(summary))
    if (summary.failures.length || summary.duplicates.length) process.exitCode = 1
  } finally {
    server.close()
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
  }
}

const options = plan(process.argv.slice(2))
if (options.help) console.log(usage)
else if (options.list) console.log(JSON.stringify(options.cases, null, 2))
else await run(options)
