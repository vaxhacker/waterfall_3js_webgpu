import type { Line } from '@waterfallsim/studio/ui/script-shown'
import { operations, readsNow } from '@waterfallsim/studio/ui/script-automation'
import { bindingCommands } from '@waterfallsim/studio/ui/script-bindings'
import { things } from '@waterfallsim/studio/ui/script-things'

/** Each entry is a real operation. Help and Tab use the same spelling as the
 * interpreter. Selecting an example fills the prompt without executing it. */
type Entry = readonly [string, string, string]
// These are examples, never a second registry. The names, argument choices
// and descriptions belong to the public Studio catalog.
const samples: Record<string, string> = {
  get_status: 'get_status().scene',
  do_action: 'do_action({ action: "splash", x: 0, z: 3 })',
  send_surge: 'send_surge({ across: -30, size: 1.5 })',
  tap_pool: 'tap_pool({ x: 0, z: 3 })',
  move_camera: 'move_camera({ azimuth: 35, elevation: 12 })',
  change_settings: 'change_settings({ settings: { flow: 16, rain: 35 }, seconds: 4 })',
  get_settings: 'get_settings({ keys: ["flow", "rain"] })',
  pick_tool: 'pick_tool({ tool: "Skip" })',
  read_math: 'read_math({ topic: "Waterfall" })',
  automate_setting: 'automate_setting({ key: "flow", from: 6, to: 16, seconds: 12 })',
  stop_automation: 'stop_automation({ keys: ["flow"] })',
  morph_scene: 'morph_scene({ scene: "Hidden Sanctuary", seconds: 6 })',
  mix_scenes: 'mix_scenes({ scene: "Hidden Sanctuary", position: 50 })',
  finish_mix: 'finish_mix({ action: "cancel" })',
  set_screen: 'set_screen({ action: "wide_view" })',
  read_picture_at: 'read_picture_at({ x: 50, y: 50 })',
  repeat_surges: 'repeat_surges({ pushes: [{ across: 20, moment: 50 }], round_seconds: 8 })',
  place_boulders: 'place_boulders({ boulders: [{ place: 5, shape: "Dome", material: "Jade" }] })',
  use_dye: 'use_dye({ action: "release" })',
  use_stick: 'use_stick({ action: "into_pool" })',
  find_settings: 'find_settings({ query: "mist", limit: 3 })',
  load_scene: 'load_scene({ name: "Victoria Falls" })',
  step_scene: 'step_scene({ to: "next" })',
  restart_motion: 'restart_motion({ what: "patterns" })',
  set_app: 'set_app({ id: "events", open: true })',
  play_tour: 'play_tour({ name: "The Grand Tour" })',
  read_tour: 'read_tour({ name: "The Grand Tour" }).name',
  control_tour: 'control_tour({ action: "next" })',
  follow_tour: 'follow_tour({ at_the_end: "Stop" })',
  make_tour: 'make_tour({ name: "Water", scenes: [{ scene: "Hidden Sanctuary" }, { scene: "Golden Hour" }] })',
  go_to_step: 'go_to_step({ step: 0 })',
  edit_macro: 'edit_macro({ number: 1, position: 50 })',
  use_macro_preset: 'use_macro_preset({ action: "use", name: read_macros().presets[0].name })',
  style_macros: 'style_macros({ wallpaper: "Lava" })',
  read_effects: 'read_effects().slice(0, 2)',
  order_effects: 'order_effects({ track: read_effects()[0].track, effects: read_effects()[0].effects })',
  respond_to_music: 'respond_to_music({ response: "Bass hits" })',
  edit_verse: 'edit_verse({ repeat: [1] })',
  get_binding_preview: 'get_binding_preview({ source: "pad:b11", level: 60 })',
  find_binding_controls: 'find_binding_controls({ kind: "inputs", query: "R3" })',
  show_binding: 'show_binding({ source: "pad:b11" })',
  edit_bindings: 'edit_bindings({ edits: [{ action: "gamepads", deadZone: 16 }] })',
  read_article: 'read_article({ id: "niagara" })',
  open_scene: 'open_scene({ json: read_scene().json })',
}
const simulator: Entry[] = [...operations.values()].map(({ name, title }) => [name, samples[name] ?? name + '()', title])
// The transcript follows the prompt. Keep the most useful calls near it,
// even when the full catalog grows or the view is phone-sized.
const starters = ['get_status', 'get_settings', 'change_settings', 'load_scene', 'send_surge', 'move_camera', 'tap_pool']
const chapters: Record<string, readonly Entry[]> = {
  simulator,
  basics: [
    ['help', 'help("topics")', 'Browse examples or search for a setting, topic or command.'],
    ['find', 'find("mist")', 'Search the settings and show live controls.'],
    ['get', 'get("flow")', 'Read a setting by name. flow() works too.'],
    ['set', 'set({ flow: 12, rain: 20 })', 'Make one edit. To glide, try flow(17, 4) or set("flow", 17, 4).'],
    ['describe', 'describe("flow")', 'See the accepted range, current value and location.'],
    ['scenes', 'scenes("rain")', 'Find scenes by name or description. A picture loads the scene.'],
    ['scene', 'scene("Hidden Sanctuary")', 'Load a scene. Put its edits after this call.'],
    ['undo', 'undo()', 'Undo a scene edit. Enter history commands separately.'],
    ['redo', 'redo()', 'Restore the next edit.'],
    ['history', 'history()', 'Browse earlier edits and jump to a step.'],
    ['events', 'events("scene")', 'Read recent events, newest first.'],
  ],
  session: [
    ['print', 'print("Flow", flow())', 'Print values. console.log works too. The last result is _.'],
    ['vars', 'vars()', 'Inspect bindings in this terminal. They survive closing this window and changing scenes.'],
    ['source', 'source("surge")', 'Recall the declaration for editing.'],
    ['forget', 'forget("surge")', 'Remove a binding from the session.'],
    ['clear', 'clear()', 'Clear this terminal’s transcript and panels. Keep bindings and recall history.'],
    ['reset', 'reset()', 'Clear this terminal’s transcript, bindings and recall history. Scene settings stay put.'],
    ['bye', 'bye()', 'Close WaterfallScript. Reopen it from Apps.'],
  ],
  layouts: [
    ['column', 'column(slider("flow"), button("Surge", () => flow(17)))', 'Stack controls. Press Surge to set flow to 17.'],
    ['row', 'row(slider("flow"), slider("mist"))', 'Arrange controls side by side.'],
    ['grid', 'grid(slider("flow"), slider("wind"))', 'Fit columns to the window.'],
    ['splitView', 'splitView(slider("flow"), select("sky"))', 'Divide two views evenly.'],
    ['tabs', 'tabs(slider("flow"), embed("Mixer"))', 'Mount one view at a time.'],
    ['label', 'label("Weather")', 'Add a heading.'],
    ['button', 'button("Storm", () => { rain(90); wind(3) })', 'Run a function on click. Each press gets its own edit.'],
    ['slider', 'slider("flow")', 'Bind a numeric control.'],
    ['toggle', 'toggle("fire")', 'Bind an on/off switch.'],
    ['select', 'select("sky")', 'Bind a choice menu.'],
    ['meter', 'meter("flow")', 'Show a live value.'],
    ['plot', 'plot("flow")', 'Graph the live value while visible.'],
  ],
  apps: [
    ['apps', 'apps("audio")', 'Search app titles and descriptions.'],
    ['describeApp', 'describeApp("Mixer")', 'Inspect an app and its launch options.'],
    ['open', 'open("events")', 'Open an app by title or ID.'],
    ['close', 'close("events")', 'Close an app. Use close() to list open windows.'],
    ['embed', 'embed("Mixer")', 'Place a working app in the transcript.'],
    ['instances', 'instances()', 'List mounted panels by number.'],
    ['focusApp', 'focusApp(1)', 'Scroll to a panel number from instances().'],
  ],
  tours: [
    ['tours', 'tours("water")', 'Find tours.'],
    ['tour', 'tour()', 'Read the current tour and cue.'],
    ['play', 'play("The Grand Tour")', 'Play a tour by title. Use one playback command per submission.'],
    ['editTour', 'editTour("The Grand Tour")', 'Open a copy in the Tour Editor.'],
    ['pause', 'pause()', 'Hold the tour.'],
    ['resume', 'resume()', 'Resume playback.'],
    ['next', 'next()', 'Advance one cue.'],
    ['previous', 'previous()', 'Return to the preceding cue.'],
    ['seek', 'seek(5)', 'Jump to a time in seconds.'],
    ['stop', 'stop()', 'Leave the tour on the current scene.'],
  ],
  sound: Object.entries(things).map(([name, { example, note }]) => [name, example, note]),
  controllers: bindingCommands,
}
const entries = Object.values(chapters).flat()
export const examples: Record<string, string> = Object.fromEntries(entries.map(([name, call]) => [name, call]))
const language: Entry[] = [
  ['function', 'function surge(n: number = 17) { flow(n) }\nsurge()', 'Define and call a function. Annotations are checked at runtime.'],
  ['closure', 'const step = (n: number) => () => ++n\nconst count = step(2)\ncount()', 'Call count() again to see the captured number change.'],
  ['array', '[1, 2, 3].map(n => n * 2)', 'Arrays and objects are immutable. Use map, filter and reduce.'],
  ['loop', 'for (const n of [2, 4, 8]) print(n ** 2)', 'Loops and recursion share a work limit.'],
  ['math', 'Math.round(flow() * 10) / 10', 'Tab after Math. lists available constants and functions.'],
]
const topicsByName = { ...chapters, language }
export const topics = ['topics', ...Object.keys(topicsByName), ...Object.keys(examples)]
const index: Line = { text: 'Help topics', picks: Object.keys(topicsByName).map(text => ({ text, fill: `help("${text}")` })) }
function line([, text, note]: Entry): Line { return { text, note, fill: text } }

export function documentation(query: string): Line[] {
  const term = query.trim().toLowerCase()
  if (!term) return [
    { text: 'flow()', fill: 'flow()', note: 'Read flow with a live slider.' },
    { text: 'flow(17, 4)', fill: 'flow(17, 4)', note: 'Reach 17 in four seconds.' },
    { text: 'Simulator commands', fill: 'help("simulator")', note: 'Water, camera, scene changes, automation and sound.' },
    ...['find','undo','embed','vars'].map(key => line(entries.find(([name]) => name === key)!)),
    line(language[0]!), index,
    { text: 'Each tab has + to open a neighbor and − to close it. Drag tabs to reorder. The arrow moves the bar. The palette changes this terminal’s colors and opacity.' },
    { text: 'Tab completes · ↑ / ↓ recall · Shift+Enter adds a line · Ctrl+C cancels' },
  ]
  if (term === 'topics') return [index]
  if (term === 'simulator') return [
    { text: 'All simulator operations', picks: simulator.map(([text]) => ({ text, fill: `help("${text}")` })) },
    { text: 'Select a call, then choose Run. Each action uses the current scene.' },
    ...starters.flatMap(name => simulator.filter(row => row[0] === name).map(line)),
  ]
  const tool = operations.get(term)
  if (tool) return [
    { text: examples[term]!, fill: examples[term]!, note: tool.description },
    { text: readsNow(tool) ? 'Returns data to the script.' : 'Use last in a submission. The reply appears in the transcript.' },
    ...Object.entries(tool.inputSchema.properties).map(([key, spec]) => ({
      text: key + (tool.inputSchema.required?.includes(key) ? ' (required)' : ''),
      note: 'description' in spec ? String(spec.description) : JSON.stringify(spec).slice(0, 220),
    })), index,
  ]
  const all = [...entries, ...language]
  const exact = all.filter(([name]) => name.toLowerCase() === term)
  const found = Object.hasOwn(topicsByName, term) ? topicsByName[term as keyof typeof topicsByName] : exact.length ? exact :
    all.filter(entry => entry.join(' ').toLowerCase().includes(term))
  return found.length ? [...found.slice(0, 16).map(line), index] : [{ text: 'No matching topic.' }, index]
}
