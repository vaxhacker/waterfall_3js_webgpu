import {
	readFile,
	writeFile,
	mkdir,
	cp,
	mkdtemp,
	copyFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { install } from "./sdk-install.mjs";
import { packSDK } from "./sdk.mjs";
import { packStudio } from "./sdk-studio.mjs";
import { packExample } from "./sdk-examples.mjs";
import { litStyles } from "./styles.mjs";
import { publicImports } from "./host.mjs";

const out = resolve(".cache/sdk");
await mkdir(out, { recursive: true });
const dev = process.argv.includes("--dev");
const folder = dev ? process.cwd() : await mkdtemp(join(out, "sorcerer-"));
const json = async (path) => JSON.parse(await readFile(path, "utf8"));
const { compilerOptions } = await json("tsconfig.json");
let entry = "examples/sorcerer/main.ts";
if (dev) {
	for (const dir of ["src", "examples/map", "examples/sorcerer"]) {
		const pkg = await json(dir + "/package.json");
		for (const [key, path] of Object.entries(pkg.exports))
			compilerOptions.paths[pkg.name + key.slice(1)] = [
				"./" + dir + path.slice(1),
			];
	}
	await writeFile(
		".cache/sorcerer.json",
		JSON.stringify({
			compilerOptions: {
				...compilerOptions,
				paths: Object.fromEntries(
					Object.entries(compilerOptions.paths).map(([key, [s]]) => [
						key,
						["." + s],
					]),
				),
			},
			include: ["../examples/sorcerer", "../src/assets.d.ts"],
		}),
	);
} else {
	const archives = [
		await packSDK(),
		await packStudio(),
		await packExample("map"),
		await packExample("sorcerer"),
	];
	await install(folder, archives, [
		"lit",
		"three",
		"esbuild",
		"typescript",
		"@types/three",
		"@webgpu/types",
		"@babel/parser",
		"@babel/types",
	]);
	delete compilerOptions.paths;
	compilerOptions.types.push("@waterfallsim/studio/assets");
	await writeFile(
		join(folder, "tsconfig.json"),
		JSON.stringify({ compilerOptions, include: ["main.ts"] }),
	);
	await copyFile(entry, join(folder, "main.ts"));
	entry = "main.ts";
	execFileSync(
		process.execPath,
		["node_modules/typescript/bin/tsc", "-p", "."],
		{ cwd: folder, stdio: "inherit" },
	);
}
const options = {
	absWorkingDir: folder,
	plugins: [publicImports, litStyles],
	loader: { ".wgsl": "text", ".webp": "dataurl", ".bin": "dataurl" },
	bundle: true,
	format: "esm",
	target: "es2022",
	write: false,
	minify: true,
	tsconfigRaw: { compilerOptions },
};
const result = await build({ ...options, entryPoints: [entry] });
const page = await readFile("examples/sorcerer/index.html", "utf8");
await writeFile(
	join(out, "SorcererSimulator.html"),
	page.replace(
		"<!-- ENTRY -->",
		() =>
			'<script type="module">' +
			result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
			"</script>",
	),
);
const bundle = await build({
	...options,
	stdin: {
		resolveDir: folder,
		contents: Object.keys(
			(await json("examples/sorcerer/package.json")).exports,
		)
			.map(
				(key) => "export * from '@sorcerersimulator/sdk" + key.slice(1) + "'",
			)
			.join("\n"),
	},
});
await writeFile(join(out, "Sorcerer.js"), bundle.outputFiles[0].contents);
console.log("SorcererSimulator.html and Sorcerer.js built from", folder);
if (!dev)
	await cp("examples/sorcerer/README.md", join(out, "SorcererSimulator.md"));

const ui = await mkdtemp(join(out, "elements-"));
const { version, license } = await json("examples/sorcerer/package.json");
await writeFile(
	join(ui, "package.json"),
	JSON.stringify(
		{
			name: "@sorcerersimulator/elements",
			version,
			license,
			type: "module",
			description:
				"Standalone SorcererSimulator Lit components and WebGPU dungeon engine",
			exports: { ".": "./Sorcerer.js" },
		},
		null,
		2,
	),
);
for (const source of [
	"LICENSE",
	"public/THIRD-PARTY-NOTICES.txt",
	"examples/sorcerer/README.md",
	join(out, "Sorcerer.js"),
]) {
	await copyFile(source, join(ui, source.split("/").at(-1)));
}
execFileSync(
	"npm",
	["pack", "--ignore-scripts", "--silent", "--pack-destination", out],
	{ cwd: ui, stdio: "inherit" },
);
const parts = await readFile("examples/sorcerer/parts.html", "utf8");
const demo = await build({
	...options,
	stdin: {
		resolveDir: out,
		contents: parts.split('<script type="module">')[1].split("</script>")[0],
	},
});
await writeFile(
	join(out, "Components.html"),
	parts.replace(
		/<script type="module">[\s\S]+?<\/script>/,
		() =>
			'<script type="module">' +
			demo.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
			"</script>",
	),
);
