import { eventLevel } from './protocol.mjs'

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
    if (!Array.isArray(data) || (data.length !== 6 && data.length !== 8)) return reply(400)
    const [event, version, device, ms, fps, index, detail, value] = data
    const expected = data.length === 6 ? 'standard' : 'extended'
    if (typeof version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version) ||
        !['handheld', 'desktop'].includes(device) || eventLevel(event, ms, fps, index, detail, value) !== expected)
      return reply(400)
    env.EVENTS.writeDataPoint({
      indexes: [event],
      blobs: [event, version, device, env.RUN ?? 'live', detail ?? ''],
      doubles: [ms, fps, index, value ?? 0],
    })
    return reply(204)
  },
}
