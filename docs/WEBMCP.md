# WebMCP

An AI agent in your browser can work WaterfallSim for you. Ask it for “a slow winter fall at night” or “the loudest storm you can make”, and it uses the simulator's own scenes, settings and apps instead of hunting for buttons.

[WebMCP](https://developer.chrome.com/docs/ai/webmcp) is a way for a web page to offer tools to an agent. The page offers them by itself. There is nothing to install or turn on in WaterfallSim.

## Browsers

| Browser | |
| --- | --- |
| Chrome 150 and later, on a computer | Turn on `chrome://flags/#enable-webmcp-testing` and restart Chrome. Tested with Chrome 154. |
| Other browsers | Not tested. Without WebMCP, WaterfallSim works as before and offers nothing. |

You also need an agent that uses WebMCP. To try the tools without one, use Chrome's Model Context Tool Inspector extension.

## What an agent can do

| Tools | |
| --- | --- |
| `get_status` | See the scene, tour, camera, sound and open apps |
| `find_settings` `get_settings` `change_settings` | Search, read and change settings |
| `find_scenes` `load_scene` | Search the library and load a scene |
| `read_scene` `open_scene` | Copy the scene as JSON and open it again |
| `find_tours` `play_tour` `control_tour` | Play a tour, hold it or move through it |
| `find_apps` `set_app` | Open and close app windows |
| `do_action` | Splash, skip a stone, drop an object, pause, step, sound, fire, reset the view, undo and redo |
| `move_camera` | Point the camera |

Every tool uses the same code as the matching button. An agent's changes are steps in [History](HISTORY.md), so you can undo them. A wrong name or value changes nothing, and the answer says what is accepted.

## What it can't do

- Read your files, saved scenes, stream key or microphone. No tool touches them.
- Record, stream, save or share anything.
- Start the sound before you have clicked the page once. Chrome doesn't allow it.
- Change anything while Photo or a benchmark is open.

The tools are offered to the browser and its extensions, not to other websites. A scene from someone else's link can contain their words, so the tools that read a scene tell the agent not to trust them.
