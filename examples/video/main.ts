import { appAutomation, command, offerPage, scriptDialog } from '@waterfallsim/sdk/automation'
import { html, render } from 'lit'
import { rangeField } from '@waterfallsim/sdk/controls'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { VideoEffects } from '@waterfallsim/studio/graphics/video-effects'
import {
  videoEffectDials,
  videoEffectKeys,
  type VideoEffectValues,
} from '@waterfallsim/studio/scene/video-effects'

const find = requiredElements(document)
const canvas = find<HTMLCanvasElement>('canvas')
const start = find<HTMLButtonElement>('#start')
const camera = find<HTMLButtonElement>('#camera')
const stop = find<HTMLButtonElement>('#stop')
const freeze = find<HTMLButtonElement>('#freeze')
const save = find<HTMLButtonElement>('#save')
const bypass = find<HTMLButtonElement>('#bypass')
const source = find('#source')
const status = find('[role=status]')
const clean = videoEffectDials.defaults
const looks = {
  Clean: clean,
  Echo: { ...clean, vtMosaic: 40, vtFeedback: 65, vtTurn: 2 },
  Ink: { ...clean, vtChroma: 0, vtPaint: 85, vtSetup: -10, vtVideo: 140 },
  Prism: { ...clean, vtFeedback: 86, vtZoom: -3, vtTurn: -1, vtTint: 8, vtChroma: 155 },
} satisfies Record<string, VideoEffectValues>
const values = { ...looks.Echo }
const groups: Partial<Record<keyof VideoEffectValues, string>> = {
  vtStrobe: 'Picture',
  vtFeedback: 'Trails',
  vtSetup: 'Signal',
}
let bypassed = false
let processor: VideoEffects | undefined
let repaint = () => {}

function update(patch: Partial<VideoEffectValues>, reset = false) {
  Object.assign(values, patch)
  if (reset && !bypassed) processor?.forget()
  setBypass(false)
  panel()
}
function panel() {
  render(
    Object.entries(looks).map(
      ([name, look]) => html`
    <button type="button" aria-pressed=${videoEffectKeys.every(key => values[key] === look[key])}
      @click=${() => update(look, true)}>${name}</button>
  `,
    ),
    find('.presets'),
  )
  render(
    videoEffectKeys.map(key => {
      const title = groups[key]
      const field = dialOptions(videoEffectDials, key, values[key], value => update({ [key]: value }))
      return html`${title ? html`<h2>${title}</h2>` : null}${rangeField(field)}`
    }),
    find('section'),
  )
}

function setBypass(enabled: boolean) {
  if (enabled !== bypassed) processor?.forget()
  bypassed = enabled
  bypass.setAttribute('aria-pressed', String(enabled))
  repaint()
}
bypass.onclick = () => setBypass(!bypassed)
panel()

// Both inputs use the same upload and WaterfallSim pass. A source change
// clears the strobe and feedback textures before displaying the next input.
const input = document.createElement('canvas')
input.width = canvas.width
input.height = canvas.height
const ctx = input.getContext('2d')!
const bars = ['#edeae0', '#fed25d', '#75e0db', '#42a978', '#b95baf', '#ed665f', '#313d9c']
const video = document.createElement('video')
video.muted = true
video.playsInline = true
let session = 0
let release = () => {}

function finish(message: string) {
  session++
  release()
  release = () => {}
  repaint = () => {}
  processor = undefined
  ctx.clearRect(0, 0, input.width, input.height)
  setBypass(false)
  document.body.classList.remove('running', 'camera')
  source.textContent = 'Standby'
  start.disabled = false
  start.onclick = begin
  camera.disabled = stop.disabled = bypass.disabled = freeze.disabled = save.disabled = true
  camera.textContent = 'Use camera'
  camera.onclick = freeze.onclick = save.onclick = null
  status.textContent = message
}

async function begin() {
  const id = ++session
  start.disabled = true
  stop.disabled = false
  status.textContent = 'Starting the video processor…'
  try {
    const adapter = await navigator.gpu?.requestAdapter()
    if (id !== session) return
    if (!adapter) throw Error('WebGPU is unavailable. Use a WebGPU browser on localhost or HTTPS.')
    const device = await adapter.requestDevice()
    if (id !== session) return device.destroy()
    release = () => device.destroy()
    const surface = canvas.getContext('webgpu')
    if (!surface) throw Error('The canvas cannot display WebGPU output.')
    surface.configure({ device, format: navigator.gpu.getPreferredCanvasFormat() })
    release = () => {
      surface.unconfigure()
      device.destroy()
    }
    const effects = new VideoEffects(device)
    processor = effects
    let frame = 0
    let frozen = false
    let time = 0
    let capture = false
    let stream: MediaStream | undefined
    repaint = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function closeCamera() {
      stream?.getTracks().forEach(track => {
        track.stop()
      })
      stream = undefined
      video.srcObject = null
      document.body.classList.remove('camera')
      camera.textContent = 'Use camera'
    }
    release = () => {
      cancelAnimationFrame(frame)
      closeCamera()
      effects.destroy()
      surface.unconfigure()
      device.destroy()
    }
    const fail = (e: unknown) => {
      if (id === session) finish(String(e))
    }
    void device.lost.then(info => fail(info.message || 'Graphics device closed.'))
    device.onuncapturederror = event => fail(event.error.message)

    function pattern(message = 'Camera off. Choose a look or adjust the controls.') {
      closeCamera()
      ctx.clearRect(0, 0, input.width, input.height)
      frozen = false
      start.disabled = freeze.disabled = true
      effects.forget()
      source.textContent = 'Test pattern'
      camera.disabled = false
      status.textContent = message
      repaint()
    }
    start.onclick = () => pattern()
    freeze.onclick = () => {
      // Keep the last input in the local canvas. Edits repaint it on
      // demand, with the SDK clock stopped and no camera track running.
      frozen = true
      closeCamera()
      freeze.disabled = true
      start.disabled = false
      source.textContent = 'Frozen'
      status.textContent = 'Camera off. Edit this frame or choose a source to resume.'
    }
    save.onclick = () => {
      save.disabled = true
      capture = true
      repaint()
    }
    function download(blob: Blob | null) {
      if (id !== session) return
      save.disabled = false
      if (!blob) {
        status.textContent = 'Could not save the frame. Try again.'
        return
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'signal-desk.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
    camera.onclick = async () => {
      if (stream) return pattern()
      camera.disabled = freeze.disabled = start.disabled = true
      status.textContent = 'Waiting for camera permission…'
      try {
        const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        if (id !== session)
          return next.getTracks().forEach(track => {
            track.stop()
          })
        stream = next
        for (const track of next.getTracks())
          track.onended = () => {
            if (id === session && stream === next) pattern('Camera disconnected. Showing the test pattern.')
          }
        video.srcObject = next
        await video.play()
        if (id === session && stream === next) {
          frozen = false
          effects.forget()
          document.body.classList.add('camera')
          source.textContent = 'Camera'
          camera.textContent = 'Camera off'
          camera.disabled = false
          status.textContent =
            'Live camera · processed locally without audio. Switching tabs stops the camera.'
          repaint()
        }
      } catch (e) {
        if (id === session) pattern('Camera unavailable. Showing the test pattern. ' + String(e))
      }
    }
    document.body.classList.add('running')
    bypass.disabled = save.disabled = false
    pattern()
    function draw(ms: number) {
      frame = 0
      try {
        if (!frozen) {
          time = ms / 1000
          if (freeze.disabled && !camera.disabled) freeze.disabled = false
          drawInput(ms)
        }
        const output = surface!.getCurrentTexture()
        device.queue.copyExternalImageToTexture({ source: input }, { texture: effects.input(output) }, [
          input.width,
          input.height,
        ])
        const cmd = device.createCommandEncoder()
        effects.draw(cmd, output, bypassed ? clean : values, time, frozen)
        device.queue.submit([cmd.finish()])
        // Read the processed surface before the browser presents it.
        if (capture) {
          capture = false
          canvas.toBlob(download)
        }
        if (!frozen) repaint()
      } catch (e) {
        fail(e)
      }
    }
    function drawInput(ms: number) {
      if (stream && video.readyState >= 2) {
        const scale = Math.max(input.width / video.videoWidth, input.height / video.videoHeight)
        const w = video.videoWidth * scale,
          h = video.videoHeight * scale
        ctx.drawImage(video, (input.width - w) / 2, (input.height - h) / 2, w, h)
      } else {
        const width = input.width / bars.length
        bars.forEach((color, i) => {
          ctx.fillStyle = color
          ctx.fillRect(i * width, 0, width + 1, input.height)
        })
        ctx.fillStyle = '#151921'
        ctx.fillRect((ms * 0.22) % input.width, 60, 60, input.height - 120)
      }
    }
  } catch (e) {
    if (id === session) finish(String(e))
  }
}

start.onclick = begin
stop.onclick = () => finish('Stopped · camera off')
document.addEventListener('visibilitychange', () => {
  if (document.hidden && processor && (camera.disabled || video.srcObject)) finish('Stopped · camera off')
})
window.addEventListener('pagehide', () => finish('Stopped · camera off'))
// Hiding a desktop window can leave its iframe document visible to the
// Page Visibility API. Release both pending and live sessions in that case.
if (window !== window.top) {
  new IntersectionObserver(entries => {
    if (!entries.at(-1)?.isIntersecting && !stop.disabled) finish('Stopped · camera off')
  }).observe(document.documentElement)
}

const signalState = () => ({ running: !!processor, bypassed, values: { ...values } })
const effects = Object.fromEntries(
  videoEffectKeys.map(key => {
    const [label, minimum, maximum, step, unit] = videoEffectDials.controls[key]
    return [
      key,
      {
        type: 'number',
        minimum,
        maximum,
        description: label + ' (' + unit + ', step ' + step + '). ' + videoEffectDials.advice[key],
      },
    ]
  }),
)
export const automation = appAutomation({
  prefix: 'video',
  commands: [
    command(
      'signal',
      'Inspect signal',
      'Inspect processing state and all authored effect values without image or device access.',
      {},
      [],
      signalState,
      { readOnly: true },
    ),
    command('looks', 'List looks', 'Read built-in presets and their exact settings.', {}, [], () => looks, {
      readOnly: true,
    }),
    command(
      'apply_look',
      'Apply look',
      'Select a built-in look and clear old trails.',
      { name: { type: 'string', enum: Object.keys(looks) } },
      ['name'],
      ({ name }) => {
        update(looks[name as keyof typeof looks], true)
        return signalState()
      },
    ),
    command(
      'adjust',
      'Adjust effects',
      'Patch any combination of picture, trail and signal controls, then enable effects.',
      effects,
      [],
      args => {
        if (!Object.keys(args).length) throw Error('Choose an effect to edit.')
        update(args)
        return signalState()
      },
    ),
    command(
      'bypass',
      'Compare with input',
      'Bypass the effects pass without changing its settings.',
      { enabled: { type: 'boolean' } },
      ['enabled'],
      ({ enabled }) => {
        if (!processor) throw Error('Start the test pattern first.')
        setBypass(enabled === true)
        return signalState()
      },
    ),
    command(
      'clear_trails',
      'Clear trails',
      'Clear temporal feedback without changing any parameters.',
      {},
      [],
      () => {
        processor?.forget()
        repaint()
        return signalState()
      },
    ),
    command('stop', 'Stop processing', 'Stop processing and release any open camera track.', {}, [], () => {
      finish('Stopped · camera off')
      return signalState()
    }),
  ],
})
offerPage(automation)
find<HTMLButtonElement>('#script').onclick = scriptDialog(automation, 'signal()')
