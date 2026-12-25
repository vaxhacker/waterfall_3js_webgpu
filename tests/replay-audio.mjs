import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// A private origin keeps the device guards, fault injection and live audio
// clock isolated from every other studio test, including on assertion failure.
export async function checkReplayAudio(browser) {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/interface/capture/replay'
        import { FallsAudio } from './src/simulation/sound/sound'
        import { audioDefaults } from './src/simulation/sound/audio-design'
        import { animationFromVideo } from './src/interface/capture/video-frames'
        window.fixture = { FallsAudio, audioDefaults, animationFromVideo }
      `,
    },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const page = await browser.newPage({ viewport: { width: 320, height: 720 } })
  try {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://replay.test/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Replay</title>' }))
    await page.goto('https://replay.test/')
    await page.addScriptTag({ content: outputFiles[0].text })
    const result = await page.evaluate(async () => {
      const { FallsAudio, audioDefaults, animationFromVideo } = window.fixture
      const audio = new FallsAudio()
      const lab = { audio, ready: true, keys: new Set(), sim: { paused: true }, invalidate() {} }
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 72
      const paint = canvas.getContext('2d')
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const until = async test => {
        for (let i = 0; i < 500; i++) {
          if (test()) return
          await wait(10)
        }
        throw Error('Replay did not become ready')
      }

      let requests = 0, detached = 0, captures = 0
      const forbidden = () => { requests++; throw Error('External input requested') }
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: forbidden, getDisplayMedia: forbidden, enumerateDevices: forbidden },
      })
      const tracks = []
      const capture = audio.capture.bind(audio)
      audio.capture = () => {
        captures++
        const tap = capture()
        if (!tap) throw Error('Replay asked for audio while disabled')
        tracks.push(tap.track)
        return { track: tap.track, detach() { detached++; tap.detach() } }
      }
      const design = {
        ...audioDefaults, audioLevel: 85, audioField: 0, audioResponse: 0,
        audioCarrier: 90, audioCarrierHz: 420, audioCarrierOffset: 30,
        audioMixCarrierSolo: 1, audioMixCarrierTapeA: -60, audioMixCarrierTapeB: -60,
      }
      const run = async (mode) => {
        const replay = document.body.appendChild(document.createElement('instant-replay'))
        const native = window.AudioEncoder
        const Processor = window.MediaStreamTrackProcessor
        try {
          if (mode === 'carrier' || mode === 'busy') {
            audio.holdFrame()
            await wait(200)
          }
          if (mode === 'unsupported') window.AudioEncoder = undefined
          if (mode === 'video-only') window.MediaStreamTrackProcessor = class {
            constructor() { throw Error('Only video tracks supported') }
          }
          if (mode === 'failure') window.AudioEncoder = class { constructor() { throw Error('No encoder') } }
          await replay.updateComplete
          const root = replay.shadowRoot
          replay.open(lab, canvas)
          await replay.updateComplete
          root.querySelector('footer button').click()
          await replay.updateComplete
          if (!replay.armed || !lab.sim.paused) throw Error('Invalid replay start')
          if (mode === 'off') {
            if (audio.enabled || audio.output) throw Error('Replay started a sound context')
            // Turning sound on afterwards must leave this recording silent.
            await audio.resume()
            audio.update(12, 0, false, design)
          }
          if (mode === 'remove') {
            replay.remove()
            return !replay.busy
          }
          if (mode === 'cancel') {
            root.querySelector('[aria-label="Turn off replay"]').click()
            return !replay.busy
          }
          const draw = async (active, ms) => {
            paint.fillStyle = active ? '#fff' : '#000'
            if (mode === 'carrier' || mode === 'busy') audio.update(12, 0, !active, design)
            const end = performance.now() + ms
            do {
              paint.fillRect(0, 0, canvas.width, canvas.height)
              await wait(27)
            } while (performance.now() < end)
          }
          if (mode === 'carrier') {
            await draw(false, 380)
            await draw(true, 850)
            await draw(false, 370)
          } else if (mode === 'busy') {
            await draw(true, 700)
            // As long as the first look at a heavy scene can take.
            for (const end = performance.now() + 1200; performance.now() < end;);
            await draw(true, 700)
          } else await draw(false, 240)
          await until(() => root.querySelector('.bar button:first-child:enabled'))
          replay.open(lab, canvas)
          if (mode === 'close') {
            root.querySelector('dialog').close()
            await until(() => !replay.busy)
            return !root.querySelector('video')
          }
          await until(() => root.querySelector('video')?.readyState >= 2)
          const video = root.querySelector('video')
          video.pause()
          const source = root.querySelector('media-export').source
          const data = await source.file.arrayBuffer()
          const header = new TextDecoder().decode(data.slice(0, 1024))
          if (mode === 'busy') {
            // Opus fills a hole with a faint noise, so compare it with the tone.
            const decoded = await audio.output.context.decodeAudioData(data)
            const samples = decoded.getChannelData(0), step = decoded.sampleRate / 100, peaks = []
            for (let i = 0; i + step <= samples.length; i += step)
              peaks.push(samples.subarray(i, i + step).reduce((max, x) => Math.max(max, Math.abs(x)), 0))
            const tone = peaks.toSorted((a, b) => a - b)[peaks.length >> 1], first = peaks.findIndex(level => level > tone / 2)
            const holes = peaks.slice(first, -10).filter(level => level < tone / 50).length
            return { seconds: Math.round(10 * source.seconds) / 10, tone, holes: holes * 10 }
          }
          if (mode !== 'carrier')
            return header.includes('V_VP8') && !header.includes('A_OPUS') && root.textContent.includes('Silent WebM')
          if (!video.muted || video.playbackRate !== 0.5) throw Error('Incorrect replay preview defaults')
          root.querySelector('[aria-label="Unmute replay"]').click()
          await replay.updateComplete
          if (video.muted || !audio.enabled) throw Error('Preview mute affected the simulator')
          root.querySelector('[aria-label="Mute replay"]').click()
          await replay.updateComplete
          const decoded = await audio.output.context.decodeAudioData(data)
          const rate = decoded.sampleRate
          const left = decoded.getChannelData(0)
          const right = decoded.getChannelData(1)
          const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
          // Find the picture transition in the actual decoded VP8 track.
          let low = 0, high = video.duration / 2
          for (let i = 0; i < 6; i++) {
            const t = (low + high) / 2
            video.currentTime = t
            await until(() => !video.seeking)
            pixel.drawImage(video, 0, 0)
            if (pixel.getImageData(5, 5, 1, 1).data[0] > 127) high = t
            else low = t
          }
          const start = Math.round((high + 0.25) * rate)
          const end = start + Math.round(0.3 * rate)
          const pitch = samples => {
            let cycles = 0
            for (let i = start; i < end; i++) if (samples[i] <= 0 && samples[i + 1] > 0) cycles++
            return Math.round(cycles * rate / (end - start))
          }
          const peak = samples => samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
          const loud = peak(left)
          const onset = left.findIndex(x => Math.abs(x) > loud / 4) / rate
          const animations = []
          for (const format of ['gif', 'apng']) {
            const { file } = await animationFromVideo(source, {
              width: 128, start: 0, seconds: 1, fps: 6, format,
            }, new AbortController().signal, () => {})
            animations.push([file.type, !(await file.text()).includes('A_OPUS')])
          }
          const transport = root.querySelector('.transport')
          const play = transport.querySelector('button').getBoundingClientRect()
          const speed = transport.querySelector('select').getBoundingClientRect()
          return {
            duration: source.seconds, player: video.duration, seconds: decoded.duration,
            offset: Math.round((onset - high) * 1000),
            channels: decoded.numberOfChannels, pitches: [pitch(left), pitch(right)], loud,
            quiet: peak(left.subarray(-Math.round(rate * 0.12))), animations,
            fits: transport.scrollWidth <= transport.clientWidth + 1 && speed.top < play.bottom,
          }
        } finally {
          window.AudioEncoder = native
          window.MediaStreamTrackProcessor = Processor
          replay.remove()
        }
      }
      try {
        const off = await run('off')
        const carrier = await run('carrier')
        const busy = await run('busy')
        const unsupported = await run('unsupported')
        const failure = await run('failure')
        const videoOnly = await run('video-only')
        const remove = await run('remove')
        const cancel = await run('cancel')
        const close = await run('close')
        return {
          carrier, busy, off, unsupported, failure, cancel, close, videoOnly, remove, requests, detached, captures,
          enabled: audio.enabled, tracks: tracks.map(t => t.readyState),
        }
      } finally {
        audio.close()
      }
    })
    assert.deepEqual(errors, [])
    console.log('Replay audio', JSON.stringify(result))
    const { carrier, busy, ...rest } = result
    assert.deepEqual(rest, {
      off: true, unsupported: true, failure: true, cancel: true, close: true,
      videoOnly: true, remove: true, requests: 0, detached: 7, captures: 7, enabled: true, tracks: Array(7).fill('ended'),
    })
    assert.equal(carrier.channels, 2)
    assert.ok(carrier.fits)
    assert.ok(Math.abs(carrier.offset) < 130)
    assert.ok(Math.abs(carrier.seconds - carrier.duration) < 0.002)
    // A final packet can start a few milliseconds past duration before
    // decoder pre-skip and end padding are applied.
    assert.ok(Math.abs(carrier.player - carrier.duration) < 0.01)
    assert.ok(carrier.loud > 0.005 && carrier.quiet < carrier.loud / 30)
    assert.ok(Math.abs(carrier.pitches[0] - 420) < 8 && Math.abs(carrier.pitches[1] - 450) < 8)
    assert.ok(busy.tone > 0.005 && busy.seconds > 2, JSON.stringify(busy))
    assert.equal(busy.holes, 0, 'milliseconds of sound lost while the page was busy')
    assert.deepEqual(carrier.animations, [['image/gif', true], ['image/apng', true]])
  } finally {
    await page.close()
  }
}
