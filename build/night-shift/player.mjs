// Use the studio panels, settings and mixer. No renderer or microphone.
import '../../src/ui/duplowelt-studio'
import '../../src/ui/wf2080-studio'
import '../../src/ui/wf33-studio'
import { alone } from '../ready-sounds.mjs'
import { levelsTaken } from '../../src/sim/arrival'
import { duploCard } from '../../src/sim/duplowelt-sounds'
import { editMapping, modulate, retune } from '../../src/sim/modulation'
import { applyPatch } from '../../src/sim/recipe'
import { SoundMixer } from '../../src/sim/sound-morph'
import { wf2080Card } from '../../src/sim/wf2080-card'
import { wf33Card } from '../../src/sim/wf33-card'

const get = id => document.getElementById(id)
const rack = get('rack'), transport = get('transport'), notice = get('notice')
const canvas = get('meter'), ink = canvas.getContext('2d'), bins = new Uint8Array(1024)
const tabs = [...document.querySelectorAll('nav button')]
const sliders = [...document.querySelectorAll('.knobs input')]
const shared = () => Object.fromEntries(sliders.map(f => [f.dataset.param, Number(f.value)]))
const embedded = JSON.parse(get('private-kit').textContent)
get('private-kit').remove()

// The same edits apply to both sides of a comparison. On the synth panels
// give more room to the two voices that change when the card comes in.
const instruments = [
  {
    voice: 'Duplowelt', card: duploCard,
    patch: {
      audioDuploweltLevelA: 100, audioDuploweltLevelB: 24, audioDuploweltLevelC: 62, audioDuploweltLevelD: 88,
      audioDuploweltGateB: 140, audioDuploweltStartB: 9, audioDuploweltPitchB: -5,
      audioDuploweltPitchA: 3, audioDuploweltPitchD: -5,
    },
    hint: 'Press Play. Tap A–D to hear one sound. Edit the grid, print a bar to D and try reversing the print. Undo print restores the old sample.',
  }, {
    voice: 'Wf2080', card: wf2080Card,
    patch: {
      audioWf2080Sound: 1, audioWf2080Layer1: 30, audioWf2080Layer2: 28,
      audioWf2080Layer3: 110, audioWf2080Layer4: 110,
    },
    hint: 'Try Strings. Select Layer 3 or 4 and turn Value to bring that layer forward. Load a held note in each slot and compare with Factory.',
  }, {
    voice: 'Wf33', card: wf33Card,
    patch: { audioWf33Path: 2, audioWf33X: -65, audioWf33Y: 0, audioWf33Size: 90, audioWf33Bars: 3 },
    hint: 'Try Vapor. Choose Stay and drag the stick up and down at the left edge to move between your two sounds. Choose Eight for a slow blend.',
  },
].map(({ voice, card, patch, hint }, i) => {
  const key = 'audio' + voice
  const panel = document.createElement(voice.toLowerCase() + '-studio')
  const settings = alone(key, { ...patch, ...shared() }, 0)
  return { voice, key, card, hint, panel, settings, level: 58, files: embedded[i], tab: tabs[i], error: '' }
})
let current, session

function displayCard() {
  const { card, error, files } = current
  get('clips').replaceChildren(...card.labels.map((label, i) => {
    const row = document.createElement('li'), slot = document.createElement('b')
    slot.textContent = label
    row.append(slot, card.at(i)?.name.replace(/^\d\d /, '') || 'Factory')
    return row
  }))
  get('clips').classList.toggle('off', card.bypassed)
  get('restore').hidden = !files.length
  const local = card.loaded > 0 && !card.bypassed
  get('local').disabled = get('factory').disabled = !card.loaded
  get('local').setAttribute('aria-pressed', String(local))
  get('factory').setAttribute('aria-pressed', String(!local))
  notice.textContent = error || (card.bypassed ? 'Factory sounds · kit on standby'
    : card.loaded ? `${card.loaded} of ${card.labels.length} slots loaded` : 'Open Sample card to load WAVs.')
}

async function load(instrument) {
  const { card, files } = instrument
  if (!files.length) return
  try {
    await card.load(files.map(([name, payload]) => {
      const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0))
      return new File([bytes], name, { type: 'audio/wav' })
    }))
  } catch (e) {
    // A malformed local note should leave the other panels playable.
    instrument.error = e.message
    if (current === instrument) displayCard()
  }
}

function meter() {
  if (session) session.analyser.getByteFrequencyData(bins)
  else bins.fill(0)
  const step = session?.mixer.readStep() ?? -1
  const clock = String(step < 0 ? 1 : 1 + step % 16).padStart(2, '0') + ' / 16'
  if (get('clock').textContent !== clock) get('clock').textContent = clock
  // Logarithmic bands across the output of the actual mixer.
  ink.clearRect(0, 0, 512, 100)
  let max = 0
  for (let i = 0; i < 32; i++) {
    const a = Math.floor(1.225 ** i) - 1, b = Math.max(a + 1, Math.floor(1.225 ** (i + 1)) - 1)
    let v = 0
    for (let j = a; j < b; j++) v = Math.max(v, bins[j])
    max = Math.max(v, max)
    for (let n = 0; n < 12; n++) {
      ink.fillStyle = n === 0 || n * 21 < v ? (n >= 9 ? '#ffad76' : '#92e0c6') : '#272b30'
      ink.fillRect(i * 16, 94 - n * 8, 12, 5)
    }
  }
  canvas.dataset.level = String(max)
}

const time = () => session?.ctx.currentTime ?? 0
function frame() {
  const { panel, settings } = current
  const at = time()
  panel.base = settings
  panel.settings = session ? modulate(settings, at) : settings
  panel.running = !!session
  if (session) {
    session.mixer.update(13.6, 10, panel.settings, at)
    session.mixer.schedule(at)
  }
  meter()
}

function stop(error) {
  if (session) {
    const { timer, mixer, ctx } = session
    session = undefined
    clearInterval(timer)
    mixer.close()
    void ctx.close()
  }
  current.settings = { ...current.settings, [current.key]: 0 }
  transport.textContent = '▶ Play'
  transport.classList.remove('playing')
  frame()
  if (error) notice.textContent = error.message
}

async function play() {
  if (session) return
  let ctx
  try {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    const resumed = ctx.resume()
    const mixer = new SoundMixer(ctx), analyser = ctx.createAnalyser()
    analyser.fftSize = bins.length * 2
    mixer.output.connect(analyser)
    const { settings, key, level } = current
    current.settings = { ...settings, [key]: settings[key] || level }
    session = { ctx, mixer, analyser }
    transport.textContent = '■ Stop'
    transport.classList.add('playing')
    frame()
    session.timer = setInterval(() => {
      try { frame() } catch (e) { stop(e) }
    }, 40)
    // A rapid instrument switch may already have closed this context.
    const [, ready] = await Promise.all([resumed, mixer.ready])
    if (!ready) throw Error('Could not start the mixer.')
    if (session?.ctx === ctx) displayCard()
  } catch (e) {
    if (!session && ctx && ctx.state !== 'closed') void ctx.close()
    if (!session || session.ctx === ctx) stop(e)
  }
}

function edit(change) {
  levelsTaken(change)
  const { settings, key } = current
  current.settings = retune(settings, applyPatch(settings, change), time())
  const volume = current.settings[key]
  if (volume > 0) current.level = volume
  if (session && !volume) stop()
  else if (!session && volume) void play()
  else frame()
}

function select(next) {
  if (current === next) return
  const playing = !!session
  if (playing) stop()
  current = next
  for (const { panel, tab } of instruments) {
    panel.hidden = panel !== next.panel
    tab.setAttribute('aria-pressed', String(!panel.hidden))
  }
  next.settings = { ...next.settings, ...shared() }
  get('guide').textContent = next.hint
  displayCard()
  frame()
  if (playing) void play()
}

function connect(instrument) {
  const { panel, card, settings, tab, voice } = instrument
  panel.settings = panel.base = settings
  panel.running = false
  panel.readVoice = () => session?.mixer.readVoice(voice)
  panel.beatClock = () => session?.mixer.readStep() ?? -1
  panel.addEventListener('tune', e => edit(e.detail))
  panel.addEventListener('wake-voice', () => void play())
  panel.addEventListener('instrument-note', e => session?.mixer.playVoice(voice, e.detail.note, e.detail.velocity))
  const sidechain = () => { notice.textContent = 'Sidechain input is available in the full studio.' }
  panel.addEventListener('open-input', sidechain)
  panel.addEventListener('map-lfo', e => {
    const { key, bit } = e.detail
    if (bit === 16) return sidechain()
    const { settings } = current
    const routes = { ...settings.routes }
    const mask = (routes[key] ?? 0) ^ bit
    if (mask) routes[key] = mask
    else delete routes[key]
    current.settings = retune(settings, { ...settings, routes }, time())
    frame()
  })
  panel.addEventListener('route-amount', e => {
    if (e.detail.bit === 16) return sidechain()
    edit(editMapping(current.settings, e.detail))
  })
  tab.addEventListener('click', () => select(instrument))
  card.watch(() => {
    instrument.error = ''
    if (instrument === current) displayCard()
  })
  rack.append(panel)
}

async function start() {
  for (const instrument of instruments) await load(instrument)
  for (const instrument of instruments) connect(instrument)
  for (const [i, input] of sliders.entries()) input.addEventListener('input', () => {
    input.closest('label').querySelector('output').textContent = input.value + ['', '%', ' Hz', '%'][i]
    edit({ [input.dataset.param]: Number(input.value) })
  })
  transport.addEventListener('click', () => session ? stop() : void play())
  get('restore').addEventListener('click', () => void load(current))
  for (const id of ['factory', 'local']) get(id).addEventListener('click', () => {
    if ((id === 'local') === current.card.bypassed) current.card.compare()
  })
  window.addEventListener('pagehide', () => stop())
  select(instruments[0])
  transport.textContent = '▶ Play'
  transport.disabled = false
}
void start()
