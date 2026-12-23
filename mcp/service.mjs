// On Linux systemd can hold the port and start the helper when something
// connects, so turning the key in the page is enough to start it.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const name = 'waterfall-mcp'
const folder = () => join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'systemd/user')
const quote = (text) => `"${text.replace(/[\\"]/g, '\\$&').replaceAll('%', '%%').replaceAll('$', '$$$$')}"`
const systemctl = (...args) => execFileSync('systemctl', ['--user', ...args], { stdio: ['ignore', 'ignore', 'inherit'] })

export function units({ node, script, port, args = [] }) {
  return {
    [`${name}.socket`]: `[Unit]
Description=WaterfallSim MCP helper, started on demand

[Socket]
ListenStream=127.0.0.1:${port}

[Install]
WantedBy=sockets.target
`,
    [`${name}.service`]: `[Unit]
Description=WaterfallSim MCP helper

[Service]
ExecStart=${[node, script, ...args].map(quote).join(' ')}
`,
  }
}

export function install(options) {
  mkdirSync(folder(), { recursive: true })
  for (const [file, text] of Object.entries(units(options))) writeFileSync(join(folder(), file), text)
  systemctl('daemon-reload')
  systemctl('enable', '--now', `${name}.socket`)
}

export function uninstall() {
  try {
    systemctl('disable', '--now', `${name}.socket`, `${name}.service`)
  } finally {
    for (const kind of ['socket', 'service']) rmSync(join(folder(), `${name}.${kind}`), { force: true })
  }
  systemctl('daemon-reload')
}
