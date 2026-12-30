// Only used by the local private-test launcher. A service binding reaches the
// private Cloudflare Worker without assigning that Worker an Internet address.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.hostname !== '127.0.0.1' || !url.pathname.startsWith('/v1/') ||
        request.headers.get('Origin') !== 'http://127.0.0.1:5197') return new Response(null, { status: 403 })
    const headers = new Headers()
    for (const key of ['Origin', 'Content-Type', 'X-Turnstile-Token']) {
      if (request.headers.has(key)) headers.set(key, request.headers.get(key))
    }
    return env.COMMUNITY.fetch(new Request(request, { headers, redirect: 'manual' }))
  },
}
