# How we write code here

[Architecture](README.md) · [Add a feature](EXTENDING.md) · [Improvements and libraries](LIBRARIES.md)

`npm run style` checks what a script can check, for every file you changed. The rest is up to you and the reviewer.

## What comes first

1. **The picture, the sound and the frame rate.** No cleanup may cost any of them. If an abstraction makes a hot path slower, the abstraction goes.
2. **Old scenes, links and files open exactly as they did.**
3. **Code that reads well.** One pattern per problem, the same everywhere.

A hot path is anything that runs per frame, per audio block, per particle or per vertex. There:

- No new objects, arrays, closures, spreads or `Object.entries` per frame. Build lists once and loop over them.
- Give every member of a list the same shape, with the same fields in the same order, so calls stay fast.
- Measure before and after, on the same computer in the same minutes. Write both numbers in the pull request.

**When speed and a cleaner abstraction pull apart, that is the owner's decision.** Keep the fast code for now, and put the case in the pull request under *Hot path or abstraction*: the place, how often it runs, what the abstraction would make easier, both numbers, and what you recommend. Do not settle it silently in either direction.

## Patterns

Use the pattern that is here before you invent one. A new one needs two real users and a line in this table.

| You want | Pattern | Example |
| --- | --- | --- |
| Something people can add more of | **A definition and a list.** One object describes it, one list holds all, and everything else is built from the list | [setting-group.ts](../../src/simulation/settings/setting-group.ts), [app-definition.ts](../../src/interface/apps/app-definition.ts) |
| Several things that are used the same way | **A small interface**, named after its role. Callers loop and never ask which one it is | `InstrumentVoice` in [voice.ts](../../src/simulation/sound/voice.ts), `SavedPart` in [state-part.ts](../../src/simulation/core/state-part.ts) |
| A topic of the app that is more than a few methods | **A controller** that names what it needs from the shell in an interface, and is tested with a plain object | [window-controller.ts](../../src/interface/windows/window-controller.ts) |
| State and behavior shared by elements | **A reactive controller**, not a base class | [visible-meter.ts](../../src/interface/controls/visible-meter.ts) |
| A choice between a few shapes of data | **A union with a `kind`**, and a `switch` that the compiler checks for gaps | |
| A part that needs something from outside | **Pass it in.** No imports of the app, no globals | [reconstruction.ts](../../src/renderer/core/reconstruction.ts) |

Signs that a pattern is missing: a chain of `if (id === …)`, the same list of names in two files, or five lines that every new feature copies.

Signs of too much: an interface with one user, an option nobody sets, a function that only calls another, or a type that takes longer to read than the code it describes.

## Code that reads like a page

Somebody new should be able to scan a file and see its parts before reading a line of it. Group what belongs together, say what each thing is, and leave an empty line before the next group.

Not like this:

```ts
private budget = 0; private outlet = 0; private pourBudget = 0
private seed = initialDropSeed
skips = 0; roofAge = 0; roofShift = 0; time = 0; signalTime = 0
```

Like this:

```ts
// Clocks, in seconds
time = 0 // follows the speed slider
signalTime = 0 // for LFOs, never slowed down
roofAge = 0 // since the roof last moved

// Water still owed to the scene, in drops
private budget = 0 // from the lip
private pourBudget = 0 // from the pour tool

// Where the next drop starts
private outlet = 0 // which ribbon it leaves from
private seed = initialDropSeed // so that a saved scene rains the same
```

- **Group by meaning**: clocks together, sizes together, what the graphics card holds together. Put a short line above the group if its name is not plain.
- **A short note after a field** when the name does not say its unit, its range or its reason. Lower case, no full stop. Leave it out when it would only repeat the name: `width = 0 // the width` is noise.
- **One statement on a line.** One idea in a paragraph, then an empty line.
- **Name the steps.** Give a long expression parts with names, and a long function steps with names. If a function needs headings inside, it is several functions.
- **Lists of data stay tables**: one entry on a line, in an order that a person would look for.

## TypeScript

- **Let types follow from data.** Write the object, then `as const satisfies Shape`, then `keyof typeof`. Do not write a union by hand next to a list of the same names.
- **`satisfies` over `as`.** A cast turns the check off. Each one that stays has a comment that says why it is true. For the keys and entries of an object with known keys, use the helpers in [typed.ts](../../src/simulation/core/typed.ts).
- **No `any`, no `@ts-ignore`, no enums, no namespaces.** Use `unknown` at the edges and check it there.
- **No `!` where a check or a better type is possible.** In number crunching, `values[i]!` inside a loop whose bounds are plain to see is fine.
- **`interface` for a role that something implements, `type` for data, unions and derived types.**
- **`readonly` by default** for fields, arrays and parameters. Leave it off where the code writes on purpose.
- **End a `switch` over a union with `default: return unreachable(value)`**, so that a new member does not compile until it is handled.
- **Return early.** Keep the main path unindented.
- **Named exports only.** Export what another file uses and nothing more.
- **Functions for work, classes for things that own a resource** or live a long time. What a class opens, its `destroy` closes.

## Names

- A name says what a thing is for, in the words of the app: `poppies`, `lip`, `surge`. No `Manager`, `Helper`, `Util`, `Base` or `Impl`.
- Same idea, same word. `destroy` frees, `clear` empties, `copy` goes on like another one, `snapshot` and `restore` save and load, `read` checks what was loaded and changes nothing, `update` moves one step on.
- A yes or no reads like one: `active`, `hasRoots`, `isFrame`.

## Comments

Every source file starts with a comment that says what the file is for, in one to three sentences. If it applies, add what it does not do, or what has to be true before you use it. It comes before the imports:

```ts
/**
 * Poppies on both banks: where each stem stands, its age and its color.
 * Drawing is in renderer/plants/poppies/poppy-bed.ts. Nothing here may depend on the camera.
 */
import type { Settings } from './settings'
```

After that:

- `/** … */` on every export whose name and type do not say it all. Say what it promises, its units, and what surprises people. Do not repeat the types.
- `//` for a group of fields, for a unit, and inside a function for **why**: a limit, a trade, a bug in a browser, a number somebody tuned.
- No commented-out code, no history, no names of people. Git has those.
- When you change what the code does, change its comment in the same commit.

## Where documentation lives

| What | Where |
| --- | --- |
| What a file is for | the comment at its top |
| What an export promises | `/** … */` on it |
| How the parts fit together | [README.md](README.md) in this folder |
| How to add something | [EXTENDING.md](EXTENDING.md) |
| What to improve next | [LIBRARIES.md](LIBRARIES.md) |
| How we write code | this file |
| What a feature does for the person using it | its page in [docs](..) |

Say each thing once and link to it from elsewhere. A change that adds a pattern or moves a boundary updates the page in the same pull request. `tests/documentation.test.mjs` checks the links.

## Format and lint

Biome formats and lints, with the rules in [biome.json](../../biome.json). Nobody discusses spacing by hand.

- `npm run style` checks the files you changed: header, lint, and format for new files. A move that leaves a module identical after rewriting its paths keeps its existing header policy. Lint still runs on the whole move. Editing the module at the same time requires a header.
- `npm run format -- FILE…` formats files.
- Older files are formatted all at once, in a commit of their own, when no large branch is open. Until then, do not reformat a file that you only edit, since that hides your change and collides with other branches.
- Leave one empty line between functions and between the steps of a longer one. Order in a file: header, imports, types, constants, then exports before the helpers they use, unless a constant needs its helper first.

## Before you open a pull request

- [ ] `npm run style` and `npm run check` pass
- [ ] The tests of the parts you touched pass, and new behavior has one
- [ ] Nothing on a hot path got slower, with numbers
- [ ] New files have a header, and the pages above still tell the truth
