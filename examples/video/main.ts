import { render } from 'lit'
import { rangeField } from '@waterfallsim/sdk/controls'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { VideoEffects } from '@waterfallsim/studio/graphics/video-effects'
import { videoEffectDials, videoEffectKeys } from '@waterfallsim/studio/scene/video-effects'

const find = requiredElements(document)
const canvas = find<HTMLCanvasElement>('canvas')
const start = find<HTMLButtonElement>('#start')
const camera = find<HTMLButtonElement>('#camera')
const stop = find<HTMLButtonElement>('#stop')
const status = find('[role=status]')
const values = { ...videoEffectDials.defaults, vtMosaic: 40, vtFeedback: 65, vtTurn: 2 }

function panel() {
  render(videoEffectKeys.map(key => rangeField(dialOptions(videoEffectDials, key, values[key], value => {
    values[key] = value
    panel()
  }))), find('section'))
}
panel()

// The two inputs use the same upload and the same WaterfallSim shader.
const input = document.createElement('canvas')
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
  start.disabled = false
  camera.disabled = stop.disabled = true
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
    const effects = new VideoEffects(device)
    let frame = 0
    let stream: MediaStream | undefined
    release = () => {
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach(track => { track.stop() })
      video.srcObject = null
      effects.destroy()
      surface.unconfigure()
      device.destroy()
    }
    const fail = (e: unknown) => { if (id === session) finish(String(e)) }
    void device.lost.then(info => fail(info.message || 'Graphics device closed.'))
    device.onuncapturederror = event => fail(event.error.message)
    camera.disabled = false
    camera.onclick = async () => {
      camera.disabled = true
      try {
        const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        if (id !== session) return next.getTracks().forEach(track => { track.stop() })
        stream = next
        for (const track of next.getTracks()) track.onended = () => fail('Camera disconnected.')
        video.srcObject = next
        await video.play()
        if (id === session) {
          effects.forget()
          status.textContent = 'Live camera · processed locally'
        }
      } catch (e) { fail(e) }
    }
    status.textContent = 'Test pattern · camera off'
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
        effects.draw(cmd, output, values, ms / 1000, false)
        device.queue.submit([cmd.finish()])
        frame = requestAnimationFrame(draw)
      } catch (e) { fail(e) }
    }
    input.width = canvas.width
    input.height = canvas.height
    frame = requestAnimationFrame(draw)
  } catch (e) { if (id === session) finish(String(e)) }
}
stop.onclick = () => finish('Stopped · camera off')
window.addEventListener('pagehide', () => finish('Stopped · camera off'))
