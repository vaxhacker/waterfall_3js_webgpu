import { html } from 'lit'
import { offerPage, scriptPanel } from '@waterfallsim/sdk/automation'
import { clipAutomation } from '@waterfallmusic/sdk/clip-automation'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { mountClips } from '@waterfallmusic/sdk/clips'
const shell = requiredElements(document)<DuetDesktop>('duet-desktop')
if (!(shell instanceof DuetDesktop)) throw Error('Expected a Duet desktop')
export const mixer = mountClips(requiredElements(shell)('main'))
export const automation = clipAutomation(mixer)
const prompt = scriptPanel(automation, 'clips()')
shell.shortcuts = ['mixer', 'eq', 'history']
shell.desktop.install(
  {
    id: 'mixer',
    title: 'Mixer',
    icon: 'sound',
    description: 'Load clips and export a stereo WAV',
    width: 760,
    view: () => html`<slot name="mixer"></slot>`,
    closed: () => shell.dispatchEvent(new Event('pause-clips')),
  },
  {
    id: 'eq',
    title: 'Equalizer',
    description: 'Shape the sound of each track',
    icon: 'sliders',
    width: 406,
    view: () => html`<slot name="eq"></slot>`,
  },
  {
    id: 'history',
    title: 'History',
    description: 'Revisit level, pan and EQ edits',
    icon: 'clock',
    width: 382,
    view: () => html`<slot name="history"></slot>`,
  },
)
shell.initialApp = 'mixer'
if (shell.hasUpdated) void shell.launch('mixer')
shell.desktop.install({
  id: 'script',
  title: 'WaterfallScript',
  icon: 'json',
  width: 540,
  description: 'Control clips and EQ',
  view: () => html`${prompt}`,
})
offerPage(automation)
