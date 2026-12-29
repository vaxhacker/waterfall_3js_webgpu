/** WF-33 in the Apps menu. Its window is in wf33-studio.ts. */
import { wf33 } from '@waterfallsim/studio/scene/wf33-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

export const wf33App = defineApp({
  id: 'wf33',
  windowLayout: 'flush',
  group: 'Sound',
  element: 'wf33-studio',
  bus: 'Wf33',
  voice: 'Wf33',
  keys: Object.keys(wf33.controls),
  opaque: true,
  console: true,
  needs: [],
})
