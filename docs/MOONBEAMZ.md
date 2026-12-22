# Moonbeamz

Moonbeamz shapes the light of the moon. Open **Apps → Moonbeamz**, or search for a setting such as **Moonbow** or **Moon beams**.

[Orrery](STUDIO-MAP.md) places the moon and sets its size, phase and eclipses. Moonbeamz reads that moon and never moves it. If the picture says **No moon** or **Below horizon**, the link beside those words opens the control that brings it back.

![Moonbeamz over a full moon: the observation window, telemetry, effect lamps and two banks of dials](studio/moonbeamz.webp)

## Try it

1. Load [Moon Crossing the Spray](https://thewaterfall.co/#p=159v3tq). The pale bow is already lit by the moon.
2. In **Apps → Orrery → Moon**, move the moon into view.
3. In Moonbeamz, choose **Through the canopy**. Drag **Moon beams** in the picture, then **Moonlit mist**.

Every grip in the picture has a dial below it. Focus a grip and use the arrow keys for small steps.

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
| Reach | How far the shafts carry across the picture. |
| Shadow depth | How much ridges, trees and falling water block them. |

The lamps under the picture say whether each effect reaches the scene. An amber lamp has a value but cannot appear, and names the reason. Press a lamp to go to its dial.

Moon phase and an eclipse are different things. A phase is the angle of the sunlight. In an eclipse the disc is fully lit from the front and the host's shadow crosses it, with a copper umbra and a soft penumbra. The picture draws both from the same figures as the renderer. It is a diagram: sizes and spacing are not to scale, and it shows the moonbow in the same view as the moon.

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

There is no second light engine. `src/sim/moonlight.ts` reads the shared Orrery model and packs three vectors for the shaders. The beams use the same depth march as the sunbeams, the moonlit mist uses the same cloud as the spray rainbow, and the ring uses the same crystal profile as the solar halo.

At their defaults the new dials reproduce the constants that were in the shaders. Six matched 960 × 540 frames, three of them with moon beams on, are byte-identical before and after the change. The glow and the ring fade with the beams as the moon wanes, sets or enters the shadow.

On an RTX 4090 at 1920 × 1080, *Moon Crossing the Spray* with the moon in view was timed in five alternating runs of the old and new code on a busy machine. The middle run’s median GPU time was 5.70 ms before and 5.77 ms after, with or without beams, and 5.77 ms with beams, mist, glow and ring all on. The difference is one step of the timer and smaller than the spread between runs. There is no new render pass. Slower graphics hardware was not measured.

Not included:

- The moon casts no shadow map. Beams are blocked only by what is in the picture, so an object outside the frame cannot shade them.
- There is no separate balance control between shafts and reflection. **Moon beams** and **Silver glint** set the two sides.
