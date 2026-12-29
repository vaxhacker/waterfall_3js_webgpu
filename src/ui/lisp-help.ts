import { bindingCommands } from '@waterfallsim/studio/ui/lisp-bindings'
import { show, words } from '@waterfallsim/studio/scene/lisp'
import type { Line } from '@waterfallsim/studio/ui/command-log'
import { things } from '@waterfallsim/studio/ui/lisp-things'

/** Add a topic here. The index, search, prompt completion and example buttons
 * all read the same entries. Examples only fill the prompt, never run it. */
type Entry = readonly [name: string, example: string, note: string]
const chapters: Record<string, readonly Entry[]> = {
  basics: [
    ['help', '(help "topics")', 'Browse sections. Search with (help "loop") or ask about a command or setting. Tab completes names.'],
    ['find', '(find "fog")', 'List matching settings as live controls. Read with (flow), write with (flow 18), glide with (flow 18 :over 4).'],
    ['describe', "(describe 'flow)", 'Inspect a setting, function or variable. Click its definition to edit it.'],
    ['forget', "(forget 'storm)", 'Remove your definition. Saved definitions disappear across reloads too.'],
    ['scenes', '(scenes "rain")', 'Find scenes by name or description. Click a picture to load it.'],
    ['scene', '(scene "lamp street")', 'Open a scene and clear local names. A failed submission rolls back the whole line.'],
    ['events', '(events "scene")', 'Read recent events, newest first. Omit the filter for all sources.'],
    ['history', '(history)', 'Choose a previous edit. Use history commands on their own line.'],
    ['undo', '(undo)', 'Undo one scene edit. A glide and other changes on its line share one step.'],
    ['redo', '(redo)', 'Restore the next scene edit.'],
    ['bye', '(bye)', 'Close the listener. The page keeps your conversation.'],
  ],
  controllers: bindingCommands,
  apps: [
    ['apps', '(apps "audio")', 'Search the app directory or use (apps) for all. Click a result to prepare an embed.'],
    ['describe-app', '(describe-app "Mixer")', 'Show the app’s description and launch options.'],
    ['open', '(open "event viewer")', 'Open a window by title or ID. (open) lists native windows.'],
    ['close', '(close "event viewer")', 'Close a window. (close) lists open windows.'],
    ['embed', '(embed "Mixer")', 'Show the live app inline. Its controls edit the same scene. Use open for Tour Editor, ON AIR, WaterfallLISP and Widget.'],
    ['defapp', '(defapp desk (column (flow) (button "Rain" (rain 90))))', 'Save a layout in this browser. Run (embed "desk"). Edit with (source "desk").'],
    ['source', "(source 'desk)", 'Show a saved app or tour as portable Lisp. Click to edit or copy to another browser. Review code before running it.'],
    ['forget-app', "(forget-app 'desk)", 'Remove a saved app definition.'],
    ['instances', '(instances)', 'List mounted panels by number. Each has its own :app variables.'],
    ['focus-app', '(focus-app 1)', 'Scroll to a mounted panel. Use (instances) to find its number.'],
  ],
  layouts: [
    ['row', '(row (flow) (mist))', 'Arrange live controls or embedded apps side by side. Children are descriptions, not calls to run.'],
    ['column', '(column (flow) (button "Surge" (flow 17)))', 'Stack controls. Press Surge to set the flow to 17. Use (undo) to restore it. Try (embed "Mixer") next.'],
    ['grid', '(grid (flow) (mist) (wind) (rain))', 'Fit as many columns as the window allows.'],
    ['split-view', '(split-view (flow) (sky))', 'Two columns. (split) is the existing channel split setting.'],
    ['tabs', '(tabs (flow) (embed "Mixer"))', 'Switch between views. Only the selected tab is mounted.'],
    ['label', '(label "Weather")', 'Add a heading.'],
    ['button', '(button "Mark" (defvar marked t :scope :app))', 'An app binding belongs to this panel. Include (button "Names" (vars :app)) in the same layout to inspect it.'],
    ['button', '(button "Storm" (progn (rain 90) (wind 3)))', 'Evaluate a form on click, or pass a named function with #\'storm. Use :app variables inside the action.'],
    ['slider', '(slider flow)', 'Bind a numeric control to a setting.'],
    ['toggle', '(toggle fire)', 'Bind a switch to a setting.'],
    ['select', '(select sky)', 'Bind a list of choices to a setting.'],
    ['meter', '(meter flow)', 'Read the live value, including modulation.'],
    ['plot', '(plot flow)', 'Graph recent live samples while the panel is visible.'],
  ],
  scopes: [
    ['vars', '(vars :session)', 'List names. Omit the scope for all. Lookup goes from lexical to :app, :cue, :scene, :tour, :session, :global.'],
    ['scope', "(scope 'strength)", 'Show the visible non-lexical binding. Use (vars) to see shadowed names.'],
    ['defvar', '(defvar strength 8 :scope :session)', 'Default :global survives reload. :session lasts for this page. :app belongs to one panel.'],
    ['setq', '(setq calm 4)', 'Set a temporary name. Globals are shadowed. New names belong to the current app, tour or scene. Use defvar to save a global.'],
    ['defvar', '(defvar visits 0 :scope :tour)', 'During playback :tour lasts to Stop or the end. :cue resets on each visit. :scene follows the current scene and stays at Stop.'],
    ['setf', '(setf (flow) 14)', 'Write a setting or the nearest binding. Unlike setq, setf, incf and decf can change a saved global directly.'],
    ['defvar', '(defvar turn 1 :scope :cue)', 'Use inside a playing tour for a fresh value at this stop. Check the active scope with (vars).'],
    ['let', '(let ((x 3)) (* x x))', 'Lexical bindings. Initializers see the outer scope.'],
    ['let*', '(let* ((x 3) (y (* x x))) y)', 'Each initializer sees the preceding bindings. Closures retain them.'],
  ],
  tours: [
    ['tours', '(tours "water")', 'Search built-in, saved and Lisp tours. Click a title to prepare playback.'],
    ['tour', '(tour "The Grand Tour")', 'Start a tour by title. (tour) reports playback. Live edits do not rewrite saved cues.'],
    ['play', "(play 'weather)", 'Play a named tour, or resume the current one with (play).'],
    ['pause', '(pause)', 'Hold the tour clock while the scene stays live.'],
    ['resume', '(resume)', 'Continue automatic playback.'],
    ['next', '(next)', 'Advance one cue.'],
    ['previous', '(previous)', 'Return to the preceding cue.'],
    ['seek', '(seek 5)', 'Jump to a time in seconds on the tour ruler.'],
    ['stop', '(stop)', 'Leave the tour on the current scene.'],
    ['forget-tour', "(forget-tour 'weather)", 'Remove a saved Lisp tour.'],
    ['edit-tour', '(edit-tour "The Grand Tour")', 'Open a copy in the Tour Editor. Save it there to keep your changes.'],
    ['deftour', '(deftour weather (cue "Lamp Street" :hold 20) (cue "Victoria Falls" :transition :fade))', 'Save a native tour in this browser. Holds are 1–180 seconds. Use :morph, :fade or :cut for the outgoing transition. Start with (play \'weather).'],
  ],
  language: [
    ['funcall', "(funcall #'+ 2 3)", 'Call a function with separate arguments. Use apply when the final argument is a list.'],
    ['apply', "(apply #'+ '(2 3))", 'Pass the items of a list as arguments.'],
    ['mapcar', "(mapcar #'1+ '(2 3))", 'Return one result per list item.'],
    ['defun', '(defun count-down (n) (if (= n 0) 0 (count-down (1- n))))', 'Saved function. Tail calls reuse stack space, including mutual calls. Each line has 300,000 steps.'],
    ['lambda', "(mapcar (lambda (x) (* x 2)) '(1 2 3))", 'Pass functions directly or use a function name with #\'.'],
    ['lists', "(car (cdr '(1 2 3)))", 'Quote data. A list of setting, scene, LFO or channel names makes a panel of up to 12 controls.'],
    ['loops', '(dotimes (i 4) (incf (flow)))', 'Repeat a count with dotimes or visit items with dolist.'],
    ['conditions', '(if (> (flow) 10) "fast" "slow")', 'Use if, when, unless or cond. nil is false.'],
  ],
  sound: Object.entries(things).map(([name, { example, note }]) => [name, example, note]),
}
const entries = Object.values(chapters).flat()
export const examples = Object.fromEntries(entries.map(([name, example]) => [name, example]))
export const topics = [...new Set(['topics', ...Object.keys(chapters), ...Object.keys(examples), ...words])]
const index: Line = { text: 'Help topics', picks: Object.keys(chapters).map(text => ({ text, fill: `(help ${show(text)})` })) }
export function documentation(query: string): Line[] {
  const term = query.trim().toLowerCase()
  if (term === 'topics') return [index, { text: 'Search by word or setting', fill: '(help "flow")', note: '(help "flow")' }]
  const exact = entries.filter(([name]) => name === term)
  const found = Object.hasOwn(chapters, term) ? chapters[term]! : exact.length ? exact :
    entries.filter(entry => entry.join(' ').toLowerCase().includes(term))
  const lines: Line[] = found.map(([, text, note]) => ({ text, note, fill: text }))
  if (term === 'language' || words.includes(term)) lines.push({ text: 'Language forms and functions', note: words.join(' ') })
  if (!lines.length) return []
  return [...lines, index]
}
