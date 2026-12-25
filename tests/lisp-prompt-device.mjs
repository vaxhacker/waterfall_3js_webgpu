import assert from 'node:assert/strict'

/** What the prompt draws behind and after the text. The ghost has the same
 * letters as the field, and they have to stand in the same spots. */
export async function checkLispPrompt(page) {
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'prompt-check'
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:320px;height:560px;z-index:99'
    const lisp = document.createElement('lisp-listener')
    lisp.settings = window.model.defaults
    host.append(lisp)
    document.body.append(host)
  })
  const lisp = page.locator('#prompt-check lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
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
    // First the rest of the word, then what the line needs, then the hint.
    for (const [line, after] of [
      ['(defun storm () (rain 90', '))'], ['(flow 18)', ''], ['flow 18', ''], ['(visc', 'osity )'], ['(sky "Suns', 'et")'], ['(find "a (b', '")'],
      ['(defun storm () ; not (this', ''], ['(defun storm () ; not (this\n', ')'], ['(rain 90))', ''],
    ]) {
      await input.fill(line)
      assert.equal((await look()).after, after, line)
    }
    await input.fill('(flow ')
    assert.match((await look()).after, /^\) \S+ m³\/s now, takes /, 'the closers stay with the line, and the hint comes last')
    await input.fill('flow ')
    assert.match((await look()).after, /^ \S+ m³\/s now, takes /)
    // With the list of matches open there is only the line itself.
    await input.fill('(storm')
    await input.press('Tab')
    assert.equal((await look()).after, ')')
    await input.press('Escape')

    // The pair follows the caret, also to a closer that is not there yet.
    await input.fill('(a (b)(c) (d')
    for (const [at, pair, why] of [[0, ')', 'under the caret'], [1, '()', 'after it'], [6, '()', 'between )('], [2, '', 'beside a letter'], [11, '()', 'an open one'], [12, '', 'at the end']]) {
      await caret(at)
      assert.equal((await look()).pair, pair, why)
    }
    await caret(3)
    await page.keyboard.press('ArrowLeft')
    assert.equal((await look()).pair, '', 'the arrow keys')
    await page.keyboard.press('ArrowRight')
    assert.equal((await look()).pair, ')', 'back at (b), with the caret on its (')
    await caret(3, 6)
    assert.equal((await look()).pair, '', 'nothing while text is selected')
    await caret(6)
    await page.keyboard.type(')')
    assert.equal(await input.inputValue(), '(a (b))(c) (d')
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
      const picture = await lisp.locator('command-prompt').screenshot({ animations: 'disabled' })
      await input.evaluate((el) => el.parentElement.querySelector('style').remove())
      return picture
    }
    for (const line of [
      "(defun storm (n) (rain (* n 30) :over 4) (dolist (p '((flow . 12) (mist . 40))) (funcall (car p) (cdr p))))",
      '(defun storm (n)\n\t(rain\t(* n 30)) ; heavy\n\n  (wind 3)   ', `(find "${'w'.repeat(70)}")${' '.repeat(60)}`, '(flow 18\n',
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

    // The line goes out as it was typed. The log adds what was read.
    await input.fill('(+ 1 (* 2 3')
    await input.press('Enter')
    const line = lisp.locator('command-log .input').last()
    assert.equal(await line.textContent(), 'WaterfallLISP> (+ 1 (* 2 3))')
    assert.equal(await line.locator('.closers').textContent(), '))')
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), '(+ 1 (* 2 3')
    assert.equal((await look()).after, '))')
    await input.fill('(+ 1 2))')
    await input.press('Enter')
    await lisp.getByText('There is one ) too many, after (+ 1 2).', { exact: true }).waitFor()
    assert.equal(await input.evaluate((el) => el.nextElementSibling.getAttribute('aria-hidden')), 'true', 'screen readers hear only the text')
  } finally {
    await page.evaluate(() => document.querySelector('#prompt-check').remove())
  }
  console.log('WaterfallLISP prompt · closers, the pair, the ghost on the text and the log passed')
}
