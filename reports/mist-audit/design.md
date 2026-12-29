# Design review | Can people find the mist they can see?

WaterfallSim main a24b9edfb. This is a source and settings-search audit. The proposed interactions and checks below have yet to be tested with users.

**Try a source guide inside DRYFT first.** Put a “Mist & fog” shortcut to it beside Visibility in Local Forecast and beside the drop controls in Waterfall Designer. The question to answer is “Where is this white patch coming from, and what would move it?” A third place to set wind would leave that question open.

## Where the current workflow breaks

Suppose you see wisps near the bend, type “mist drift” and pick the first match. You can end up moving gaps in the rainbow. The setting really is named Mist drift. The problem is that its name makes sense only inside its original panel.

These are results from the unscoped settings search on this revision. Scene, tags and folder scope can change Explorer’s results (src/ui/settings-explorer.ts lines 514–534).

| Query | What comes back | Suggested change |
|---|---|---|
| mist | 49 matches. Impact mist ranks 24th and Rising plume 42nd. | Offer shortcuts grouped by source ahead of the full list. |
| fog | 48 matches. Fog machine ranks 12th and Ground fog 22nd. | Separate generated puffs from a low bank. |
| mist drift | Rainbow bowTravel precedes Forecast mistDrift. | Qualify both labels with the affected layer and unit. |
| mist opacity | DRYFT mistOpacity spans 0–1 and WHITEWATER plumeDensity spans 0–2. | Label them “Impact billows” and “Rebound and plume” in results. |
| crest mist | No matches. Both “impact mist” and “ground fog” find a single setting. | Route crest, lip and bend to an explanation of available effects. Never silently redirect them to pool impact. |

The rainbow’s Mist placement group edits bow fields (src/ui/water-light.ts lines 61–73, src/sim/water-light.ts lines 160–168). Ground haze in Textures thickens low haze around rocks. It can resemble DRYFT’s Ground fog in a still image. Keep it under appearance in the guide (src/sim/config/effects.json line 30, src/ui/setting-locations.ts lines 27 and 69).

## Reuse the route that already exists

Weather opens Local Forecast. Its controls edit saved peaks while the display follows live conditions. Keep Wind & gusts and Visibility there. Show the current value alongside the peak in the guide, especially during a weather cycle (src/app-titles.ts line 9, src/ui/config/titles.json line 43, src/ui/local-forecast.ts lines 45–83).

DRYFT has a promising starting point. From Impact mist, the Waterfall button opens Sources. If the water is frozen, stopped or behind a closed gate, it offers the relevant control in Icicle, Waterfall Designer or HEADWORKS. Air already links to scene wind. The internal Explorer lists other sources, but its “Liquid spray” shortcut says “Waterfall” even though spray lives in Fluid › Splash patterns. Its general setting jump can also open Splash through the fallback mapping. Show the actual destination and reuse this mechanism for Rising plume in Fluid › Real falls › Mist, rebound spray in WHITEWATER and machine fog in Motion › Wind & fog machines (src/ui/dryft-station.ts lines 17–22 and 112–165, src/ui/dryft.ts lines 138–142, src/ui/setting-locations.ts lines 133–163 and 772).

Waterfall Designer can explain the launch and flight of the water. Its Mist halo and Crosswind programs change nozzle settings. Choosing Crosswind changes jet aim without changing scene wind. Encascada illustrates how piece size changes falling speed with drag. Use it for “Why do small drops separate?” Keep the answer to “What is happening here now?” tied to the running scene (src/ui/designer-glass.ts lines 10–40, src/ui/designer-programs.ts lines 127–145, src/ui/encascada/models/falling-model.ts lines 42–66).

## The smallest useful change

1. Expand Sources with rows for the lip and falling sheet, pool impact, ground fog, and background atmosphere. Keep machine fog and optical effects in a separate group. Give each row an explanation and a single jump to the existing dial. Until the simulation distinguishes a crest source, label it “No separate crest estimate.”
2. Show configured amount, live estimate and why a layer may be invisible. DRYFT already distinguishes closed, blocked, fading and live. Its CPU estimate excludes fans and camera effects. A positive count cannot guarantee visible spray. Flag replacement by the Real falls plume where applicable (src/sim/mote-layers.ts lines 63–96, src/sim/mote-air.ts lines 53–57, src/gpu/renderer.ts lines 2150–2157 and 2885–2891).
3. Reuse the existing jump and focus behavior. Registering another app with the same keys could redirect existing jumps because later registrations overwrite the owner map (src/ui/instrument-catalog.ts lines 28–39, src/ui/setting-place.ts lines 20–51).

Keep this guide read-only. DRYFT Reset restores particle defaults across layers. Mix All can light a campfire. Neither is a safe way to isolate a plume (src/ui/dryft-station.ts lines 147–154, src/ui/dryft.ts lines 173–180). If temporary isolation proves necessary, mask the rendered layer only while held.

App presets capture their own keys with specific exceptions such as Forecast’s air temperature. For a comparison spanning apps, use the existing A/B decks. Editing stops the fade and updates the active deck. Share links include the scene patch, camera, clock, air motion and optional mix. They omit some transient bodies, so compare settings and overall behavior without requiring identical spray particles (src/ui/app-presets.ts lines 32–63 and 98–127, src/sim/crossfader.ts lines 268–272, src/sim/share.ts lines 141–161).

## Decision test

On phone and desktop, ask someone to reverse wind while preserving rainfall, thin pool spray while retaining ground fog, and explain why moving rainbow drift leaves the waterfall unchanged. Record wrong controls opened and whether they can return to the same scene. Check that opening the guide leaves both decks and preset captures unchanged. Extend the ownership assertions in tests/dryft.test.mjs lines 66–79.

A dedicated app earns its place if people repeatedly need to draw multiple banks, trace wind through terrain or compare predicted paths at several points while editing. Those tasks need a shared spatial view. The current navigation problems can be addressed inside the existing tools.
