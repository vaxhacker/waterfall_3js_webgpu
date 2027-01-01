import { combChords, combVoices, dubModels, echoHeads, echoModels, echoModes, transport } from '@waterfallsim/studio/scene/space-design'
import { modelMenu } from '@waterfallsim/studio/ui/insert-model'
import { orbits, ship, tape, teeth } from '@waterfallsim/studio/ui/space-display'

const engines = [
  'Four paths feed a drifting band back into the room.',
  'Five drone voices follow the level of the incoming sound.',
  'Tape heads and spring, stereo chorus or a six-stage phaser.',
]
export const dubMenu = modelMenu('SPACEDUB · Emulation', dubModels, i => engines[i]!, (c, w, h, i) => {
  if (i === 2) return tape(c, w, h, 10, 65, 70)
  orbits(c, w, h, i === 1, 98, .8)
  c.save()
  c.translate(.36 * w, .25 * h)
  c.scale(w / 320, w / 320)
  ship(c, 0, 0, .75)
  c.restore()
})

const colors = ['#f8bf77', '#83efd4', '#ee917c']
const maxWow = Math.max(...transport.decks.map(deck => deck.wow))
export const deckMenu = modelMenu('Tape · Drift at full Age', echoModels, i => {
  const deck = transport.decks[i]!
  return `${deck.mono ? 'Mono' : 'Stereo'} · ${deck.treble / 1000} kHz limit · ${deck.wow * 1000} ms wow`
}, (c, w, h, i) => {
  const deck = transport.decks[i]!
  c.fillStyle = '#b6d9cc2e'
  for (let j = 1; j < 16; j++) c.fillRect(w * j / 16, 0, 1, h)
  c.fillRect(0, h / 2, w, 1)
  c.strokeStyle = colors[i]!
  c.lineWidth = w < 200 ? 3 : 5
  c.beginPath()
  for (let x = 0; x < w; x++) {
    const offset = transport.motion(4 * Math.PI * x / w) * deck.wow / maxWow
    c.lineTo(x, h * (.5 - .42 * offset))
  }
  c.stroke()
})

export const headMenu = modelMenu('Tape · Repeats at 50% feedback', echoModes, i => {
  const count = echoHeads(i).length
  if (!count) return 'The spring rings by itself. All tape heads are off.'
  return (count === 1 ? 'One head' : count + ' heads') + (i >= 4 ? ' with spring.' : ' without spring.') + ' Amber marks the first pass.'
}, (c, w, h, i) => tape(c, w, h, i, 50, 75))

export const chordMenu = modelMenu('Comb filter · Resonances at A3', combVoices, i => {
  const voices = combChords[i]!
  return voices.length === 1 ? 'One tuned delay and its harmonics.' : 'Semitones above A3 · ' + voices.join(' / ')
}, (c, w, h, i) => teeth(c, w, h, i, 57, 92))
