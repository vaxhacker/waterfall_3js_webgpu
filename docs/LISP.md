# WaterfallLISP

Open **Apps → WaterfallLISP** and type. Every setting is a function with the setting’s name.

```lisp
(flow)                 ; read it
(flow 18)              ; change it
(flow 18 :over 4)      ; get there in 4 seconds
(sky "Sunset")         ; choices go in quotes
(fire t)               ; switches take t or nil
```

For a single command you can leave out the parentheses: `flow 18` does the same as `(flow 18)`. Parentheses you forget to close at the end close themselves.

| To | Type |
| --- | --- |
| Find a setting | `(find "fog")` |
| Find a scene | `(scenes "rain")` |
| Load a scene | `(scene "gate")` loads the only scene with that word in its name, or lists them |
| Take back the last change | `(undo)` |
| See the basics | `(help)` |
| Close the window | `(bye)` |

**Tab** finishes a name. After a setting and a space, the prompt shows its value and what it takes. **↑** and **↓** bring back earlier lines. **Ctrl+C** stops settings that are still moving. Click a line of an answer to put it at the prompt.

## Write your own

```lisp
(defun storm () (rain 90) (wind 3) (mist 120))
(defun rush (n) (flow (min 24 (* n (flow)))))
```

Then `(storm)` and `(rush 2)` work like the built-in ones. They stay in this browser, not in scenes or links. `(forget 'storm)` removes one.

A line happens all at once. If any part of it fails, nothing changes, and one `(undo)` takes back everything it did. Loading a scene clears what can be undone.

The language has `if`, `let`, `progn`, `dotimes`, `setq`, `lambda`, `defun` and `quote`, with `+ - * / min max < > = equal not random list length car cdr cons nth`. It stops by itself after 100,000 steps. For a surprise:

```lisp
(let ((found (scenes "rain"))) (scene (nth (random (length found)) found)))
```

A setting such as `rockHeight` in a scene’s JSON is `rock-height` here, and both work.
