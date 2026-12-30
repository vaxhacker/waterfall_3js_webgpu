// Run the actual editor in a disposable origin with a stereo test signal.
// No local library, microphone, external requests, hardware or cached profile.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { midiJourney } from './one-wave-input.mjs'
import { journey } from './one-wave-journey.mjs'

const { outputFiles } = await build({
  alias: {
    '@waterfallsim/studio': resolve('src'),
    '@waterfallmusic/sdk/devices/one-assets': resolve('tests/the-squirts/one-wave-bank.mjs'),
  },
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
    import '@waterfallmusic/sdk/devices/one-panel'
    import {MidiInputs} from '@waterfallsim/studio/controls/midi-input'
    import {StepSequence} from '@waterfallmusic/sdk/sequence'
    import {bank} from '@waterfallmusic/sdk/devices/one-assets'
    import {initialWave, idFor} from '@waterfallmusic/sdk/devices/one-model'
    import {connectWaves, insertWave} from '@waterfallmusic/sdk/devices/one-state'
    const sequence = new StepSequence()
    const id = idFor(initialWave)
    bank.rows = [{id, title:'Stereo test', bank:'Test', family:'Keys', root:36, cents:-1, seconds:1,
      pack:'Fixture', channels:2, credit:'Test signal', program:initialWave}]
    bank.audio.set(id, [1,2].map(k=>Float32Array.from({length:48000},(_,i)=>
      0.3*Math.sin(i*k*2*Math.PI*130.81/48000)*(k===1?i/48000:1-i/48000))))
    connectWaves(sequence)
    insertWave(sequence,1)
    const panel = document.createElement('one-wave-panel')
    Object.assign(panel,{input:new MidiInputs(()=>{},()=>{}),sequence,channel:1,concertA:440,tempo:120})
    document.body.append(panel)
  `,
  },
  platform: 'browser',
  format: 'iife',
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: ['--mute-audio', '--disable-gpu', '--disable-background-networking', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1340, height: 1600 },
  })
  const errors = []
  page.on('pageerror', err => {
    errors.push(err.message)
    console.error(err.message)
  })
  await page.route('**/*', route =>
    route.request().isNavigationRequest()
      ? route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><title>Editor controls</title><body></body>',
        })
      : route.abort(),
  )
  await page.goto('http://localhost/controls')
  await page.addScriptTag({ content: outputFiles[0].text })
  const results = await journey(page)
  results.midi = await midiJourney(page)
  assert.deepEqual(errors, [])
  if (process.env.WAVE_REPORT)
    await writeFile(process.env.WAVE_REPORT, JSON.stringify(results, null, 2) + '\n')
  console.log('One Wave', results.summary)
} finally {
  await browser.close()
}
