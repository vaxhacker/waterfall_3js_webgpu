import assert from 'node:assert/strict'

/** What the prompt draws behind and after the text. The ghost has the same
 * letters as the field, and they have to stand in the same spots. */
export async function checkScriptPrompt(page) {
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'prompt-check'
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:320px;height:560px;z-index:99'
    const repl = document.createElement('script-listener')
    repl.settings = window.model.defaults
    host.append(repl)
    document.body.append(host)
  })
  const repl = page.locator('#prompt-check script-listener')
  const input = repl.getByLabel('WaterfallScript', { exact: true })
  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))))
  /** The text after the line, and the letters in the color of the pair. The
   * one under a block caret has that color around it, and is not among them. */
  const look = async () => {
    await settle()
    return input.evaluate((el) => {
      const ghost = el.nextElementSibling, text = ghost.querySelector('i').firstChild
      const typed = [...CSS.highlights.get('command-pair')].filter(({ startContainer }) => startContainer === text).map(({ startOffset, endOffset }) => [startOffset, text.data.slice(startOffset, endOffset)])
      const missing = [...ghost.querySelectorAll('.after .pair')].map(({ textContent }) => [text.length, textContent])
      return { after: ghost.querySelector('.after').textContent.replace('\u200b', ''), pair: el.matches('.paired:focus') ? [...typed, ...missing].sort(([a], [b]) => a - b).map(([, letter]) => letter).join('') : '' }
    })
  }
  const caret = (at, end = at) => input.evaluate((el, [at, end]) => { el.focus(); el.setSelectionRange(at, end) }, [at, end])
  try {
    await input.fill('flow(12)')
    const prompt = repl.locator('command-prompt')
    assert.equal(await prompt.getByRole('button').count(), 0, 'no desktop prompt toolbar')
    assert.ok(await input.evaluate(el => {
      const label = el.closest('label')
      return [label, el].every(node => {
        const style = getComputedStyle(node)
        return style.borderWidth === '0px' && style.padding === '0px' && style.backgroundColor === 'rgba(0, 0, 0, 0)'
      }) && label.offsetHeight === el.offsetHeight
    }), 'the prompt and caret share a plain line of the transcript')
    // First the rest of the word, then what the line needs, then the hint.
    for (const [line, after] of [
      ['function storm() { rain(90', ')}'], ['flow(18)', ''], ['(1 + 3', ')'], ['visc', 'osity'],
      ['sky("Suns', 'et")'], ['find("a (b', '")'], ['[1, /* ( */ 2', ']'],
      ['function storm() { // not (this', ''], ['function storm() { // not (this\n', '}'], ['rain(90))', ''],
    ]) {
      await input.fill(line)
      assert.equal((await look()).after, after, line)
    }
    await input.fill('flow(')
    assert.match((await look()).after, /^\) .*m³\/s/, 'the closers stay with the line, and the hint comes last')
    // With the list of matches open there is only the line itself.
    await input.fill('(storm')
    await input.press('Tab')
    assert.equal((await look()).after, ')')
    await input.press('Escape')

    // The pair follows the caret, also to a closer that is not there yet.
    await input.fill('(1 (2)(3) (4')
    for (const [at, pair, why] of [[0, ')', 'under the caret'], [1, '()', 'after it'], [6, '()', 'between )('], [2, '', 'beside a letter'], [11, '()', 'an open one'], [12, '', 'at the end']]) {
      await caret(at)
      assert.equal((await look()).pair, pair, why)
    }
    await caret(3)
    await page.keyboard.press('ArrowLeft')
    assert.equal((await look()).pair, '', 'the arrow keys')
    await page.keyboard.press('ArrowRight')
    assert.equal((await look()).pair, ')', 'back at (2), with the caret on its (')
    await caret(3, 6)
    assert.equal((await look()).pair, '', 'nothing while text is selected')
    await caret(6)
    await page.keyboard.type(')')
    assert.equal(await input.inputValue(), '(1 (2))(3) (4')
    assert.deepEqual(await look(), { after: ')', pair: '()' }, 'typing in the middle')
    await input.evaluate((el) => el.blur())
    assert.equal((await look()).pair, '', 'nothing without the keyboard')

    // A tip with nothing but the name of the field would lie over the window.
    await caret(1)
    await page.waitForTimeout(450)
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('control-tip')].some((tip) => tip.shadowRoot.querySelector(':popover-open'))), false, 'no tip at the prompt')

    // The same picture, whether the field or the ghost draws the text.
    const shot = async (style) => {
      await input.evaluate((el, style) => {
        const sheet = document.createElement('style')
        sheet.textContent = `textarea { caret-color: transparent !important } .after { visibility: hidden } ${style}`
        el.parentElement.append(sheet)
      }, style)
      await settle()
      const picture = await repl.locator('command-prompt').screenshot({ animations: 'disabled' })
      await input.evaluate((el) => el.parentElement.querySelector('style').remove())
      return picture
    }
    for (const line of [
      '(function storm(n: number) { rain(n * 30, 4); for (const level of [1, 2, 3]) { flow(level) } })',
      '(function storm(n: number) {\n\train(\tn * 30) // heavy\n\n  wind(3)   ', `(find("${'w'.repeat(70)}"))${' '.repeat(60)}`, '(1 + 18\n',
    ]) {
      await input.fill(line)
      await caret(1)
      assert.equal((await look()).pair, '()')
      // The styles of the prompt come last, so these have to insist.
      const field = await shot('textarea { color: inherit !important } .ghost i { visibility: hidden !important }')
      const plain = await shot('.ghost i::highlight(command-pair) { color: currentcolor !important }')
      assert.ok(field.equals(plain), `the ghost stands exactly on the text: ${line}`)
      assert.ok(!field.equals(await shot('')), 'and only then has a color of its own')
      assert.deepEqual(await input.evaluate((el) => [el.scrollTop, el.scrollHeight > el.clientHeight]), [0, false], line)
    }

    const log = repl.locator('command-log')
    const prior = await log.locator('.entry').count()
    await input.fill('flow(5)')
    await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, composed: true })
    assert.equal(await input.inputValue(), 'flow(5)', 'committing composition does not submit the line')
    assert.equal(await log.locator('.entry').count(), prior)
    // Missing brackets are previews. Enter continues a block without running it.
    const prefix = 'function plusOne(n: number) {'
    await input.fill(prefix)
    await input.press('Enter')
    assert.match(await input.inputValue(), /\{\n +$/)
    await page.keyboard.insertText('return n + 1')
    await input.press('Shift+Enter')
    assert.equal(await log.locator('.entry').count(), prior)
    await page.keyboard.insertText('}')
    const source = await input.inputValue()
    await input.press('Enter')
    assert.equal(await log.locator('.input').last().textContent(), 'WS> ' + source)
    assert.equal(await log.locator('.closers').count(), 0)
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), source)
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), source, 'arrows inside multiline history move the caret')
    await input.fill('plusOne(6')
    await input.press('Control+Enter')
    await log.locator('.entry').last().locator('.wrong').first().waitFor()
    assert.equal(await input.inputValue(), 'plusOne(6')
    assert.equal((await look()).after, ')')
    await input.press('End')
    await page.keyboard.insertText(')')
    await input.press('Enter')
    assert.equal(await log.locator('.entry').last().locator('.line').last().textContent(), '7')

    const bad = 'flow(8);\nconst x = ;'
    await input.fill(bad)
    await input.press('Enter')
    const error = log.locator('.entry').last().locator('.wrong').first()
    assert.match(await error.textContent(), /Line 2, column 11/)
    assert.equal(await input.inputValue(), bad)
    assert.deepEqual(await input.evaluate(el => [el.selectionStart, el.selectionEnd]), [bad.length - 1, bad.length - 1])
    assert.equal(await input.evaluate((el) => el.nextElementSibling.getAttribute('aria-hidden')), 'true', 'screen readers hear only the text')
    await input.evaluate(el => el.setSelectionRange(0, el.value.length))
    await input.press('Control+c')
    assert.equal(await input.inputValue(), bad, 'Ctrl+C on selected code copies instead of cancelling')
    await input.press('End')
    await input.press('Control+c')
    assert.equal(await input.inputValue(), '')

    // Clear the transcript independently of the page session, then reset both.
    await input.fill('clear()')
    await input.press('Enter')
    assert.equal(await log.locator('.entry').count(), 0)
    await input.fill('plusOne(7)')
    await input.press('Enter')
    assert.equal(await log.locator('.line').last().textContent(), '8')
    await input.fill('reset()')
    await input.press('Enter')
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), '')
    assert.equal(await log.locator('.entry').count(), 0)
    await input.fill('plusOne(7)')
    await input.press('Enter')
    await log.locator('.wrong').first().waitFor()
    await input.fill('')
  } finally {
    await page.evaluate(() => document.querySelector('#prompt-check').remove())
  }
  console.log('WaterfallScript prompt · closers, the pair, the ghost on the text and the log passed')
}
