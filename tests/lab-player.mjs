import { studyInputs, showcase } from './lab-showcase.mjs'
import { dyeRecipes } from '../src/sim/dye'
import { drawPigment } from './lab-brush.mjs'
import { loadRock } from '../src/gpu/materials'
import { Renderer } from '../src/gpu/renderer'
import { Stage } from '../src/gpu/stage'
import { preset } from '../src/sim/settings'
import { liveSettings, advanceLive } from '../src/sim/modulation'
import { Sidechain } from '../src/sim/sidechain'

const $ = id => document.getElementById(id)
const canvas = document.querySelector('canvas')
const { controls, eddy } = studyInputs(dyeRecipes.Kingfisher)
const shots = showcase(eddy)
const sliders = ['flow', 'dyeCurls', 'labWake', 'labMist', 'labSheet', 'stokesLight']
let failure = false
function fail(error) {
  if (failure) return
  failure = true
  $('status').hidden = false
  $('status').textContent = (error?.message || String(error)).slice(0, 230)
}
async function run() {
  const adapter = await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if (!adapter) throw Error('A WebGPU adapter is required for live water.')
  const device = await adapter.requestDevice()
  device.lost.then(fail)
  device.addEventListener('uncapturederror', e=>fail(e.error))
  const format = navigator.gpu.getPreferredCanvasFormat()
  const ctx = canvas.getContext('webgpu')
  ctx.configure({
    device, format, alphaMode: 'opaque',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  })
  // Freeze and export the exact picture before the browser swaps textures.
  // No copy or readback during continuous playback.
  let savedURL
  const clearStill = () => {
    $('save').hidden = $('still').hidden = true
    if (savedURL) URL.revokeObjectURL(savedURL)
    savedURL = undefined
  }
  async function freezeFrame(output, name) {
    const { width, height } = canvas
    const size = width*height*4
    const pixels = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    try {
      const cmd = device.createCommandEncoder()
      cmd.copyTextureToBuffer({texture:output},{buffer:pixels,bytesPerRow:width*4},[width,height])
      device.queue.submit([cmd.finish()])
      await pixels.mapAsync(GPUMapMode.READ)
      const data = new Uint8ClampedArray(pixels.getMappedRange().slice(0))
      pixels.unmap()
      for (let i=0; i<data.length; i+=4) {
        if (format==='bgra8unorm') {
          const r=data[i+2]
          data[i+2]=data[i]
          data[i]=r
        }
        data[i+3]=255
      }
      const photo = new OffscreenCanvas(width,height)
      photo.getContext('2d').putImageData(new ImageData(data,width,height),0,0)
      const file = await photo.convertToBlob({type:'image/png'})
      if (!paused || changed) return
      clearStill()
      savedURL=URL.createObjectURL(file)
      $('still').src=savedURL
      $('save').onclick=()=>{
        const link=document.createElement('a')
        link.href=savedURL
        link.download=name+'.png'
        link.click()
      }
      $('save').hidden=$('still').hidden=false
    } finally {
      pixels.destroy()
    }
  }
  const maps = await loadRock(device, () => {}, 1024)
  const renderer = new Renderer(device, format, maps, preset(0))
  renderer.finishTrees = true
  let stage, scene, detector, active = true, paused = false, changed = true
  let last = 0, credit = 0
  const pool = canvas.closest('figure')
  let stroke, undo
  const canDraw = () => scene.dyeEnabled && !scene.hardFloor
  function forget() {
    stroke = undo = undefined
    $('undo').hidden = true
  }
  function point(e) {
    const r = canvas.getBoundingClientRect()
    return stage.camera.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  }
  function pull(to, twist) {
    const {sim} = stage
    const hit = drawPigment(sim.dye, sim.terrain, stroke.last, to, twist)
    stroke.last = to
    if (hit) {
      changed = true
      if (paused) {
        undo = stroke.before
        $('undo').hidden = !undo
      }
    }
  }
  pool.onpointerdown = e => {
    if (!canDraw() || !e.isPrimary || e.button !== 0 || stroke) return
    const last = point(e)
    stroke = { id:e.pointerId, last, dragged:false, before:paused && stage.sim.dye.snapshot() }
    pool.setPointerCapture(e.pointerId)
  }
  pool.onpointermove = e => {
    if (stroke?.id !== e.pointerId) return
    const p = point(e)
    if (Math.hypot(p.x - stroke.last.x, p.z - stroke.last.z) < .012) return
    stroke.dragged = true
    pull(p,0)
  }
  pool.onpointerup = e => {
    if (stroke?.id !== e.pointerId) return
    if (!stroke.dragged) pull(stroke.last, e.shiftKey ? -2.8 : 2.8)
    else pull(point(e),0)
    stroke = undefined
  }
  pool.onlostpointercapture = e => { if (stroke?.id === e.pointerId) stroke = undefined }
  $('undo').onclick = () => {
    if (!paused || !undo) return
    stage.sim.dye.restore(undo)
    forget()
    changed = true
  }
  function style() {
    $('toggle').textContent = active ? 'Experiment on' : 'Experiment off'
    $('toggle').setAttribute('aria-pressed', String(active))
    $('pause').textContent = paused ? 'Play' : 'Pause'
    $('eddy').disabled = !active
    for (const k of sliders) {
      const dial = $(k)
      dial.disabled = (k.startsWith('lab') || k === 'stokesLight') && !active
      $(k+'Out').textContent = k === 'flow' ? Number(dial.value).toFixed(1) :
        Math.round(dial.value * (k==='dyeCurls'||k==='stokesLight'?1:100))+'%'
    }
    if (!paused) clearStill()
    changed = true
  }
  function reset() {
    const id = $('scene').value
    const [key, value, , overrides, extras] = shots[id]
    scene = {...preset(0), ...controls, ...overrides, ...extras, [key]:value}
    forget()
    pool.classList.toggle('ink',!!canDraw())
    $('drift').hidden = scene.hardFloor
    $('labMist').parentElement.hidden = scene.hardFloor
    $('labWake').parentElement.hidden = !scene.rocks || scene.riverEnabled
    $('dyeCurls').parentElement.hidden = !scene.dyeEnabled
    $('title').textContent = $('scene').selectedOptions[0].textContent
    $('hint').textContent = canDraw() ? 'Drag through the dye to comb it. Tap to spin, Shift-tap to reverse. Pause to undo a stroke or save a print.' : scene.hardFloor ? 'Experiment on carries dye with the shallow-water current. Reset clears the pool.' :
      'Switching the experiment keeps the water in motion. Reset clears the pool.'
    $('eddy').value = String(scene.labEddy ?? 0)
    for (const k of sliders) $(k).value = scene[k] ?? 0
    detector?.disconnect()
    detector = new Sidechain(()=>undefined)
    stage = new Stage()
    stage.attach(renderer)
    stage.fixedRays = true
    renderer.clear()
    stage.camera.frame(scene)
    stage.camera.reducedMotion = true
    stage.camera.arrival = scene.settle
    last = 0
    credit = 0
    style()
  }
  $('scene').onchange = $('reset').onclick = reset
  $('toggle').onclick = () => { active = !active; style() }
  $('pause').onclick = () => { forget(); paused = !paused; last = 0; style() }
  for (const el of document.querySelectorAll('aside input, aside select')) el.oninput = style
  const requested = location.hash.slice(1)
  if (Object.hasOwn(shots, requested)) $('scene').value = requested
  reset()
  async function draw(now) {
    if (failure) return
    if (!paused) credit += last ? Math.min(6, (now-last)*.12) : 2
    last = now
    const ticks = paused ? 0 : Math.floor(credit)
    credit -= ticks
    if (ticks || changed) {
      changed = false
      const {sim,camera} = stage
      scene.quality = $('quality').value
      for (const k of sliders) scene[k] = $(k).valueAsNumber
      const fields = {
        labEddy: active && !scene.hardFloor ? Number($('eddy').value) : 0,
        labFloor: active && scene.hardFloor ? 1 : 0,
        labWake: active ? scene.labWake : 0,
        labMist: active ? scene.labMist : 0,
        labSheet: active ? scene.labSheet : 0,
        stokesLight: active ? scene.stokesLight : 0,
      }
      Object.assign(scene,fields)
      const s = Object.assign(liveSettings(scene,sim,detector), fields)
      detector.syncWater(sim,s)
      renderer.syncTerrain(s,sim)
      detector.observeArea(s,sim,camera.camera)
      const dt = ticks/120
      const steps = advanceLive(sim,dt,scene,s,detector)
      camera.update(16/9,s.fov,0,s,sim.terrain,sim)
      const output = ctx.getCurrentTexture()
      stage.draw(output,s,steps,dt,0)
      if (paused) await freezeFrame(output, $('scene').value+'-'+Math.round(sim.time*120))
      $('time').textContent = sim.time.toFixed(2)+' s  /  1280 × 720'
      if (!failure) $('status').hidden = true
      if (renderer.looks.busy) await renderer.looks.pending
    }
    requestAnimationFrame(t=>draw(t).catch(fail))
  }
  await draw(0)
}
export function start() {
  run().catch(fail)
}
