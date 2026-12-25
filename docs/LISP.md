# WaterfallLISP

Open **Apps → WaterfallLISP** and type. Every setting is a function with the setting’s name.

```lisp
(flow)                 ; read it
(flow 18)              ; change it
(flow 18 :over 4)      ; get there in 4 seconds
(sky "Sunset")         ; choices go in quotes
(fire t)               ; switches take t or nil
```

For a single command you can leave out the parentheses: `flow 18` does the same as `(flow 18)`. The parentheses still missing at the end show faintly, and Enter closes them for you. Next to a parenthesis, the one that belongs to it lights up. One `)` too many changes nothing, and the answer says where it is.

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

**Tab** finishes a name, a choice or a scene. Press it again to list what fits, and again to step through the list. **Shift+Tab** steps back, **Enter** keeps the one you are on and **Esc** closes the list. On a phone a few matches show above the prompt while you type. After a setting and a space, the prompt shows its value and what it takes. **↑** and **↓** bring back earlier lines. **Ctrl+C** stops settings that are still moving. **Shift+Enter** starts a new line, and pasted lines stay as they are. Click a line of an answer to put it at the prompt.

If a change does nothing in this scene, the answer often says why. After `(rate-a 2)` on a synced LFO, for example, it tells you to switch off Sync.

Drag the window’s bottom right corner to resize it, or double-click the corner for the usual size.

## Answers with controls

Some answers are more than text. They show the same controls as the app’s own windows:

| Type | You get |
| --- | --- |
| `(flow)`, `(sky)`, `(fire)` | The setting’s slider, list or switch, with its LFO switches and pin |
| `(tint-water-hue)` | A slider and a swatch that opens the color picker |
| `(lfo 'a)` | The wave, its rate and depth, and what it moves |
| `(channel 'drone)` | The strip of the mixer |
| `(scenes "rain")` | Pictures. Click one to open the scene |
| `(find "fog")` | One control for each setting it found |

They show the scene that is open now, also when you change it somewhere else. Click a name to put the call at the prompt as it stands, such as `(flow 18)`. After you turn a slider you can type on, and the letters go to the prompt.

A list of names shows all of them, so a function can be a small panel of your own:

```lisp
(defun desk () '(flow mist sky (lfo a) (channel drone)))
(desk)
```

Reading shows a control and changing answers in a line of text. The value is the same as before: `(* 2 (flow))` is a number. Selected answers copy as text.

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

Then `(storm)` and `(rush 2)` work like the built-in ones. They stay in this browser, not in scenes or links. `(forget 'storm)` removes one. If a later version takes a name you use, yours stays until you forget it.

`(describe 'storm)` shows a function you wrote. Click it to edit it. Words from other Lisps, such as `defparameter`, answer with what to type here.

| Level | Made with | Lasts |
| --- | --- | --- |
| Global | `(defvar mist-top 80)`, `(defun …)` | Through scenes, tours and a reload |
| Local | `(setq calm 4)` | Until you open another scene or tour |

`setq` is for names of your own. To change a setting, type `(flow 18)`.

```lisp
(defvar calm 4)                  ; everywhere
(setq x 2)                       ; this scene, or this whole tour
(defun rush (n) (flow (* n calm)))
(scene "lamp street")
calm                             ; 4
x                                ; x belonged to the last scene
(rush 3)                         ; works
```

With two tabs open, what you forget or replace in one stays that way, unless you make or change it again in the other.

In a tour, names last through every stop and loop. When you stop it, the scene on screen keeps them. An A/B mix keeps them too.

A line happens all at once. If any part of it fails, no setting, scene, window or function changes. It also fails if what it makes is too big to save. `(undo)`, `(redo)` and a step of the history need a line without other changes to the scene.

A setting that moves with `:over` keeps moving when you hide or close the window. It stops when you change it yourself, load a scene or start a tour.

## Lists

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

A function can end by calling itself as often as it likes (tail calls). A line stops by itself after 300,000 steps. For a surprise:

```lisp
(let ((found (scenes "rain"))) (scene (nth (random (length found)) found)))
```

A setting such as `rockHeight` in a scene’s JSON is `rock-height` here, and both work.
