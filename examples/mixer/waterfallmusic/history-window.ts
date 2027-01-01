// The session sheet, timeline and inspector share the same cursor. A closed
// window costs nothing to refresh, even on a very long branch.
import { css, html, LitElement, type PropertyValues } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { isField, settingLabel } from '@waterfallsim/studio/ui/catalog'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { SheetColumn, SheetRow } from '@waterfallsim/studio/ui/sheet-rows'
import { amount, stepTime } from '@waterfallsim/studio/ui/step-words'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/step-sheet'
import '@waterfallsim/studio/ui/step-details'
import '@waterfallsim/studio/ui/step-timeline'
import '@waterfallsim/studio/ui/reference/history-buttons'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { MusicHistory, SongStep } from '@waterfallmusic/sdk/history'
import { leadField } from '@waterfallmusic/sdk/song-title'

const columns: { id: SheetColumn; name: string }[] = [
  { id: 'step', name: '#' },
  { id: 'time', name: 'Time' },
  { id: 'name', name: 'Step' },
  { id: 'place', name: 'Track' },
  { id: 'before', name: 'Before' },
  { id: 'after', name: 'After' },
  { id: 'from', name: 'From' },
  { id: 'state', name: 'State' },
]

function show(value: unknown) {
  if (typeof value === 'boolean') return value ? 'On' : 'Off'
  if (typeof value === 'number') return String(+value.toFixed(4))
  if (typeof value !== 'string') return ''
  // A lane or an arm holds the key of the control that it moves.
  return isField(value) ? settingLabel(value) : value
}

function row(history: MusicHistory, step?: SongStep): SheetRow {
  const id = step?.id ?? 0
  const first = step?.change && leadField(step.change)
  return {
    id: String(id),
    step: id,
    time: step?.at ?? history.began,
    name: step?.name ?? 'Start',
    place: step?.track ?? '',
    before: step?.before ?? show(first?.before),
    after: step?.after ?? show(first?.after),
    from: step?.parent ?? 0,
    state: '',
    scene: '',
    changes: 0,
    control: '',
    input: '',
  }
}

/** A searchable song history. Selecting a row or a dot visits that edit. */
export class MusicHistoryWindow extends LitElement {
  static override properties = {
    history: { attribute: false },
    revision: { state: true },
    query: { state: true },
  }
  static override styles = [
    ...foundation,
    css`
    :host {
      display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr);
      height: min(560px, var(--own-height, var(--window-height, 75dvh)) - 68px);
      grid-template-rows: auto auto minmax(106px, 1fr) minmax(64px, .47fr); gap: 10px;
    }
    header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 6px 8px 0; }
    search-field { flex: 1 1 124px; }
    small { color: var(--ui-muted); font-size: var(--ui-detail); font-variant-numeric: tabular-nums; }
    music-dropdown {
      flex: 1 1 185px; min-width: 0; height: 34px; padding-inline: 6px;
      border: var(--ui-stroke); border-radius: var(--ui-radius);
      background: var(--desk-field-bg, #05131942); color: var(--desk-field-ink, inherit);
      font: inherit; font-size: var(--ui-label); text-overflow: ellipsis;
    }
    step-sheet, step-details { border-top: var(--ui-stroke); min-height: 0; }
    step-details { padding: 10px 6px; overflow: auto; }
  `,
  ]
  declare history: MusicHistory
  declare private revision: number
  declare private query: string
  private readonly rows = new WeakMap<SongStep, SheetRow>()
  private readonly refresh = () => this.revision++

  constructor() {
    super()
    this.revision = 0
    this.query = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    this.history?.addEventListener('change', this.refresh)
    this.refresh()
  }
  override disconnectedCallback() {
    this.history?.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('history')) {
      changed.get('history')?.removeEventListener('change', this.refresh)
      this.history.addEventListener('change', this.refresh)
    }
  }
  private readonly visit = (event: CustomEvent<string>) => this.history.go(Number(event.detail))
  protected override render() {
    const { history } = this
    const { at, tip } = history.line
    const done = new Set(history.trail(at)),
      ahead = new Set(history.trail(tip))
    const words = this.query.toLowerCase().split(/\s+/).filter(Boolean)
    const selected = row(history, history.step(at))
    const rows: SheetRow[] = []
    const add = (item: SheetRow) => {
      const { step, name, place, before, after } = item
      const state = step === at ? 'Now' : done.has(step) ? '' : ahead.has(step) ? 'Undone' : 'Other version'
      if (words.length) {
        const text = [step, name, place, before, after, state].join(' ').toLowerCase()
        if (!words.every(word => text.includes(word))) return
      }
      rows.push({ ...item, state })
    }
    add(row(history))
    const children = history.children()
    const branches: SheetRow[] = []
    for (const siblings of children.values())
      for (const step of siblings) {
        const item = this.rows.get(step) ?? row(history, step)
        this.rows.set(step, item)
        if (!children.has(step.id)) branches.push(item)
        add(item)
      }
    const facts: [string, string][] = [
      ['Track', selected.place],
      ['Time', stepTime(selected.time)],
      ['Before', selected.before],
      ['After', selected.after],
      ['From', at ? String(selected.from || 'Start') : ''],
    ]
    return html`<header>
        <search-field label="Search history" .value=${this.query}
          @search-change=${(e: CustomEvent<string>) => (this.query = e.detail)}></search-field>
        <small>${amount(history.size, 'step')}${branches.length > 1 ? ' · ' + branches.length + ' branches' : ''}</small>
        ${branches.length > 1 ? this.branchMenu(branches, selected) : null}
      </header>
      <step-timeline .history=${history} .revision=${this.revision} .selected=${selected.id}
        @select-row=${this.visit} @choose-row=${this.visit}></step-timeline>
      <step-sheet .columns=${columns} .rows=${rows} .selected=${selected.id}
        @select-row=${this.visit} @choose-row=${this.visit}></step-sheet>
      <step-details .entry=${{ name: selected.name, facts }}></step-details>`
  }

  // List every endpoint, including those outside the current sheet search.
  // An intermediate step is not the end of its Redo branch.
  private branchMenu(branches: SheetRow[], selected: SheetRow) {
    const choices = branches
      .sort((a, b) => a.step - b.step)
      .map(({ id, name, place, after }) => ({
        id,
        label: '#' + id + ' · ' + name,
        detail: [place, after].filter(Boolean).join(' · '),
      }))
    return rowMenu(
      html,
      { label: 'History branch', placeholder: 'Go to branch' },
      choices,
      selected.id,
      id => {
        if (this.history.go(Number(id))) this.query = ''
      },
    )
  }
}
customElements.define('music-history', MusicHistoryWindow)

export function historyApp(history: MusicHistory): DesktopApp {
  return {
    id: 'history',
    title: 'History',
    icon: 'clock',
    width: 820,
    view: () => html`<music-history .history=${history}></music-history>`,
  }
}

export function historyKeys(history: MusicHistory) {
  const next = history.ahead()
  return html`<history-buttons editing .back=${history.canUndo ? history.step(history.line.at)?.name : ''}
    .forward=${next ? history.step(next)?.name : ''}
    @travel=${(e: CustomEvent<number>) => (e.detail < 0 ? history.undo() : history.redo())}></history-buttons>`
}
