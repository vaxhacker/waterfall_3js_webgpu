import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allowedTitle } from './title.mjs'

test('allow place names, multilingual titles and ordinary repetition', () => {
  for (const title of [
    'Scunthorpe waterfall · 水の音', 'Lake Shitake', 'سقوط الماء', '⛰️ हिमालय', 'Água 2.0',
    'Free falling', 'Click heron', 'Rain rain rain rainfall', 'Moonlight 🌙', '🌊 2026',
  ]) assert.equal(allowedTitle(title), true, title)
})

test('reject whole profanities even with mixed case, compatibility forms or hidden formatting', () => {
  for (const title of ['ShIt falls', 'ＦＵＣＫ', 'sh\u200bit', 'Rain (bullshit)', 'A shitty day'])
    assert.equal(allowedTitle(title), false, title)
})

test('reject links, addresses and short promotional phrases', () => {
  for (const title of [
    'HTTP://example.test', 'https://example.test', 'www.example.test', 'visit EXAMPLE.COM!',
    'bit.ly/river', 'example．net', 'me@river.test', 'Buy now', 'FREE   MONEY', 'Click-here',
  ]) assert.equal(allowedTitle(title), false, title)
})

test('reject titles without words or numbers and conspicuous repetition', () => {
  for (const title of ['!!!', '🌊🌊', '\u200b', 'Rain!!!!!!!!!!', 'wow wow wow wow', '水! 水! 水! 水!'])
    assert.equal(allowedTitle(title), false, title)
})
