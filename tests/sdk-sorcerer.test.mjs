import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";

const entries = [
	"project",
	"rehearsal",
	"pixels",
	"metal",
	"generate",
	"world",
	"rules",
	"projection",
	"automation",
	"exchange",
	"expedition",
];
const studio = JSON.parse(await readFile("src/package.json", "utf8"));
const hardware = Object.fromEntries(
	["lathe", "light"].map((name) => {
		const key = "/ui/hardware/" + name;
		return [studio.name + key, resolve("src", studio.exports["." + key])];
	}),
);
const result = await build({
	alias: {
		...hardware,
		"@mapsimulator/sdk/model": resolve("examples/map/model.ts"),
	},
	stdin: {
		resolveDir: resolve("examples/sorcerer"),
		contents: entries
			.map((id) => "export * from '@sorcerersimulator/sdk/" + id + "'")
			.join("\n"),
	},
	bundle: true,
	platform: "node",
	format: "esm",
	write: false,
});
const sdk = await import(
	"data:text/javascript;base64," +
		Buffer.from(result.outputFiles[0].contents).toString("base64")
);
const {
	Project,
	paint,
	answer,
	govern,
	at,
	start,
	act,
	transfer,
	deploy,
	tactics,
	generate,
	survey,
	validateWorld,
	campaign,
	decode,
} = sdk;
function encounter() {
	const p = new Project();
	p.move("forward");
	p.move("forward");
	assert.equal(p.state.run.discussion, 0);
	p.edit((b) => answer(b.world, b.run, 1));
	return p;
}

test("authored campaign, frozen state, grouped undo, atomic failed edits and redo", () => {
	const p = new Project(),
		initial = p.save();
	assert.ok(survey(p.state.world).reachable);
	assert.throws(() => {
		p.state.world.name = "no";
	});
	assert.throws(() => p.edit((b) => paint(b, 0, b.world.start, "wall")));
	assert.equal(p.save(), initial);
	p.edit((b) => paint(b, 0, 16, "trap"), "brush");
	p.edit((b) => paint(b, 0, 17, "trap"), "brush");
	const changed = p.save();
	p.undo();
	assert.equal(p.save(), initial);
	p.redo();
	assert.equal(p.save(), changed);
	assert.throws(() => p.load('{"version":1}'));
	assert.equal(p.save(), changed);
});
test("generated plans stay connected, including corners, stair transitions and even sizes", () => {
	for (const size of [9, 10, 15, 22, 31])
		for (let seed = 0; seed < 15; seed++) {
			const w = generate(seed, size, 3);
			assert.ok(survey(w).reachable, seed + " / " + size);
			assert.deepEqual(w, generate(seed, size, 3));
		}
	assert.throws(() => generate(-1));
	assert.throws(() => generate(4, 90));
});
test("inventory equips, stows, drops, retrieves, sells, buys and drinks", () => {
	const w = campaign(),
		r = start(w);
	transfer(w, r, "use", 0);
	assert.equal(r.party[0].blade, 4);
	transfer(w, r, "weapon", 0);
	assert.equal(r.party[0].blade, 0);
	transfer(w, r, "drop", 0);
	assert.equal(r.ground.length, 1);
	transfer(w, r, "take", 0);
	assert.equal(r.ground.length, 0);
	transfer(w, r, "belt", 2);
	r.party[0].hp = 1;
	transfer(w, r, "quaff", 2);
	assert.equal(r.party[0].hp, 19);
	r.p = w.floors[0].cells.findIndex((c) => c.kind === "market");
	transfer(w, r, "drop", 0);
	assert.equal(r.gold, 24);
	transfer(w, r, "take", 0);
	assert.equal(r.gold, 0);
	assert.throws(() => transfer(w, r, "take", 1));
});
test("rank protection, spell damage, loot and replay are independent of authored monsters", () => {
	const p = encounter();
	p.choose(2);
	p.move("cast");
	assert.equal(p.state.run.party[0].hp, 30);
	assert.equal(p.state.run.party[2].hp, 30);
	p.choose(0);
	p.move("cast");
	assert.equal(p.state.run.gold, 24);
	p.restart();
	assert.equal(p.state.run.gold, 12);
	assert.ok(sdk.target(p.state.world, p.state.run, 3));
});
test("discussion pauses movement, cannot underspend, can branch, and persists", () => {
	const p = new Project();
	p.move("forward");
	p.move("forward");
	const json = p.save();
	p.move("left");
	assert.equal(p.save(), json);
	assert.throws(() =>
		p.edit((b) => {
			b.run.gold = 0;
			answer(b.world, b.run, 0);
		}),
	);
	assert.equal(p.save(), json);
	p.edit((b) => {
		b.world.events[0].choices[0].next = 1;
		answer(b.world, b.run, 0);
	});
	assert.equal(p.state.run.discussion, 1);
	assert.equal(p.state.run.key, true);
	const copy = new Project(decode(p.save()));
	copy.edit((b) => answer(b.world, b.run, 1));
	assert.equal(copy.state.run.gold, 18);
	assert.equal(p.state.run.gold, 2);
	assert.throws(() =>
		p.edit((b) => {
			for (const c of b.world.events[1].choices) c.cost = 20;
		}),
	);
});
test("tactical range, collisions, rounds, save and victory", () => {
	const p = encounter(),
		doOrder = (action, dest) =>
			p.edit((b) => tactics(b.world, b.run, action, dest));
	p.edit((b) => deploy(b.world, b.run));
	assert.throws(() => doOrder("move", 10));
	assert.throws(() => doOrder("strike"));
	doOrder("move", 24);
	doOrder("wait");
	doOrder("wait");
	assert.equal(p.state.run.battle.round, 2);
	assert.equal(p.state.run.battle.foe, 17);
	assert.deepEqual(decode(p.save()), p.state);
	doOrder("cast");
	doOrder("wait");
	doOrder("cast");
	assert.equal(p.state.run.battle, null);
	assert.equal(p.state.run.party[0].xp, 12);
});
test("settlement, season, research and rival pressure", () => {
	const w = campaign(),
		r = start(w);
	govern(w, r, "settle");
	assert.equal(r.gold, 2);
	for (let i = 0; i < 8; i++) act(w, r, "left");
	assert.equal(r.gold, 6);
	assert.equal(r.lore, 1);
	r.lore = 5;
	govern(w, r, "study");
	assert.equal(r.tech, 1);
	r.threat = 99;
	sdk.season(w, r);
	assert.equal(sdk.holdings(r), 0);
});
test("full expedition can be won using only ordinary commands", () => {
	const w = campaign(),
		r = start(w);
	transfer(w, r, "use", 0);
	transfer(w, r, "use", 1);
	const step = (move, n = 1) => {
		for (let i = 0; i < n; i++) act(w, r, move);
	};
	step("forward", 2);
	answer(w, r, 0);
	step("cast");
	step("attack");
	step("forward");
	step("right");
	step("forward", 3);
	assert.equal(r.p, 7 * 15 + 10);
	step("left");
	step("forward", 2);
	step("right");
	step("cast", 2);
	step("forward");
	step("attack", 2);
	step("forward", 2);
	step("left");
	assert.equal(r.p, 5 * 15 + 13, JSON.stringify(r.log.slice(0, 6)));
	step("forward", 5);
	assert.equal(at(w, r).kind, "down");
	step("use");
	assert.equal(r.z, 1);
	step("forward", 4);
	assert.equal(r.discussion, 1);
	answer(w, r, 0);
	step("next");
	step("cast");
	step("next");
	step("cast", 2);
	step("attack");
	step("forward", 4);
	assert.equal(r.p, 4 * 15 + 7);
	step("use");
	step("next");
	transfer(w, r, "use", 3);
	step("cast", 2);
	step("forward", 5);
	assert.ok(r.won, JSON.stringify({ p: r.p, line: r.log.slice(0, 6) }));
});
test("chart exchange validates boundaries and preserves enemies, start and holdings", () => {
	const p = new Project();
	p.edit((b) => govern(b.world, b.run, "settle"));
	const chart = sdk.toMap(p.state),
		copy = sdk.fromMap(chart);
	assert.equal(copy.world.start, p.state.world.start);
	assert.equal(sdk.holdings(copy.run), 1);
	assert.equal(
		copy.world.floors[0].cells.filter((c) => c.kind === "enemy").length,
		3,
	);
	const bad = JSON.parse(chart);
	bad.links = [[0, 1]];
	assert.throws(() => sdk.fromMap(JSON.stringify(bad)), /shortcut/);
});
test("WaterfallScript batch commits once or rolls back", () => {
	const p = new Project(),
		a = sdk.automation(p);
	try {
		const json = p.save();
		a.run('move({action:"left"});move({action:"left"})');
		assert.equal(p.state.run.d, 2);
		p.undo();
		assert.equal(p.save(), json);
		assert.throws(() =>
			a.run('move({action:"right"});paint({floor:0,cell:157,kind:"wall"})'),
		);
		assert.equal(p.save(), json);
		assert.match(a.run("status()"), /Drowned/);
	} finally {
		a.close();
	}
});
test("camera hits sealed bounds on all four axes and across the viewport", () => {
	const w = campaign(),
		r = start(w),
		l = sdk.layout(w, r);
	for (r.d = 0; r.d < 4; r.d++) {
		const lens = sdk.projection(sdk.eye(w, r), 640, 480);
		for (let x = 0; x < 640; x++) {
			const hit = sdk.trace(l, lens, x);
			assert.ok(hit.t > 0 && hit.t <= 25 && hit.k > 0);
		}
	}
});
test("colony identity ignores presentation and validates the planet", () => {
	const c = {
		seed: 47,
		columns: 12,
		rows: 7,
		system: 9,
		planet: 4,
		name: "Mourn",
		color: "#7dbbfc",
	};
	const a = sdk.expedition(c);
	assert.equal(a.key, sdk.expedition({ ...c, name: "Another" }).key);
	assert.throws(() => a.report(sdk.book(a.world)));
	assert.throws(() => sdk.expedition({ ...c, planet: 8 }));
	validateWorld(a.world);
});
test("invalid progress and unknown fields in active mechanics do not replace a good book", () => {
	const p = new Project(),
		before = p.save();
	for (const mutate of [
		(b) => {
			b.run.p = -1;
		},
		(b) => {
			b.world.spells[0].cost = -1;
		},
		(b) => {
			b.run.spent[0][0] = true;
		},
		(b) => {
			b.run.discussion = 999;
		},
		(b) => {
			b.run.bag = [];
		},
		(b) => {
			b.world.enemies[0].behavior = "bogus";
		},
	]) {
		const b = JSON.parse(before);
		mutate(b);
		assert.throws(() => p.load(JSON.stringify(b)));
		assert.equal(p.save(), before);
	}
});

test("blank floors retain a private copy of the catalogs and a traversable stair route", () => {
	const original = campaign();
	original.enemies[0].name = "Wayfarer";
	const w = sdk.blankWorld(11, 5, original);
	assert.ok(survey(w).reachable);
	assert.equal(w.enemies[0].name, "Wayfarer");
	w.enemies[0].name = "Lost";
	assert.equal(original.enemies[0].name, "Wayfarer");
	assert.equal(
		w.floors.flatMap((f) => f.cells).filter((c) => c.kind === "enemy").length,
		0,
	);
});
test("failed edits preserve a pending encounter and the last free exit", () => {
	const p = encounter();
	p.edit((b) => deploy(b.world, b.run));
	const original = p.save();
	assert.throws(() =>
		p.edit((b) => paint(b, b.run.z, b.run.battle.enemy, "floor")),
	);
	assert.equal(p.save(), original);
	p.edit((b) => tactics(b.world, b.run, "withdraw"));
	assert.equal(p.state.run.battle, null);
	assert.equal(p.state.run.p, p.state.world.start - 15);
});
test("spending a scarce potion and picking up gold respect the same undo record", () => {
	const p = new Project();
	p.edit(({ world, run }) => {
		run.party[0].hp = 3;
		transfer(world, run, "use", 2);
	});
	assert.equal(p.state.run.bag[2], 1);
	p.undo();
	assert.equal(p.state.run.bag[2], 2);
	p.edit((b) => paint(b, 0, b.run.p - 15, "cache", 4));
	p.move("forward");
	assert.equal(p.state.run.gold, 32);
	p.undo();
	assert.equal(p.state.run.gold, 12);
});

test("original sprites and authored icons round trip, validate and export", () => {
	const { iconKinds, iconSvg, validPixels, iconPixels } = sdk;
	assert.equal(iconKinds.length, 12);
	assert.equal(new Set(iconKinds.map((k) => iconPixels(k))).size, 12);
	for (const k of iconKinds) {
		assert.ok(validPixels(iconPixels(k)), k);
		assert.match(iconSvg(k), /<rect/);
	}
	assert.equal(iconSvg("constructor"), iconSvg("pack"));
	const p = new Project();
	const pixels = "t" + ".".repeat(195);
	p.edit((b) => {
		b.world.items[0].pixels = pixels;
		b.world.spells[0].pixels = pixels;
	});
	assert.equal(decode(p.save()).world.items[0].pixels, pixels);
	assert.equal(decode(p.save(true)).world.spells[0].pixels, pixels);
	assert.equal(iconSvg("blade", pixels).match(/<rect/g).length, 1);
	assert.throws(() =>
		p.edit((b) => {
			b.world.items[0].pixels = "x".repeat(196);
		}),
	);
	assert.throws(() =>
		p.edit((b) => {
			b.world.spells[0].pixels = "red";
		}),
	);
	p.undo();
	assert.equal(p.state.world.items[0].pixels, undefined);
});

test("brass dial ranges map to the correct integer at both limits and all stat values", () => {
	for (const [lo, hi] of [
		[30, 160],
		[1, 9999],
		[0, 999],
		[0, 100],
		[1, 12],
		[9, 31],
		[0, 0],
	]) {
		let previous = -1;
		for (let i = lo; i <= hi; i++) {
			const p = sdk.position(i, lo, hi);
			assert.ok(p >= 0 && p <= 1 && p > previous);
			assert.equal(sdk.setting(p, lo, hi), i);
			previous = p;
		}
		assert.equal(sdk.setting(-1, lo, hi), lo);
		assert.equal(sdk.setting(9, lo, hi), hi);
	}
});
test("the Studio lathe generates an isolated transparent face for every consumer", () => {
	const one = sdk.brassFace();
	assert.equal(one.size, 200);
	const center = (100 * 200 + 100) * 4;
	assert.equal(one.data[3], 0);
	assert.equal(one.data[center + 3], 255);
	assert.ok(one.data[center] > one.data[center + 2]);
	one.data.fill(0);
	assert.equal(sdk.brassFace().data[center + 3], 255);
});

test("rehearsals use a rested copy, local undo and real tactics for each creature", () => {
	const p = new Project();
	p.edit(({ world, run }) => {
		transfer(world, run, "use", 0);
		run.party[0].hp = 1;
		run.party[0].mana = 0;
		run.party[0].xp = 43;
		run.tech = 3;
	});
	const saved = p.save();
	const { world, run } = p.state;
	for (const [index, enemy] of world.enemies.entries()) {
		const testGame = sdk.rehearse(p.state, "tactics", index);
		const copy = testGame.state.run;
		assert.equal(copy.party[0].weapon, run.party[0].weapon);
		assert.equal(copy.party[0].hp, world.heroes[0].hp);
		assert.equal(copy.party[0].mana, world.heroes[0].mana);
		assert.equal(copy.party[0].xp, 43);
		assert.equal(copy.tech, 3);
		assert.deepEqual(copy.bag, run.bag);
		assert.equal(sdk.target(testGame.state.world, copy).enemy.name, enemy.name);
		assert.equal(testGame.canUndo, false);
		testGame.edit((b) => tactics(b.world, b.run, "move", 24));
		assert.equal(testGame.state.run.battle.positions[0], 24);
		testGame.undo();
		assert.deepEqual(testGame.state.run, copy);
		testGame.edit((b) => tactics(b.world, b.run, "withdraw"));
		assert.equal(testGame.state.run.battle, null);
		assert.equal(p.save(), saved);
	}
	assert.throws(() => sdk.rehearse(p.state, "tactics", world.enemies.length));
	p.undo();
	assert.equal(p.state.run.party[0].weapon, -1);
});

test("conversation rehearsals follow authored branches without spending real gold or lore", () => {
	const p = new Project();
	p.edit(({ world, run }) => {
		run.gold = 8;
		run.lore = 4;
		const event = structuredClone(world.events[0]);
		world.events.push(event);
		Object.assign(world.events[0].choices[0], {
			cost: 3,
			next: world.events.length - 1,
			reward: "lore",
			amount: 2,
		});
	});
	const saved = p.save();
	const stage = sdk.rehearse(p.state, "discussion", 0);
	stage.edit((b) => answer(b.world, b.run, 0));
	assert.equal(stage.state.run.discussion, p.state.world.events.length - 1);
	assert.equal(stage.state.run.gold, 5);
	assert.equal(stage.state.run.lore, 6);
	stage.undo();
	assert.equal(stage.state.run.gold, 8);
	assert.equal(stage.state.run.discussion, 0);
	assert.throws(() => sdk.rehearse(p.state, "discussion", -1));
	assert.equal(p.save(), saved);
});
