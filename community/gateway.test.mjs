import assert from 'node:assert/strict'
import { test } from 'node:test'
import gateway from './gateway.mjs'

test('the private gateway rejects other origins and forwards only the Community request', async () => {
  const target = 'http://127.0.0.1:8787/v1/presets'
  const origin = 'http://127.0.0.1:5197'
  const forwarded = []
  const env = { COMMUNITY: { fetch(request) { forwarded.push(request); return new Response('ok') } } }
  for (const [url, from] of [[target, ''], [target, 'null'], [target, 'https://other.test'],
    ['https://other.test/v1/presets', origin], ['http://127.0.0.1:8787/something', origin]]) {
    const response = await gateway.fetch(new Request(url, { headers: { Origin: from } }), env)
    assert.equal(response.status, 403)
  }
  assert.equal(forwarded.length, 0)
  const result = await gateway.fetch(new Request(target, {
    method: 'POST', body: '{}', headers: { Origin: origin, 'Content-Type': 'application/json',
      'X-Turnstile-Token': 'example', Cookie: 'ignore', Authorization: 'ignore' },
  }), env)
  assert.equal(await result.text(), 'ok')
  assert.equal(forwarded.length, 1)
  const [sent] = forwarded
  assert.equal(sent.url, target)
  assert.equal(sent.method, 'POST')
  assert.equal(await sent.text(), '{}')
  assert.deepEqual(Object.fromEntries(sent.headers), {
    'content-type': 'application/json', origin, 'x-turnstile-token': 'example',
  })
})
