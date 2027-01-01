# WaterfallCore Studio

Studio provides the application runtime, simulation, rendering passes,
input routing and Lit editors used by WaterfallSim and WaterfallMusic. It is an experimental
TypeScript package for bundlers. Each path in the export map is an entry
point. Some editors register custom elements on import. The host controls
startup, permissions, the page, media and worker lifetimes.

Use `@waterfallsim/sdk` on its own for smaller tools such as a note
editor or an EQ. Studio adds TypeScript source and assets. The simulator shell is available at
`@waterfallsim/studio/app/launch`. WaterfallCore selects this entry from the
[product manifest](../../../products/waterfallsim/product.json). The [product builder](../README.md) supplies
the worker entry points. The example below shows how a low-level host can
also supply its own workers.

## Reproduce the development project

Use Node.js 20 or newer. If you set `TMPDIR`, choose a directory outside
the checkout. Run these commands at the root of a fresh WaterfallSuite checkout.

```sh
npm ci --ignore-scripts
npm run test:sdk:studio -- --keep
```

After a successful build, change to the **Consumer project** directory
printed by the command. It contains `waterfallsim-sdk.tgz`, `waterfallsim-studio.tgz`, a lockfile,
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
- Apps also includes WaterfallMusic, MapSimulator and Phosphor. Open them
  directly at `waterfallmusic.html`, `map.html` and `phosphor.html`.
- `duet.html` has its own desktop, with the mixer, EQ and history.
- Open `calculator.html` for CalculatorSimulator or `controls.html` for Gradient Press.
- `waterfall.html` runs the viewer. Check `examples/waterfall/main.ts` for
  startup, scene changes and the still gallery fallback.

After editing the generated project, run `npm run build` from its root
in a second terminal and reload the page. Run `npm run check` there to
check types. Repeating the checkout command creates a new project with
fresh copies of the examples.

## Use Studio in your own app

Copy `waterfallsim-sdk.tgz` and `waterfallsim-studio.tgz` from the generated project into your app
directory and install them together. These versions match the example host.

```sh
npm install ./waterfallsim-sdk.tgz ./waterfallsim-studio.tgz lit@3.3.3 three@0.187.0
npm install -D esbuild@0.28.2 typescript@7.1.2 @types/three@0.187.0 @webgpu/types@0.1.74
```

If you only need the archives, run `npm run sdk:pack` and
`npm run sdk:studio` from the same checkout. Substitute the two printed
paths for `./waterfallsim-sdk.tgz` and `./waterfallsim-studio.tgz` above.

Use TypeScript Bundler resolution with JSON modules and include
`@webgpu/types` and `@waterfallsim/studio/assets` in `compilerOptions.types`.
Follow `build/host.mjs` in the generated project for the esbuild setup.
Import `litStyles` from `@waterfallsim/studio/styles` as a plugin. Load
`.wgsl` as text, `.bin` and `.webp` as files, and `.inline.webp` as data URLs.

Use public entries under `@waterfallsim/studio/`, including `scene/settings`
for presets, `scene/dynamics` for simulation, `graphics/renderer` for rendering
and `controls/input-dispatcher` for input routing. Check the export maps
when upgrading the packages together.

If your 1.28 host builds a complete `Settings` object by hand, add
`avenue: null` to leave all strips unassigned. Hosts that start from
`defaults` in `@waterfallsim/studio/scene/settings` already have that value.

## Offer WaterfallScript and WebMCP

The simulator imports `offerTools` from `@waterfallsim/studio/automation/register`
for a scene host. Its dispatcher owns scene permissions and loading. For an
independent app, use `appAutomation`, `command`, `offerPage` and `scriptPanel`
from [Core](../sdk/README.md#waterfallscript-and-webmcp). Studio exposes the
same functions, including `registerTools`, through `@waterfallsim/studio/automation/app`.

The public `@waterfallsim/studio/scene/waterfall-script` entry re-exports
`@waterfallsim/sdk/script/runtime`. A value created by either entry passes
the same `instanceof Fields` test. Install the matching Core archive once.
See the [example command guide](../../../docs/architecture/SDK-PLAN.md#one-automation-path-for-the-examples)
for the standalone console, remote requests and script examples.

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

## Add Performance to a canvas app

Phosphor in `examples/phosphor` uses the same meter, tab strip, profile
controls and frame timing tools as the simulator. The standalone dialog
accepts a display controller and needs no Lab. Import the elements once.

```ts
import { html } from 'lit'
import { DisplayControl } from '@waterfallsim/studio/scene/display-control'
import '@waterfallsim/studio/ui/action'
import '@waterfallsim/studio/ui/performance'
import type { StudioPerformance } from '@waterfallsim/studio/ui/performance'

let dirty = true
const display = new DisplayControl(() => { dirty = true }, 'my-app.display.v1')
function controls(root: ShadowRoot) {
  return html`
    <flow-action symbol="meter" variant="glass" label="Performance"
      @click=${() => root.querySelector<StudioPerformance>('studio-performance')?.open()}>
    </flow-action>
    <studio-performance .display=${display} renderer="Canvas 2D"></studio-performance>`
}
```

Give the canvas a CSS size and `object-fit: contain`. Call this from the
host's animation loop. Pass the starting timestamp and the rendered canvas
to record each completed submission. Call `display.suspend()` on a pause
or a visibility change to exclude the gap.

```ts
function draw(now: number, canvas: HTMLCanvasElement, paint: () => void) {
  if (!dirty && !display.allow(now)) return
  dirty = false
  const start = performance.now()
  const { width, height } = display.dimensions(canvas.clientWidth, canvas.clientHeight, devicePixelRatio)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  paint()
  display.submit(now, start, canvas)
}
```

Use `display.limits.quality` to set draw detail. If an effect runs at a
different size, set `display.effects` to its dimensions or an empty string
when bypassed. Pass false as the fourth argument to `submit` to record a
frame without adapting to its timing, for example during reduced motion.
Omit the storage key for session-only preferences. The optional Detect
button requests an adapter, never a GPU device. The dialog measures the
host workload. The simulator supplies its own score and graphics extensions
through `performanceScreen` and `PerformanceSettings`.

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

### Choose the Apps artwork

Set the image URLs for this desktop only. Prefer packaged images or data
URLs for offline hosts. A missing tile uses the glass image. A failed image
loads the built-in design. Assign `undefined` to restore it explicitly.

```ts
import type { OrbArtwork } from '@waterfallsim/studio/ui/desktop'

const artwork: OrbArtwork = { glass: './mark.svg', tile: './tile.svg' }
desktop.artwork = artwork
```

WaterfallSim forwards the desktop artwork to its Apps button. A standalone
Lit host passes `{ theme, artwork: desktop.artwork }` to `appsButton` as
the third argument. Existing calls with a theme string still work. Both
forms keep the button, its accessible name, focus and keyboard handling.

## Install KEYBINDINGZ

The host supplies a stable namespace, names, default routes, controller
programs and callbacks for its own commands and dials. Declare commands
such as `@play` and dials such as `@level`. A route uses `@play` directly,
`+@level` for forward or `-@level` for reverse. See
`packages/waterfall-core/music/waterfallmusic/index.ts` for a complete implementation.

```ts
import { Devices, type ControllerHost } from '@waterfallsim/studio/controls/devices'
import { connectControllers } from '@waterfallsim/studio/controls/input-dispatcher'
import { controllerApp } from '@waterfallsim/studio/ui/controller-studio'
import type { Desktop } from '@waterfallsim/studio/ui/desktop'

export function installInputs(desktop: Desktop, host: ControllerHost) {
  const inputs = new Devices(host)
  inputs.restore()
  desktop.install(controllerApp(inputs))
  const disconnect = connectControllers(inputs)
  return { inputs, disconnect }
}
```

Install one dispatcher per page. Call the returned disconnect function
at teardown. The MIDI input button requests permission only on demand.
For a custom permission button call `inputs.midi.connect()` from its click
handler. The adapter handles hotplug and ignores system-exclusive messages.
A native host can enqueue packets with `inputs.midi.enqueue(port, bytes)`.
MIDI, gamepad and keyboard go through the same Learn, Test, routing and
controller actions. Leave motion and hardware feedback to capable devices.

Use `inputs.describe()` for a JSON-safe catalog of commands, dial ranges,
values, bindings and revision. Pass that revision to
`inputs.editBindings(edits, revision)` for atomic updates. A MIDI source
has the form `midi:port:channel:cc74` or `midi:port:channel:note60`, with
one-based ports and channels. The public helpers in `@waterfallsim/sdk/input`
validate and label these sources. Use `midiSamples` from
`@waterfallsim/studio/controls/midi-input` for pure decoding.

## Navigation in Apps

The WaterfallMusic host calls `launcherOnly(element, signal)` from
`@waterfallsim/studio/ui/events` before mounting. Shared editors use
`appLinks(this)` to check whether to show a cross-app action or keep
its status in place. Connect navigation handlers directly to the
launcher. A request from an instrument must leave the current window,
the transport and the mix alone. The public host API remains available
for a custom launcher or global controller binding.

### Reveal a control in a newly opened app

Use a typed Lit `createRef` for an editor in your own template. Its
methods remain public even if the editor changes its internal markup.
Pass a callback to `Desktop.open` when the action needs the mounted
window. A more recent request takes precedence, even in the same window.

```ts
await desktop.open('levels', async current => {
  const panel = levels.value
  if (!panel) return
  await panel.updateComplete
  if (current()) panel.focus()
})
```

The callback runs once the requested window has opened and unfolded.
Check `current()` again after asynchronous work. It becomes false when a
different window takes focus, another request supersedes this one, the
window is closed, folded or hidden, or the host leaves the page.

## Share the preset editor with another host

Use `presetEditor` and `presetActions` from `@waterfallsim/studio/ui/preset-editor`.
The host renders both templates, tracks the pending `PresetEdit` and supplies a library
with `save`, `rename` and `remove`. `capture` reads the current setup only on an explicit
Save or confirmed Update. `done` and `error` receive messages for a local status region.

For a JSON bank, `storedPresets` from `@waterfallsim/sdk/presets` accepts a storage key,
a decoder and optional factory names. Waterfall's `AppPresetLibrary` instead adapts each
app's file format with `PresetLibrary`. The same form works with both. The Donut example
uses the public controls in `@waterfallsim/donut/preset-browser`.

`numberInput` from `ui/number-field` provides the numeric editor used by `numberField`
when the caller supplies its own layout. Give it a name or an enclosing label.
`downloadText` from `ui/json-files` accepts an explicit filename for JSON or CSV exports.
