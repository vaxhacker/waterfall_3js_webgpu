# WaterfallSim Studio

Studio provides the application runtime, simulation, rendering passes,
input routing and Lit editors used by WaterfallSim. It is an experimental
TypeScript package for bundlers. Each path in the export map is an entry
point. Some editors register custom elements on import. The host controls
startup, permissions, the page, media and worker lifetimes.

The simulator uses the public names in the package export map even between
Studio modules. Start with `scene/settings` for presets, `scene/dynamics` for
simulation, `graphics/renderer` for rendering and `controls/input-dispatcher`
for input routing. Prefix each path with `@waterfallsim/studio/`. The
smaller controls, document history and EQ live in `@waterfallsim/sdk`.
Check the export maps when upgrading these experimental packages together.

Install the matching archives with Lit 3.3.3, Three.js 0.187.0, esbuild,
TypeScript, @types/three and @webgpu/types. Use TypeScript Bundler resolution
with JSON modules and include `@webgpu/types` and `@waterfallsim/studio/assets`
in compilerOptions.types. Import `litStyles` from `@waterfallsim/studio/styles`
as an esbuild plugin. Load WGSL as text, .bin and .webp as files, and
.inline.webp as data URLs.

## WaterfallScript on a live host

The installed simulator implements `WaterfallScriptHost` from `@waterfallsim/sdk/script`. Use `connectWaterfallScript(element)` to read the catalog, invoke commands or start independent script sessions. No terminal needs to be open. The same catalog powers the in-app prompt and WebMCP.

For a custom Studio host, import `createWaterfallScript` from `@waterfallsim/studio/script`. Supply the existing `AgentHost` from `@waterfallsim/studio/automation/host` and a `ScriptContext`. Its `view()` reads the current tour clock, available tours, active motion and HDR limitations. `playback` uses the host’s tour controls. Supply an abort signal for the host lifetime.

```ts
import { createWaterfallScript, type ScriptContext } from '@waterfallsim/studio/script'
import type { AgentHost } from '@waterfallsim/studio/automation/host'

export function attach(host: AgentHost, context: ScriptContext) {
  const api = createWaterfallScript(host, context)
  return api.session().run('get_status().scene')
}
```

The host handles edits through its existing change, glide, scene, transport and history methods. The interpreter is loaded when a script session is requested. The command catalog and direct calls work independently.

## Draw a waterfall

```ts
import { Lab } from '@waterfallsim/studio/runtime'

const lab = new Lab()
lab.onError = reason => console.error(reason)
window.addEventListener('pagehide', () => lab.dispose(), { once: true })
void lab.start(document.querySelector('canvas')!)
```

Give the canvas a CSS width and height. Serve the development assets and
the terrain worker alongside it. The generated viewer demonstrates this.
Use one Lab per page. It shares landscape caches and browser preferences.
An independent offscreen renderer with isolated caches remains future work.

## Process a video frame

```ts
import { VideoEffects } from '@waterfallsim/studio/graphics/video-effects'
import { videoEffectDials } from '@waterfallsim/studio/scene/video-effects'

const pass = new VideoEffects(device)
const values = { ...videoEffectDials.defaults, vtMosaic: 60, vtPaint: 35 }
function draw(source: HTMLCanvasElement, output: GPUTexture, seconds: number) {
  device.queue.copyExternalImageToTexture({ source }, { texture: pass.input(output) },
    [output.width, output.height])
  const encoder = device.createCommandEncoder()
  pass.draw(encoder, output, values, seconds, false)
  device.queue.submit([encoder.finish()])
}
```

Supply a same-size canvas and a renderable output on the same device.
Call `pass.forget()` when switching sources and `pass.destroy()` when done.
The host owns the device and any camera tracks.

## Add a window to Apps

Load a host module after the simulator has defined `cascade-lab`. The
simulator implements `DesktopHost`. It starts with no extra tools installed.

```ts
import { html } from 'lit'
import type { DesktopHost } from '@waterfallsim/studio/ui/desktop'

const { desktop } = document.querySelector<DesktopHost>('cascade-lab')!
desktop.install({
  id: 'scratchpad', title: 'Scratchpad', width: 400, icon: 'list',
  view: () => html`<textarea aria-label="Text"></textarea>`,
})
await desktop.open('scratchpad')
```

Each unique ID identifies one movable, resizable window. Opening it again
brings it forward and expands it. Folding keeps the content mounted. Closing
removes the content and calls the optional `closed()` hook. Keep documents
outside the view if they should survive closing. Only install trusted code.

For your own Lit host, use `new Desktop(this, returnFocus)`, render
`desktop.windows()` and give the Apps button a popover with id `launcher`.
Import `appsButton` and `appsButtonStyles` from the same entry. Duet shows
how to use the standard orb, keyboard movement and window sizing with
three tools and no simulation.

The public `ui/desktop-window` entry owns the frame, keyboard movement,
folding, sizing and route controls. `ui/studio-window` extends that frame
with the instrument icon and registered app layout. A desktop host can
use the shared window behavior without loading the instrument directory.

## Reproduce the development project

In the WaterfallSim checkout run `npm run test:sdk:studio -- --keep`.
The printed folder has its own package-lock, SDK archives, editable host,
examples and static files. Run `npm run build` there to rebuild. Serve
`local/` over localhost or HTTPS. Open index.html for the simulator,
duet.html for the mixer desktop, waterfall.html for the viewer or
video.html for the video controls. The generated simulator also offers
Duet, Daybook, Signal desk and Pad Check from Apps.
