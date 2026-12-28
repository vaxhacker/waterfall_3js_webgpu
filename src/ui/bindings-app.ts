import { defineApp } from './app-definition'

export const bindingsApp = defineApp({
  id: 'bindings', group: 'Interface',
  element: 'bindings-studio', keys: [], needs: ['preview', 'live'], opaque: true,
})
