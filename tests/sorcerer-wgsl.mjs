import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { nativeGpu } from "./native-gpu.mjs";
const { gpu } = nativeGpu(["backend=vulkan"]);
const adapter = await gpu.requestAdapter();
assert.ok(adapter);
const device = await adapter.requestDevice();
try {
	const source = await readFile("examples/sorcerer/gpu.ts", "utf8");
	const code = source.split("`")[1];
	const module = device.createShaderModule({ code });
	const info = await module.getCompilationInfo();
	for (const message of info.messages)
		console.log(message.type, message.lineNum, message.message);
	assert.equal(info.messages.filter((m) => m.type === "error").length, 0);
	await device.createRenderPipelineAsync({
		layout: "auto",
		vertex: { module, entryPoint: "vertex" },
		fragment: {
			module,
			entryPoint: "fragment",
			targets: [{ format: "bgra8unorm" }],
		},
	});
	console.log("Sorcerer WebGPU shader and pipeline passed");
} finally {
	device.destroy();
}
