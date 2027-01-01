import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const toolApps = [
  defineApp({
    id: 'orbit',
    group: 'Tools',
    element: 'orbit-controls',
    keys: [],
    needs: ['rig'],
  }),
  defineApp({
    id: 'pour',
    group: 'Tools',
    element: 'pour-controls',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'splash',
    group: 'Tools',
    element: 'splash-controls',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'skip',
    group: 'Tools',
    element: 'skip-controls',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'drop',
    group: 'Tools',
    element: 'object-controls',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'loupe',
    group: 'Tools',
    element: 'loupe-controls',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'speed',
    group: 'Tools',
    element: 'speed-controls',
    keys: [],
    needs: [],
  }),
] as const
