// One entry point for the same Node and Chrome checks used by the project.
import { run } from 'node:test'
import { spec } from 'node:test/reporters'
import { pipeline } from 'node:stream/promises'
import { parseArgs } from 'node:util'
import { resolve } from 'node:path'

const { values } = parseArgs({
  options: { full: { type: 'boolean' }, against: { type: 'string' } },
})
const groups = [
  'audio',
  'audio-module',
  'audio-nodes',
  'audio-output',
  'paused-audio',
  'sound-output',
  'sound-pads',
  'voice-rack',
  'ensemble',
  'field-monitor',
  'field-room',
  'mood',
  'wf33',
]
if (values.full) {
  process.env.CASCADE_AUDIO_BROWSER = '1'
  groups.push(
    'carrier',
    'chant',
    'wf2080',
    'synth',
    'effects',
    'environmental',
    'strip-migration',
    'steel-pan',
    'didgeridoo',
    'spirit',
    'tekher',
    'rainmaker',
    'city',
    'sankyoku',
    'pan-ford',
    'brin',
    'apollo',
    'scripture',
    'scripture-cadence',
    'infinity',
    'arrival',
  )
}
if (values.against) process.env.WATERFALL_AUDIO_BASE = resolve(values.against)
const tests = run({ files: groups.map((name) => `tests/${name}.test.mjs`), concurrency: 2 })
tests.on('test:fail', () => {
  process.exitCode = 1
})
tests.on('test:pass', ({ skip, name }) => {
  if (skip) {
    console.error(`Required audio check skipped — ${name}`)
    process.exitCode = 1
  }
})
await pipeline(tests, new spec(), process.stdout)
