import { didgeridoo } from '../sim/didgeridoo-design'
import { rainmaker } from '../sim/rainmaker-design'
import { sankyoku } from '../sim/sankyoku-design'
import { synthControls } from '../sim/sequencer'
import { steelPan } from '../sim/steel-pan-design'
import { defineApp } from './app-definition'

export const instrumentApps = [
  defineApp({
    id: 'synth',
    group: 'Sound',
    element: 'synth-studio',
    bus: 'Synth',
    monitor: 'Synth',
    keys: Object.keys(synthControls),
    needs: [],
  }),
  defineApp({
    id: 'steel',
    group: 'Sound',
    element: 'steel-pan',
    bus: 'Steel',
    voice: 'Steel',
    keys: [...Object.keys(steelPan.controls), 'audioSteelStrike', 'audioSteelNote'],
    needs: [],
  }),
  defineApp({
    id: 'didgeridoo',
    group: 'Sound',
    element: 'wind-drone',
    bus: 'Didgeridoo',
    voice: 'Didgeridoo',
    keys: [...Object.keys(didgeridoo.controls), 'audioDidgeridooStrike'],
    needs: [],
  }),
  defineApp({
    id: 'bells',
    group: 'Sound',
    element: 'bells-studio',
    bus: 'Bells',
    keys: ['audioBells', 'audioHammer', 'audioBellWidth'],
    needs: [],
  }),
  defineApp({
    id: 'rainmaker',
    group: 'Sound',
    element: 'rainmaker-studio',
    bus: 'Rainmaker',
    voice: 'Rainmaker',
    keys: Object.keys(rainmaker.controls),
    needs: [],
  }),
  defineApp({
    id: 'sankyoku',
    group: 'Sound',
    element: 'sankyoku-studio',
    bus: 'Sankyoku',
    voice: 'Sankyoku',
    keys: [...Object.keys(sankyoku.controls), 'audioSankyokuStrike', 'audioSankyokuString'],
    needs: [],
  }),
] as const
