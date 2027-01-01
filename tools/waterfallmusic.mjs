#!/usr/bin/env node
import { access, constants, lstat, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const help = `WaterfallMusic · offline WaterfallScript
  npm run music:script -- [-i] [--song input.json] [-e source | file.ws | -]... [--out new.json]

Run each expression or file as one submission, in order. A dash reads stdin.
With no sources, a terminal opens the prompt and a pipe runs one submission.
-i keeps the prompt open. --out creates a new song file after success.
Use help() for commands. Playback and hardware need the desktop.`

const shortcuts = '.new   .tabs   .tab N   .close   .reopen   .history   .help   .exit'

// Use the same public source entries as the installed desk. Only this wrapper
// handles paths, terminal input and output. None become interpreter globals.
async function openDesk(song) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const studio = JSON.parse(await readFile(resolve(root, 'packages/waterfall-core/src/package.json'), 'utf8'))
  const alias = Object.fromEntries(Object.entries(studio.exports).map(([key, file]) =>
    [studio.name + key.slice(1), resolve(root, 'packages/waterfall-core/src', file)]))
  const { outputFiles } = await build({
    absWorkingDir: root, alias,
    stdin: { resolveDir: resolve(root, 'packages/waterfall-core/music'), contents: `
      export { MusicScript } from '@waterfallmusic/sdk/script'
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicTransport } from '@waterfallmusic/sdk/transport'
      export { MusicDocuments } from '@waterfallmusic/sdk/documents'
      export { MusicHistory } from '@waterfallmusic/sdk/history'
      export { createMusicControllers } from '@waterfallmusic/sdk/controllers'
      export { musicControllerCommands, musicSongCommands } from '@waterfallmusic/sdk/automation'
      export { closers } from '@waterfallsim/studio/ui/script-syntax'` },
    bundle: true, write: false, platform: 'node', format: 'esm',
    loader: { '.svg': 'text', '.css': 'empty', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
  })
  const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const project = new api.MusicProject()
  const transport = new api.MusicTransport(project)
  const documents = new api.MusicDocuments(project, transport)
  let history, controls
  function close() {
    controls?.devices.clear()
    history?.close()
    transport.close()
    project.close()
  }
  try {
    if (song !== undefined) documents.load(song)
    history = new api.MusicHistory(documents)
    // Use the real MIDI and Studio dials, without connecting input devices.
    controls = api.createMusicControllers(transport, () => {
      throw Error('Windows need the WaterfallMusic desktop.')
    }, project.sequence, project)
    const commands = [
      ...api.musicSongCommands(project, transport, history),
      ...api.musicControllerCommands(controls),
    ].filter(command => command.script !== false)
    const script = new api.MusicScript(project, transport, commands, true)
    return { script, documents, close, closers: api.closers }
  } catch (error) {
    close()
    throw error
  }
}

function options(args) {
  const jobs = []
  let song, out, interactive = false
  function value(flag) {
    if (!args.length) throw Error('Missing argument for ' + flag)
    return args.shift()
  }
  while (args.length) {
    const arg = args.shift()
    if (arg === '-i' || arg === '--interactive') interactive = true
    else if (arg === '--song') song = value(arg)
    else if (arg === '--out') out = value(arg)
    else if (arg === '-e' || arg === '--eval') jobs.push({ source: value(arg) })
    else if (arg === '-' || !arg.startsWith('-')) jobs.push({ file: arg })
    else throw Error('Unknown option ' + arg + '. Use --help.')
  }
  if (!jobs.length && !interactive) {
    if (process.stdin.isTTY) interactive = true
    else jobs.push({file: '-'})
  }
  if (jobs.filter(job => job.file === '-').length + Number(interactive) > 1)
    throw Error('Use stdin once, either for a script or for the prompt.')
  return { song, out, interactive, jobs }
}

function submit({script}, source) {
  if (!source.trim()) return
  const tab = script.terminals.selected
  const previous = tab.entries
  const answer = script.run(source)
  if (previous !== tab.entries) {
    if (process.stdout.isTTY) console.clear()
  } else if (answer !== 'undefined') console.log(answer)
}

async function prompt(desk) {
  const { script, closers } = desk
  const tabs = script.terminals
  let block = ''
  const rl = createInterface({
    input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY,
    historySize: 200, removeHistoryDuplicates: true,
    completer(line) {
      const source = block + line
      const matches = script.complete(source, source.length)
      return [matches.options.map(option => option.insert), matches.typed]
    },
  })
  function ready() {
    if (!rl.terminal) return
    rl.setPrompt(block ? '... ' : 'WS[' + tabs.selected.id + ']> ')
    rl.prompt()
  }
  rl.on('SIGINT', () => {
    block = ''
    rl.write(null, {ctrl:true, name:'u'})
    console.log()
    ready()
  })
  function change(request) {
    if (request.action === 'add' && !tabs.canAdd) throw Error('Eight terminals are already open.')
    if (request.action === 'close' && tabs.items.length === 1) throw Error('Keep one terminal open.')
    if (request.action === 'reopen' && (!tabs.closed || !tabs.canAdd)) throw Error('No terminal can reopen.')
    if (request.action === 'select' && !tabs.items.some(tab => tab.id === request.id)) throw Error('Unknown terminal. Use .tabs.')
    tabs.apply(request)
    if (rl.terminal) rl.history = [...tabs.selected.typed].reverse()
  }
  function command(line) {
    if (line === '.new') change({ action: 'add', id: tabs.selected.id })
    else if (line === '.close') change({ action: 'close' })
    else if (line === '.reopen') change({ action: 'reopen' })
    else if (/^\.tab\s+\d+$/.test(line)) change({ action: 'select', id: line.split(/\s+/)[1] })
    else if (line === '.tabs') console.log(tabs.items.map(tab => (tab === tabs.selected ? '* ' : '  ') + tab.label).join('\n'))
    else if (line === '.history') console.log(tabs.selected.typed.join('\n'))
    else if (line === '.help') console.log(shortcuts)
    else throw Error('Unknown prompt command. Use .help.')
  }
  if (rl.terminal) console.log(shortcuts)
  ready()
  try {
    for await (const line of rl) {
      try {
        const trimmed = line.trim()
        if (!block && trimmed === '.exit') return
        if (!block && /^\.[a-z]/i.test(trimmed)) command(trimmed)
        else {
          const source = block + line
          if (source.length < 8192 && closers(source)) {
            block = source + '\n'
          } else {
            block = ''
            const tab = tabs.selected
            if (source.trim() && tab.typed.at(-1) !== source) tab.typed = [...tab.typed, source].slice(-200)
            submit(desk, source)
            if (rl.terminal && !tab.typed.length) rl.history = []
          }
        }
      } catch (error) {
        console.error(error.message)
        if (!rl.terminal) process.exitCode = 1
      }
      ready()
    }
    if (block) submit(desk, block)
  } finally {
    rl.close()
  }
}

// Refuse a bad destination before taking input. Still use exclusive creation
// at save time in case the path becomes occupied while the prompt is open.
async function checkOutput(file) {
  if (!file || file.endsWith('/') || file.endsWith(sep)) throw Error('Use a new file name for --out.')
  try {
    await lstat(file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    await access(dirname(file), constants.W_OK | constants.X_OK)
    return
  }
  throw Error(`EEXIST: ${file} already exists. Choose a new file for --out.`)
}

async function main(args) {
  if (args.includes('--help') || args.includes('-h')) return console.log(help)
  const { song, out, interactive, jobs } = options(args)
  if (out !== undefined) await checkOutput(out)
  const desk = await openDesk(song === undefined ? undefined : await readFile(song, 'utf8'))
  try {
    for (const {source, file} of jobs) {
      let code = source
      if (file === '-') {
        code = ''
        for await (const data of process.stdin.setEncoding('utf8')) {
          code += data
          if (code.length > 8192) throw Error('Use at most 8192 characters per submission.')
        }
      } else if (file !== undefined) code = await readFile(file, 'utf8')
      submit(desk, code)
      // Let the song history finish one edit before the next submission.
      await Promise.resolve()
    }
    if (interactive) await prompt(desk)
    if (out !== undefined && !process.exitCode)
      await writeFile(out, desk.documents.save() + '\n', {flag:'wx'})
  } finally {
    desk.close()
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
