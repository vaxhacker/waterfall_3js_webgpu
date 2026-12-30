# WaterfallSim Studio

Studio provides the application runtime, simulation, rendering passes,
input routing and Lit editors used by WaterfallSim. It is an experimental
TypeScript package for bundlers. Each path in the export map is an entry
point. Some editors register custom elements on import. The host controls
startup, permissions, the page, media and worker lifetimes.

Use `@waterfallsim/sdk` on its own for smaller tools such as a note
editor or an EQ. Studio adds TypeScript source and assets. The application
shell and worker entry points belong to the host. To see how they fit
together, build the example host from both installed packages.

## Reproduce the development project

Use Node.js 20 or newer. If you set `TMPDIR`, choose a directory outside
the checkout. Run these commands at the root of a fresh WaterfallSim checkout.

```sh
npm ci --ignore-scripts
npm run test:sdk:studio -- --keep
```

After a successful build, change to the **Consumer project** directory
printed by the command. It contains `sdk.tgz`, `studio.tgz`, a lockfile,
editable source and the built site. Without `--keep` the check removes the
temporary project. Serve only its `local/` directory, for example with
`python3 -m http.server 8000 --bind 127.0.0.1 --directory local`.

Open `http://127.0.0.1:8000/` in a WebGPU browser. Choose **Apps → Daybook**
to verify that the generated host loaded the extra tools. If Daybook is
missing, choose **All**, clear the Apps filters and check that you served
this project's `local/index.html`. The simulator started by `npm run play`
in the checkout omits these tools.

- `examples/tools.ts` registers Daybook, Pad Check, Signal desk and Duet.
  They open `notes.html`, `input.html`, `video.html` and `mixer.html` in windows.
- `duet.html` has its own desktop, with the mixer, EQ and history.
- `waterfall.html` runs the viewer. Check `examples/waterfall/main.ts` for
  startup, scene changes and the still gallery fallback.

After editing the generated project, run `npm run build` from its root
in a second terminal and reload the page. Run `npm run check` there to
check types. Repeating the checkout command creates a new project with
fresh copies of the examples.

## Use Studio in your own app

Copy `sdk.tgz` and `studio.tgz` from the generated project into your app
directory and install them together. These versions match the example host.

```sh
npm install ./sdk.tgz ./studio.tgz lit@3.3.3 three@0.187.0
npm install -D esbuild@0.28.2 typescript@7.1.2 @types/three@0.187.0 @webgpu/types@0.1.74
```

If you only need the archives, run `npm run sdk:pack` and
`npm run sdk:studio` from the same checkout. Substitute the two printed
paths for `./sdk.tgz` and `./studio.tgz` above.

Use TypeScript Bundler resolution with JSON modules and include
`@webgpu/types` and `@waterfallsim/studio/assets` in `compilerOptions.types`.
Follow `build/host.mjs` in the generated project for the esbuild setup.
Import `litStyles` from `@waterfallsim/studio/styles` as a plugin. Load
`.wgsl` as text, `.bin` and `.webp` as files, and `.inline.webp` as data URLs.

Use public entries under `@waterfallsim/studio/`, including `scene/settings`
for presets, `scene/dynamics` for simulation, `graphics/renderer` for rendering
and `controls/input-dispatcher` for input routing. Check the export maps
when upgrading the packages together.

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
terrain worker alongside it over localhost or HTTPS. The generated viewer
uses `<meta name="terrain-worker" content="terrain-dev.js">` in its head.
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
void desktop.open('scratchpad')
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
