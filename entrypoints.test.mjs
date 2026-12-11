// The unit tests import lib.mjs only, so nothing else exercises the scripts the
// workflow actually runs. A renamed export or a mistyped path in build-catalog.mjs or
// a source adapter would pass every other test and first fail in the scheduled build.
//
// Node resolves every import in a module graph before running any of it. So each entry
// point is loaded behind a module that exits first: a broken import fails that
// resolution and exits non-zero, and otherwise the process is gone before the entry
// point's own code (a live harvest, an HTTP server) gets to start.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const ENTRY_POINTS = ["build-catalog.mjs", "flight-mode.mjs"];

for (const entry of ENTRY_POINTS) {
  test(`${entry} resolves every import in its graph`, () => {
    const program = `import "data:text/javascript,process.exit(0)"; import "./${entry}";`;
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", program],
      { cwd: ROOT, encoding: "utf8", timeout: 30_000 },
    );
    assert.equal(status, 0, stderr);
    // Both scripts log as soon as they start, so output means the early exit did not
    // happen and the entry point really ran.
    assert.equal(stdout, "", `${entry} ran instead of only being linked`);
  });
}
