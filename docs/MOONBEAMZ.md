# Moonbeamz

Moonbeamz shapes the light of the moon. Open **Apps → Moonbeamz**, or search for a setting such as **Moonbow** or **Moon beams**.

[Orrery](STUDIO-MAP.md) places the moon and sets its size, phase and eclipses. Moonbeamz reads that moon and never moves it.

![Moonbeamz: an example waterfall under an enlarged moon, a fan of beams with two amber grips, and an ivory strip with the meter, the trim wheel and the Detail key](studio/moonbeamz.webp)

The glass shows an example waterfall, the same one over every scene. The moon above its lip is an enlarged drawing in the phase, tilt and shadow of the scene’s own moon. Every trim lights the example the way it lights the scene behind the window. When the scene has no moon, or it is below the horizon, the disc is gray and the falls lie in the dark.

## Try it

1. Load [Moon Crossing the Spray](https://thewaterfall.co/#p=159v3tq). The pale bow is already lit by the moon.
2. Open Moonbeamz and press the preset name on the glass. Choose **Silver Falls**.
3. Drag either amber diamond. Up is stronger, outward is wider.
4. Press a diamond, or **Detail**, for the edge, reach and shadow of the beams.

## Use it

- **Grips.** Drag **Moonlight**, **Mist**, **Moonbow** or **Glint** upward for more. Drag Moonlight sideways for its glow. The large moon is a grip as well. Hold Shift for fine movement.
- **Keys.** Press a grip and the strip below shows its settings. Drag a key, turn the wheel, use the arrow keys or press the digits to type.
- **Back.** Press the same grip, clear glass, **Back** or Escape.
- **Map.** Connect LFO **A** to **D** or the sidechain (**SC**) to the setting on the meter. Hold a button for its amount and range. The pin keeps the control in your favorites.
- **Presets.** The four prints show the sky, the beams and the halo of each setting over the example. **Plain** returns every trim to rest.
- **Orrery.** The readout at the top right is the moon of the scene. Press it for the figures. Each one opens the control that sets it.

The example has spray and a pool of its own, so it shows every trim. An amber line on the glass says when an effect cannot appear in your scene, and why.

## Controls

| Control | What it changes in the scene |
| --- | --- |
| Moonlight | Light on water, stone and leaves. Every other effect takes its strength from it. |
| Silver glint | The bright reflection alone. The even light stays the same. |
| Moon tone | The color of moonlight, its beams, glow, ring and bow. The disc keeps its own color. |
| Moon glow | A soft aureole around the disc. |
| Lunar ring | A ring in ice crystals. SunO))) sets its angle, width and color spread. |
| Moonbow | A bow in the spray opposite the moon. It needs **Spray rainbow** above zero. |
| Moon beams | Shafts in the air. They always point away from the moon. |
| Moonlit mist | How strongly the cloud of spray around the falls catches the beams. |
| Beam width | A few broad shafts or many narrow ones. |
| Beam softness | The blur between a shaft and the dark gap beside it. |
| Beam reach | How far the shafts carry across the picture. |
| Beam shadow | How much ridges, trees and falling water block them. |

The strip uses short names: **Tone**, **Glow**, **Halo** (lunar ring), **Spread** (width), **Edge** (softness), **Reach** and **Shadow**.

Moon phase and an eclipse are different things. A phase is the angle of the sunlight. In an eclipse the disc is fully lit from the front and the host’s shadow crosses it, with a copper umbra and a soft penumbra. The enlarged disc shows both from the same figures as the renderer. Its geography is always that of our own Moon, whatever surface Orrery uses.

## Which app owns what

This is the audit behind the move. Three controls came to Moonbeamz with their keys, saves, links and LFO routes unchanged. All others stay where they were.

| Settings | Owner before | Owner now |
| --- | --- | --- |
| `moonLight`, `moonShafts` | Orrery | **Moonbeamz** |
| `bowMoon` | Fluid → Water light & rainbows | **Moonbeamz** |
| `moonGlint` `moonWarmth` `moonCorona` `moonRing` `moonBeamWidth` `moonBeamSoftness` `moonBeamReach` `moonBeamShade` `moonBeamMist` | New | **Moonbeamz** |
| `moon` `moonX` `moonY` `moonPhase` `moonSpeed` `moonType` `worldSunHeight` `craters` `moonClearance` | Orrery | Orrery |
| `orreryMoon…` `orreryPhaseLock` `orreryShadow` `orreryTide` | Orrery | Orrery |
| `lunar…` and `orreryLunarTrack` (the Great Moon, a separate picture with its own light, halo and spill) | Orrery | Orrery |
| `bowGain` `bowVeil` `bowWidth` `bowChroma` and the other bow controls, shared with sunlight | Fluid → Water light & rainbows | Fluid → Water light & rainbows |
| `sky` `sunlight` `shafts` `ambient` `starlight` `shadows` `halo` `haloRadius` `haloWidth` `dispersion` and the other ice optics | SunO))) | SunO))) |
| `backdrop` `stars` `eclipse` (a painted sky) `aerialHaze` | SKYYB0X1000 | SKYYB0X1000 |
| `lampMist` `lampReach` `lampScatter` `lampTexture` and the three lamps | Beamz | Beamz |
| `mist` | Local Forecast | Local Forecast |
| `spray` | Fluid → Splash patterns | Fluid → Splash patterns |

The **Moonbow** recipe in Water light & rainbows still sets the moonbow together with the shared bow controls. It is a preset, not a second editor.

## How the light is made

There is no second light engine. `packages/waterfall-core/src/sim/moonlight.ts` reads the shared Orrery model and packs three vectors for the shaders. The beams use the same depth march as the sunbeams, the moonlit mist uses the same cloud as the spray rainbow, and the ring uses the same crystal profile as the solar halo.

The example on the glass is made of pictures this simulator drew of the former scene *Quiet Current*, once without a moon and once in moonlight. A small shader lights them with your trims and keeps the water falling.

At their defaults the new dials reproduce the constants that were in the shaders. Six matched 960 × 540 frames, three of them with moon beams on, are byte-identical before and after the change. The glow and the ring fade with the beams as the moon wanes, sets or enters the shadow.

On an RTX 4090 at 1920 × 1080, *Moon Crossing the Spray* with the moon in view was timed in five alternating runs of the old and new code on a busy machine. The middle run’s median GPU time was 5.70 ms before and 5.77 ms after, with or without beams, and 5.77 ms with beams, mist, glow and ring all on. The difference is one step of the timer and smaller than the spread between runs. There is no new render pass. Slower graphics hardware was not measured.

Not included:

- The moon casts no shadow map. Beams are blocked only by what is in the picture, so an object outside the frame cannot shade them.
- There is no separate balance control between shafts and reflection. **Moon beams** and **Silver glint** set the two sides.
