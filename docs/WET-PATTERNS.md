# Wet patterns

Open **World → Wet patterns** on the waterfall. Choose **Dividing cells** and watch the damp stone beside the pool for a few seconds. In **World → Weather & storms** try **Drizzle** with rain at 45% to carry the pattern up the rock. **Fine outlines**, **Lava channels** and **Off** also change only the picture.

![Wet stone next to the waterfall. Tide lace grows turquoise cells, Orchid ink traces purple outlines and Kiln glaze fills in the pattern with orange](media/chemical-film.webp)

## Play the growth

Open **Pattern music** for a picture, instruments and editable links together. Choose a study, then **Open Mixer → Enable audio** to listen. The picture and scene sensors also work in silence.

| Study | Music or water drives the picture | Growth plays the sound |
| --- | --- | --- |
| **Tide lace** | Impact pressure brightens turquoise spots. A strong impact feeds new cells. | Coverage opens the low-pass filter. A new front plays the next bass note. |
| **Orchid ink** | Reversed grains change glow, feed and the color of the rim. | Coverage moves the playhead. New fronts send notes into the echo. |
| **Kiln glaze** | Splash in the pool. Impacts brighten the rock and seed orange channels. An optional bass input nudges the feed. | Coverage lengthens percussion. New fronts advance the bass. |

The studies leave the master level, current input and existing pink routes alone. **Undo study** restores the earlier picture, instruments and links while keeping hand-edited values. Editing the routing directly or loading a scene ends that undo history.

To play the film yourself, start with a picture-only look and choose a track in **Sound → Audio input & sidechain**. Open the waveform beside **Seed pulse**, tap the pink dot, then hold it or press **↓** to choose **Bass**. Try **Pattern level** on a filter and **Pattern trigger** on **Synth level**. The positive trigger advances the bass sequence. Both signals also work as **Bus glue** keys. Adjust **Scene trim**, **Scene threshold** and **Retrigger delay** in **Scene followers & triggers**. See [input and route controls](audio/MULTIBAND.md).

## Shape the film

- **Pattern growth** follows the water clock. Zero holds the shape while you change color and light. **Pattern cell size** scales the same film on the rock.
- **Pattern feed** replenishes substrate. **Pattern loss** removes activator. Start at 0.0367 and 0.0618 with substrate and activator diffusion at 1 and 0.5. Move feed by a few thousandths and let the new shapes develop. High loss can clear the film.
- **Reset pattern** regrows the current seed without restarting water or music. **Next seed** changes the layout. Map **Seed pulse** for accents without restarting the field.
- **Moisture threshold** favors wetter surfaces. **Pattern height**, **Rock coverage** and **Masonry coverage** limit where the color appears. If the surface has dried out, raise **Wetness**, lower the threshold and reset.
- **Pattern contours** slides from filled cells to thin outlines. Choose core and rim hues independently. **Pattern relief** tilts the shading normal along cell edges while the rock keeps its shape. At zero **Pattern glow** the pigment takes its light from the scene.

Try **The All-Night Substation** with **Drizzle** at 45% rain and **Orchid ink**. Set Rock coverage to zero and Masonry coverage to 100%. Look for purple channels winding around the concrete below the warm windows. Swap those two values to move them to the boulders.

## What gets measured

Each deck runs a periodic two-dimensional Gray–Scott field. During an A/B scrub the nearer stage supplies the shared scene detector. The [nine-point stencil and reaction terms](https://www.karlsims.com/rd.html) evolve substrate A and activator B. Each update uses a step of 0.9 and clamps both concentrations to the unit interval.

```text
ΔA = 0.9 [D(A) ∇²A − AB² + F(1 − A)]
ΔB = 0.9 [D(B) ∇²B + AB² − (F + k)B]
```

Splash from the wave grid adds to feed. Dry areas raise loss. A pulse adds activator at seeded pores. The shader projects the field along three world axes and checks local moisture and height on the stone. **Live equations → Weather** shows tile width, growth target, diffusion ratio and base loss.

**Pattern level** follows coverage at 1,024 points in the film, scaled by the mix. **Pattern trigger** catches new growth at 32 sites. A site fires above 0.29 and rearms below 0.14. The pickup follows the chemistry independently of camera position. Zero wetness, zero mix or closing both material masks silences it. An armed pickup reads a 12-byte summary at most 12 times per simulation second. Close crossings can share a single accent.

At normal speed the target is 120 updates per simulation second. Each draw caps work at 16 updates on High or Ultra (192 × 192 cells), 8 on Low (96 × 96), or 4 in a thumbnail (64 × 64). Slow frames can slow growth. Photo samples share the frozen live film. Saves and shared links carry the seed, dials and routes. Loading them or switching grid size starts a fresh field. A plain zero mix releases the field. A mapped mix can hold it through silent beats.
