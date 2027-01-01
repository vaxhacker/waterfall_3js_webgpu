# WaterfallSuite 1.33 review notes

Draft PR #980 on `architecture/waterfall-suite`. Shane's approval is pending. The branch incorporates `integrate/132-q47n` through `ae6282128` as of January 1, 2027. The 1.32 integration branch still identified itself as 1.31.0 at this point. This draft carries that version through. No release, tag, deployment or package publication is planned by this PR.

Compare the architecture work against the integration commit, since the diff against main also includes the intervening release work.

```sh
git diff --stat ae6282128...HEAD
git diff --find-renames ae6282128...HEAD -- products packages/waterfall-core build
```

## What a product owns

A product is a JSON document. An app is a window. A device belongs to the selected track or song. An export is a public entry point in a package. Those counts mean different things. In particular, the 500 exports on the incoming Music package include processors, controllers and utilities alongside editors.

```mermaid
flowchart TD
  S[WaterfallSim product.json] --> V[Core validation and immutable snapshot]
  M[WaterfallMusic product.json] --> V
  V --> B[Bundle selected engine through public exports]
  B --> L[Simulation launch]
  B --> W[Workstation launch]
  L --> T[Scene defaults, menu, pins and dock]
  L --> G[Opening landscape, Quick shaders and player]
  W --> D[Menus, transport, device pins and new song]
  W --> P[Four embedded audio programs]
  T --> R[Apply saved session or scene link]
  D --> K[Offer recovery before starting history]
```

| Decision | Manifest data | Core implementation |
| --- | --- | --- |
| WaterfallSim workspace | [128 launcher entries in 14 groups](../../../products/waterfallsim/product.json), dock, pins, numeric settings and scene | [App catalog](../../../packages/waterfall-core/src/ui/app-directory.ts), [simulator launch](../../../packages/waterfall-core/src/launch.ts) and [opening landscape](../../../packages/waterfall-core/opening-land.mjs) |
| WaterfallMusic workspace | [Ordered menu, toolbar and track device pins](../../../products/waterfallmusic/product.json) | [Desktop host](../../../packages/waterfall-core/music/waterfallmusic/host.ts) and [device lookup](../../../packages/waterfall-core/music/waterfallmusic/device-launcher.ts) |
| New song | Tempo, bar length in sixteenths, beat unit, bar count, loop, direction, tuning and ordered tracks | [Workstation](../../../packages/waterfall-core/music/waterfallmusic/workstation.ts) resolves device keys, attaches devices and retains a template for New. The official product starts with empty tracks. |
| Recovery | Slug and restore choice | [Launch](../../../packages/waterfall-core/music/waterfallmusic/launch.ts) and [song keeper](../../../packages/waterfall-core/music/waterfallmusic/song-keeper.ts) keep the user's documents separate from defaults. |
| Hosted and portable output | Same document for both editions | [Public builder](../../../packages/waterfall-core/build.mjs), [simulation editions](../../../packages/waterfall-core/editions.mjs) and [audio inventory](../../../packages/waterfall-core/audio.mjs) |

The menu controls presentation. A hidden entry can still be reached by a script, saved document or other registered command. The menu is not an access control mechanism. The SDK still provides two engine implementations and five separately installable core packages. Creating a third engine or inventing a device requires code.

## Reproduce a meaningful change

Copy the shipped Music document to a scratch project. Use a fresh slug, turn off recovery and replace only `options.workstation.song` with the following candidate. The intent is a two-track desk in 7/8 at 92 BPM. The ordered device keys go through the same catalog as the track picker. Verify this configuration before adopting it.

```json
{
  "tempo": 92,
  "length": 14,
  "beatUnit": 8,
  "bars": 4,
  "loop": true,
  "pingPong": false,
  "concertA": 440,
  "tracks": [
    { "name": "Lead", "devices": ["px", "wf33"] },
    { "name": "Bass", "devices": ["roll"] }
  ]
}
```

For the simulator, the [four-column menu example](../../../packages/waterfall-core/src/ui/config/README.md) changes the visible tools, dock, pins and initial water controls. Test a new origin and then revisit with saved settings and a shared scene link. The latter should retain their state.

## What to check before approval

1. **Installed builds.** Run `npm ci --ignore-scripts`, `npm run check:sdk`, `npm run test:suite` and `npm run test:products`. Inspect [the isolated consumer](../../../tests/installed-products.mjs) for hashed assets, player, icons, scripts and recording inventory. Neither product should need the examples source tree.
2. **Production.** Run `node tools/release/wasm.mjs`, `npm run build -- --with-player` and `npm run build:music`. Verify the first moving frame, terrain handoff, title and controls, and launch the standalone editions with network access disabled. Do not skip audio fingerprint or packaging gates.
3. **Music.** Check the FOUR processor, WF33 edit worker, pad processor and channel worker on hosted and offline pages. Exercise TAPELORD, Drumwelt, track insert chains, saved-project recovery and WAV export. Confirm a failed required Wasm program surfaces an error without substituting a different processor. Close MIDI Mixer while a device stays open and check that only one transport exists.
4. **Pictures.** The [capture tool](../../../tools/suite-review.mjs) runs against the built site. Keep the original startup separate from the populated demonstration. Inspect the `suite-review` artifact's `report.json` for the exact build revision, dimensions and failed views before promoting any pictures. Earlier galleries and manifest images predate the 1.32 sync.
5. **Branch drift.** Recheck the current integration tip and review any incoming changes to paths still under `src/` or `examples/mixer/` there. The initial join retired seven deleted Music modules. The Music bootstrap moved into Core launch, and dither moved into Core Music.

The first integrated run at `b424cec2d` checked eleven Wasm kernels, then the SDK audit blocked downstream packaging on three computed build-time imports. A follow-up centralizes esbuild output loading at one audited site. Its verification remains with the PR checks. The previous green 1.30 run does not qualify this revision. The shared workstation hold prevented local builds and browser tests.

## Design references

[Backstage extensions](https://backstage.io/docs/frontend-system/architecture/extensions/) illustrate registered names and explicit attachment points. Here the product selects names, and registered SDK code owns execution. [JSON Schema definitions](https://json-schema.org/understanding-json-schema/structuring) informed the reusable menu, track and song shapes. [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/) documents how provisioning can overwrite user edits. WaterfallCore applies the template before recovery so a product update should leave a saved performance intact.
