const { spawn } = require("node:child_process");
const { closeSync, existsSync, openSync } = require("node:fs");
const { connect } = require("node:net");
const { join, resolve } = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const { loadEnvConfig } = require("@next/env");

const root = resolve(__dirname, "..");
loadEnvConfig(root, true);

function isListening(host, port) {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    const finish = (listening) => {
      socket.destroy();
      resolve(listening);
    };
    socket.setTimeout(500);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.once("timeout", () => finish(false));
  });
}

async function ensureLocalDatabase() {
  if (!process.env.DATABASE_URL) return;
  const database = new URL(process.env.DATABASE_URL);
  if (process.platform !== "win32" || database.protocol !== "mysql:" ||
      database.hostname !== "127.0.0.1" || database.port !== "3310") return;

  const data = join(root, ".local-database");
  if (!existsSync(join(data, "ibdata1")) || await isListening(database.hostname, 3310)) return;

  const binary = process.env.LOCAL_MARIADB_EXE ?? resolve(
    root, "..", "..", "Yaazh360 all filles", "Lead-Tracking-System-master",
    "node_modules", ".local-mariadb", "mariadb-11.4.10-winx64", "bin", "mariadbd.exe",
  );
  if (!existsSync(binary)) {
    throw new Error("Set LOCAL_MARIADB_EXE to the path of mariadbd.exe to start the recovered local database.");
  }

  const logPath = join(data, "mariadb-dev.log");
  const log = openSync(logPath, "a");
  const server = spawn(binary, [
    "--no-defaults", `--datadir=${data}`, "--bind-address=127.0.0.1", "--port=3310", "--console",
  ], { cwd: root, detached: true, windowsHide: true, stdio: ["ignore", log, log] });
  closeSync(log);
  let spawnError;
  server.once("error", (error) => { spawnError = error; });
  server.unref();

  for (let attempt = 0; attempt < 40; attempt++) {
    if (await isListening(database.hostname, 3310)) {
      console.log("Local MariaDB is listening on 127.0.0.1:3310.");
      return;
    }
    if (spawnError) throw spawnError;
    if (server.exitCode !== null) break;
    await delay(250);
  }
  throw new Error(`Local MariaDB did not start. See ${logPath}.`);
}

ensureLocalDatabase().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
