import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

/** Record the sound and a moving picture, and let the encoder fail on the way.
 * A track that joins the stream makes the browser stop with a real error. */
export async function checkRecorder(browser) {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './packages/waterfall-core/src/ui/recorder'
        import { FallsAudio } from './packages/waterfall-core/src/sim/sound'
        import { audioDefaults } from './packages/waterfall-core/src/sim/audio-design'
        window.fixture = { FallsAudio, audioDefaults }
      `,
    },
    bundle: true, write: false, target: 'es2022',
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 720 } })
  try {
    await page.route('https://recorder.test/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Recorder</title>' }))
    await page.goto('https://recorder.test/')
    await page.addScriptTag({ content: outputFiles[0].text })
    const result = await page.evaluate(async () => {
      const { FallsAudio, audioDefaults } = window.fixture
      const audio = new FallsAudio(), wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      await audio.resume()
      const design = { ...audioDefaults, audioLevel: 85, audioResponse: 0, audioCarrier: 90, audioCarrierHz: 420, audioMixCarrierSolo: 1 }
      const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 72 }), paint = canvas.getContext('2d')
      const lab = { audio, ready: true, sim: { paused: false }, invalidate() {}, onStats() {} }
      const made = [], Native = window.MediaRecorder
      window.MediaRecorder = class extends Native {
        constructor(...all) { super(...all); made.push(this) }
      }
      async function run(ms, end) {
        const recorder = document.body.appendChild(document.createElement('clip-recorder'))
        await recorder.updateComplete
        const root = recorder.shadowRoot
        const press = (name) => [...root.querySelectorAll('button')].find((button) => button.textContent.trim() === name).click()
        recorder.open(lab, canvas)
        await recorder.updateComplete
        press('Start recording')
        await recorder.updateComplete
        const native = made.at(-1)
        const draw = async (ms) => {
          for (const until = performance.now() + ms; performance.now() < until; await wait(25)) {
            paint.fillStyle = `hsl(${performance.now() / 5} 80% 50%)`
            paint.fillRect(0, 0, 128, 72)
            audio.update(12, 0, false, design)
          }
        }
        await draw(ms)
        if (end === 'error') {
          const [track] = document.createElement('canvas').captureStream().getTracks()
          native.stream.addTrack(track)
          // The browser looks at its tracks when the next picture arrives.
          await draw(400)
        } else press(end)
        await wait(300)
        await recorder.updateComplete
        const { clip } = recorder
        const sound = clip && (await audio.output.context.decodeAudioData(await clip.file.arrayBuffer())).duration
        const row = {
          busy: recorder.recording, message: root.querySelector('output').textContent, seconds: clip?.seconds, sound,
          first: native.stream.getTracks()[0].kind, rate: native.audioBitsPerSecond,
        }
        recorder.remove()
        return row
      }
      try {
        return {
          whole: await run(1200, 'Stop recording'), error: await run(1700, 'error'),
          early: await run(0, 'error'), discard: await run(700, 'Discard'),
        }
      } finally {
        window.MediaRecorder = Native
        audio.close()
      }
    })
    const info = JSON.stringify(result)
    console.log('Recorder', info)
    const { whole, error, early, discard } = result
    assert.match(whole.message, /^Clip ready · /, info)
    assert.match(error.message, /^Encoding failed after \d\.\d s\. The part before that is ready · /, info)
    for (const { seconds, sound, busy, first, rate } of [whole, error]) {
      assert.ok(seconds > 1 && Math.abs(sound - seconds) < 0.6 && !busy, info)
      assert.deepEqual([first, rate], ['audio', 256000], info)
    }
    assert.ok(!early.busy && !discard.busy, info)
    assert.deepEqual([discard.message, discard.seconds], ['', undefined], info)
  } finally {
    await page.close()
  }
}
