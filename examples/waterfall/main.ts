import { appAutomation, command, offerPage, scriptDialog } from '@waterfallsim/sdk/automation'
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
pause.onclick = () => setPaused(!lab.sim.paused)
function setPaused(value: boolean) {
  lab.sim.paused = value
  playback()
}
find('#step').onclick = advance
function advance() {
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
// Back and Forward can resume this same viewer, even during startup.
window.addEventListener('pagehide', event => {
  if (!event.persisted) lab.dispose()
})
void lab.start(find<HTMLCanvasElement>('canvas'))

const sceneState = () => ({
  scene: scene.selectedIndex + 1,
  name: presets[scene.selectedIndex]?.name,
  live,
  paused: live ? lab.sim.paused : null,
  ready: !scene.disabled,
})
function requireViewer(rendering = false) {
  if (scene.disabled) throw Error('Scene is still loading.')
  if (rendering && !live) throw Error('Live rendering is unavailable in gallery mode.')
}
export const automation = appAutomation({
  prefix: 'waterfall',
  commands: [
    command(
      'scene',
      'Inspect viewer',
      'Inspect the selected scene, loading status and live playback state.',
      {},
      [],
      sceneState,
      { readOnly: true },
    ),
    command(
      'catalog',
      'Browse scenes',
      'Find up to 20 matching preset names and one-based scene numbers. Use offset for more.',
      { search: { type: 'string', maxLength: 80 }, offset: { type: 'integer', minimum: 0 } },
      [],
      ({ search = '', offset = 0 }) => {
        const query = String(search).toLowerCase()
        const all = presets
          .map(({ name }, i) => ({ scene: i + 1, name }))
          .filter(item => item.name.toLowerCase().includes(query))
        return { count: all.length, items: all.slice(Number(offset), Number(offset) + 20) }
      },
      { readOnly: true },
    ),
    command(
      'choose',
      'Choose scene',
      'Load a numbered scene from the catalog, with a still preview in gallery mode.',
      { scene: { type: 'integer', minimum: 1, maximum: presets.length } },
      ['scene'],
      args => {
        requireViewer()
        choose(Number(args.scene) - 1)
        return sceneState()
      },
    ),
    command(
      'navigate',
      'Browse adjacent scene',
      'Go to the next or previous preset, wrapping at either end.',
      { direction: { type: 'string', enum: ['previous', 'next'] } },
      ['direction'],
      ({ direction }) => {
        requireViewer()
        choose(scene.selectedIndex + (direction === 'next' ? 1 : -1))
        return sceneState()
      },
    ),
    command(
      'pause',
      'Set playback',
      'Pause or resume a live waterfall.',
      { paused: { type: 'boolean' } },
      ['paused'],
      ({ paused }) => {
        requireViewer(true)
        setPaused(Boolean(paused))
        return sceneState()
      },
    ),
    command('step', 'Step forward', 'Advance the live simulation once.', {}, [], () => {
      requireViewer(true)
      advance()
      return sceneState()
    }),
  ],
})
offerPage(automation)
find<HTMLButtonElement>('#script').onclick = scriptDialog(automation, 'scene()')
