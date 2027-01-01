import { appAutomation, command as defineCommand, type AppCommand } from '@waterfallsim/studio/automation/app'
import type { Desktop } from '@waterfallsim/studio/ui/desktop'
import { freshCity, freshUnit, mapKinds, mapTypes, starNames, type MapSession } from '@mapsimulator/sdk/apps'
import {
  cellAddress,
  terrains,
  type Atlas,
  type City,
  type MapProject,
  type Unit,
} from '@mapsimulator/sdk/model'

type Stage = ReturnType<MapProject['beginEdit']>
interface StorageSlot {
  snapshot: Atlas | undefined
}
interface Launcher {
  desktop: Desktop
  open(id: string): Promise<void>
}

const read = { readOnly: true }
const readNames = { ...read, untrusted: true }
const write = { readOnly: false }
const integer = (minimum: number, maximum: number, description: string) =>
  ({ type: 'integer', minimum, maximum, description }) as const
const scale = (minimum: number, maximum: number, description: string) =>
  ({ type: 'number', minimum, maximum, description }) as const
const choice = <T extends string>(values: readonly T[], description: string) =>
  ({ type: 'string', enum: values, description }) as const
const flag = (description: string) => ({ type: 'boolean', description }) as const
const text = (maxLength: number, description: string) =>
  ({ type: 'string', minLength: 1, maxLength, description }) as const
const cell = integer(0, 42 * 28 - 1, 'Zero-based index from the top left, in row order. Must be on this map.')
const id = text(64, 'Exact piece ID from find_pieces, such as u1 or c1.')
const terrain = choice(terrains, 'Terrain key. For star colours see list_kinds.')
const region = integer(0, 255, 'District number.')
const elevation = scale(0, 1, 'Normalized height or star brightness.')
const page = {
  offset: {
    ...integer(0, Number.MAX_SAFE_INTEGER, 'Use nextOffset with the same filters to continue.'),
    default: 0,
  },
  limit: { ...integer(1, 20, 'Maximum number of results.'), default: 10 },
}
const piece = {
  name: text(80, 'Display name. Use a unique ID to distinguish pieces with the same name.'),
  cell,
  color: { ...text(7, 'Six-digit RGB hex colour, including #.'), pattern: '^#[a-fA-F0-9]{6}$' },
}
const unit = {
  ...piece,
  symbol: choice(['scout', 'guard', 'ship', 'knight'], 'Unit emblem.'),
  speed: scale(0.01, 1000, 'Animation speed in spaces per second.'),
  strength: scale(0, 1000000, 'Design value. There is no combat simulation.'),
}
const city = {
  ...piece,
  population: integer(0, 1000000000, 'Number of residents.'),
  radius: scale(0, 42, 'Area of influence in spaces.'),
}
const destination = { id, to: cell }

// The Studio adapter checks the command schema before calling a handler.
// Infer optional and required fields from the same descriptors used for discovery.
type Value<F> = F extends { enum: readonly (infer T)[] }
  ? T
  : F extends { type: 'boolean' }
    ? boolean
    : F extends { type: 'string' }
      ? string
      : F extends { type: 'array' }
        ? number[]
        : number
type Input<P, K extends keyof P> = { [F in K]: Value<P[F]> } & { [F in Exclude<keyof P, K>]?: Value<P[F]> }

function command<P extends Record<string, object>, K extends keyof P & string>(
  name: string,
  title: string,
  description: string,
  options: Parameters<typeof defineCommand>[6],
  properties: P,
  required: K[],
  handle: (args: Input<P, K>) => unknown,
): AppCommand {
  return defineCommand(
    name,
    title,
    description,
    properties,
    required,
    args => handle(args as Input<P, K>),
    options,
  )
}

function paginate<T>(items: T[], { offset = 0, limit = 10 }: { offset?: number; limit?: number }) {
  const end = offset + limit
  return {
    found: items.length,
    results: items.slice(offset, end),
    ...(end < items.length ? { nextOffset: end } : {}),
  }
}

function status(a: Atlas) {
  const { kind, columns, rows, seed, stacking } = a
  return {
    kind,
    columns,
    rows,
    seed,
    stacking,
    cells: a.cells.length,
    cities: a.cities.length,
    units: a.units.length,
    links: a.links.length,
  }
}

function at(a: Atlas, index: number) {
  const { label } = cellAddress(a, index)
  return { cell: index, label, ...a.cells[index]! }
}

function byId<T extends City | Unit>(pieces: T[], key: string) {
  const piece = pieces.find(item => item.id === key)
  if (!piece) throw Error('Unknown piece ID in this collection. Use find_pieces.')
  return piece
}

function describe(piece: Unit | City) {
  if (!('route' in piece)) return { kind: 'city', ...piece }
  const { route, ...design } = piece
  return { kind: 'unit', ...design, steps: Math.max(0, route.length - 1) }
}

function requireEdit(fields: object) {
  if (!Object.keys(fields).length) throw Error('Specify at least one field to change.')
}

function projectCommands(session: MapSession, storage: StorageSlot, stage?: Stage) {
  const project = stage?.project ?? session.project
  const slot = stage ? { ...storage } : storage
  const view = stage ? { grid: session.grid, labels: session.labels } : session
  let motion: Unit | undefined
  let history: 'undo' | 'redo' | undefined
  function animate(piece: Unit) {
    if (stage) motion = piece
    else {
      session.mover = piece.id
      session.replay(piece.id)
    }
  }
  function historyAction(action: 'undo' | 'redo') {
    if (!(action === 'undo' ? session.project.canUndo : session.project.canRedo)) {
      throw Error('There is no map edit to ' + action + '.')
    }
    if (stage) history = action
    else project[action]()
    return { action }
  }

  const operations: AppCommand[] = [
    command(
      'get_status',
      'Inspect map',
      'Read the saved layout, piece and link counts, view layers and available history. Cells start at zero and run left to right, then down.',
      read,
      {},
      [],
      () => {
        const changed = stage?.changed() ?? false
        return {
          ...status(project.state),
          grid: view.grid,
          labels: view.labels,
          canUndo: changed || session.project.canUndo,
          canRedo: !changed && session.project.canRedo,
          painting: session.atlas !== session.project.state,
          snapshot: slot.snapshot ? status(slot.snapshot) : null,
        }
      },
    ),
    command(
      'list_kinds',
      'List map layouts',
      'Show each generator, default dimensions, terrain keys and corresponding star colours.',
      read,
      {},
      [],
      () => ({
        kinds: mapKinds.map(kind => ({ kind, ...mapTypes[kind] })),
        terrains,
        starColours: starNames,
      }),
    ),
    command(
      'get_cell',
      'Inspect a space',
      'Read terrain, normalized centre, printed address, occupants and traversable neighbours, including links. Use find_pieces for the full stack.',
      readNames,
      { cell },
      ['cell'],
      ({ cell }) => {
        const a = project.state
        const units = a.units.filter(u => u.cell === cell)
        return {
          ...at(a, cell),
          city: a.cities.find(c => c.cell === cell)?.id ?? null,
          units: units.slice(0, 20).map(u => u.id),
          unitCount: units.length,
          neighbours: project.neighbours(cell),
        }
      },
    ),
    command(
      'find_cells',
      'Search the map',
      'Filter spaces in row order. Combine district, terrain, height range and occupancy. Walls can be empty but block placement and movement.',
      read,
      {
        terrain,
        region,
        minElevation: elevation,
        maxElevation: elevation,
        occupied: flag('True for a city or unit, false for neither.'),
        ...page,
      },
      [],
      args => {
        const { terrain, region, minElevation = 0, maxElevation = 1, occupied } = args
        if (minElevation > maxElevation) throw Error('Minimum elevation exceeds maximum elevation.')
        const a = project.state
        const taken = new Set([...a.units, ...a.cities].map(p => p.cell))
        const matches: number[] = []
        a.cells.forEach((item, index) => {
          if (
            (terrain === undefined || terrain === item.terrain) &&
            (region === undefined || region === item.region) &&
            item.elevation >= minElevation &&
            item.elevation <= maxElevation &&
            (occupied === undefined || taken.has(index) === occupied)
          )
            matches.push(index)
        })
        const result = paginate(matches, args)
        return {
          ...result,
          results: result.results.map(index => ({ ...at(a, index), occupied: taken.has(index) })),
        }
      },
    ),
    command(
      'find_pieces',
      'Find units and cities',
      'Search IDs and names without regard to case. Filter by kind and cell to inspect stacks. Use get_piece for a recorded route.',
      readNames,
      {
        query: text(80, 'Part of a name or ID.'),
        kind: choice(['unit', 'city'], 'Restrict the collection.'),
        cell,
        ...page,
      },
      [],
      args => {
        const { kind, cell } = args
        const a = project.state
        if (cell !== undefined) cellAddress(a, cell)
        const query = args.query?.toLowerCase() ?? ''
        const items = [...a.units, ...a.cities].filter(
          p =>
            (!kind || kind === ('route' in p ? 'unit' : 'city')) &&
            (cell === undefined || p.cell === cell) &&
            (p.name.toLowerCase().includes(query) || p.id.toLowerCase().includes(query)),
        )
        const result = paginate(items, args)
        return { ...result, results: result.results.map(describe) }
      },
    ),
    command(
      'get_piece',
      'Inspect a unit or city',
      'Read the full design, position and last recorded route, if applicable.',
      readNames,
      { id },
      ['id'],
      ({ id }) => {
        const a = project.state
        const p = byId([...a.units, ...a.cities], id)
        return { ...describe(p), ...('route' in p ? { route: p.route } : {}) }
      },
    ),
    command(
      'list_links',
      'List roads and jump lanes',
      'Read explicit two-way links. An incident wall closes a link without removing it. Natural neighbours appear in get_cell.',
      read,
      { cell, ...page },
      [],
      args => {
        const a = project.state
        const { cell } = args
        if (cell !== undefined) cellAddress(a, cell)
        const result = paginate(
          cell === undefined ? a.links : a.links.filter(link => link.includes(cell)),
          args,
        )
        return {
          ...result,
          results: result.results.map(([from, to]) => ({
            from,
            to,
            open: a.cells[from]!.terrain !== 'wall' && a.cells[to]!.terrain !== 'wall',
          })),
        }
      },
    ),
    command(
      'preview_move',
      'Plan a move',
      'Find the shortest legal route for a unit, including both endpoints. Occupied destinations need stacking. This preserves position and history.',
      read,
      destination,
      ['id', 'to'],
      ({ id, to }) => {
        const route = project.previewMove(id, to)
        return { id, route, steps: route.length - 1 }
      },
    ),
    command(
      'generate',
      'Create a map',
      'Replace the entire map with a seeded landscape, two cities and two units in single occupancy. Omitted dimensions use list_kinds defaults. Undo restores the previous map.',
      write,
      {
        kind: choice(mapKinds, 'Layout key.'),
        seed: integer(-2147483648, 4294967295, 'Reuse this value and dimensions to reproduce the landscape.'),
        columns: integer(6, 42, 'Spaces across.'),
        rows: integer(6, 28, 'Spaces down.'),
      },
      ['kind', 'seed'],
      ({ kind, seed, columns, rows }) => {
        const defaults = mapTypes[kind]
        project.generate(kind, seed, columns ?? defaults.columns, rows ?? defaults.rows)
        return status(project.state)
      },
    ),
    command(
      'paint_cells',
      'Paint a stroke',
      'Apply terrain, elevation and/or region to all listed cells in one edit. Omitted layers stay unchanged. A wall blocks routes and cannot cover a piece.',
      write,
      {
        cells: {
          type: 'array' as const,
          items: cell,
          minItems: 1,
          maxItems: 42 * 28,
          description: 'Addresses to paint together.',
        },
        terrain,
        elevation,
        region,
      },
      ['cells'],
      ({ cells, ...patch }) => {
        requireEdit(patch)
        const before = project.state
        project.paint(cells, patch)
        const changed = project.state.cells.reduce((count, c, i) => count + Number(c !== before.cells[i]), 0)
        return { changed }
      },
    ),
    command(
      'create_unit',
      'Place a unit',
      'Place a new unit and return its ID. Defaults are scout, #ff995c, speed 3 and strength 5. Use an empty space or enable stacking.',
      write,
      unit,
      ['name', 'cell'],
      args => ({ id: project.unit({ ...freshUnit(), ...args }) }),
    ),
    command(
      'update_unit',
      'Redesign a unit',
      'Change selected fields. Changing cell places the piece directly and clears its route. Use move_unit to travel instead.',
      write,
      { id, ...unit },
      ['id'],
      ({ id, ...patch }) => {
        requireEdit(patch)
        const old = byId(project.state.units, id)
        return { id: project.unit({ ...old, ...patch }, id) }
      },
    ),
    command(
      'create_city',
      'Place a city',
      'Place a new city and return its ID. Defaults are #89f2e6, population 3200 and radius 2. One city per cell, even when stacking is on.',
      write,
      city,
      ['name', 'cell'],
      args => ({ id: project.city({ ...freshCity(), ...args }) }),
    ),
    command(
      'update_city',
      'Redesign a city',
      'Change selected city fields or relocate it directly to a different cell. Other fields are preserved.',
      write,
      { id, ...city },
      ['id'],
      ({ id, ...patch }) => {
        requireEdit(patch)
        const old = byId(project.state.cities, id)
        return { id: project.city({ ...old, ...patch }, id) }
      },
    ),
    command(
      'remove_piece',
      'Remove a unit or city',
      'Remove exactly one piece by ID. Other pieces on the same space stay put.',
      write,
      { id },
      ['id'],
      ({ id }) => {
        project.remove(id)
        return { removed: id }
      },
    ),
    command(
      'set_stacking',
      'Set unit stacking',
      'Allow multiple units on a space. Separate existing stacks before turning this off.',
      write,
      { enabled: flag('True for stacks, false for single occupancy.') },
      ['enabled'],
      ({ enabled }) => {
        project.stacking(enabled)
        return { stacking: project.state.stacking }
      },
    ),
    command(
      'set_link',
      'Set a road or jump lane',
      'Add or remove an explicit two-way connection between distinct cells. Repeating a request is safe. On a star chart only jump lanes allow travel.',
      write,
      { from: cell, to: cell, connected: flag('True to add, false to remove.') },
      ['from', 'to', 'connected'],
      ({ from, to, connected }) => {
        if (from === to) throw Error('Link two different cells.')
        const changed = project.hasLink(from, to) !== connected
        if (changed) project.link(from, to)
        return { from, to, connected, changed }
      },
    ),
    command(
      'move_unit',
      'Move a unit',
      'Commit the shortest legal route and animate it unless reduced motion is enabled. In a script only the final surviving move plays. Use preview_move to plan first.',
      write,
      destination,
      ['id', 'to'],
      ({ id, to }) => {
        const before = project.state
        project.move(id, to)
        if (before === project.state) return { id, route: [to], steps: 0 }
        const moved = byId(project.state.units, id)
        animate(moved)
        return { id, route: moved.route, steps: moved.route.length - 1 }
      },
    ),
    command(
      'replay_route',
      'Replay a move',
      'Animate a recorded route without another map edit. Reduced motion keeps the endpoint visible.',
      write,
      { id },
      ['id'],
      ({ id }) => {
        const piece = byId(project.state.units, id)
        if (!piece.route.length) throw Error('This unit has no recorded route.')
        animate(piece)
        return { id, steps: piece.route.length - 1 }
      },
    ),
    command(
      'set_view',
      'Set projection layers',
      'Choose grid and label visibility on this desktop and exported pictures. These switches are outside document history.',
      write,
      { grid: flag('Show the grid.'), labels: flag('Show labels.') },
      [],
      args => {
        requireEdit(args)
        Object.assign(view, args)
        if (!stage) session.refresh()
        return { grid: view.grid, labels: view.labels }
      },
    ),
    command(
      'save_snapshot',
      'Remember this map',
      'Keep one in-memory copy of the map, pieces, links and routes until reload. Overwriting this copy requires replace. No files, view layers or history are stored.',
      write,
      { replace: flag('Explicitly allow replacement of the previous snapshot.') },
      [],
      ({ replace }) => {
        if (slot.snapshot && !replace)
          throw Error('A snapshot already exists. Set replace to true to overwrite it.')
        slot.snapshot = project.state
        return status(slot.snapshot)
      },
    ),
    command(
      'restore_snapshot',
      'Restore the remembered map',
      'Replace the complete map with the in-memory snapshot as one undoable edit. The snapshot remains available.',
      write,
      {},
      [],
      () => {
        if (!slot.snapshot) throw Error('Remember a map using save_snapshot first.')
        project.load(JSON.stringify(slot.snapshot))
        return status(project.state)
      },
    ),
    command(
      'undo',
      'Undo a map edit',
      'Undo one document edit. Submit this command separately from other map operations.',
      write,
      {},
      [],
      () => historyAction('undo'),
    ),
    command(
      'redo',
      'Redo a map edit',
      'Reapply one undone document edit. Submit this command separately from other map operations.',
      write,
      {},
      [],
      () => historyAction('redo'),
    ),
  ]

  let used = false
  const commands = operations.map(
    (op): AppCommand => ({
      ...op,
      run(args) {
        if (!op.annotations.readOnlyHint && session.atlas !== session.project.state)
          throw Error('Finish the active paint stroke before editing the map.')
        if (stage && (history || (used && (op.name === 'undo' || op.name === 'redo'))))
          throw Error('Run undo or redo on its own.')
        used = true
        try {
          return op.run(args)
        } catch (error) {
          // WaterfallScript reserves RangeError for interpreter stack overflow.
          if (stage && error instanceof RangeError) throw Error(error.message)
          throw error
        }
      },
    }),
  )

  function commit() {
    if (history) {
      session.project[history]()
      return
    }
    stage?.commit()
    storage.snapshot = slot.snapshot
    if (view.grid !== session.grid || view.labels !== session.labels) {
      session.grid = view.grid
      session.labels = view.labels
      session.refresh()
    }
    if (motion) {
      const last = motion
      const current = session.project.state.units.find(u => u.id === last.id)
      if (current?.route === last.route) {
        session.mover = last.id
        session.replay(last.id)
      }
    }
  }
  return { commands, commit }
}

/** Keep the page launcher separate from the in-window interpreter. */
function launcherCommands(launcher: Launcher): AppCommand[] {
  const { desktop } = launcher
  const apps = () =>
    desktop.apps.map(({ id, title, description }) => ({
      id,
      title,
      description,
      open: desktop.isOpen(id),
      active: desktop.active === id,
    }))
  return [
    command(
      'list_apps',
      'List map windows',
      'List the apps on this map desktop and their open and active states.',
      read,
      {},
      [],
      apps,
    ),
    command(
      'set_app',
      'Open or close a map window',
      'Use an ID from list_apps. Opening an existing window brings it to the front.',
      write,
      { id: text(64, 'Map app ID.'), open: flag('True to open or raise, false to close.') },
      ['id', 'open'],
      async args => {
        if (!desktop.apps.some(app => app.id === args.id)) throw Error('Unknown app. Use list_apps.')
        if (args.open) await launcher.open(args.id)
        else desktop.close(args.id)
        return { id: args.id, open: desktop.isOpen(args.id) }
      },
    ),
  ].map(op => ({ ...op, script: false as const }))
}

export function mapAutomation(session: MapSession, launcher?: Launcher) {
  const storage: StorageSlot = { snapshot: undefined }
  const { commands } = projectCommands(session, storage)
  const external = launcher ? launcherCommands(launcher) : []
  const automation = appAutomation({
    prefix: 'map',
    commands: [...commands, ...external],
    session: () => projectCommands(session, storage, session.project.beginEdit()),
  })
  return { ...automation, scriptCommands: commands.map(op => op.name) }
}
