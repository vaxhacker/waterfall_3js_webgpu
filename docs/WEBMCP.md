# WebMCP

An AI agent in your browser can work WaterfallSim for you. Ask it for “a slow winter fall at night” or “let a storm build up over two minutes”, and it uses the simulator's own scenes, settings and apps instead of hunting for buttons.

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
| `get_status` | See the scene, tour, mix, camera, sound and open apps |
| `find_settings` `get_settings` `change_settings` | Search, read and change settings, at once or over up to ten minutes |
| `automate_setting` `stop_automation` | Let a setting go back and forth by itself, or follow the water or music |
| `find_scenes` `load_scene` | Search the library and load a scene |
| `read_scene` `open_scene` | Copy the scene as JSON and open it again |
| `find_tours` `read_tour` `play_tour` `control_tour` | Play a tour, hold it, move through it or jump to a scene |
| `make_tour` | Put scenes in a row and play them as a new tour |
| `mix_scenes` `finish_mix` | Blend two scenes with the A/B mix |
| `find_apps` `set_app` | Open and close app windows |
| `do_action` | Splash, skip a stone, drop an object, pause, step, sound, fire, frozen orbit, reset the view, undo and redo |
| `move_camera` | Point the camera |
| `find_articles` `read_article` | Look things up in [Encascada](ENCASCADA.md) |
| `read_history` `go_to_step` | See the changes of this session and go back to any of them |
| `read_events` | Read the [Event Viewer](EVENTS.md) to find out what went wrong |

`automate_setting` takes one of the four LFOs that nothing else uses. If all are in use, it says what each one moves, and the agent can share one. To follow music, you have to connect a microphone, tab or file in **Input** first. An agent can open the window but not choose for you.

A new tour plays at once and isn't saved. Open **Tour Editor** to change or save it.

Every tool uses the same code as the matching button. An agent's changes are steps in [History](HISTORY.md), so you can undo them. A slow change is one step, and ends a tour that is playing. A wrong name or value changes nothing, and the answer says what is accepted.

## What it can't do

- Read your files, saved scenes or stream key. No tool touches them.
- Listen to you. It can let the scene follow a microphone or tab that you connected, but while it does, the tools leave out the moving values, which would tell how loud it is.
- Record, stream, save or share anything. A scene, tour or mix it makes stays in the page until you save it.
- Start the sound before you have clicked the page once. Chrome doesn't allow it.
- Change anything while Photo or a benchmark is open.

The tools are offered to the browser and its extensions, not to other websites. A scene from someone else's link can contain their words, so the tools that read a scene tell the agent not to trust them.
