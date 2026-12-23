# Control WaterfallSim from Claude Code

Open **Apps → MCP** and turn the key. When the lamp is green, an MCP client on your computer can search and change settings, load scenes, play tours, open apps, move the camera and look at the picture. Turn the key back and it stops at once.

## Set it up once

1. Download [waterfall-mcp.mjs](https://thewaterfall.co/waterfall-mcp.mjs) to a folder where it can stay. It needs Node 20 or later and nothing else.
2. On Linux, run `node waterfall-mcp.mjs --install`. From then on turning the key starts the helper. On a Mac or Windows, run `node waterfall-mcp.mjs` and leave it running.
3. Add it to Claude Code: `claude mcp add --transport http --scope user waterfallsim http://127.0.0.1:3255/mcp`

The first time you turn the key, Chrome asks whether the site may reach this device. Choose **Allow**.

A small copy of the lamp sits at the **Apps** orb while the key is on, also with the window closed. It blinks when a client does something. Click it to get back to the key.

| Lamp | Meaning |
| --- | --- |
| Dark | The key is off. Clients are told so and can do nothing. |
| Amber | The key is on and the page is looking for the helper. |
| Green | Clients can control this tab. The window lists what they do. |
| Red | The browser blocks the connection. Allow local network access in its site settings. |

The key stays turned when you close the window or reload the tab. A new tab starts with it off. Turning it there moves control to that tab.

## Why there is a helper

A web page cannot start a program or accept connections. The helper does that part. Clients send it requests, and the page keeps one connection open to receive them. With `--install`, systemd holds the port and starts the helper on the first connection. It leaves again after ten minutes without use. `--uninstall` removes it.

The helper listens on `127.0.0.1` only. It accepts the page from thewaterfall.co and from a local `npm run dev`, and refuses every other website. Any program running on your computer can use it while the key is on. To open the offline edition from a file, start the helper with `--origin null`. That also admits other local files and sandboxed frames.

This is tested in Chrome. Safari does not let an https page reach a program on the same computer, so run the simulator locally there.

## For developers

[`tools.json`](../src/remote/tools.json) lists the tools for both sides. [`run-tool.ts`](../src/remote/run-tool.ts) checks every argument and calls `RemoteHost`, which the [shell](../src/main.ts) implements with the methods behind its own buttons. [`link.ts`](../src/remote/link.ts) owns the connection. [`server.mjs`](../mcp/server.mjs) is the helper.

Run `node tests/remote.test.mjs` for the tools and protocol, and `node build.mjs --test --remote` for the key in a real browser. Add `--pictures` to wait for the renderer and check the image too.
