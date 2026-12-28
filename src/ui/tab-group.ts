/** A page can keep its open tabs even when the view goes away. The selected
 * item is always present. Closing the last tab is deliberately unavailable. */
export interface TabItem {
  readonly id: string
  readonly label: string
  readonly shortLabel?: string
}
export type TabEdge = 'top' | 'bottom'
export type TabRequest =
  | { action: 'add' | 'close'; id?: string }
  | { action: 'reopen' }
  | { action: 'select'; id: string; activate?: boolean }
  | { action: 'move'; id: string; to: number }
  | { action: 'dock'; edge: TabEdge }

export class TabGroup<T extends TabItem> {
  private serial = 1
  private last?: { item: T; index: number } | undefined
  items: readonly T[]
  selected: T
  edge: TabEdge = 'top'

  constructor(private readonly create: (serial: number) => T, readonly limit: number) {
    this.selected = create(this.serial)
    this.items = [this.selected]
  }
  get canAdd() { return this.items.length < this.limit }
  get closed() { return this.last?.item }

  apply(request: TabRequest) {
    const items = [...this.items]
    switch (request.action) {
      case 'select':
        this.selected = items.find(item => item.id === request.id) ?? this.selected
        return
      case 'dock':
        this.edge = request.edge
        return
      case 'add': {
        if (!this.canAdd) return
        const index = request.id === undefined ? items.length - 1 : items.findIndex(item => item.id === request.id)
        if (index < 0) return
        this.selected = this.create(++this.serial)
        items.splice(index + 1, 0, this.selected)
        break
      }
      case 'move': {
        const index = items.findIndex(item => item.id === request.id)
        const item = items[index]
        if (!item || request.to === index || !items[request.to]) return
        items.splice(index, 1)
        items.splice(request.to, 0, item)
        break
      }
      case 'close': {
        if (items.length === 1) return
        const id = request.id ?? this.selected.id
        const index = items.findIndex(item => item.id === id)
        const item = items[index]
        if (!item) return
        this.last = { item, index }
        items.splice(index, 1)
        if (item === this.selected) this.selected = items[index] ?? items[index - 1] ?? this.selected
        break
      }
      case 'reopen':
        if (!this.last || !this.canAdd) return
        this.selected = this.last.item
        items.splice(this.last.index, 0, this.selected)
        this.last = undefined
        break
    }
    this.items = items
  }
}
