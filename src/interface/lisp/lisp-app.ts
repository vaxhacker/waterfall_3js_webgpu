/**
 * WaterfallLISP: a command line for settings, scenes and programs.
 * Its window is in lisp-listener.ts.
 */
import { defineApp } from '../apps/app-definition'

export const lispApp = defineApp({
  id: 'lisp',
  title: 'WaterfallLISP',
  group: 'Interface',
  heading: 'System',

  element: 'lisp-listener',
  keys: [],
  needs: ['settings', 'live', 'pins', 'sceneName', 'running', 'meters', 'sampleRate', 'preview'],
  windowNeeds: [
    { readTime: 'readSignalTime' },
    'readOpened',
    'history',
    'moving',
    'readOpenApps',
    'noHdr',
  ],

  words:
    'waterfalllisp lisp repl command line cli console terminal prompt shell script scripting programming code clisp commands',
  glyph: 'M9 3C4 7 4 17 9 21M15 3c5 4 5 14 0 18M12 8v8',
  tags: ['system', 'terminal', 'programming'],
  use: 'Type a line of Lisp to change settings, load scenes and write your own commands.',
  lore: 'The gatehouse terminal has answered in parentheses since before the bridge.',
})
