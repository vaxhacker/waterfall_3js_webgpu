# WebMCP

An AI agent in your browser can work WaterfallSim for you. Ask it for “a slow winter fall at night” or “let a storm build up over two minutes”, and it uses the simulator's own scenes, settings and apps instead of hunting for buttons.

[WebMCP](https://developer.chrome.com/docs/ai/webmcp) is a way for a web page to offer tools to an agent. The page offers them by itself. There is nothing to install or turn on in WaterfallSim.

## WaterfallMusic

Open WaterfallMusic to work with a song. Its tools use the `music_` prefix.
Start with `music_get_status`, then use `music_get_routes` and
`music_get_mixer` to follow a track from its MIDI input to the audio output.
For example, ask the agent to “show which tracks send to Return A, lower
each send by 3 dB and leave the mixer closed.” Use `music_read_history` and
`music_go_to_step` to revisit a version. See the
[WaterfallMusic tool list and examples](../packages/waterfall-core/music/waterfallmusic/README.md#use-webmcp-or-the-same-api-in-an-embedded-host)
for device editing, piano rolls, song exchange and controller setup.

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
| `find_binding_controls` `get_bindings` | Find input and output IDs and read the current keyboard and gamepad profile |
| `get_binding_preview` `show_binding` | Measure a simulated press or show it on the controller |
| `edit_bindings` | Update assignments, gamepad polling and stick dead zone in the browser |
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

You can keep typing in a search box while an agent changes the water, starts a tour or blends scenes. A new A/B mix starts with its panel folded. Open it with **A/B mix** to take over. During a scene change the previous picture stays on screen until the full scene is ready. Use `morph_scene` for a gradual transition.

An agent's changes are steps in [History](HISTORY.md), so you can undo them. A slow change is one step. A wrong name or value changes nothing, and the answer says what is accepted.

## Keyboard and gamepads

All five tools share the [KEYBINDINGZ profile](CONTROLLERS.md) with the app and [WaterfallScript](WATERFALLSCRIPT.md#keyboard-and-gamepads). A profile belongs to this browser and applies across scenes. Connection counts and channel IDs are available. Device names, typed keys and the incoming input stream stay private.

While PATHFINDER controls a flight, `get_bindings` reports `routingApp: "PATHFINDER"` and counts the pilot’s controllers. Each input has a `routingAction` such as `"Climb"` for RT, or `null` when the pilot has no assignment for it. The `outputs` array still describes the saved scene profile. Use `get_binding_preview` to calculate a response without interrupting flight. Test and Learn temporarily take over the inputs and omit both routing fields.

For example, keep RT’s original zoom and add two outputs.

1. Use `find_binding_controls` with `{"kind":"inputs","query":"RT"}` for the input ID and `{"kind":"outputs","query":"spray"}` for signed slider IDs. Use `limit` and `offset` to page through results.
2. Call `get_bindings` with `{"source":"pad:b7"}`. Omit the source to list assigned inputs. Keep the returned revision if you want to detect conflicting edits.
3. Pass this object to `edit_bindings`. Optionally include the revision at the top level.

```json
{
  "edits": [
    { "action": "set", "source": "pad:b7", "target": "+spray", "amount": 55, "shape": "Early", "attack": 140, "release": 720 },
    { "action": "set", "source": "pad:b7", "target": "-mist", "amount": 40, "shape": "S-curve", "attack": 230, "release": 1270 }
  ]
}
```

4. Use `get_binding_preview` with `{"source":"pad:b7","level":68}`. The factory zoom receives 68%, Spray 49.368% and Mist about 30% in the decreasing direction. For a shorter press, add `"holdMs":100`. Include `"releaseMs":300` to measure the decay too. This isolated calculation never runs commands.
5. Use `show_binding` with `{"source":"pad:b7","level":68}` to see those meters in the window. This starts **Test**, suspending live controls. Call it again with `{"source":"pad:b7","endTest":true}` or close the window to resume. Pass just the source to select it. **Learn** stays under the person’s control.

| Edit action | Fields and effect |
| --- | --- |
| `set` | `source` and `target` identify a single output. Existing options survive if omitted. Each new target adds a row. |
| `remove` | Delete only the given `source` and `target` pair. |
| `clear` | Remove every output on one `source`. |
| `move` | Transfer a `source` group to a free input named by `to`. |
| `gamepads` | Set `enabled` (boolean), `deadZone` (5–50 percent) or both. |
| `reset` | Restore factory assignments for both layouts and the default gamepad options. |

Use whole percentages for `amount` (0–100). A command uses it as the threshold after shaping (1–100). The shapes are `Linear`, `Early`, `Late`, `S-curve` and `Gate`. Motion and sliders accept integer `attack` and `release` times from 0 to 4000 ms. Only sliders have a `mode`. `Hold` is temporary and `Adjust` edits the saved value while the input is active.

A batch of 1–64 edits saves once after validation. A stale revision, unknown ID, invalid field or occupied move destination rejects the batch. If the browser blocks local storage, the reply reports `saved: false` and the changes last until the page closes. Changing a mapping never pushes a physical button for you.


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
- Record, stream, save or share a scene, tour or mix. Controller preferences are saved locally. A remapped command still needs a person to press the control.
- Start the sound before you have clicked the page once. Chrome doesn't allow it.
- Change anything while Photo or a benchmark is open.

The tools are offered to the browser and its extensions, not to other websites. A scene from someone else's link can contain their words, so the tools that read a scene tell the agent not to trust them.
