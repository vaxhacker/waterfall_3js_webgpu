import { Wf33Receiver, decodePart } from './receiver.js'
import './editors.js'
import { html } from 'lit'
import { StepSequence } from './sequence.js'
import './midi-mixer.js'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { controllerApp } from '@waterfallsim/studio/ui/controller-studio'
import { choosePlayback } from '@waterfallsim/studio/scene/audio-output'
import '../desktop.js'
import type { DuetDesktop } from '../desktop.js'
import { mixer } from '../main.js'
import { playbackContext, clipBuffer } from '../transport.js'
import { createMusicControllers } from './index.js'
import glass from './music.svg' with { type: 'text' }
import tile from './music-tile.svg' with { type: 'text' }

const shell = requiredElements(document)<DuetDesktop>('duet-desktop')
const sequence = new StepSequence()
const receiver = new Wf33Receiver(sequence)
function print() {
  if (!decodePart(receiver.channel, sequence.messages()).notes.length)
    throw Error('No notes on channel ' + receiver.channel + '. Check steps, mute and solo.')
  mixer.tracks[0].print('WF-33 · CH ' + receiver.channel, receiver.render(clipBuffer(1)))
}
const controls = createMusicControllers(mixer, id => shell.launch(id), sequence)
const image = (source: string) => 'data:image/svg+xml,' + encodeURIComponent(source)
shell.desktop.artwork = { glass: image(glass), tile: image(tile) }
shell.desktop.install(
  controllerApp(controls.devices, useDefault => choosePlayback(playbackContext(), useDefault)),
)

shell.desktop.install({
  id: 'midi',
  title: 'MIDI Mixer',
  icon: 'sliders',
  width: 1010,
  view: () => html`<midi-channel-mixer .sequence=${sequence}></midi-channel-mixer>`,
})
shell.desktop.install(
  {
    id: 'steps',
    title: 'Steps',
    icon: 'gallery',
    width: 802,
    view: () =>
      html`<midi-step-editor .sequence=${sequence} .receiver=${receiver} .print=${print}></midi-step-editor>`,
  },
  {
    id: 'wf33',
    title: 'WF-33',
    icon: 'Stick',
    width: 872,
    view: () => html`<midi-wf33 .sequence=${sequence} .receiver=${receiver} .print=${print}></midi-wf33>`,
  },
)
const connect = () =>
  controls.connect({
    escape: () => {
      if (shell.desktop.active) shell.desktop.close(shell.desktop.active)
    },
  })
let disconnect = connect()
window.addEventListener('pagehide', () => disconnect())
window.addEventListener('pageshow', e => {
  if (e.persisted) disconnect = connect()
})

/** Explicit local host API. Inspect without holding a device or touching a shadow root. */
export const waterfallMusic = { sequence, receiver, print, controls, mixer, desktop: shell.desktop }
Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
