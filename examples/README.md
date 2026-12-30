# WaterfallSim example apps

Start with [Gradient Press](#sdk-examples) to design a CSS gradient. For a live waterfall, go straight to the [Studio examples](#studio-examples). If you want files to open in the simulator, try the [Multnomah scenes and tours](../docs/examples/README.md).

| Walkthrough | Try this | SDK page | Studio page |
| --- | --- | --- | --- |
| [Gradient Press](controls/README.md) | Turn a gradient and copy its CSS | `controls.html` | — |
| [Daybook](notes/README.md) | Save a note and reopen its edit history | `notes.html` | `notes.html` |
| [Pad Check](input/README.md) | Filter stick drift without a controller | `input.html` | `input.html` |
| [Duet](mixer/README.md) | Mix two clips or open the mixer in its own desktop | `mixer.html` | `mixer.html`, `duet.html` |
| [Waterfall viewer](waterfall/README.md) | Step through a scene one frame at a time | — | `waterfall.html` |
| [Signal desk](video/README.md) | Apply video effects to a test pattern | — | `video.html` |
| [WaterfallSim host](waterfallsim/README.md) | Add a shot list to the simulator’s Apps menu | — | `index.html` |

Use Node.js 20 or newer and npm. From the repository root, run `npm ci --ignore-scripts` once. Then choose either build below. Open the generated pages in the table. The HTML templates in the source folders need JavaScript supplied by the build.

[See the examples on desktop and phone](../docs/architecture/SDK-PLAN.md#example-gallery) · [Compare the packages and their tests](../docs/architecture/SDK-PLAN.md#local-sdk-preview)

## SDK examples

These four [SDK](../packages/sdk/README.md) apps work without WebGPU. Build them from the repository root.

```sh
npm run test:sdk
```

The [build script](../tests/sdk-consumer.mjs) writes self-contained pages to `.cache/sdk/`. Open `.cache/sdk/controls.html` directly in a browser. Choose **Lagoon** and move **Angle**. The blue and mint gradient rotates and the degree value under **Static CSS** changes. Try **Copy CSS** and paste the result into Daybook at `.cache/sdk/notes.html`.

After editing an example in the checkout, rerun the command and reload the page.

## Studio examples

The [Studio build](../build/sdk-waterfallsim.mjs) installs the SDK and [Studio](../packages/studio/README.md) in a separate project. If you set `TMPDIR`, point it to a directory outside the checkout. Run this command from the repository root.

```sh
npm run test:sdk:studio -- --keep
```

Once the build succeeds, change to the directory printed after `Consumer project:`. Without `--keep`, the command removes that project. Serve its `local/` directory with any static server. For example, run this command with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory local
```

Open `http://127.0.0.1:8000/` and look for **Daybook** in **Apps**, or visit `http://127.0.0.1:8000/waterfall.html` for the viewer alone. Live water and video effects need WebGPU. The viewer still lets you browse scene pictures without it.

In **Apps**, **Duet** opens the two-track mixer (`mixer.html`). For the separate desktop, open `duet.html`. The `--keep` command also saves a one-time copy at `.cache/sdk/duet.html` in the checkout.

After editing the generated project, run `npm run build` there in a second terminal and reload the page. Stop the server with **Ctrl+C** when finished. To pick up changes from the original checkout, rerun the command with `--keep` there and serve the new folder’s `local/` directory.

[Run WaterfallSim locally](../docs/GUIDE.md#run-locally)
