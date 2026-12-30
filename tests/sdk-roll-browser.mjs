import assert from "node:assert/strict";

// Record a native source, observe it in the separate editor, then edit and replay it.
export async function pianoRollChecks(page, mobile) {
	await page.evaluate(async () => {
		const { desktop, sequence: s, transport } = window.waterfallMusic;
		transport.stop();
		s.clock(90, 16);
		for (const step of [1, 5, 9, 13])
			s.setStep(1, step, { note: 60, velocity: 96, gate: 90 });
		await desktop.open("midi");
	});
	const mixer = page.locator("midi-channel-mixer");
	const pick = mixer.getByRole("combobox", {
		name: "Add effect to MIDI channel 1",
		exact: true,
	});
	await pick.click();
	await mixer.getByRole("option", { name: "Piano Roll", exact: true }).click();
	const row = mixer.locator('rack-device[data-device="piano-roll"]');
	await row.waitFor();
	assert.equal(await row.count(), 1);
	assert.equal(await mixer.locator("music-toolbar").count(), 1);
	const control = row.getByRole("button", {
		name: "Record Piano Roll on MIDI channel 1",
	});
	await control.click();
	await page.evaluate(async () => {
		const { desktop } = window.waterfallMusic;
		desktop.close("midi");
		await desktop.open("piano-roll");
	});
	const editor = page.locator("piano-roll");
	const controls = editor.locator("midi-note-editor");
	const grid = controls.locator("roll-grid");
	const surface = grid.locator(".surface");
	await surface.waitFor();
	assert.equal(
		await page
			.locator('music-toolbar, [role="toolbar"][aria-label="Transport"]')
			.count(),
		0,
	);
	assert.equal(
		await editor.locator("button.record,button.bypass,details").count(),
		0,
	);
	assert.equal(
		await editor
			.getByRole("button", { name: /^(play|stop|pause|record|rewind)/i })
			.count(),
		0,
	);
	const take = () =>
		page.evaluate(() => window.waterfallMusic.sequence.chain(1).roll);
	await page.waitForFunction(
		() => window.waterfallMusic.transport.rolls.state === "idle",
	);
	const original = await take();
	assert.equal(original.notes.length, 4);
	assert.equal(
		await page.evaluate(() => window.waterfallMusic.transport.playing),
		true,
	);
	await page.evaluate(() => window.waterfallMusic.transport.stop());
	const notes = grid.locator("[data-note]");
	assert.equal(await notes.count(), 4);
	const dims = await editor.evaluate((e) => [
		e.clientWidth,
		e.scrollWidth,
		document.documentElement.scrollWidth,
		innerWidth,
	]);
	assert.ok(
		dims[0] > 0 && dims[1] <= dims[0] + 1 && dims[2] <= dims[3] + 1,
		JSON.stringify(dims),
	);
	await notes.nth(1).click();
	await editor.getByRole("button", { name: "Delete", exact: true }).click();
	assert.equal((await take()).notes.length, 3);
	await editor.getByRole("button", { name: "Undo", exact: true }).click();
	assert.deepEqual(await take(), original);
	await surface.press("Home");
	const velocity = controls.getByRole("slider", {
		name: "Velocity",
		exact: true,
	});
	const adjust = async (complete) =>
		velocity.evaluate((input, complete) => {
			for (const value of [50, 58, 75]) {
				input.value = String(value);
				input.dispatchEvent(new Event("input", { bubbles: true }));
			}
			input.dispatchEvent(
				new Event(complete ? "change" : "pointercancel", { bubbles: true }),
			);
		}, complete);
	await adjust(false);
	assert.equal(await velocity.inputValue(), "96");
	assert.deepEqual(await take(), original);
	await adjust(true);
	assert.equal((await take()).notes[0].velocity, 75);
	await controls.getByRole("button", { name: "Undo", exact: true }).click();
	assert.deepEqual(await take(), original);

	// A second controlled editor can use the same note IDs without a song or transport.
	const second = await page.evaluateHandle((notes) => {
		const view = document.createElement("midi-note-editor");
		view.style.cssText =
			"position:fixed;inset:0;height:340px;z-index:2147483647";
		view.notes = notes;
		view.span = 16;
		view.channel = 4;
		view.addEventListener("roll-edit", (event) => {
			view.notes = event.detail;
		});
		document.body.append(view);
		return view;
	}, original.notes);
	try {
		const other = page.locator("body > midi-note-editor");
		await other.locator(".surface").press("Home");
		await other.locator(".surface").press("ArrowUp");
		assert.equal(await other.evaluate((el) => el.notes[0].note), 61);
		await other.getByRole("combobox", { name: "Snap" }).selectOption("0");
		assert.equal(await other.evaluate((el) => el.snap), 0);
		assert.equal(await controls.evaluate((el) => el.snap), 1);
		await other.evaluate((el) => (el.locked = true));
		assert.equal(
			await other.getByRole("slider", { name: "Velocity" }).isDisabled(),
			true,
		);
		assert.deepEqual(await take(), original);
	} finally {
		await second.evaluate((el) => el.remove());
		await second.dispose();
	}
	await surface.press("Home");
	await surface.press("ArrowUp");
	await surface.press("Shift+ArrowRight");
	await surface.press("Shift+ArrowDown");
	const edited = await take();
	assert.equal(edited.notes[0].note, 61);
	assert.equal(edited.notes[0].velocity, 95);
	assert.ok(
		Math.abs(edited.notes[0].length - original.notes[0].length - 1) < 1e-7,
	);
	assert.deepEqual(edited.notes.slice(1), original.notes.slice(1));
	const checked = await page.evaluate(() => {
		const { sequence: s, documents: d } = window.waterfallMusic;
		const save = d.save();
		s.editChain(1, { remove: "piano-roll" });
		d.load(save);
		return [
			d.save() === save,
			s.score(1).notes[0].note,
			s.score(1, "piano-roll").notes[0].note,
		];
	});
	assert.deepEqual(checked, [true, 61, 60]);
	console.log(
		"Piano Roll channel recording, transport ownership, keyboard, undo and save passed",
		mobile ? "phone" : "desktop",
	);
}
