# Cascade

**[Launch Cascade on GitHub Pages](https://vaxhacker.github.io/waterfall_3js_webgpu/)** · [Source on GitHub](https://github.com/vaxhacker/waterfall_3js_webgpu)

A real-time waterfall playground built with strict TypeScript, Three.js, WebGPU and Lit.

[4K render](renders/Emerald-Falls-4K.webp) · [16K render](renders/Emerald-Falls-16K.webp) · [Frozen splash](renders/Frozen-Splash.webp) · [Event Horizon](renders/Event-Horizon.webp) · [Feature checklist](FEATURES.md)

![Emerald Falls rendered in Cascade](public/preview.webp)

## Run

Use a current desktop browser with WebGPU and hardware acceleration enabled. Use Node 20 or newer for development.

```sh
npm ci --ignore-scripts
npm run play
```

Open [Cascade on localhost](http://127.0.0.1:5173/). For an offline build, run `npm run build` and open `dist/index.html` in Chrome. For deployment, serve the contents of `dist` over HTTPS. All assets are local. If WebGPU cannot start, the app shows a static render with a diagnostic.

## Try this first

1. Select **Splash**, flick upward across the pool, and press **B** while the droplets are airborne. The camera centers on the highest droplet and begins a slow orbit. Scroll to fly closer.
2. Select **Orbit** and drag to take over the camera. Press **.** to advance 1/120 second at a time. **R** returns to the wide shot and **Space** resumes the simulation.
3. Select **Skip** and drag from the near edge toward the falls. Open **Live math** to watch the bounce count. Increase stone spin or switch to honey and repeat.
4. Open **World** to switch the bed to glacial ice, lower gravity, or bend the gorge. The preset chooser at the top cycles through seven scenes.
5. In **Render**, choose **4K** and **Ultra**. Press **C** to save a clean PNG. **H** hides the interface. A minimum of 3840 pixels on the longest axis requires a device that supports a texture that large.

| Control | Action |
| --- | --- |
| 1–5 | Orbit, Pour, Splash, Skip, Float |
| Click or drag | Use the selected tool. Hold Pour for a continuous stream |
| Alt + drag or middle drag | Orbit with any tool selected |
| Shift + drag or right drag | Pan |
| Wheel or pinch | Zoom |
| Space / period | Play or pause / one physics tick |
| B / R | Freeze and orbit / recenter |
| [ / ] | Previous / next preset |
| M / H / C | Live math / toggle controls / save a PNG |
| ? / Escape | Open / close shortcuts |

On narrow screens, tap the Cascade symbol for camera, sound, fullscreen and visibility controls. Tap **Simulation** to open the inspector. To change material properties independently, select a liquid first and then adjust the sliders.

## Graphics budget

| Detail | Wave grid | Ribbon divisions per side | Procedural spray instances | Planar reflection |
| --- | ---: | ---: | ---: | --- |
| Low | 128² | 44 | 2,600 | One third per axis |
| High | 256² | 88 | 8,500 | Half per axis |
| Ultra | 512² | 152 | 24,000 | Full to 4499 px wide, then half per axis |

The app requests a high-performance adapter. Auto uses the device pixel ratio, except on Low where it caps the long edge at 1100 pixels. High is the normal starting point. Fallback software adapters start on Low. Changing mesh detail rebuilds the wave field. User interaction supports up to 4,096 additional bodies.

Resolution is independent of mesh detail. At 16∶9, 4K, 8K and 16K request 3840 × 2160, 7680 × 4320 and 15360 × 8640. Other aspect ratios preserve framing. The actual dimensions are shown at lower left. The device texture limit clamps the selected size. Memory and browser canvas limits still apply. At 16K, two half-float buffers and one 32-bit depth buffer alone require about 2.47 GiB. If the device runs out of memory, reload to return to Auto. Start at 4K and increase the resolution while watching the live frame rate.

## Implementation

- Three.js supplies cameras, projection and inverse transforms, pointer picking, vectors, and the polyhedra that form the gorge. The renderer in [src/gpu](src/gpu) sends these directly through native WebGPU pipelines and WGSL.
- [Simulation](src/sim/dynamics.ts) integrates interactive bodies at a fixed 120 Hz. Height samples from [the triangulated bed](src/sim/terrain.ts) drive collisions and feed the GPU boundary conditions. Drops add impulses and wet marks. The physics clock is independent of the camera clock.
- [The compute kernel](src/gpu/waves.wgsl) advances height, vertical velocity, foam and moisture on two alternating grids. The interior approximates ηₜₜ = c²∇²η − γηₜ plus a short-range dispersive correction and localized forcing. The solver substeps until cΔt/Δx ≤ 0.6. The Klein bottle identifies the horizontal edges and reverses the tangent coordinate at the vertical seam.
- [Falling sheets](src/gpu/falls.wgsl) use a flight-time parameter, gravity, seeded turbulence and advected noise. The pool combines computed gradients, directional waves and fine normal perturbations. [Refraction](src/gpu/pool.wgsl) follows Snell's law, marches against scene depth and attenuates each channel using exp(−σd). Droplets use two analytical sphere interfaces. Rays outside the view have limited scene information.
- [Parameters and presets](src/sim/settings.ts) define the units, ranges, material defaults and initial states. [Lit elements](src/ui) expose them to the inspector. Settings and captures stay local.

## Verification

```sh
npm run check
npm test
npm run build
npm run test:browser
```

The browser test requires a locally installed Google Chrome. It launches an isolated headless profile with SwiftShader, tests the built application, and saves desktop and mobile screenshots in `.cache/`. Software Vulkan can take a minute or more. The app itself doesn't require a running Node process after a production build.
