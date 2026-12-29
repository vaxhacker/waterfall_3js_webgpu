import { requiredElements } from '@waterfallsim/sdk/dom'
import { Lab } from '@waterfallsim/studio/runtime'
import { preset, presets } from '@waterfallsim/studio/scene/settings'
import { shippedPicture } from '@waterfallsim/studio/scene/shipped-pictures'

const find = requiredElements(document)
const message = find<HTMLOutputElement>('output')
const mode = find('small')
const poster = find<HTMLImageElement>('img')
const scene = find<HTMLSelectElement>('select')
const previous = find<HTMLButtonElement>('#previous')
const next = find<HTMLButtonElement>('#next')
const pause = find<HTMLButtonElement>('#pause')
const save = find<HTMLButtonElement>('#save')
const lab = new Lab()
let live = false

// The same catalog supplies the opening poster and a browsable still gallery
// on devices without WebGPU. A late picture must never replace a newer choice.
async function preview(index: number) {
  poster.hidden = true
  poster.removeAttribute('src')
  const { name } = presets[index]!
  find('h2').textContent = name
  poster.alt = name + ' preview'
  const url = await shippedPicture(index)
  if (!live && scene.selectedIndex === index && url) poster.src = url
}
poster.onload = () => {
  poster.hidden = live
}
for (const { name } of presets) scene.add(new Option(name))
void preview(0)

function playback() {
  mode.textContent = lab.sim.paused ? 'Paused' : 'Live'
  pause.textContent = lab.sim.paused ? 'Play' : 'Pause'
}

function choose(index: number) {
  scene.selectedIndex = (index + presets.length) % presets.length
  if (!live) return void preview(scene.selectedIndex)
  message.value = ''
  lab.index = scene.selectedIndex
  lab.settings = preset(lab.index, lab.settings)
  lab.clear()
  playback()
}
previous.onclick = () => choose(scene.selectedIndex - 1)
next.onclick = () => choose(scene.selectedIndex + 1)
scene.onchange = () => choose(scene.selectedIndex)
pause.onclick = () => {
  lab.sim.paused = !lab.sim.paused
  playback()
}
find('#step').onclick = () => {
  lab.step()
  playback()
}
lab.onPicture = () => {
  if (!live) return
  message.value = 'PNG saved'
  window.setTimeout(() => {
    if (message.value === 'PNG saved') message.value = ''
  }, 4000)
}
save.onclick = async () => {
  save.disabled = true
  const pending = 'Preparing PNG…'
  message.value = pending
  try {
    const result = await lab.snapshot()
    if (live && message.value === pending) message.value = result
  } catch (error) {
    if (live) message.value = String(error)
  } finally {
    save.disabled = false
  }
}

lab.onLoading = (_, label) => {
  message.value = label
}
lab.onError = error => {
  live = false
  document.body.classList.remove('live')
  find('.transport').hidden = true
  mode.textContent = 'Gallery'
  message.value = error
  previous.disabled = next.disabled = scene.disabled = false
  void preview(scene.selectedIndex)
}
lab.onStats = () => {
  if (live || !lab.ready) return
  live = true
  document.body.classList.add('live')
  find('.transport').hidden = false
  previous.disabled = next.disabled = scene.disabled = false
  message.value = ''
  playback()
}
lab.onWait = waiting => {
  if (live) message.value = waiting ? 'Preparing the scene…' : ''
}
window.addEventListener('pagehide', () => lab.dispose(), { once: true })
void lab.start(find<HTMLCanvasElement>('canvas'))
