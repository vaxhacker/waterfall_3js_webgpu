# WaterfallLISP

Open **Apps → WaterfallLISP** and type. Call a setting by name to read or change it. Use `(find "fog")` to see which settings the listener offers.

```lisp
(flow)                 ; read it
(flow 18)              ; change it
(flow 18 :over 4)      ; get there in 4 seconds
(sky "Sunset")         ; choices go in quotes
(fire t)               ; switches take t or nil
```

For a single command you can leave out the parentheses: `flow 18` does the same as `(flow 18)`. The parentheses still missing at the end show faintly, and Enter closes them for you. Next to a parenthesis, the one that belongs to it lights up. One `)` too many changes nothing, and the answer says where it is. A trailing `'` or `#'` still needs a value or function. Enter reports the missing part and leaves the whole line unapplied.

| To | Type |
| --- | --- |
| Find a setting | `(find "fog")` |
| Find a scene | `(scenes "rain")` |
| Load a scene | `(scene "lamp street")`. If more than one name fits, it lists them |
| Open or close an app | `(open "event viewer")`, `(close "event viewer")` |
| See what the app did | `(events)`, or `(events "sound")` for one source or word |
| Go back | `(undo)`, `(redo)`, or `(history)` and a click on a step |
| See what you made, or what a setting is | `(describe 'storm)`, `(describe 'flow)` |
| See the basics | `(help)` |
| Close the window | `(bye)` |

**Tab** finishes a name, a choice or a scene. Press it again to list what fits, and again to step through the list. **Shift+Tab** steps back, **Enter** keeps the one you are on and **Esc** closes the list. Moving the caret to another word ends completion on the old one. On a phone a few matches show above the prompt while you type. After a setting and a space, the prompt shows its value and what it takes. **↑** and **↓** bring back earlier lines. With no selection, **Ctrl+C** clears the prompt and its draft and stops settings that are still moving. **Shift+Enter** starts a new line, and pasted lines stay as they are. Click a line of an answer to put it at the prompt.

If a change does nothing in this scene, the answer often says why. After `(rate-a 2)` on a synced LFO, for example, it tells you to switch off Sync.

Drag the window’s bottom right corner to resize it, or double-click the corner for the usual size.

## Apps in the listener

Click **Try a flow slider and Surge button** in the welcome message, then press Enter. Press **Surge** to set the flow to 17. One `(undo)` restores the previous rate.

Use `(help "topics")` to browse the built-in guide. Try `(help "layouts")`, `(help "embed")`, `(help "flow")` or a search such as `(help "panel")`. Tab completes topics. Clicking an example puts it in the prompt, where you can change it before you press Enter.

```lisp
(apps "audio")
(describe-app "Mixer")
(embed "Mixer")
(open "Tour Editor")
```

Embedded apps share the current scene with the other windows. Use `(open "Mixer")` for a separate native window. Saved layouts always appear inline. Tour Editor and ON AIR each have one window per tab. Embedding either shows a button to open that window, so a second copy cannot overwrite your draft or take over the stream preview. The listener itself and Widget also open only in their own windows. `(instances)` lists mounted panels. Use the number in the heading with `(focus-app 1)`. Scrolling far away from a panel can unmount its editors. The panel keeps its Lisp variables while its answer is in the log.

Opening a scene, changing the active side of an A/B mix, starting or leaving a tour, or moving to another cue closes the current panels. This includes stopping a tour on the same scene. The last panel folds into one **Scene changed** line for the whole group. The commands stay in place. Further scene changes add nothing until you make another panel.

Scrolling back, reopening the listener or returning to the scene leaves those panels closed. Run a command again for a fresh panel. Saved layouts stay available. Adjusting a setting in the same scene keeps the panel open.

### Make a reusable app

```lisp
(defapp desk
  (column
    (label "Weather")
    (row (slider flow) (toggle fire) (select sky))
    (button "Storm" (progn (rain 90) (wind 3)))
    (tabs (embed "Mixer") (embed "K0LORS"))))
(embed "desk")
```

A layout describes what to show. Only a click runs the button action. The action can call a function you wrote. Use `grid` for wrapping columns, `split-view` for a pair, `(meter flow)` for a live reading or `(plot flow)` for recent samples. A layout can have 48 parts and 10 levels. Each top-level answer has private app variables.

Use `(source 'desk)` to edit the definition or copy it to another browser. Copy any functions and nested apps it calls as well. Review pasted code before pressing Enter. `(forget-app 'desk)` removes the definition. Apps and tours have separate names from variables.

### Direct a tour

```lisp
(tours "water")
(deftour weather
  (cue "Lamp Street" :hold 20 :transition :fade)
  (cue "Victoria Falls" :hold 10))
(edit-tour 'weather)
(play 'weather)
(tour)
(pause)
(seek 5)
(resume)
(next)
(previous)
(stop)
```

Run one playback command per line. The native player handles timing and transitions. Pause holds the tour while the water keeps moving. Seek uses seconds from the start of the ruler. If you pause first, the tour stays at the new time until you resume. A seek into a fade or morph lets that transition finish, then holds the next scene. The player can also open a built-in or saved tour with `(tour "The Grand Tour")`.

A Lisp tour has 1–100 cues. A cue holds for 1–180 seconds and owns its outgoing transition, either `:morph`, `:fade` or `:cut`. A unique abbreviation works. New tours store the full scene title so a later search cannot pick another scene. If a scene retires, the cue uses the same replacement as Tour Editor. If a cue cannot be resolved, use `(source 'weather)` to recover and edit the definition. The editor opens a copy. Save edits there under a new title or change the Lisp definition with `(source 'weather)`. Use `(forget-tour 'weather)` to remove the Lisp definition.

## Keyboard and gamepads

Start with `(help "controllers")`. The listener edits the same local profile as [KEYBINDINGZZZZZ](CONTROLLERS.md). A successful submission saves all its changes together. If any form fails, the current assignments stay intact. The listener’s regular scene undo history is separate.

```lisp
(binding-inputs "R3")
(binding-targets "Spray")
(bindings "pad:b11")
(gamepads)
```

Try keeping RT’s factory zoom and adding a pair of independent slider outputs. Submit both forms together to change them in one step.

```lisp
(bind-input "pad:b7" "+spray" :amount 55 :shape "Early" :attack 140 :release 720)
(bind-input "pad:b7" "-mist" :amount 40 :shape "S-curve" :attack 230 :release 1270)
```

Calling `bind-input` again on the same source and target keeps the other options. A signed slider accepts `:mode "Hold"` (temporary) or `:mode "Adjust"` (edits the scene). A command such as `"pause"` uses `:amount` as the threshold after the curve and fires once per press. Motion and slider attack and release use milliseconds. Tab completes channel IDs, destinations, keywords, shapes and modes.

```lisp
(binding-preview "pad:b7" 68)
(binding-preview "pad:b7" 68 :hold-ms 500 :release-ms 120)
(show-binding "pad:b7" 68)
(show-binding "pad:b7" nil)
```

The preview returns rows of target, held percent and optional percent after release without touching the live scene. The first `show-binding` opens the drawing in **Test**, which suspends live controls. The second ends Test. Omit the second argument to select an input. Use `(embed "KEYBINDINGZZZZZ")` for the full editor inside the listener.

`(bindings)` returns all assignments as rows of source, target, amount, shape, attack, release and mode. `(gamepads :enabled t :dead-zone 16)` turns on gamepads with a 16% stick dead zone. The space bar’s ID is `"key: "`, including its final space. Raw channels such as `"raw:a5+"` stay independent of the standard layout.

Use `(unbind-input "pad:b7" "-mist")` to remove one output or omit the target to clear that input. `(move-bindings "pad:b7" "key:-")` moves all its outputs to a free input. `(reset-bindings "defaults")` replaces both layouts and the gamepad options in this browser.


## Answers with controls

The listener can show the same controls as the app’s own windows.

| Type | You get |
| --- | --- |
| `(flow)`, `(sky)`, `(fire)` | The setting’s slider, list or switch, with its LFO switches and pin |
| `(tint-water-hue)` | A slider and a swatch that opens the color picker |
| `(lfo 'a)` | The wave, its rate and depth, and what it moves |
| `(channel 'drone)` | The strip of the mixer |
| `(scenes "rain")` | Pictures. Click one to open the scene |
| `(find "fog")` | One control for each setting it found |

They show the scene that is open now, also when you change it somewhere else. Click a name to put the call at the prompt as it stands, such as `(flow 18)`. After you turn a slider you can type on, and the letters go to the prompt.

### Return a live control

The last expression in a function supplies its answer. Try these one line at a time.

```lisp
(defun strip (id) (channel id))
(strip 'wf-2080)
(apply #'strip '(drone))
(length (strip 'wf-2080))
```

The middle two lines give you working mixer strips. The last line counts the items in a channel’s list of settings. A call used in a calculation, stored in a variable or passed as an argument supplies its ordinary Lisp value. For example, `(* 2 (flow))` is a number and `(list (flow) (mist))` is a list of two readings. A function can also return a slider through a conditional or a call to another function.

### Build a panel from data

Return a list of names to choose which controls appear together. You can quote the whole list or compute it.

```lisp
(defun desk () '(flow mist sky (lfo a) (channel wf-2080)))
(desk)
(defun strips (ids) (mapcar (lambda (id) (list 'channel id)) ids))
(strips '(drone wf-2080))
```

Every entry must name a setting, scene, LFO or channel. The listener shows up to 12 entries and counts any others. If even one entry is ordinary data, the whole list prints as data. For example, `'((flow nil))` stays a list. Selected answers copy as text.

## More, less, and LFOs

```lisp
(incf (flow) 2)        ; 2 more, or 1 more without a number
(decf (flow))          ; 1 less
(setf (flow) 18)       ; the same as (flow 18)
```

An LFO moves settings in a wave, and the sidechain moves them with sound. Connect them as you would with the switches beside a setting:

```lisp
(connect 'a 'flow)               ; LFO A moves flow
(connect 'a 'mist -40)           ; mist too, the other way and less
(connect 'sidechain 'rain 60)    ; sound moves the rain
(disconnect 'a 'flow)
(disconnect 'a)                  ; unplug everything from A
(connect)                        ; list what is connected
(lfo 'a :rate 2 :depth 40)       ; faster and deeper
(lfo 'a :rate 0.5 :over 4)       ; slow down in 4 seconds
(lfo 'b (lfo 'a))                ; make B a copy of A, connections too
```

The number after a setting is how strongly it moves, from -100 to 100. A new connection without one gets 100, and an old one keeps its own. `(connect 'a 'flow 100 :min 2 :max 9)` moves the flow between 2 and 9. With a smaller number it goes only part of the way there. Several settings go in a list: `(connect 'a '(flow mist) 40)`.

The mixer has channels, two returns and a master:

```lisp
(channel)                              ; list them
(channel 'drone)                       ; everything about one
(channel 'drone :dry -12 :pan 30)
(channel 'drone :mute t)
(channel 'return-a :level -20)         ; the echo
(channel 'master :volume 40)
```

Each word is the knob of that name in the mixer. `:dry` is the direct sound, and `:echo` and `:reverb` still play with it at -60. `:tone` is the Tone button, and `:hz` is where `:mid` works.

| | Words |
| --- | --- |
| `lfo` | `:rate :depth :phase :division :shape :sync :envelope :attack :decay :sustain :hold :release :loop` |
| `channel` | `:dry :pan :echo :reverb :mute :solo :tone :model :low :mid :hz :high` |
| `channel 'return-a`, `'return-b` | `:level :pan :mute :solo`, and `:tone` to `:high` |
| `channel 'master` | `:volume`, and `:tone` to `:high` |

## Write your own

```lisp
(defun storm () (rain 90) (wind 3) (mist 120))
(defun rush (n &optional (top 24)) (flow (min top (* n (flow)))))
```

Then `(storm)` and `(rush 2)` work like the built-in ones. Your definitions stay in this browser across scenes and reloads. `(forget 'storm)` removes one. If a later version takes a name you use, yours stays until you forget it.

`(describe 'storm)` shows a function you wrote. Click it to edit it. Words from other Lisps, such as `defparameter`, answer with what to type here. The help index, search results, completions and examples come from [the topic registry](../src/ui/lisp-help.ts).

### Pass a function or keep a binding

```lisp
(defun twice (f x) (f (f x)))
(twice #'1+ 40)
(twice (lambda (n) (+ n 2)) 38)
(let* ((x 1) (read-x (lambda () x)) (x 5)) (list (read-x) x))
```

Both calls to `twice` return 42. Use `#'` for a function and `'` for a name. You can also call a quoted name explicitly with `funcall`.

A `let` evaluates its initial values in the surrounding scope. A `let*` binds each name in turn. Optional defaults also see the earlier arguments. A function keeps the bindings it could see when it was made. The last example returns `(1 5)` because the second `x` has a separate binding. Updating the original binding with `setq` or `incf` changes what every function that shares it sees.

### Edit functions that share a variable

```lisp
(let* ((id 'wf-2080)
       (reader (lambda () (channel id))))
  (defun choose! (next) (setq id next))
  (defun selected () (reader)))
(describe selected)
(choose! 'drone)
(selected)
```

Click the definition returned by `(describe selected)`. The prompt brings back both functions because they share the selected channel through `reader`. Press Enter to keep them together. The last two lines select Drone and show its live mixer strip.

If two independent variables share a name, the editor can give one a suffix such as `n-2` to keep them separate. A quoted name stays unchanged. If one of the functions was created for this scene with `setq`, editing it keeps it connected until you leave the scene. Only the saved functions come back after a reload.

### Keep names across scenes

| Scope | Example | Lifetime |
| --- | --- | --- |
| Lexical | `(let ((x 3)) x)` | The expression and closures that capture it |
| App | `(defvar clicks 0 :scope :app)` | One panel, inside its button actions |
| Cue | `(defvar turn 1 :scope :cue)` | One visit to a tour stop |
| Scene | `(defvar calm 4 :scope :scene)` | The current scene, including the scene left on screen at Stop |
| Tour | `(defvar visits 0 :scope :tour)` | All stops and loops until Stop, the end or another tour |
| Session | `(defvar level-x 2 :scope :session)` | This page, across scenes and tours |
| Global | `(defvar level-x 3)`, `(defun …)` | This browser, across reloads |

Lookup runs from top to bottom. `(vars)` lists bindings outside lexical expressions, including shadowed names. `(vars :session)` filters them. `(scope 'level-x)` shows the first visible non-lexical binding.

`setq` updates the nearest temporary binding. If only a global exists, it makes a temporary name that hides the global. A new name belongs to the current panel action, otherwise the playing tour, otherwise the scene. Use `setf` to write the nearest binding even when it is global. `incf` and `decf` also change that binding. Use `defvar` with an explicit scope to choose exactly where to write. A keyword such as `:over` stands for itself.

```lisp
(defvar calm 4)
(setq calm 7)
(scope 'calm)
(scene "lamp street")
calm                     ; 4
```

An A/B mix keeps the surrounding names. Closing and reopening the listener keeps them too. When two tabs have the same definitions open, each tab saves only what you change.

A line happens all at once. If any part fails, the listener restores the previous settings, scene, windows and definitions. This includes a browser refusing a required save. Press **↑** to recall the input and try again.

A line like `(sky "Nebula") (flow 18 :over 2)` makes one history step. After the glide finishes, one `(undo)` restores both settings. Use `(undo)`, `(redo)` or a history step on a line without other changes to the scene.

A setting that moves with `:over` keeps moving when you hide or close the window. It stops when you change it yourself, load a scene or start a tour.

## Lists

The empty list and `nil` mean the same thing. Either turns off a switch and counts as zero in arithmetic. Displayed numbers may be rounded. Saved numbers and editable definitions keep the full value.

```lisp
(car '(a b c))                         ; a
(cdr '(a b c))                         ; (b c)
(cons 1 '(2 3))                        ; (1 2 3)
(cons 1 2)                             ; (1 . 2)
(mapcar #'1+ '(1 2 3))                 ; (2 3 4)
(scene (car (scenes "rain")))          ; load the first scene found
(car (events "sound"))                 ; the latest one: time, level, source and text
(dolist (p '((flow . 12) (mist . 40))) ; change settings from a list
  (funcall (car p) (cdr p)))
```

| For | There is |
| --- | --- |
| Lists | `car cdr cons list first rest last nth length append reverse member assoc`, and `cadr`, `cddr`, `caddr` and the others with two or three letters |
| Functions | `defun lambda funcall apply mapcar reduce remove-if remove-if-not` |
| Choosing | `if cond when unless and or` |
| Names and repeats | `let let* setq setf incf decf progn dotimes dolist quote function` |
| Numbers | `+ - * / 1+ 1- min max abs mod floor round random` |
| Comparing | `< > <= >= = eq equal not null atom listp consp numberp stringp` |

A function that ends by calling itself uses a tail call. Each line has a limit of 300,000 steps. This example opens a random scene from a search.

```lisp
(let ((found (scenes "rain"))) (scene (nth (random (length found)) found)))
```

A setting such as `rockHeight` in a scene’s JSON is `rock-height` here, and both work.
