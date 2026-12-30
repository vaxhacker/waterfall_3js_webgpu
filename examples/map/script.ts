import { css, html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { selectField } from '@waterfallsim/sdk/controls'
import { claimed } from '@waterfallsim/sdk/input/focus'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { mapAutomation } from '@mapsimulator/sdk/automation'

export const mapScriptStyles = css`
  .instrument[data-panel=script]{--plate:#173e42;--mark:#9af4ce;overflow-wrap:anywhere;gap:9px}
  .map-prompt{display:grid;gap:7px}
  .map-prompt textarea{width:100%;min-height:102px;resize:vertical;padding:10px 12px;font:14px/1.5 ui-monospace,monospace;
    border-radius:8px;border:1px solid #ace4d446;color:#effff6;background:#071e24;caret-color:var(--mark)}
  .map-prompt .primary{flex:1.25}
  .map-prompt .row button{min-width:0}
  .map-answer{margin:0;min-height:4em;max-height:13em;overflow:auto;white-space:pre-wrap;
    padding:10px 12px;font:13px/1.45 ui-monospace,monospace;border-radius:8px;background:#081e25ba;color:var(--mark)}
  .map-answer[data-error]{color:#ffba9c}
  .map-reference{display:grid;gap:8px}
  .map-command{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px}
  .map-reference p{font-size:13px}
  .map-reference ul{display:grid;gap:5px;padding:0;margin:0;list-style:none;font-size:12px;color:var(--ui-muted)}
  .map-reference code{color:var(--mark);font-size:13px}
  .map-reference summary{cursor:pointer;line-height:36px;font-size:13px}
  @container(max-width:340px){.map-command{grid-template-columns:minmax(0,1fr)}}
  @media(pointer:coarse){
    [data-panel=script] button,[data-panel=script] select,.map-reference summary{min-height:44px}
    .map-prompt textarea{font-size:16px}
  }
`

const examples: Record<string, string> = {
  get_cell: '{cell: 0}',
  find_cells: '{terrain: "forest", limit: 3}',
  find_pieces: '{kind: "unit"}',
  get_piece: '{id: "u1"}',
  list_links: '{limit: 5}',
  preview_move: '{id: "u1", to: 0}',
  generate: '{kind: "board", seed: 35}',
  paint_cells: '{cells: [2, 3, 4], terrain: "forest", elevation: 0.64}',
  create_unit: '{name: "Cedar", cell: 5, symbol: "guard"}',
  update_unit: '{id: "u1", speed: 4}',
  create_city: '{name: "Spruce Bay", cell: 6}',
  update_city: '{id: "c1", population: 9000}',
  remove_piece: '{id: "u2"}',
  set_stacking: '{enabled: true}',
  set_link: '{from: 2, to: 17, connected: true}',
  move_unit: '{id: "u1", to: 0}',
  replay_route: '{id: "u1"}',
  set_view: '{grid: false}',
}
interface Field {
  type?: string
  enum?: string[]
  description?: string
  minimum?: number
  maximum?: number
}
function fieldHelp(field: Field) {
  const bounds = field.minimum === undefined ? '' : ' ' + field.minimum + '–' + field.maximum
  const type = field.enum?.join(' / ') ?? field.type + bounds
  return type + ' · ' + field.description
}

/** Prompt history, a draft and the local interpreter belong to one desktop,
 * so closing the window or using WebMCP never switches the current draft. */
export function mapScriptApp(automation: ReturnType<typeof mapAutomation>, refresh: () => void): DesktopApp {
  const editor = createRef<HTMLTextAreaElement>()
  const catalog = automation
    .list()
    .map(tool => ({ ...tool, name: tool.name.slice('map_'.length) }))
    .filter(tool => automation.scriptCommands.includes(tool.name))
  let selected = 0
  let draft = 'get_status()'
  let saved = draft
  let past = 0
  let cleared = false
  const entries: { source: string; answer: string; error: boolean }[] = []

  function submit() {
    if (!draft.trim()) return
    cleared = false
    const source = draft
    try {
      entries.unshift({ source, answer: automation.run(source), error: false })
      draft = ''
    } catch (error) {
      entries.unshift({ source, answer: error instanceof Error ? error.message : String(error), error: true })
    }
    if (entries.length > 50) entries.pop()
    past = 0
    refresh()
  }

  function recall(step: number) {
    cleared = false
    if (!past) saved = draft
    past = Math.max(0, Math.min(entries.length, past + step))
    draft = entries[past - 1]?.source ?? saved
    editor.value?.focus()
    refresh()
  }

  function key(e: KeyboardEvent) {
    if (claimed(e)) return
    const input = e.currentTarget as HTMLTextAreaElement
    if (e.key === 'Enter' && !e.shiftKey) {
      if (!e.repeat) submit()
    } else if (
      (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
      !e.shiftKey &&
      !draft.includes('\n') &&
      input.selectionStart === input.selectionEnd
    )
      recall(e.key === 'ArrowUp' ? 1 : -1)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  function insert() {
    const name = catalog[selected]!.name
    const example = name + '(' + (examples[name] ?? '') + ')'
    draft = !draft.trim() || draft === 'get_status()' ? example : draft + '\n' + example
    past = 0
    editor.value?.focus()
    refresh()
  }

  function reset() {
    automation.reset()
    cleared = true
    past = 0
    refresh()
  }

  return {
    id: 'script',
    title: 'WaterfallScript',
    icon: 'json',
    width: 580,
    description: 'Script the map and inspect command arguments',
    view: () => {
      const tool = catalog[selected]!
      const { required, properties } = tool.inputSchema
      const entry = cleared
        ? { answer: 'Variables cleared. Map, input and history kept.', error: false }
        : entries[Math.max(0, past - 1)]
      return html`<section class="instrument" data-panel="script">
        <div class="map-prompt">
          <label>WaterfallScript input
            <textarea ${ref(editor)} rows="4" autocomplete="off" autocapitalize="off"
              spellcheck="false" aria-label="WaterfallScript input" .value=${live(draft)}
              @input=${(e: Event) => {
                draft = (e.currentTarget as HTMLTextAreaElement).value
                if (past) {
                  past = 0
                  refresh()
                }
              }} @keydown=${key}></textarea>
          </label>
          <div class="row">
            <button class="primary" @click=${submit}>Run</button>
            <button ?disabled=${past === entries.length} @click=${() => recall(1)}>Older</button>
            <button ?disabled=${!past} @click=${() => recall(-1)}>Newer</button>
          </div>
          <small>Enter runs · Shift + Enter adds a line · ↑ ↓ recall single lines. One submission makes at most one map edit.</small>
        </div>
        <pre class="map-answer" role="status" tabindex="0" ?data-error=${entry?.error}>${entry ? (entry.error ? 'Error · ' : '') + entry.answer : 'Run get_status() to inspect the map.'}</pre>
        <div class="map-reference">
          <div class="map-command"><label>Command reference
            ${selectField(
              { label: 'Command reference' },
              catalog.map(
                ({ name }, i) => html`<option value=${name} .selected=${i === selected}>${name}()</option>`,
              ),
              (_, i) => {
                selected = i
                refresh()
              },
            )}
            </label>
            <button @click=${insert}>Insert example</button>
          </div>
          <p><b>${tool.annotations.readOnlyHint ? 'Inspect' : 'Change'} · ${tool.title}</b> ${tool.description}</p>
          ${
            Object.keys(properties).length
              ? html`<details>
            <summary>Arguments</summary>
            <ul>${Object.entries(properties).map(
              ([key, field]) => html`<li><code>${key}</code>
              ${required?.includes(key) ? '(required)' : '(optional)'} · ${fieldHelp(field)}</li>`,
            )}</ul>
          </details>`
              : nothing
          }
        </div>
        <button @click=${reset}>Reset script variables</button>
      </section>`
    },
  }
}
