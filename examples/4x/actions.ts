import { html } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Desk, Galaxy } from '@4xsimulator/sdk/model'
import { readGalaxy } from '@4xsimulator/sdk/exchange'
import { choose } from '@4xsimulator/sdk/leaders'

// A JSON batch is data only. Names cannot introduce source and values are
// serialized as literals before the SDK interpreter checks each command.
export function scriptFromJSON(source: string) {
  const list: unknown = JSON.parse(source)
  if (!Array.isArray(list) || !list.length || list.length > 100)
    throw Error('Use an array of 1–100 commands.')
  return list
    .map(v => {
      if (
        !v ||
        typeof v !== 'object' ||
        Object.keys(v).some(k => !['command', 'args'].includes(k)) ||
        typeof v.command !== 'string' ||
        !/^([a-z][a-z0-9_]+)$/.test(v.command) ||
        (v.args !== undefined && (!v.args || typeof v.args !== 'object' || Array.isArray(v.args)))
      )
        throw Error('Each entry needs a command name and optional args object.')
      return v.command + '(' + (v.args === undefined ? '' : JSON.stringify(v.args)) + ')'
    })
    .join(';')
}
export function replaceGalaxy(draft: Galaxy, next: Galaxy) {
  delete draft.decade
  delete draft.wars
  delete draft.awards
  delete draft.archive
  Object.assign(draft, next)
}
export function configurations(
  d: Desk,
  run: (source: string) => string,
  download: (body: string, name: string) => void,
): DesktopApp {
  let mode = 0,
    body = '',
    result = '',
    initialized = false
  const refresh = () => {
    body = JSON.stringify(mode ? [{ command: 'get_status' }] : d.game, null, 2)
    initialized = true
    result = ''
  }
  return {
    id: 'configuration',
    title: 'JSON Configuration',
    description:
      'Edit a complete scenario or execute a list of WaterfallScript commands in one history step.',
    icon: 'layers',
    width: 578,
    view() {
      if (!initialized) refresh()
      const submit = (apply: boolean) => {
        try {
          if (mode) {
            const script = scriptFromJSON(body)
            if (apply) {
              d.speed = 0
              result = run(script)
            } else result = 'Batch preview · commands are checked at execution\n' + script
          } else {
            const g = readGalaxy(body)
            result = 'Valid galaxy · ' + g.systems.length + ' systems · ' + g.factions.length + ' empires'
            if (apply) {
              d.speed = 0
              result = d.edit(draft => replaceGalaxy(draft, g), 'Applied JSON configuration')
                ? 'Applied at month ' + g.turn
                : 'No changes applied.'
            }
          }
        } catch (error) {
          result = String(error)
        }
        d.refresh()
      }
      return html`<section class="instrument" data-panel="configuration">
 ${choose('Document', ['Galaxy state', 'Command batch'], mode, i => {
   mode = i
   refresh()
   d.refresh()
 })}
 <small>${mode ? 'Use an array of command and args pairs. A failed command cancels the entire batch.' : 'This is a snapshot. Refresh to capture later turns. Applying replaces the entire galaxy and can be undone.'}</small>
 <textarea aria-label="JSON document" spellcheck="false" style="font:12px/1.5 monospace;min-height:270px;background:#091523;color:#d6f2fc;padding:10px;width:100%;resize:vertical;border:1px solid #436080" .value=${body} @input=${(
   e: Event,
 ) => {
   body = (e.target as HTMLTextAreaElement).value
 }}></textarea>
 <div class="row"><button @click=${() => {
   refresh()
   d.refresh()
 }}>${mode ? 'Example' : 'Refresh snapshot'}</button>
 <button @click=${() => submit(false)}>${mode ? 'Preview' : 'Validate'}</button>
 <button @click=${() => submit(true)}>${mode ? 'Run batch' : 'Apply galaxy'}</button>
 <button @click=${() => download(body, mode ? 'orders.json' : 'galaxy.json')}>Download JSON</button></div>
 <label>Open JSON<input type="file" accept=".json,application/json" @change=${async (e: Event) => {
   const input = e.target as HTMLInputElement,
     file = input.files?.[0]
   if (!file) return
   try {
     body = await file.text()
     result = 'Loaded ' + file.name
   } catch (error) {
     result = String(error)
   }
   input.value = ''
   d.refresh()
 }}></label>
 <pre style="white-space:pre-wrap;overflow-wrap:anywhere">${result}</pre>
 <button @click=${() => d.open?.('script')}>WaterfallScript</button></section>`
    },
  }
}
