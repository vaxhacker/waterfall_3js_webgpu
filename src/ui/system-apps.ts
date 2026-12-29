import { appearanceKeys } from '@waterfallsim/studio/scene/appearance'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const systemApps = [
  defineApp({
    id: 'orbita',
    group: 'Timekeeping',
    element: 'clock-studio',
    keys: ['audioTempo', 'audioSwing', 'audioRoot'],
    needs: [],
  }),
  defineApp({
    id: 'encascada',
    group: 'Educational',
    element: 'encascada-book',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'history',
    group: 'Interface',
    element: 'history-browser',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'onair',
    group: 'Interface',
    element: 'on-air',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'events',
    group: 'Interface',
    element: 'event-viewer',
    keys: [],
    needs: ['preview'],
  }),
  defineApp({
    id: 'achievements',
    group: 'Interface',
    element: 'achievements-browser',
    keys: [],
    needs: ['preview'],
  }),
  defineApp({
    id: 'ditto',
    group: 'Interface',
    element: 'ditto-editor',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'waterfallscript',
    group: 'Interface',
    element: 'script-listener',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'interface',
    group: 'Interface',
    element: 'interface-studio',
    keys: appearanceKeys,
    needs: [],
  }),
] as const
