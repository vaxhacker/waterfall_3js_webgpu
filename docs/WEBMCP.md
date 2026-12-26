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
| `find_scenes` `load_scene` `step_scene` | Search the library, load a scene, or go to the next, previous or a random one |
| `morph_scene` | Turn one scene gradually into another |
| `randomize_scene` | Make up a scene, with a mood and with parts that stay |
| `read_scene` `open_scene` | Copy the scene as JSON and open it again |
| `find_tours` `read_tour` `play_tour` `control_tour` | Play a tour, hold it, move through it or jump to a scene |
| `make_tour` | Put scenes in a row and play them as a new tour |
| `follow_tour` | Choose what comes after the tour, this time |
| `mix_scenes` `finish_mix` | Blend two scenes with the A/B mix |
| `read_macros` `edit_macro` `use_macro_preset` `style_macros` | Name macros, choose what they move, use or save presets, and dress the panel |
| `find_music_responses` `respond_to_music` | Let the scene follow music in one of the ready-made ways |
| `read_effects` `order_effects` | Choose the sound effects on a Mixer track and their order |
| `read_verse` `edit_verse` | Let words of a SCRIPTURE reading repeat, rest or land on the beat |
| `read_boulders` `place_boulders` | Put boulders under the falls |
| `send_surge` `repeat_surges` `tap_pool` | Send heavy pushes over the lip, once or in a round, and touch the pool |
| `use_dye` `use_stick` | Release, fill, clear or restore dye. Throw the stick or pick it up. |
| `restart_motion` | Start the LFOs or the moving patterns from the beginning |
| `find_apps` `set_app` | Open and close app windows |
| `do_action` | Splash, skip a stone, drop an object, pause, step, sound, fire, frozen orbit, reset the view, undo and redo |
| `move_camera` | Point the camera |
| `read_picture_at` `use_loupe` | See what is at a point, as Probe does, and magnify it |
| `read_math` | Read the numbers of Live math |
| `set_screen` `pick_tool` | Hide or show the controls and Live math, go to the river or the wide view, open or close Macros, and choose what a drag does |
| `find_articles` `read_article` | Look things up in [Encascada](ENCASCADA.md) |
| `read_history` `go_to_step` | See the changes of this session and go back to any of them |
| `read_events` | Read the [Event Viewer](EVENTS.md) to find out what went wrong |

`automate_setting` takes one of the four LFOs that nothing else uses. If all are in use, it says what each one moves, and the agent can share one. To follow music, you have to connect a microphone, tab or file in **Input** first. An agent can open the window but not choose for you.

When **Input** is set to **Water**, its four lanes are named `water_input`, `water_crest`, `water_impact` and `water_spray`. These lanes follow the selected input. For an independent scene sensor, use its name and set `hits` to true for a trigger or leave it off for a continuous level.

Searches, `read_events` and the list in `read_history` return ten results by default. Set `limit` to a whole number from 1 to 50. If the response includes `nextOffset`, pass it as `offset` with the same search and sort order to get the next page. Live lists can change between reads.

A saved macro preset belongs to the scene on screen, not to your browser. A new tour plays at once and isn't saved. Open **Tour Editor** to change or save it.

Every tool uses the same code as the matching button. An agent's changes are steps in [History](HISTORY.md), so you can undo them. A slow change is one step. A wrong name or value changes nothing, and the answer says what is accepted.

## Light shows

Two examples of what to ask for, and how an agent does it.

**“Do a light show”**

1. `load_scene` with a dark scene. `find_scenes` “night” lists some.
2. `change_settings`: `ambient` 0.2, `sunlight` 0.1, `lampMist` 2, `keyPower` 60, `fillPower` 60, `keyColor` 1, `fillColor` 1, `keyHue` 200, `fillHue` 310.
3. `automate_setting`: `keyHue` from 180 to 300 in 12 seconds, so the colour keeps moving.

**“Something calm with stars”**

1. `load_scene` with a night scene.
2. `change_settings` over 20 seconds: `stars` 2, `sunlight` 0.05, `exposure` -0.5.

Keep light changes slower than one a second. Fast flashing can set off a seizure.

## What it can't do

- Read your files, saved scenes or stream key. No tool touches them.
- Listen to you. It can let the scene follow a microphone or tab that you connected, but while it does, the tools leave out the moving values, which would tell how loud it is. Live math and Probe are closed to them then.
- Record, stream, save or share anything. A scene, tour or mix it makes stays in the page until you save it.
- Start the sound before you have clicked the page once. Chrome doesn't allow it.
- Change anything while Photo or a benchmark is open.

The tools are offered to the browser and its extensions, not to other websites. A scene from someone else's link can contain their words, so the tools that read a scene tell the agent not to trust them.
