const { spawn, spawnSync } = require("node:child_process");
const { closeSync, openSync, writeSync } = require("node:fs");
const { join } = require("node:path");

const root = __dirname;
const logDir = join(root, ".local-database");
const startupLog = openSync(join(logDir, "windows-startup.log"), "w");
const database = spawnSync(process.execPath, ["scripts/ensure-local-database.cjs"], {
  cwd: root,
  windowsHide: true,
  stdio: ["ignore", startupLog, startupLog],
});
if (database.error || database.status !== 0) {
  writeSync(startupLog, String(database.error || "MariaDB startup failed."));
  process.exit(1);
}

const stdout = openSync(join(logDir, "app-dev.log"), "w");
const stderr = openSync(join(logDir, "app-dev-errors.log"), "w");
const server = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000",
], { cwd: root, windowsHide: true, stdio: ["ignore", stdout, stderr] });
closeSync(stdout);
closeSync(stderr);
server.on("error", (error) => {
  writeSync(startupLog, error.message);
  process.exitCode = 1;
});
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
