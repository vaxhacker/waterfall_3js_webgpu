import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const bindingsApp = defineApp({
  id: 'bindings', group: 'Interface',
  element: 'bindings-studio', keys: [], needs: ['preview', 'live'], opaque: true,
})
