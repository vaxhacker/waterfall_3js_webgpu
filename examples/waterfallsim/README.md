# Add a window to WaterfallSim

Follow the [Studio setup](../README.md#studio-examples) and open the generated
`local/index.html` on your local server. Choose **Apps → Daybook** and type
`Journal` into **Find notes**. Open **Pad Check** from **Apps**, then choose
**Daybook** again. The same window comes forward with your search intact.
If the tools are missing, leave any folder, select **All** and clear the
search, favorites and ratings filters in **Apps**.

The [host build](build.mjs) adds `tools.js` to this copy of the simulator.
[tools.ts](tools.ts) registers eight windows. Each loads a page in an iframe
when you first open it. Daybook uses `notes.html`, Pad Check uses `input.html`,
Signal desk uses `video.html` and Duet uses `mixer.html`. WaterfallMusic,
MapSimulator, 4XSimulator and Phosphor use `waterfallmusic.html`, `map.html`, `4x.html` and
`phosphor.html` respectively. The separate
[Duet desktop](../mixer/README.md) runs from `duet.html`.

## Add a shot list

In the **Consumer project** folder, append this to `examples/tools.ts`.
The file already imports Lit’s `html` and gets `desktop` from `cascade-lab`.

```ts
desktop.install({
	id: "shot-list",
	title: "Shot list",
	icon: "list",
	width: 340,
	view: () => html`
    <fieldset>
      <legend>Photos to take</legend>
      <label><input type="checkbox"> Wide view</label>
      <label><input type="checkbox"> Close-up</label>
    </fieldset>
  `,
});
```

Run `npm run build` there in a second terminal, reload the simulator and choose
**Apps → Shot list**. Check **Wide view**, fold the window and open it again
from **Apps**. The check stays. Close the window and reopen it to see both
boxes clear. [Desktop](../../packages/waterfall-core/src/ui/desktop.ts) removes the view on close.
Keep values outside `view` if they need to survive closing.

The [project generator](../../build/sdk-waterfallsim.mjs) installs local SDK
and Studio archives and copies [tools.ts](tools.ts) to `examples/tools.ts` in
a new folder each time. To keep this change for future builds, copy the new
`desktop.install` block back to `examples/waterfallsim/tools.ts` in the checkout.
Use a unique ID for each tool. If you change the checkout’s default tools,
update the expected IDs in [the browser test](../../tests/sdk-browser.mjs).
