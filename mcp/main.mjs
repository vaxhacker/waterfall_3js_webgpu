import { realpathSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createHelper, pageOrigins, port } from './server.mjs'
import { install, uninstall } from './service.mjs'

const usage = `WaterfallSim MCP helper

  node waterfall-mcp.mjs              Run until Ctrl+C
  node waterfall-mcp.mjs --install    Linux: start by itself when the key turns
  node waterfall-mcp.mjs --uninstall  Undo --install
  --origin URL                        Also accept the page from this address

Add it to Claude Code once:
  claude mcp add --transport http --scope user waterfallsim http://127.0.0.1:${port}/mcp`

const { values } = parseArgs({
  options: {
    install: { type: 'boolean' }, uninstall: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    origin: { type: 'string', multiple: true, default: [] },
  },
})
if (values.help) console.log(usage)
else if (values.install || values.uninstall) {
  if (process.platform !== 'linux') throw Error('Starting on demand needs Linux with systemd. Run the helper without --install.')
  if (values.uninstall) {
    uninstall()
    console.log('Removed. The key no longer starts the helper.')
  } else {
    const args = values.origin.flatMap((origin) => ['--origin', origin])
    install({ node: process.execPath, script: realpathSync(process.argv[1]), port, args })
    console.log('Installed. Turning the key in WaterfallSim now starts the helper.')
  }
} else {
  const { server, idle } = createHelper({ version: WATERFALL_VERSION, origins: [...pageOrigins, ...values.origin] })
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken. The helper may already be running.` : error.message)
    process.exit(1)
  })
  // systemd passes the port it already holds as file descriptor 3.
  if (process.env.LISTEN_FDS && Number(process.env.LISTEN_PID) === process.pid) {
    server.listen({ fd: 3 })
    // Leave once nobody needs it. The next connection starts it again.
    setInterval(() => {
      if (idle() > 10 * 60_000) process.exit(0)
    }, 60_000)
  } else server.listen(port, '127.0.0.1', () => console.log(`Ready. Turn the key in WaterfallSim: Apps → MCP.\n\n${usage}`))
}
