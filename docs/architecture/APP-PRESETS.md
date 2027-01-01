# App presets

Apps → Folders owns preset management. Each app keeps its own controls. Window titles handle moving, folding and closing. Registering a bank requires no changes to a window or its title.

## One program, two entry points

1. Keep factory values with the instrument. Register its primary `RecipeBank` once in `packages/waterfall-core/src/ui/app-banks.ts`. A custom strip or pad can keep using those same values. Pass the bank object directly to an existing `preset-picker`. Its identity tells `libraryFor` which saved setups to show under **My presets**.
2. Add narrower choices such as a lens focal length to `extraBanks`. The manager groups them by label. Each secondary picker stays limited to its own controls.
3. Give each recipe a stable name and a patch for passive preview. `prepareRecipe` supplies the base values. Use `resolve` for work that depends on current settings or time. `recallRecipe` evaluates it only when the user chooses to apply the program, preserves protected settings and uses the current scene for automatic audio levels.
4. The manager and folder shortcuts use `AppPreset.recall`. The existing picker uses the same recipe functions for built-ins and the saved entry’s recall function for personal setups. The shell sends the resulting edit through the ordinary change handler.

A preview can show a storm pattern without starting its clock. A PX-24 pattern can replace notes while the transport and mutes stay put. Test these effects with a running scene as well as the defaults.

## What a save owns

`AppPresetLibrary` in `packages/waterfall-core/src/ui/app-presets.ts` handles capture, listing, validation, storage, updates and change notifications. The app directory supplies the usual setting keys. Specify `captureKeys` where a panel edits more or fewer controls than its search entry suggests. A factory program may start a related instrument or set the shared tempo. Inferring capture keys from those edits would let personal setups overwrite unrelated work.

`readAppPatch` checks stored fields and values. Keep older partial setups readable when adding fields. SHROOMZ uses its existing **My looks** file. Loupe serializes its viewing options. PX-24 uses a separate key for patterns so old window positions remain untouched. Utilities without a setup get no preset list. Apps with settings can save a setup even if they have no built-ins.

## Boundaries and compatibility

- Folder shortcuts store the app, preset name and whether it was saved locally. Renaming or deleting a save updates those references. The two browser storage writes are separate. A failed folder write can leave a stale shortcut. A removed built-in also leaves an unresolved reference. Keep names stable.
- A library reads the latest file before editing it. Simultaneous writes from different tabs can still race. A malformed file blocks overwriting it. SHROOMZ can display intact rows from a damaged list.
- Whole scenes, shared links and tours keep their own formats. A choice that needs a particular insert, route or timeline cue stays with that editor. App presets contain enough information to apply from Apps alone.

## Checks

Run `node --test tests/app-orders.test.mjs tests/shroomz.test.mjs` for catalog, recall, storage and shortcuts. Run `node tests/toolbar.mjs --presets` in Chrome for window titles, the performance widget, folder editing, touch and the manager. Exercise the existing panel when changing a bank.
