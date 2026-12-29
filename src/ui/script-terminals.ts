import type { Entry } from '@waterfallsim/studio/ui/script-shown'
import type { Appearance, ColorScheme } from '@waterfallsim/studio/ui/command-appearance'
import type { PromptPosition } from '@waterfallsim/studio/ui/command-prompt'
import type { Action } from '@waterfallsim/studio/ui/script-panel'
import { SceneScript, type Answer, type AppView } from '@waterfallsim/studio/ui/scene-script'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { TabGroup } from '@waterfallsim/studio/ui/tab-group'

const kept = 200
export const schemes = [
  { name: 'Ocean', background: '#081d33', accent: '#80f0d9' },
  { name: 'Phosphor', background: '#06190f', accent: '#8dff92' },
  { name: 'Amber', background: '#241609', accent: '#ffca66' },
  { name: 'Orchid', background: '#211332', accent: '#f1a6ff' },
] as const satisfies readonly ColorScheme[]

/** Only data survives a switch. A background terminal owns no DOM, timers,
 * editor subscriptions or simulator references. */
export class ScriptTerminal {
  readonly language = new SceneScript()
  readonly id: string
  readonly label: string
  readonly shortLabel: string
  entries: readonly Entry[] = []
  typed: readonly string[] = []
  appearance: Appearance = { scheme: schemes[0].name, opacity: 100 }
  draft = ''
  position?: PromptPosition | undefined
  scroll?: number | undefined

  constructor(number: number) {
    this.id = String(number)
    this.label = `Terminal ${number}`
    this.shortLabel = `T${number}`
  }

  record(input: string, answer: Answer, action?: Action) {
    if (answer.reset) this.typed = []
    else if (!action && this.typed.at(-1) !== input) this.typed = [...this.typed, input].slice(-kept)
    const entry = action?.label ? { action: action.label, lines: answer.lines } : { input, lines: answer.lines }
    this.entries = answer.clear || answer.reset ? [] : [...this.entries, entry].slice(-kept)
    if (answer.pending) void answer.pending.then(reply => {
      // The user may have cleared this terminal, switched tabs or typed
      // another line while a probe, a sound request or an article was loading.
      if (!this.entries.includes(entry)) return
      const lines = [...entry.lines.slice(0, -1), reply.wrong ? { ...reply, fill: input } : reply]
      this.entries = this.entries.map(item => item === entry ? { ...item, lines } : item)
    })
  }

  retirePanels() {
    this.entries = this.entries.map(entry => {
      if (!entry.lines.some(line => line.shown?.kind === 'panel')) return entry
      const lines = entry.lines.map(line => line.shown?.kind === 'panel'
        ? { text: line.text, note: 'Panel closed on scene change.' } : line)
      return { ...entry, lines }
    })
  }
}

/** A window owner can retain this object across mounts. Constructing it in the
 * shell does not require importing the interpreter before the app is opened. */
export interface ScriptSession {
  terminals?: ScriptTerminals
  dismissed?: boolean
}

/** Terminals share the simulator, never the evaluator. A scene transition must
 * also retire callbacks in the background and in the tab that can reopen. */
export class ScriptTerminals extends TabGroup<ScriptTerminal> {
  private opened: object | undefined
  private cueOwner: object | undefined

  constructor() { super(number => new ScriptTerminal(number), 8) }

  private retire(visit: boolean, cue: object | undefined, submitted?: ScriptTerminal) {
    for (const tab of this.closed ? [...this.items, this.closed] : this.items) {
      // The submitting evaluator already retired old callbacks and registered
      // the new ones for a panel returned in the same submission as scene().
      if (tab !== submitted) {
        if (visit) tab.language.leave()
        else if (cue) tab.language.nextCue()
        else tab.language.endTour()
      }
      tab.retirePanels()
    }
  }
  catchUp(opened: object | undefined, cue: object | undefined) {
    const changed = !!opened && opened !== this.opened
    if (!changed && cue === this.cueOwner) return false
    this.opened = opened
    this.cueOwner = cue
    this.retire(changed, cue)
    return true
  }
  visited(opened: object | undefined) {
    this.opened = opened
    this.cueOwner = undefined
  }
  enter(input: string, settings: Settings, app: AppView, action?: Action) {
    const tab = this.selected
    const answer = tab.language.run(input, settings, app, action?.callback)
    if (answer.visit !== undefined) this.retire(true, undefined, tab)
    tab.record(input, answer, action)
    return answer
  }
}
