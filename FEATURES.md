# Cascade feature checklist

Checked features are implemented. The notes identify the model used and the remaining limits. See the [run guide](README.md) for controls and the quality budget.

## Simulation and interaction

- [x] **Waterfall and flow rate** — five overlapping streams, each made of three tessellated sheets with gravity-driven flight, wind and animated turbulence. Set flow to zero to stop the source.
- [x] **Different liquids** — water, honey, liquid metal, oil, plasma and magma. Switching liquids changes tint, density, viscosity, tension, optical index and absorption. Fictional liquids have artistic values.
- [x] **Surfaces and wetness** — mossy basalt, ice, sandstone, obsidian and chrome. A raster of the rock mesh supplies shoreline barriers, collision heights and slopes. Spray impacts leave wet marks that fade.
- [x] **GPU waves** — WGSL compute updates height, velocity, foam and moisture. A damped finite-difference wave equation, directional swell and a surface-tension term respond to gravity, viscosity, ripples and travel speed.
- [x] **Pour and toss** — click or hold to pour, click or flick to launch spray. Drops follow ballistic trajectories with drag, gravity and wind. Impacts disturb the pool.
- [x] **Stone skipping** — drag to aim. A spin- and speed-dependent lift threshold, viscous losses and diminishing rebound determine successive skips. Live math reports the count.
- [x] **Buoyancy** — drop cork balls and adjust density, drag and uplift. The immersed fraction is estimated relative to the mean free surface.
- [x] **Freeze and inspect** — independently move, zoom or orbit the camera while paused. B targets the highest interactive drop when present. Six time scales cover 0.05× to 2×. Period advances one 120 Hz tick.
- [x] **Alternative spaces** — low-gravity floating rocks in Orbit, twisted geometry and circulating forces in Vortex, and mirrored periodic boundaries in Klein bottle mode. The latter changes the topology of the pool and trajectories, with a visual bend for the scene. It skips ordinary rock collision boundaries to allow wraparound.

## Rendering

- [x] **PBR lighting** — GGX highlights, geometric masking, Schlick Fresnel, roughness, metal response, wet rock shading and directional shadows.
- [x] **Reflections** — a planar mirrored camera pass, perturbed by surface normals, plus procedural sky reflections.
- [x] **Ray tracing and refraction** — Snell refraction, depth-buffer ray marching with four refinement steps, and entry and exit refraction for interactive droplets. Offscreen information is limited. The entire scene is not path traced.
- [x] **Depth absorption** — per-channel Beer–Lambert transmission from reconstructed scene depth with a tinted scattering approximation.
- [x] **Multiscale normals** — wave-field gradients supply the large slopes. Finer moving texture bands add small ripples, especially at shorelines and under the falls.
- [x] **Foam, mist, spray and caustics** — impact foam, depth-based edge foam, procedural spray, atmospheric haze and animated light patterns on the riverbed. The caustics are procedural.
- [x] **Lighting and finishing** — daylight, sunset, moonlight and nebula skies, sun direction, depth-based ambient occlusion, light shafts, HDR bloom, exposure, vibrance, tone mapping, dithering and FXAA.
- [x] **Tessellation and diagnostic views** — adjustable grid density, sheet subdivision and spray count. Switch between physical shading, normals, wave height and water depth.
- [x] **4K, 8K and 16K controls** — render resolution is bounded by the GPU texture dimension. The live readout shows actual dimensions. Extreme modes depend on GPU memory and browser canvas limits.

## Controls and code

- [x] **Seven presets** — Emerald Falls, Golden Hour, Lunar Tide, Mercury Loop, Event Horizon, Caldera and Alien Spring.
- [x] **Live parameters** — 28 sliders plus material, environment, detail, shading, resolution and effects selectors. Presets reset scene settings while preserving resolution and quality. Geometry seeds, numerical caps and shader coefficients remain source-level settings.
- [x] **Visible math** — live wave plot, wave speed, Courant number, grid size, corrected fall time, reflectance, red-channel transmission and object counts.
- [x] **Browser features** — pointer and touch controls, pinch zoom, keyboard shortcuts, fullscreen, optional synthesized stereo waterfall audio, clean PNG capture and interface hiding.
- [x] **TypeScript, Three.js, WebGPU and Lit** — strict compiler settings, reusable custom elements, Three.js math and geometry, custom render and compute passes. Lit and Three.js are the only runtime packages.
- [x] **Test suite** — Node tests for integration, parameter ranges, stability, optics, camera picking, resource limits, impacts, collision, buoyancy, skipping and topology. The Chrome test exercises the built application and desktop and mobile layouts.

## Verified in this workspace

- [x] Strict TypeScript check and production build
- [x] All 12 automated physics and configuration tests
- [x] Chrome using SwiftShader, including the Lit controls, pausing, stepping, mobile layout and PNG download
- [x] All seven presets rendered with Dawn on software Vulkan
- [x] Ultra stills at 3840 × 2160, 7680 × 4320 and 15360 × 8640 using the same render pipelines with an offscreen output texture. See the [4K](renders/Emerald-Falls-4K.webp) and [16K](renders/Emerald-Falls-16K.webp) frames.

## Fidelity and validation limits

- [ ] **Full volumetric fluid dynamics** — the pool is a height field and the falling water is a sheet and particle model. There is no volume-conserving 3D pressure solve. A single bed height cannot resolve caves or overhangs.
- [ ] **Full-scene hardware ray tracing** — the renderer uses screen-space rays, analytic droplet interfaces and planar reflections. It has no hardware BVH or RTX-specific path.
- [ ] **General curved-space physics** — the topology and force fields are specific to the supplied spaces. Camera and local lighting calculations use Euclidean geometry.
- [ ] **RTX 4090 benchmarking** — desktop GPU frame rates, browser presentation and PNG capture at 16K remain untested. The 16K still used an offscreen texture.
