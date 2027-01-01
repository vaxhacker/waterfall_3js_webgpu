# Make every WaterfallSim control explain itself and open in the right place

**Use one description per setting and one binding per way to edit it.** The binding tells a person where they are, which value they are changing and why it may have no effect right now. Search, Favorites, a rotary dial, a graph point and an exact value editor should agree. Keep the existing compact panels, controls, event handlers, save format and pin IDs.

Start with three fixes. Stop offering jumps that cannot land, explain inactive controls where people encounter them, and make common queries match the words on screen. The work below is a proposal based on the working tree on 20 December 2026. It changes no application behavior.

## What the current checks establish

I bundled the model in memory with the same esbuild technique as [the parameter tests](../tests/parameters.test.mjs). I enumerated `defaults`, joined the numeric controls, choices and switches, then compared `advice`, `assignable`, `searchPaths`, the generated locations and insert ownership. For search examples I called `searchSettings(query, defaults)`. All five tests in `node tests/parameters.test.mjs` passed. These are model and source checks. The browser traversal was not run for this study.

| Measured in this checkout | What it establishes |
| --- | --- |
| 4,594 keys in `defaults` | 4,587 scalar fields and seven structured values. The scalars comprise 4,492 numbers, 40 choices with 352 option entries, and 55 switches. |
| 4,587 labels and nonempty hints distinct from their own labels | Every scalar has text. 29 labels name more than one field, covering 59 keys. “Channel width” can mean a river or a lightning bolt. |
| 4,357 assignable numbers | 135 exclude direct modulation. Use [`assignable`](../packages/waterfall-core/src/sim/destinations.ts) for routing and [`canMap`](../packages/waterfall-core/src/sim/macros.ts) for macro targets. The eight macro faders can receive routes but cannot target one another. |
| 1,544 numbers have an empty unit suffix | 396 of these span 0 to 1 in steps of 1. Audit their meanings, including bypass and enable states. Counts, blends and dimensionless values need distinct formats. |
| 293 fields with explicit `synonyms`, including 207 Color grade fields | There are also 10 `startingControls` entries. Labels, options, keys and paths already provide other terms. Alias counts alone cannot measure search quality. |
| 4,833 distinct field and search path pairs | The full path plus label ranks first for each. 234 fields have multiple paths. The result currently retains only the field key. |
| 290 text-only breadcrumbs at default settings | Applying [`ControlPath`](../packages/waterfall-core/src/ui/control-path.ts) to `inspectorPath(key, defaults.riverLinked)` leaves Sound 139, LFO 53, Render 70, Fluid 11, World 6, Quick 6 and Motion 5 without a jump. The inline editors still work independently of the path. |

### The biggest gap is in Mixer

[Generated locations](../packages/waterfall-core/src/ui/setting-locations.ts) contain 2,796 unique primary fields in 359 paths. The exact difference from 4,587 is the set of **1,791 generated channel insert keys** in [`insert-design.ts`](../packages/waterfall-core/src/sim/insert-design.ts), comprising 1,377 EQ, 204 Glue and 210 Tape keys. `insertOwners` also knows 136 existing strip keys. Preserve those bindings. The [earlier Studio checklist](release/STUDIO-CHECKLIST.md) describes 2,701 numeric controls at that milestone.

For example, `bells glue threshold` correctly finds `audioFxBellsGlueThreshold` at **Mixer › Bells › Glue**. [`pathFor`](../packages/waterfall-core/src/ui/paths.ts) reads the insert owner. [`SoundMixer.reveal`](../packages/waterfall-core/src/ui/mixer.ts) checks `audioMix…`, tape lanes and page text, then falls back to Output EQ. [`ChannelTone`](../packages/waterfall-core/src/ui/channel-tone.ts) renders the earlier three-band keys. The new insert label therefore does not establish a working destination. [The shell](../packages/waterfall-core/src/launch.ts) currently ignores a false reveal result.

**First repair** — resolve `insertOwners.get(field)` before page selection. Carry track, processor and bound device key through the existing Mixer editor. Check `deviceKeys(id)[key] === field`. Keep a working three-band target such as `audioMixBellsMid` and the correct Return A or B context. If an editor cannot display that field, retain focus in the inline search editor and show the owner as text. Only advertise a jump after the exact binding can be reached. Never substitute the master's similarly named dial.

## A catalog built from the existing definitions

Keep the model importable without a DOM. Treat [`settings.ts`](../packages/waterfall-core/src/sim/settings.ts), feature modules and [`defineDials`](../packages/waterfall-core/src/sim/dials.ts) as the sources for numeric domains and defaults. Extend the dial helper with an optional named metadata argument keyed by its own entries. Existing seven-item tuples continue to work. Repeated families should produce their label, description, units, keywords and owner from the same loop that constructs their keys. In particular, derive insert wording from the processor definition and track name instead of editing master copy with string replacements.

1. **Share the choice values.** [Config](../packages/waterfall-core/src/sim/config.ts) and [the UI catalog](../packages/waterfall-core/src/ui/catalog.ts) currently enumerate the same 40 lists. Move their shared references into the model next to the existing options. Keep UI labels, grouping and option display names separate from serialized values. Index “Mercury · Liquid metal” exactly as [`FlowSelect`](../packages/waterfall-core/src/ui/fields.ts) renders it while continuing to save `Liquid metal`.
2. **Project a typed description.** Evolve `catalog.ts` to compose the existing sources once. Let [`advice.ts`](../packages/waterfall-core/src/ui/advice.ts) supply legacy prose during migration. Move each family's aliases and notes to its definition as it migrates, and remove the old entries in the same change. Keep one stored copy of each fact. A missing override must never discard a valid old hint.
3. **Keep runtime state separate.** Resolve the description against the active editor only for displayed controls and requested jumps. Read the same predicates used to render, disable and update the feature. A section may be collapsed, a field may be absent in this mode, a valid edit may be dormant, or an action may be disabled. These states have different remedies.

The following sketch shows the boundary. The named types for owners, value formats and context are proposed. The stored field key stays unchanged.

```ts
type Target =
  | { kind: 'field', key: Field }
  | { kind: 'route', key: Parameter, bit: 1 | 2 | 4 | 8 | 16,
      part: 'connect' | 'amount' | keyof RouteRange }
  | { kind: 'route', key: Parameter, bit: 16, part: 'lane' }
  | { kind: 'interaction', owner: OwnerId, id: InteractionId }

interface Description {
  target: Target
  label: string
  effect: string
  terms: readonly string[]
  domain?: ValueSpec
  locations: readonly LocationSpec[]
  writes: readonly StateOwner[]
  related: readonly Target[]
}

interface Presentation {
  heading: string
  hint: string
  valueText?: string
  availability: 'ready' | 'dormant' | 'hidden' | 'disabled' | 'readOnly'
  reason?: string
  prerequisite?: Target
}

declare function describe(target: Target): Description
declare function present(spec: Description, context: EditorContext): Presentation
declare function reveal(target: Target, location: LocationSpec): Promise<
  'focused' | 'prerequisite' | 'inline' | 'cancelled'
>
```

Derive `Field` and the equivalent `EditableKey` in [`recipe.ts`](../packages/waterfall-core/src/sim/recipe.ts) from one scalar type. Use a discriminated numeric, choice or switch domain. Model a route's lane only for bit 16. Derive interaction IDs from the owning component's existing action, shortcut, recipe or tool definitions. Bind a graph or gesture that writes several fields to those field IDs. A heading, icon, translated string or DOM position makes a poor identifier. No new keys belong in `Settings` for help or navigation.

### State ownership and persistence

Keep separate answers to “Where do I edit it?”, “What changes?” and “What survives?”. One action may update several kinds of state.

| Owner | How the help should describe it |
| --- | --- |
| Scene or active A/B endpoint | [`CascadeLab.editable`](../packages/waterfall-core/src/launch.ts) selects the write target. Use the authored value for exact entry, reset comparisons and recipes. Identify a moving value as live. [`modulate` and `liveSettings`](../packages/waterfall-core/src/sim/modulation.ts) can add routes, ice and mixture effects. Do not bake the current frame into a scene. |
| Structured scene data | `routes`, `routeAmounts`, `routeRanges` and `chainLanes` describe connections. `macroMap` and `macroLibrary` describe assignments and variations. `lfoClock` carries phase and triggers. Describe their editors and commands, without indexing clock samples as settings. |
| Scene selection and export | `preset(index, current)` carries size, quality and HDR across a normal preset change. They remain scene fields. [Scene JSON](../packages/waterfall-core/src/sim/config.ts) includes camera and physics. [Custom links](../packages/waterfall-core/src/sim/share.ts) use a preset patch and selected state. Distinguish a load, a factory reset, a preset recall and a temporary comparison. |
| Browser preferences | [Device limits](../packages/waterfall-core/src/ui/device-limits.ts) constrain effective rendering across scenes. Pins, stars, saved tours and the local macro copy use their own storage. Explain tab-only behavior when storage fails. Tooltip delay, size, opacity and width are actually scene fields. |
| Session, window and device | A microphone connection, selected file, running playback, focused band, temporary preview and copied zone values belong to their respective runtime owners. A saved mapping can survive a disconnected input. Show how to reconnect without implying the file or permission travels with a scene. |

Keep the existing `tune`, `map-lfo`, `route-amount` and component-specific events as the write paths. [`applyPatch`](../packages/waterfall-core/src/sim/recipe.ts) can change several values when selecting a liquid, theme or path. Show those side effects in the existing recipe summary, including extra fields a common base resets. Indicate a camera move, transport restart, permission prompt or overwrite before the action. A search or tooltip must never dispatch the edit.

### Units and exact values

Use one formatter with compact, spoken and editable forms. Replace the separate spacing and precision rules in [`FlowSlider`](../packages/waterfall-core/src/ui/fields.ts), [`displayValue`](../packages/waterfall-core/src/ui/parameter-help.ts), [`PreciseValue`](../packages/waterfall-core/src/ui/precise-value.ts), [`AudioFader`](../packages/waterfall-core/src/ui/audio-fader.ts), macro targets and range endpoints. Preserve the typed draft and the full stored number. Round only the visible readout. Keep current validators during this change.

| Case | Representation and test |
| --- | --- |
| Flow rate, Sun azimuth, Wheel speed | Display `10.5 m³/s`, `−35°`, `2.4 rpm`. Expand units for speech and index alternative spellings. Trim the leading space in the `tideDrive` suffix. Keep signs and distinguish absolute units from multipliers. |
| Viscosity | The domain is 0.1–20,000 mPa·s. The logarithmic thumb uses 0–1,000 positions. Show the physical value and allow exact in-range entries between drag steps. Use the same scale in mapping help. |
| Checker divisions | Drag step 2. [`exactValue`](../packages/waterfall-core/src/sim/recipe.ts) enforces integers only for step 1. [`checkerUniforms`](../packages/waterfall-core/src/sim/checker.ts) rounds to an even division count. Explain an entered 15 rendering as 16. Do not silently quantize saved values. |
| Dry gain and Pan | The −60 dB endpoint means direct sound off. Room and tape sends can still be heard. Pan zero means center. A negative pan means left. Keep these meanings in Search as well as Mixer. |
| Glue detector, ratios and pure numbers | Resolve the saved index through [`detectorLanes`](../packages/waterfall-core/src/sim/scene-signals.ts) to a source name. Display ratios as `4:1`. Classify unitless numbers by meaning, such as a count, seed, index, normalized blend or binary gate. Preserve actual numeric domains. |

### One delivery path for Lit controls and interactions

Use [`SettingsPanel`](../packages/waterfall-core/src/ui/fields.ts) and [`ParameterBank`](../packages/waterfall-core/src/ui/parameter-bank.ts) to pass a field binding to every shared editor. For a native input, button, tile, summary or plot handle, use a small Lit binding helper that supplies the same identity, name, description and formatted value where appropriate. Reuse [`ControlTip`](../packages/waterfall-core/src/ui/tip.ts), including its delegated shadow-root listeners, modal placement, delay and dismissal. Retire heading-based `guidance` as each owner supplies explicit help. Keep existing live previews and `aria-describedby` relationships intact.

- Write the effect first. Add a condition, useful endpoint or consequence when needed. Keep units near the value and extra gesture instructions on the relevant part. Avoid reading every keyword, range and path in each tooltip.
- Expose critical conditions in existing group text or status lines. Native disabled controls can be skipped by keyboard navigation and touch has no reliable hover. Put the reason and first remedy on the nearest reachable control or disclosure as well. Reuse existing visible labels for touch help. Avoid stealing a long press already assigned to routing or audition.
- Include [`FlowAction`](../packages/waterfall-core/src/ui/action.ts), [shared actions](../packages/waterfall-core/src/ui/shared.ts), native ranges, number fields, tool popovers, graph points, transport, recording, export, tour cues, status meters, [canvas gestures](../packages/waterfall-core/src/lab.ts) and [keyboard commands](../packages/waterfall-core/src/launch.ts). A source scan of `packages/waterfall-core/src/launch.ts` and `packages/waterfall-core/src/ui/*.ts` found 47 literal `?disabled=` sites in 27 files, 14 native `type="range"` sites and 24 `@pointerdown=` sites. Each template can produce many controls. Audit each against its handler, including keyboard or slider equivalents for gestures.
- Distinguish commit behavior. Escape cancels an exact-value draft, closes a route amount editor **keeping** its edits, and ends a temporary audition according to its owner. [The A/B slider](../packages/waterfall-core/src/ui/ab-slider.ts) uses one percentage point per arrow, ten with Shift and double-click for center. [Rotary drag](../packages/waterfall-core/src/ui/rotary.ts) uses Shift for fine movement and the owning control's reset on double-click. A shared gesture description must honor those differences.

## Examples to ship first

| Existing text or behavior | Proposed help in the stated context |
| --- | --- |
| **Checker floor** says “Print a perspective checkerboard onto the surface.” | “Fade a checkerboard onto the pool. Zero hides it. Waves keep moving and objects still enter the water.” |
| **Intensity** says “Increase the number of falling weather particles.” The default is 58% under Clear skies. | “Choose rain, hail or snow in Weather to see particles. Intensity controls how many appear.” Under Snow add “Snowflakes leave the Rain trigger idle.” |
| **River speed** has an inline search editor even with Link to waterfall on. | “Enable Upstream river and turn off Link to waterfall to set an independent speed in m/s. With the link on, use Feed velocity.” Omit prerequisites already met. |
| **Reset pattern** describes regrowing the current seed even while disabled. | “Raise Wet patterns above zero to enable Reset pattern.” If the pattern is active on dry stone, keep Reset enabled and explain how Wetness reveals the growth. |
| **Dose now** describes the pulse while [five conditions](../packages/waterfall-core/src/ui/dye.ts) govern availability. | “Turn off Hold print to release a pulse.” Resolve the first unmet condition in order from Upstream river, Dye tracers, Hold print, frozen fraction below 100%, then a positive Dye dose. Pausing still permits a dose. |
| **Bloom · Pool & river** says “Scale the bloom source. Its light can spill over a silhouette on pool & river.” | “Set how much glow starts on the pool and river. At 50% they receive half the main Bloom amount. Nearby light can still spill across them.” When Bloom is zero, lead with “Raise Bloom in Render to see this change.” |
| **Paste zone levels** has a disabled hint on the button alone. | On Copy or the surrounding group, show “Copy seven material levels here to enable Paste in this window. The master amount and routes stay unchanged.” |
| **LFO A · Rate** says “Set how many cycles play each second.” | With sync enabled, “LFO A follows Tempo and Beats per cycle. Turn off Sync to tempo to use the saved rate in Hz.” |
| **Reconstruction sharpness** relies on a parent title. | With native rendering, “Set Render scale below 100% to sharpen the rebuilt image.” While locked, lead with “Finish recording to change device limits.” |

Three distinctions matter across many fields.

- **Appearance and physics.** [Pool shading](../packages/waterfall-core/src/gpu/pool.wgsl) and [Checkerball motion](../packages/waterfall-core/src/sim/checker.ts) share the contact surface. The [hard floor](../packages/waterfall-core/src/sim/hard-floor.ts) supports collisions and a draining film of water independently of the visible checkerboard, pool ice and bed material.
- **Color and effects.** Generate terms from [zone labels](../packages/waterfall-core/src/sim/zones.ts) and [spatial effects](../packages/waterfall-core/src/sim/zone-effects.ts). Materials targets one surface at a time. The Pool material includes the river. A Bloom send changes that effect alone. Use `spatialActive` for effects such as Orbit light that also need Julia mix.
- **Sound and motion.** Input trim and Input EQ affect detection. Master volume and Output EQ affect playback and recording. Mic, Tab and File use external input compression. Mix and Water bypass it. Show muted, blocked by another solo, paused, missing input and source at zero separately. Use [the lane selector](../packages/waterfall-core/src/ui/chain-lane.ts) to distinguish input bands, scene followers, triggers and score lanes. [Rain strikes](../packages/waterfall-core/src/sim/weather-input.ts) occur for Drizzle, Rain, Sideways rain and Hail. [Snow and Blizzard](../packages/waterfall-core/src/gpu/elements.wgsl) are visible without those strikes. Rain sensitivity scales water pickup. The Rain level and Rain trigger lanes are separate.

For modulation, show the route's destination, source, direction and amount. Clicking a source toggles the connection. Holding or pressing ↓ opens the editor. Editing connects it. Zero amount keeps the route connected. Negative amounts reverse motion. Range endpoints use the destination unit, Scale multiplies the input and Curve shapes the response. Explain that [absolute ranges share weight before relative motion is added](../packages/waterfall-core/src/sim/modulation.ts). Keep the route bit distinct from the saved lane ID. A pink route uses bit 16 even when the selected lane is Rain trigger 14. An LFO, external input, scene sensor and score use different depth sources.

## Search should remember what matched

Return a target, matched location, matched term and rank from [the catalog](../packages/waterfall-core/src/ui/catalog.ts). Keep `searchSettings` as the field-only projection for existing callers. Store each location separately so a query cannot combine words from unrelated paths. Rank exact qualified names and keys first, then labels and displayed options, curated section starts and aliases, whole tokens and prefixes. Use substring matches only as a fallback. Keep raw IDs searchable. Normalize accents, camel case, unit symbols and spelling variants. Index short intent phrases reviewed by the feature owner. Indexing all help text would let warnings and side effects overwhelm the intended result.

Keep one result per target, the best matching path for this query and the preferred home for Favorites. Preserve scene-specific macro names alongside the numbered slots. Include actions and local preferences as clearly labeled destinations in the existing results list. Never render their rows as scene sliders or add them to `cascade.pins.v1`. Keep the existing audio shortcut, including the safe focus target for Other inputs.

| Query | Current field results | Required result or behavior |
| --- | --- | --- |
| `checkerboard` | Five tile details, no master | Lead with `checkerFloor`, then tile details. |
| `hard pool` | None | Give an honest no-match explanation. A pattern changes appearance only. |
| `snow intensity`, `snowflake size` | None | `rain`, `flakes` respectively, with the Weather prerequisite when Clear. |
| `weather rain` | `millGrain` first | Lead with Weather and its Rain option, then Intensity. |
| `rain trigger` | None | Explain the source and focus the available lane picker for a known destination. Without one, show how to choose a destination first. |
| `liquid b mercury` | `ior` | `liquidB`, showing Mercury · Liquid metal. |
| `m3/s`, `m³/s` | None | `flow`. Keep `m/s` distinct. |
| `lens flare sun azimuth` | `sun` with World as the primary path | Open Render › Lens flare, preserving World › Sky & sunlight as home. |
| `frame cap` | `size` | Focus Frame cap in Device limits, identifying it as local. |
| `pool bloom`, `waterfall bloom` | Correct fields | Preserve `sendBloomPool` and `sendBloomSheet` in Color › Effects › Bloom. |
| `bells mid gain`, `bells glue threshold` | Both keys found | Verify the exact legacy and insert bindings, with an inline fallback for an unmounted editor. |

**Navigation protocol** — keep generated locations as build evidence from the Lit hierarchy. Extend [the traversal](../tests/interface.mjs) to record stable tab, group, disclosure, strip, band or zone IDs and local labels at each binding. Prefer explicit owner information over inferring structure from preceding text. Give Sound and LFO the same ability to reveal a field that [Color](../packages/waterfall-core/src/ui/color-console.ts) has. Open the panel, select the correct local editor, await nested Lit updates, expand disclosures and use [`revealSetting`](../packages/waterfall-core/src/ui/reveal.ts) scoped to that location. Verify focus on a connected, visible target with the expected key. If hidden, identify the prerequisite or keep the inline result. Cancel stale jumps when the query, scene or requested target changes. Preserve a way back to the prior query, scroll and focus.

## Delivery order and acceptance

| Priority | Increment | Evidence required |
| --- | --- | --- |
| P0 | Add a read-only report beside [the model tests](../tests/parameters.test.mjs). Split authored, indexed, mounted and successfully focused counts. Reconcile insert ownership and suppress unsupported jumps first. | Each scalar has one domain and owner. Compare generated paths in memory. Every absent binding is reported with its key and reason. No advertised jump silently fails. |
| P1 | Share the description, formatter and availability logic. Migrate Weather, Checkerball, river, dye, Color and Sound as the first examples. | Test the examples above in active and inactive states. Check compact, spoken and exact values, aliases, unit conversions and the first remedy for each blocker. |
| P2 | Migrate remaining families and actions through shared Lit bindings. Add full-path ranking, matched locations and safe interaction search. | Walk every panel and conditional editor, both river modes, all oscillator channels, bands, strips, returns, zone banks and macro slots. Assert that every new interactive binding has an identity, description and state-specific help. |
| P3 | Remove superseded text tables and heuristics once coverage is demonstrated. Publish counts from the same run as the build. | Compare before and after for keyboard, pointer, touch, screen-reader output, focus recovery and UI cost. Have users locate a dormant effect, recover a silent channel and distinguish two same-named controls. |

Run `npm run check`, `node tests/parameters.test.mjs`, `npm test` and `npm run play -- --test --background --interface` during implementation. Use `--write-paths` only to intentionally refresh a reviewed location diff. Extend [hint review](../tests/parameter-review.mjs) to fail on weak cases as well as empty hints. Include disabled fieldsets, native inputs, slotted content, modal dialogs, touch alternatives and detached or reused editors. Report unique bindings by ID and state independently of deduplicated text.

Extend [parameter hints](../tests/parameter-hints.mjs) and [studio discovery](../tests/studio-discovery.mjs) at 320 × 568, 568 × 320 with large text and desktop sizes. Assert that revealing a result emits no edit, capture, file picker, playback or reset. Compare authored state, active A/B endpoint, pins and routes before and after navigation. Then edit deliberately, save and reload. Verify correct endpoint ownership, preserved legacy IDs, typed precision and separation from browser preferences.

Keep the static index outside animation updates. Refresh only affected macro names and visible reasons, retain the 20-result page, and avoid mounting collapsed controls. Add settings search, route editor opening and tooltip placement to [the existing performance fixture](../tests/ui-performance.mjs). Compare median and p95 under the same conditions. A passing text audit alone cannot establish that a person can find, understand and change the intended value.
