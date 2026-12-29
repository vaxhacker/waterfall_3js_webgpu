import { html, render } from 'lit'
import { rangeField } from '@waterfallsim/sdk/controls'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { VideoEffects } from '@waterfallsim/studio/graphics/video-effects'
import { videoEffectDials, videoEffectKeys, type VideoEffectValues } from '@waterfallsim/studio/scene/video-effects'

const find = requiredElements(document)
const canvas = find<HTMLCanvasElement>('canvas')
const start = find<HTMLButtonElement>('#start')
const camera = find<HTMLButtonElement>('#camera')
const stop = find<HTMLButtonElement>('#stop')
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
  vtStrobe: 'Picture', vtFeedback: 'Trails', vtSetup: 'Signal',
}
let bypassed = false
let processor: VideoEffects | undefined

function panel() {
  render(Object.entries(looks).map(([name, look]) => html`
    <button type="button" aria-pressed=${videoEffectKeys.every(key => values[key] === look[key])}
      @click=${() => {
        Object.assign(values, look)
        if (!bypassed) processor?.forget()
        setBypass(false)
        panel()
      }}>${name}</button>
  `), find('.presets'))
  render(videoEffectKeys.map(key => {
    const title = groups[key]
    const field = dialOptions(videoEffectDials, key, values[key], value => {
      values[key] = value
      setBypass(false)
      panel()
    })
    return html`${title ? html`<h2>${title}</h2>` : null}${rangeField(field)}`
  }), find('section'))
}

function setBypass(enabled: boolean) {
  if (enabled !== bypassed) processor?.forget()
  bypassed = enabled
  bypass.setAttribute('aria-pressed', String(enabled))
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
  processor = undefined
  setBypass(false)
  document.body.classList.remove('running', 'camera')
  source.textContent = 'Standby'
  start.disabled = false
  camera.disabled = stop.disabled = bypass.disabled = true
  camera.textContent = 'Use camera'
  camera.onclick = null
  status.textContent = message
}

start.onclick = async () => {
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
    let stream: MediaStream | undefined
    function closeCamera() {
      stream?.getTracks().forEach(track => { track.stop() })
      stream = undefined
      video.srcObject = null
      ctx.clearRect(0, 0, input.width, input.height)
    }
    release = () => {
      cancelAnimationFrame(frame)
      closeCamera()
      effects.destroy()
      surface.unconfigure()
      device.destroy()
    }
    const fail = (e: unknown) => { if (id === session) finish(String(e)) }
    void device.lost.then(info => fail(info.message || 'Graphics device closed.'))
    device.onuncapturederror = event => fail(event.error.message)

    function pattern(message = 'Camera off. Choose a look or adjust the controls.') {
      closeCamera()
      effects.forget()
      document.body.classList.remove('camera')
      source.textContent = 'Test pattern'
      camera.disabled = false
      camera.textContent = 'Use camera'
      status.textContent = message
    }
    camera.onclick = async () => {
      if (stream) return pattern()
      camera.disabled = true
      status.textContent = 'Waiting for camera permission…'
      try {
        const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        if (id !== session) return next.getTracks().forEach(track => { track.stop() })
        stream = next
        for (const track of next.getTracks()) track.onended = () => {
          if (id === session && stream === next) pattern('Camera disconnected. Showing the test pattern.')
        }
        video.srcObject = next
        await video.play()
        if (id === session && stream === next) {
          effects.forget()
          document.body.classList.add('camera')
          source.textContent = 'Camera'
          camera.textContent = 'Camera off'
          camera.disabled = false
          status.textContent = 'Live camera · processed locally without audio. Switching tabs stops the camera.'
        }
      } catch (e) {
        if (id === session) pattern('Camera unavailable. Showing the test pattern. ' + String(e))
      }
    }
    document.body.classList.add('running')
    bypass.disabled = false
    pattern()
    function draw(ms: number) {
      try {
        if (stream && video.readyState >= 2) {
          const scale = Math.max(input.width / video.videoWidth, input.height / video.videoHeight)
          const w = video.videoWidth * scale, h = video.videoHeight * scale
          ctx.drawImage(video, (input.width - w) / 2, (input.height - h) / 2, w, h)
        } else {
          const width = input.width / bars.length
          bars.forEach((color, i) => {
            ctx.fillStyle = color
            ctx.fillRect(i * width, 0, width + 1, input.height)
          })
          ctx.fillStyle = '#151921'
          ctx.fillRect((ms * .22) % input.width, 60, 60, input.height - 120)
        }
        const output = surface!.getCurrentTexture()
        device.queue.copyExternalImageToTexture({ source: input }, { texture: effects.input(output) },
          [input.width, input.height])
        const cmd = device.createCommandEncoder()
        effects.draw(cmd, output, bypassed ? clean : values, ms / 1000, false)
        device.queue.submit([cmd.finish()])
        frame = requestAnimationFrame(draw)
      } catch (e) { fail(e) }
    }
    frame = requestAnimationFrame(draw)
  } catch (e) { if (id === session) finish(String(e)) }
}

stop.onclick = () => finish('Stopped · camera off')
document.addEventListener('visibilitychange', () => {
  if (document.hidden && processor && (camera.disabled || video.srcObject)) finish('Stopped · camera off')
})
window.addEventListener('pagehide', () => finish('Stopped · camera off'))
