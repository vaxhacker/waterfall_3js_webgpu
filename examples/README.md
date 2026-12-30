# WaterfallSim example apps

Start with [Gradient Press](#sdk-examples) to design a CSS gradient. For a live waterfall, go straight to the [Studio examples](#studio-examples). If you want files to open in the simulator, try the [Multnomah scenes and tours](../docs/examples/README.md).

Open `/examples/` on the hosted site to try the apps. For local development, the SDK build produces standalone HTML files. The Studio build also produces a simulator host with a custom Apps menu.

| Walkthrough                                      | Try this                                                                     | Hosted path                      | SDK page                   | Studio page           |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | -------------------------------- | -------------------------- | --------------------- |
| [CalculatorSimulator](calculator/README.md)      | Graph a curve and trace a point                                              | `/examples/calculatorsimulator/` | `CalculatorSimulator.html` | `calculator.html`     |
| [WaterfallMusic](mixer/waterfallmusic/README.md) | Sequence a pattern on the MIDI workstation                                   | `/examples/waterfallmusic/`      | —                          | `waterfallmusic.html` |
| [Phosphor](phosphor/README.md)                   | Shape light with sound and video                                             | `/examples/phosphor/`            | —                          | `phosphor.html`       |
| [MapSimulator](map/README.md)                    | Plot a route on the atlas                                                    | `/examples/mapsimulator/`        | —                          | `map.html`            |
| [4XSimulator](4x/README.md)                      | Rule a galaxy for a decade and rewind a decision                             | `/examples/4xsimulator/`         | —                          | `4x.html`             |
| [Donut Simulator](donut/README.md)               | Morph a torus and measure a path                                             | `/examples/donut/`               | `donut.html`               | —                     |
| [Cala](cala/README.md)                           | An offline ceramic pattern studio and a TypeScript kit for building your own | `/examples/cala/`                | —                          | `cala.html`           |
| [Gradient Press](controls/README.md)             | Turn a gradient and copy its CSS                                             | `/examples/controls/`            | `controls.html`            | `controls.html`       |
| [Daybook](notes/README.md)                       | Save a note and reopen its edit history                                      | `/examples/notes/`               | `notes.html`               | `notes.html`          |
| [Pad Check](input/README.md)                     | Filter stick drift without a controller                                      | `/examples/input/`               | `input.html`               | `input.html`          |
| [Duet compact](mixer/README.md)                  | Mix two clips                                                                | `/examples/mixer/`               | `mixer.html`               | `mixer.html`          |
| [Duet desktop](mixer/README.md)                  | Open the mixer in its own desktop                                            | `/examples/duet/`                | —                          | `duet.html`           |
| [Waterfall viewer](waterfall/README.md)          | Step through a scene one frame at a time                                     | `/examples/waterfall/`           | —                          | `waterfall.html`      |
| [Signal desk](video/README.md)                   | Apply video effects to a test pattern                                        | `/examples/video/`               | —                          | `video.html`          |
| [WaterfallSim host](waterfallsim/README.md)      | Add a shot list to the simulator’s Apps menu                                 | Local only                       | —                          | `index.html`          |

Use Node.js 20 or newer and npm. From the repository root, run `npm ci --ignore-scripts` once. Then choose a build below. Open the generated pages in the table. The HTML templates in the source folders need JavaScript supplied by the build.

[See the examples on desktop and phone](../docs/architecture/SDK-PLAN.md#example-gallery) · [Compare the packages and their tests](../docs/architecture/SDK-PLAN.md#local-sdk-preview)

## SDK examples

These five [SDK](../packages/sdk/README.md) apps work without WebGPU. Build them from the repository root.

```sh
npm run test:sdk
```

The [build script](../tests/sdk-consumer.mjs) writes self-contained pages to `.cache/sdk/`. Open `.cache/sdk/controls.html` directly in a browser. Choose **Lagoon** and move **Angle**. The blue and mint gradient rotates and the degree value under **Static CSS** changes. Try **Copy CSS** and paste the result into Daybook at `.cache/sdk/notes.html`.

After editing an example in the checkout, rerun the command and reload the page.

## Donut Simulator

Run `npm run sdk:donut` to build the [Donut example](donut/README.md) from fresh Core, Studio and Donut packages.
Open `.cache/sdk/donut.html` in a browser with WebGL 2. Drag to turn the surface. Press **P** to load a preset or **/** to mix two shapes.
The same command runs a second example in Node that measures a curve and integrates a wave without a display.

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
