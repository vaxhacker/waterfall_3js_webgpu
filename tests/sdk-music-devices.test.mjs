// Runs every device test in tests/music-devices that no other suite imports. It reads the folder,
// so the test of a new device can't be forgotten. These tests load a device on its own and check
// its audio, MIDI, presets and panel, about half a minute in all.
import { readdir } from 'node:fs/promises'
import './music-devices/core-sdk.mjs'

/** Parts that the tests share. */
const support = new Set(['core-sdk.mjs', 'rack.mjs', 'wire-model.mjs', 'abyssal-still.mjs'])
/** Riffle has a file for each of its features, and the insert and edit suites import them. */
const elsewhere = /^riffle/

const folder = new URL('./music-devices/', import.meta.url)
for (const file of (await readdir(folder)).sort())
  if (file.endsWith('.mjs') && !support.has(file) && !elsewhere.test(file)) await import(new URL(file, folder))
