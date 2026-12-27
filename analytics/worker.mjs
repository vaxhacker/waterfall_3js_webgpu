// The browser is untrusted. Only the fixed fields below reach Analytics Engine.
const events = new Set([
  'launch', 'ready', 'bundle_failed', 'no_webgpu', 'startup_failed', 'fatal',
  'device_lost', 'gpu_restart', 'gpu_restored', 'gpu_memory', 'gpu_stall',
  'js_error', 'rejection', 'play', 'picture', 'sound', 'minute', 'scene',
])
const live = ['https://thewaterfall.co', 'https://www.thewaterfall.co']

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    if (!origin || !(env.TEST_ORIGIN ? origin === env.TEST_ORIGIN : live.includes(origin)))
      return new Response(null, { status: 403 })
    const reply = status => new Response(null, { status, headers: {
      'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store', Vary: 'Origin',
    } })
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/event') return reply(404)
    if (!/^text\/plain(;|$)/i.test(request.headers.get('Content-Type') ?? '')) return reply(415)
    const size = Number(request.headers.get('Content-Length'))
    if (!(size > 0 && size <= 256)) return reply(413)
    const data = await request.json().catch(() => null)
    if (!Array.isArray(data) || data.length !== 6) return reply(400)
    const [event, version, device, ms, fps, scene] = data
    if (!events.has(event) || typeof version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version) ||
        !['handheld', 'desktop'].includes(device) || !Number.isInteger(ms) || ms < 0 || ms > 600000 ||
        !Number.isInteger(fps) || fps < 0 || fps > 1000 || !Number.isInteger(scene) || scene < -1 || scene > 9999 ||
        (event !== 'scene' && (scene !== -1 || fps !== 0))) return reply(400)
    env.EVENTS.writeDataPoint({
      indexes: [event], blobs: [event, version, device, env.RUN ?? 'live'], doubles: [ms, fps, scene],
    })
    return reply(204)
  },
}
