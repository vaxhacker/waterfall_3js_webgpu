import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { launchChrome } from "./launch-chrome.mjs";

const browser = await launchChrome({
	channel: "chrome",
	headless: true,
	args: [
		"--no-first-run",
		"--mute-audio",
		"--disable-background-networking",
		"--use-angle=swiftshader",
		"--enable-unsafe-swiftshader",
		"--enable-unsafe-webgpu",
		"--use-webgpu-adapter=swiftshader",
		"--disable-dev-shm-usage",
	],
});
const errors = [];
try {
	for (const mobile of [false, true]) {
		const page = await browser.newPage({
			viewport: mobile
				? { width: 390, height: 844 }
				: { width: 1360, height: 820 },
			hasTouch: mobile,
		});
		page.setDefaultTimeout(15000);
		page.on("pageerror", (e) => {
			errors.push(e.message);
			console.error(e.stack?.slice(0, 500));
		});
		page.on("console", (m) => {
			if (m.type() === "error") console.error(m.text().slice(0, 450));
		});
		await page.route(/^https?:/, (route) => route.abort());
		await page.addInitScript((force) => {
			if (force) Object.defineProperty(navigator, "gpu", { value: undefined });
			document.addEventListener("renderer-ready", (e) =>
				console.log(JSON.stringify(e.detail)),
			);
		}, mobile);
		page.on("console", (msg) => {
			if (msg.text().includes('"mode"')) console.log(msg.text());
		});
		await page.goto(
			pathToFileURL(resolve(".cache/sdk/SorcererSimulator.html")).href,
		);
		await page.waitForFunction(
			() => window.sorcerer && document.querySelector("sorcerer-desktop"),
		);
		const state = () => page.evaluate(() => window.sorcerer.project.state.run);
		const shot = (id) =>
			page.screenshot({
				path: ".cache/sdk/" + (mobile ? "touch-" : "desktop-") + id + ".png",
			});
		const open = async (id) => {
			await page.evaluate((id) => window.sorcerer.open(id), id);
			await page.locator("#desktop-" + id).waitFor();
		};
		const close = (id) =>
			page.evaluate((id) => window.sorcerer.desktop.close(id), id);
		const click = (label) =>
			page.getByRole("button", { name: label, exact: true }).first().click();
		await page.waitForFunction(
			() =>
				document
					.querySelector("sorcerer-desktop")
					.shadowRoot.querySelector("sorcerer-view").mode !== "Starting",
		);
		const mode = await page.locator("sorcerer-view").evaluate((el) => el.mode);
		console.log({
			mobile,
			mode,
			apps: await page.evaluate(() => window.sorcerer.desktop.apps.length),
		});
		await shot("hall");
		await page.evaluate(() => {
			window.location.hash = "app=light";
		});
		await page.locator("#desktop-light").waitFor();
		await shot("lantern");
		const light = () =>
			page.evaluate(() => window.sorcerer.project.state.world.floors[0].light);
		const start = await light();
		const dial = page.locator("#desktop-light brass-dial").first();
		const knob = dial.locator("input[type=range]");
		await knob.press("ArrowRight");
		assert.equal(await light(), start + 1);
		await page.evaluate(() => window.sorcerer.project.undo());
		const box = await knob.boundingBox();
		assert.ok(box && box.width >= 55);
		const x = box.x + box.width / 2,
			y = box.y + box.height / 2;
		if (mobile) {
			const cdp = await page.context().newCDPSession(page);
			for (const [type, dx] of [
				["touchStart", 0],
				["touchMove", 16],
				["touchMove", 41],
				["touchEnd", 0],
			]) {
				await cdp.send("Input.dispatchTouchEvent", {
					type,
					touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }],
				});
			}
			await cdp.detach();
		} else {
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x + 40, y, { steps: 8 });
			await page.mouse.up();
		}
		assert.ok((await light()) > start);
		await page.evaluate(() => window.sorcerer.project.undo());
		assert.equal(await light(), start);
		const exact = dial.locator("input[type=number]");
		await exact.fill("77");
		await exact.press("Enter");
		assert.equal(await light(), 77);
		await close("light");
		await click("Inventory");
		await page.locator("inventory-panel").waitFor();
		await shot("inventory");
		assert.equal(await page.locator("inventory-panel brass-meter").count(), 2);
		await click("Equip");
		assert.equal((await state()).party[0].weapon, 0);
		await close("inventory");
		await open("icons");
		await shot("icons");
		const pixel = page.locator("icon-painter .paper button").first();
		if (mobile) await pixel.tap();
		else await pixel.click();
		const design = () =>
			page.evaluate(() => window.sorcerer.project.state.world.items[0].pixels);
		assert.equal((await design())[0], "g");
		await click("Restore");
		assert.equal(await design(), undefined);
		await close("icons");
		await click("Forward");
		await click("Forward");
		assert.equal((await state()).discussion, 0);
		await page.locator("discussion-card").waitFor();
		await shot("discussion");
		await page.locator("discussion-card button").nth(1).click();
		assert.equal((await state()).lore, 5);
		await close("discussion");
		await click("Tactics");
		await click("Deploy party");
		await shot("battle");
		assert.equal((await state()).battle.round, 1);
		await page.locator(".field button").nth(24).click();
		assert.equal((await state()).battle.positions[0], 24);
		await close("tactics");
		await click("Resume tactics");
		await click("Withdraw");
		await close("tactics");
		await open("plan");
		await shot("plan");
		await page.locator(".tools button").filter({ hasText: "cache" }).click();
		await page.locator("dungeon-grid button").nth(16).click();
		assert.equal(
			await page.evaluate(
				() => window.sorcerer.project.state.world.floors[0].cells[16].kind,
			),
			"cache",
		);
		await close("plan");
		await open("bestiary");
		await page
			.locator("#desktop-bestiary button")
			.filter({ hasText: "Clone" })
			.first()
			.click();
		await close("bestiary");
		await open("creature-3");
		await shot("creature");
		await page.locator("creature-editor input[maxlength]").fill("Sea Warden");
		await page.locator("creature-editor input[maxlength]").press("Tab");
		await page.waitForFunction(() =>
			window.sorcerer.desktop.apps.some((a) => a.title === "Sea Warden"),
		);
		await close("creature-3");
		const apps = await page.evaluate(() =>
			window.sorcerer.desktop.apps.map((a) => a.id),
		);
		for (const id of apps) {
			await open(id);
			assert.equal(
				await page.locator("#desktop-" + id + " guild-plate").count(),
				1,
				id,
			);
			const dims = await page
				.locator("#desktop-" + id + " .sheet")
				.evaluate((node) => [
					node.clientWidth,
					node.scrollWidth,
					node.getBoundingClientRect().right,
					innerWidth,
				]);
			if (dims[1] > dims[0] + 2 || dims[2] > dims[3] + 1)
				errors.push(id + " overflow " + dims);
			await close(id);
		}
		await click("Apps");
		await page.getByRole("searchbox").fill("Sea Warden");
		await page.locator("instrument-menu .extensions button").first().click();
		assert.equal(
			await page.evaluate(() => window.sorcerer.desktop.active),
			"creature-3",
		);
		await page.reload();
		await page.waitForFunction(
			() =>
				window.sorcerer?.project.state.world.enemies[3]?.name === "Sea Warden",
		);
		console.log("All windows, new creature, search and reload passed");
		await page.close();
	}
	assert.deepEqual(errors, []);
} finally {
	await browser.close();
}
