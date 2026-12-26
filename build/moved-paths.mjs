/**
 * Rewrites the paths inside a file after files have moved: imports, links,
 * `src/…` anywhere in a text, and lists of names that are joined to a folder.
 * Touches no disk. Give it the tracked files, and it answers with text.
 */
import { dirname, join, relative } from 'node:path/posix'
import { folders, layers, place } from './folders.mjs'

/** Endings that an import leaves out. */
const omitted = ['', '.ts', '/index.ts']

/** Old folders, and where a mention of the folder itself goes. */
const oldFolders = {
  ...Object.fromEntries(Object.entries(layers).map(([name, old]) => [old, `src/${name}`])),
  'src/ui/styles': 'src/interface',
  'src/ui/samples': 'src/interface',
  ...folders,
}
const oldLayers = Object.values(layers)
const newLayers = Object.keys(layers).map((name) => `src/${name}`)

/** Starts with ./ or ../, with src/, or with an old folder of src. */
const starts = Object.keys(oldFolders).map((folder) => folder.split('/')[1])
const pathInText = new RegExp(
  `(?<![\\w@./\\\\-])(?:(?:\\.{1,2}/)+|src/|(?:${[...new Set(starts)].join('|')})/)[\\w./-]*`,
  'g',
)
const inOldLayer = /(^|\/)src\/(sim|gpu|ui)\//
const linkInPage = /(?<=\]\()[\w.-][\w./-]*/g

/** A file in a regular expression: ui\/apps\.ts$ or [/]gpu[/]materials[.]ts$ */
const slash = String.raw`\\/|\[/\]|\[\\\\/\]`
const pathInPattern = new RegExp(
  `(?<!\\w)(sim|gpu|ui)(${slash})([\\w-]+)(\\\\\\.|\\[\\.\\])(\\w+)(?=\\$)`,
  'g',
)
const layerInPattern = new RegExp(`(?<!\\w)(?:sim|gpu|ui)(?:${slash})`, 'g')

/** Reads the names in an old folder, which holds only folders after the move. */
const flatListing = /readdir(?:Sync)?\((['"`])src\/(?:sim|gpu|ui)\1\)/g

/**
 * @param tracked every file git knows, by its path from the root.
 * @returns `moves`, from old to new path, `homeless`, the files that no rule
 * covers, and `rewrite` for the text of one file.
 */
export function plan(tracked) {
  const now = new Set(tracked)
  const homeless = tracked.filter((file) => !place(file))
  const moves = new Map(
    tracked.flatMap((file) => {
      const to = place(file)
      return to && to !== file ? [[file, to]] : []
    }),
  )
  const later = new Set(tracked.map((file) => moves.get(file) ?? file))
  const directories = new Set(['.'])
  for (const file of tracked)
    for (let folder = dirname(file); folder !== '.'; folder = dirname(folder))
      directories.add(folder)

  /** Where a path from the root leads after the move. The file may have moved
   * already, in an earlier run. An ending that was left out stays out. */
  function destination(path) {
    for (const ending of omitted) {
      const file = path + ending
      const to = now.has(file) ? (moves.get(file) ?? file) : place(file)
      if (to && later.has(to)) return to.slice(0, to.length - ending.length)
    }
    const folder = path.replace(/\/$/, '')
    const old = Object.keys(oldFolders)
      .filter((name) => folder === name || (folders[name] && folder.startsWith(name + '/')))
      .sort((a, b) => b.length - a.length)[0]
    if (old) return oldFolders[old] + path.slice(old.length)
    if (directories.has(folder)) return path
  }

  /** The folders that relative paths in a file may count from. A file that has
   * moved can still hold a line from before, when a branch is merged. */
  function origins(file) {
    const name = file.split('/').at(-1)
    const whole = Object.entries(folders)
      .filter(([, to]) => file.startsWith(to + '/'))
      .map(([from, to]) => from + file.slice(to.length))
    const single = Object.keys(oldFolders).map((folder) => `${folder}/${name}`)
    const before = [...whole, ...single].filter((old) => old !== file && place(old) === file)
    // A sample in a page counts from the folder above it.
    const above = file.endsWith('.md') ? [dirname(dirname(file))] : []
    return [...new Set([file, ...before].map((path) => dirname(path)).concat(above))]
  }

  function relativePath(path, file) {
    const to = moves.get(file) ?? file
    // A test bundles './src/…' from the root, wherever the test itself is.
    const bare = path.replace(/^\.\//, '')
    if (/^src\//.test(bare) && !destination(join(dirname(file), path))) {
      const target = destination(bare)
      return target && path.slice(0, path.length - bare.length) + target
    }
    for (const origin of origins(file)) {
      const target = destination(join(origin, path))
      if (!target) continue
      // Leave a path alone when neither end has moved.
      if (to === file && origin === dirname(file) && target === join(origin, path)) return path
      const way = relative(dirname(to), target) || '.'
      return (way.startsWith('.') ? way : './' + way) + (/.\/$/.test(path) ? '/' : '')
    }
  }

  function movedPath(path, file) {
    if (path.startsWith('.')) return relativePath(path, file)
    if (path.startsWith('src/')) return destination(path)
    return destination('src/' + path)?.slice('src/'.length)
  }

  /** Paths in code, comments and prose, with the lists that are joined to one. */
  function pathsInText(file, text) {
    return Array.from(text.matchAll(pathInText)).flatMap(({ 0: found, index: at }) => {
      // The full stop of a sentence is no part of the path.
      const path = /(^|\/)\.+$/.test(found) ? found : found.replace(/\.+$/, '')
      const isJoined = path.endsWith('/') && /^(\$\{|['"`]\s*\+)/.test(text.slice(at + path.length))
      if (isJoined && /(^|\/)src\//.test(path)) return joinedNames(text, at, path)

      const moved = movedPath(path, file)
      return moved || inOldLayer.test(path) ? [{ at, path, moved }] : []
    })
  }

  /** Names that a text joins to a layer: ['a', 'b'].map((name) => `src/sim/${name}`). */
  function joinedNames(text, at, path) {
    const layer = path.replace(/^(\.{1,2}\/)+/, '').replace(/\/$/, '')
    const lead = path.slice(0, path.indexOf(layer))
    // Stylesheets and sample images also moved out of a flat folder.
    const top = oldFolders[layer] ?? layer
    const index = newLayers.indexOf(top)
    if (index < 0) {
      const target = layer !== 'src' && destination(layer)
      return target ? [{ at, path, moved: `${lead}${target}/` }] : []
    }
    const from = oldFolders[layer] ? layer : oldLayers[index]
    const to = newLayers[index]
    const list = listOfNames(text, at + path.length)
    if (!list) return layer === to ? [] : [{ at, path }]

    const names = list.names
      .filter(({ path: name }) => layer === from || !destination(join(to, name + list.ending)))
      .map((name) => {
        const target = destination(join(from, name.path + list.ending))
        const moved = target && relative(to, target).slice(0, -list.ending.length || undefined)
        return { ...name, moved }
      })
    return [{ at, path, moved: `${lead}${to}/` }, ...names]
  }

  function pathsInPatterns(text) {
    const paths = Array.from(text.matchAll(pathInPattern), (match) => {
      const { 0: path, 1: layer, 2: slash, 3: name, 4: dot, 5: ending, index: at } = match
      const target = destination(`src/${layer}/${name}.${ending}`)
      const moved = target?.slice('src/'.length).replaceAll('/', slash).replace('.', dot)
      return { at, path, moved }
    })
    const known = new Set(paths.map(({ at }) => at))
    const others = [...text.matchAll(layerInPattern), ...text.matchAll(flatListing)]
      .map(({ 0: path, index: at }) => ({ at, path }))
      .filter(({ at }) => !known.has(at))
    return [...paths, ...others]
  }

  /** Links in a page. They count from its folder, also without ./ in front. */
  function linksInPage(file, text) {
    return Array.from(text.matchAll(linkInPage), ({ 0: path, index: at }) => {
      const moved = movedPath(path.startsWith('.') ? path : `./${path}`, file)
      return { at, path, moved: path.startsWith('./') ? moved : moved?.replace(/^\.\//, '') }
    }).filter(({ moved }) => moved)
  }

  /** @returns the new text, and in `unknown` the paths that need a person. */
  function rewrite(file, text) {
    // Of two readings of the same place the first one counts.
    const found = [
      ...(file.endsWith('.md') ? linksInPage(file, text) : []),
      ...pathsInText(file, text),
      ...(/\.(ts|mjs)$/.test(file) ? pathsInPatterns(text) : []),
    ]

    const line = (at) => text.slice(0, at).split('\n').length
    const unknown = found
      .filter(({ moved }) => !moved)
      .map(({ at, path }) => `${moves.get(file) ?? file}:${line(at)} ${path}`)

    let changed = ''
    let end = 0
    for (const { at, path, moved } of found.sort((a, b) => a.at - b.at)) {
      if (!moved || at < end) continue
      changed += text.slice(end, at) + moved
      end = at + path.length
    }
    return { text: changed + text.slice(end), unknown }
  }

  return { moves, homeless, rewrite }
}

/** The list whose names a text joins to the folder that ends at `at`: the one
 * its variable runs through, in a loop or in map(). */
function listOfNames(text, at) {
  const use =
    /^\$\{(\w+)\}([\w.]*)/.exec(text.slice(at)) ??
    /^['"`]\s*\+\s*(\w+)(?:\s*\+\s*['"`]([\w.]*))?/.exec(text.slice(at))
  if (!use) return
  const [, variable, ending = ''] = use
  const runs = new RegExp(
    `for \\(const ${variable} of |\\.(?:map|flatMap)\\((?:async )?\\(?${variable}\\)?\\s*=>`,
    'g',
  )
  const run = [...text.slice(0, at).matchAll(runs)].at(-1)
  if (!run) return

  const list = run[0].startsWith('for')
    ? listFrom(text, run.index + run[0].length)
    : listUpTo(text, text.slice(0, run.index).trimEnd().length)
  if (!list) return
  const names = Array.from(
    text.slice(...list).matchAll(/(['"`])([\w./-]+)\1/g),
    ({ 2: path, index }) => ({ at: list[0] + index + 1, path }),
  )
  return names.length ? { names, ending: ending.startsWith('.') ? ending : '' } : undefined
}

/** Where a list starts and ends that is written here, or is named here. */
function listFrom(text, start) {
  if (text[start] === '[') return [start, text.indexOf(']', start) + 1]
  return declaredList(text, /^\w+/.exec(text.slice(start))?.[0])
}

function listUpTo(text, end) {
  if (text[end - 1] === ']') return [text.lastIndexOf('[', end), end]
  return declaredList(text, /\w+$/.exec(text.slice(0, end))?.[0])
}

function declaredList(text, name) {
  const declared = name && new RegExp(`\\bconst ${name}\\s*=\\s*(?=\\[)`).exec(text)
  return declared ? listFrom(text, declared.index + declared[0].length) : undefined
}

/** Recover a file's old name even when a large change exceeds Git's rename limit.
 * A copy is new. Only byte-for-byte output of the move counts as a path change. */
export function traceMove(tracked, exists) {
  const previous = new Set(tracked)
  const { moves, rewrite } = plan(tracked)
  const earlier = new Map()
  for (const [from, to] of moves) if (!exists(from)) earlier.set(to, from)
  const original = (file) => (previous.has(file) ? file : earlier.get(file))
  return {
    original,
    onlyPaths(file, text, read) {
      if (!earlier.size) return false
      const from = original(file)
      return from !== undefined && rewrite(from, read(from)).text === text
    },
  }
}
