import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { PRESETS } from '@waterfallsim/donut/math'
import { html } from 'lit'
import '@waterfallsim/studio/ui/studio-tabs'
import type { DonutApp } from '@waterfallsim/donut/apps'

export interface AppGroup {
  id: string
  title: string
  tools: readonly string[]
}

/** A tool has exactly one owner. IDs stay independent of translated titles. */
export const appGroups: readonly AppGroup[] = [
  { id:'wave-lab', title:'Wave Lab', tools:['numbers','waves','chart','ops','codes'] },
  { id:'gallery', title:'Presets', tools:['presets','mix'] },
  { id:'surface', title:'Surface', tools:['shape','camera','paint','relief','spread'] },
  { id:'measurement', title:'Measure', tools:['pins','ruler','arc','compass','protractor','measure'] },
  { id:'inspection', title:'Inspector', tools:['inspector','probe','arrows','math'] },
  { id:'graphs', title:'Graphs', tools:['scope','xy','corkscrew','loop-coil','length','turns'] },
  { id:'analysis', title:'Maths', tools:['calculator','calculus','spectrum','pull','research'] },
  { id:'library', title:'Library', tools:['encyclopedia','guides'] },
  { id:'workspace', title:'Workspace', tools:['explorer','files','history','appearance'] },
]

const labels: Record<string,string> = { presets:'Browse '+PRESETS.length, measure:'Path', chart:'Chart', 'loop-coil':'Path coil', length:'Length',
  turns:'Turns', math:'Working', arrows:'Plane', pull:'Pull a Number' }

/** Mount only the selected tool. Changing tabs or searching does not edit the document. */
export class DonutWorkspace {
  readonly apps: DonutApp[]
  private readonly owners = new Map<string,string>()
  private readonly active = new Map<string,string>()

  constructor(readonly tools: readonly DonutApp[], private update: () => void, groups = appGroups) {
    const byId = new Map(tools.map(tool => [tool.id,tool]))
    this.apps = groups.map(group => {
      if (!group.tools.length || byId.has(group.id) || this.active.has(group.id)) throw Error('Invalid group ' + group.id)
      const items = group.tools.map(id => {
        const tool = byId.get(id)
        if (!tool || this.owners.has(id)) throw Error('Unknown or repeated tool ' + id)
        this.owners.set(id,group.id)
        return tool
      })
      const tabs = items.map(t => ({id:t.id,label:labels[t.id] ?? t.title,help:t.hint}))
      this.active.set(group.id,items[0]!.id)
      return {
        id:group.id, title:group.title, icon:items[0]!.icon,
        width:Math.max(...items.map(t => t.width)),
        hint:items.map(t => t.id==='measure'?'Path':t.id==='presets'?t.hint:t.title).join(' · '),
        view:() => {
          const id = this.active.get(group.id)!
          return html`<studio-tabs scrollable .tabs=${tabs} .selected=${id} label=${group.title}
            @change-view=${(e:CustomEvent<string>) => {
              if (this.owners.get(e.detail)===group.id) this.select(e.detail)
            }}>${byId.get(id)!.view()}</studio-tabs>`
        },
      }
    })
    if (this.owners.size !== tools.length) throw Error('Every tool needs one app')
  }

  owner(id: string) { return this.owners.get(id) ?? id }
  selected(app: string) { return this.active.get(app) }
  select(id: string) {
    const owner = this.owner(id)
    if (!this.active.has(owner)) throw Error('Unknown app or tool ' + id)
    if (owner!==id && id!==this.active.get(owner)) {
      this.active.set(owner,id)
      this.update()
    }
    return owner
  }
  search(query: string) {
    const q = query.toLowerCase().trim()
    if (!q) return this.apps
    const { matches } = searchQuery(q)
    const rank = (a: DonutApp) => {
      const name = a.title.toLowerCase()
      if (name===q || labels[a.id]?.toLowerCase()===q) return 0
      if (name.startsWith(q)) return 1
      if (name.includes(q) || labels[a.id]?.toLowerCase().includes(q)) return 2
      return matches(searchEntry(a.title,[labels[a.id] ?? a.title],a.hint)) ? 3 : 4
    }
    return [...this.tools,...this.apps.filter(a => !this.tools.some(t => t.title===a.title))]
      .filter(a => rank(a)<4).sort((a,b) => rank(a)-rank(b))
  }
}
