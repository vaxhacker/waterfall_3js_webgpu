import '../../src/ui/mixer'
import { loadStudios } from '../../src/ui/studio-loader'
import { updateWindowStyle } from '../../src/ui/window-theme'
import { palette } from '../../src/sim/settings'
import { areaResponse } from '../../src/sim/environmental-acoustics'
import { editRoute, setConnection } from '../../src/sim/routing'
import { liveSettings } from '../../src/sim/modulation'
import { applyPatch } from '../../src/sim/recipe'
import { FallsAudio } from '../../src/sim/sound'
import { audition, sources } from './sources.mjs'

const audio = new FallsAudio()
const source = document.querySelector('#source')
const sound = document.querySelector('#sound')
const power = document.querySelector('#power')
const status = document.querySelector('#status')
const main = document.querySelector('main')
let mixer, base, area, timer, previous
let starting = false
let time = 0
function frame() {
  const now = performance.now()
  if (previous !== undefined && audio.state === 'running') time += (now - previous) / 1000
  previous = now
  const live = liveSettings(base, { time, signalTime: time })
  audio.update(13.6, 10, false, live, time, area)
  Object.assign(mixer, {
    base, settings: live, audioState: audio.state, sampleRate: audio.sampleRate,
    reader: audio.enabled ? audio.meterLevels : undefined,
  })
  power.textContent = audio.enabled ? 'Stop' : 'Play'
  power.disabled = starting || audio.state === 'starting'
}
function edit(patch) {
  base = applyPatch(base, patch)
  area = areaResponse(base)
  frame()
}
async function toggle(voice) {
  if (starting) return
  starting = true
  power.disabled = true
  clearInterval(timer)
  try {
    if (voice === undefined) await audio.toggle()
    else if (!audio.enabled) await audio.resume()
    previous = undefined
    frame()
    if (audio.enabled) {
      if (voice) audio.beginVoice(voice)
      timer = setInterval(frame, 1000 / 30)
    }
    status.textContent = audio.enabled ? 'Playing · ' + audio.sampleRate / 1000 + ' kHz' : 'Stopped'
  } catch (error) {
    audio.mute()
    frame()
    status.textContent = 'Playback failed · ' + error.message
  } finally {
    starting = false
    power.disabled = false
  }
}
function reset() {
  base = audition(source.value, sound.selectedIndex, base?.audioLevel)
  area = areaResponse(base)
  previous = undefined
  // Recreate just the window. Keep the deck and audio clock between auditions.
  mixer = document.createElement('sound-mixer')
  Object.assign(mixer, { scene: {}, pins: [], paused: false })
  updateWindowStyle(mixer.style, { ...base, ...palette('Lagoon') })
  frame()
  main.replaceChildren(mixer)
}
function choose() {
  const layer = sources.find(item => item.key === source.value)
  sound.replaceChildren(...layer.sounds.map(({ name }, index) => new Option(name, String(index))))
  reset()
}

async function start() {
  await loadStudios()
  main.addEventListener('get-audio', e => e.detail(audio))
  main.addEventListener('rhythm-clock', e => e.detail(() => audio.readTick() ?? time * base.audioTempo / 15))
  main.addEventListener('toggle-audio', () => toggle())
  main.addEventListener('wake-voice', e => toggle(e.detail ?? ''))
  main.addEventListener('tune', e => edit(e.detail))
  main.addEventListener('route-amount', e => edit(editRoute(base, e.detail)))
  main.addEventListener('map-lfo', e => {
    const { key, bit } = e.detail
    if (bit === 16) status.textContent = 'Open Sens0R in the full simulator for sidechains'
    else edit(setConnection(base, key, bit, !(base.routes[key] & bit)))
  })
  main.addEventListener('open-instrument', () => {
    status.textContent = 'Use the embedded editor here or open a separate window in the simulator'
  })
  source.replaceChildren(...sources.map(({ label, key }) => new Option(label, key)))
  source.value = 'audioField'
  source.onchange = choose
  sound.onchange = reset
  document.querySelector('#reset').onclick = reset
  power.onclick = () => toggle()
  choose()
  power.disabled = false
  status.textContent = 'Ready · sound off'
  window.addEventListener('pagehide', () => {
    clearInterval(timer)
    audio.close()
    previous = undefined
    frame()
    status.textContent = 'Stopped'
  })
}
start().catch(error => { status.textContent = error.message; console.error(error) })
