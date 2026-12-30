# Daybook

In the WaterfallSim checkout, run `npm run test:sdk` and open `.cache/sdk/notes.html`. In the generated Studio project, open `notes.html` on the local server or choose **Apps → Daybook**. See `examples/README.md` in the checkout for setup.

## Save a draft and reopen its history

**Save file** downloads all three notes and their revisions. If you already have notes, save a backup before trying this. Opening a notebook replaces all three notes.

1. In **Journal**, select any existing text and type `Low tide`. Wait a second, then add `!`. The pause gives the exclamation mark its own undo step.
2. Press **Undo**. The editor shows `Low tide` and **Latest revision** shows `Low tide!`.
3. Press **Save file** while viewing the earlier draft. Switch to **Ideas**, then use **Open file** to select the `daybook.json` you just saved.
4. Daybook returns to **Journal** at `Low tide`. Press **Redo** to bring back the exclamation mark.
5. Press **Undo**, then **Keep as latest**. The shorter draft is now the newest revision. Press **Undo** again to recover `Low tide!`.

To share just the visible draft, choose **Export .txt**. If another window changes the notebook, Daybook stops autosaving in this window. Use **Save file** before reloading.

In [main.ts](main.ts), each note has its own `DocumentHistory`. When you edit an older draft, `keepDraft()` copies it to the end of the timeline first so later revisions stay available.
