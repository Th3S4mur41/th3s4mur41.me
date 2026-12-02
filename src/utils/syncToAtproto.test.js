import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = resolve("scripts/sync-to-atproto.mjs");
let root;

function addPost(path, date, extra = "") {
	const file = join(root, "content", path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `---\ntitle: Test post\ndate: ${date}\n${extra}---\nTest content.\n`);
}

function preview(...args) {
	return execFileSync(
		process.execPath,
		["--import", join(root, "clock.mjs"), script, "--dry-run", "--skip-auth", ...args],
		{
			cwd: root,
			encoding: "utf8",
			env: { ...process.env, PREVIEW_FUTURE_CONTENT: "true" },
		},
	);
}

describe("ATProto sync publication dates", () => {
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "atproto-sync-test-"));
		writeFileSync(join(root, "clock.mjs"), 'Date.now = () => Date.parse("2030-01-01T00:00:00Z");\n');
	});

	it("includes entries at their publication instant but not before", () => {
		addPost("notes/at-boundary.mdx", "2030-01-01T00:00:00Z");
		addPost("notes/after-boundary.mdx", "2030-01-01T00:00:00.001Z");

		const output = preview();
		expect(output).toContain("Would sync /notes/at-boundary/");
		expect(output).not.toContain("Would sync /notes/after-boundary/");
	});

	afterEach(() => {
		rmSync(root, { recursive: true, force: true });
	});

	it("syncs published entries only after their date across all sections", () => {
		for (const section of ["blog", "notes", "speaking"]) {
			addPost(`${section}/published.mdx`, "2000-01-01T00:00:00Z");
			addPost(`${section}/scheduled.mdx`, "3000-01-01T00:00:00Z");
			addPost(`${section}/draft.mdx`, "2000-01-01T00:00:00Z", "published: false\n");
		}

		const output = preview("--force");
		for (const section of ["blog", "notes", "speaking"]) {
			expect(output).toContain(`Would sync /${section}/published/`);
			expect(output).not.toContain(`Would sync /${section}/scheduled/`);
			expect(output).not.toContain(`Would sync /${section}/draft/`);
		}
		expect(preview("--post=notes/scheduled")).toContain("No eligible posts found");
	});

	it("does not sync a series container when its only child is future-dated", () => {
		addPost("blog/series/index.mdx", "2000-01-01T00:00:00Z");
		addPost("blog/series/child/index.mdx", "3000-01-01T00:00:00Z");

		expect(preview()).toContain("No eligible posts found");
	});
});
