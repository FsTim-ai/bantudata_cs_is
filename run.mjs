// Jalankan backend dan frontend sekaligus: ./run dev
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const backend = join(root, "backend");
const frontend = join(root, "frontend");
const windows = process.platform === "win32";
const python = join(backend, ".venv", windows ? "Scripts/python.exe" : "bin/python");
const vite = join(frontend, "node_modules", "vite", "bin", "vite.js");

function fail(message) {
  console.error(`\n[run] ${message}`);
  process.exit(1);
}

function step(label, command, args, options) {
  console.log(`[run] ${label}`);
  if (spawnSync(command, args, { stdio: "inherit", ...options }).status !== 0) fail(`Gagal: ${label}`);
}

// Hanya memasang yang belum ada.
function prepare() {
  if (!existsSync(python)) {
    step("membuat virtualenv", windows ? "py" : "python3", ["-m", "venv", ".venv"], { cwd: backend });
  }
  const ready = spawnSync(python, ["-c", "import fastapi, uvicorn, alembic, reportlab"], { cwd: backend });
  if (ready.status !== 0) {
    step("memasang dependensi backend", python, ["-m", "pip", "install", "-r", "requirements-dev.txt"], {
      cwd: backend,
    });
  }
  if (!existsSync(vite)) {
    // npm di Windows adalah berkas .cmd, sehingga perlu dijalankan lewat shell.
    step("memasang dependensi frontend", "npm install", [], { cwd: frontend, shell: true });
  }
  step("menerapkan migrasi database", python, ["-m", "alembic", "upgrade", "head"], { cwd: backend });
}

const portInUse = (port) =>
  new Promise((resolve) => {
    const socket = connect({ port, host: "localhost" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });

// Port bawaan bisa dipakai proyek lain; ambil port kosong berikutnya.
async function freePort(first) {
  for (let port = first; port < first + 20; port++) {
    if (!(await portInUse(port))) {
      if (port !== first) console.log(`[run] Port ${first} sedang dipakai, memakai ${port}.`);
      return port;
    }
  }
  return fail(`Tidak ada port kosong di sekitar ${first}.`);
}

const children = [];
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || !child.pid) continue;
    // Matikan beserta proses turunannya (uvicorn --reload membuat proses anak).
    if (windows) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
  process.exitCode = code;
}

function start(name, color, command, args, cwd, env) {
  const child = spawn(command, args, { cwd, env: { ...process.env, PYTHONUNBUFFERED: "1", ...env } });
  children.push(child);
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on("line", (line) => console.log(prefix + line));
  }
  child.on("error", (error) => {
    console.error(prefix + error.message);
    stop(1);
  });
  child.on("exit", (code) => {
    if (!stopping) console.log(`${prefix}berhenti (kode ${code}). Mematikan yang lain.`);
    stop(code ?? 1);
  });
}

if (process.argv[2] !== "dev") fail("Pemakaian: ./run dev");

prepare();
const apiPort = await freePort(8000);
const webPort = await freePort(5173);

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

start("backend", 36, python, ["-m", "uvicorn", "app.main:app", "--reload", "--port", String(apiPort)], backend, {
  FRONTEND_URL: `http://localhost:${webPort}`,
});
start("frontend", 35, process.execPath, [vite, "--strictPort", "--port", String(webPort)], frontend, {
  BACKEND_URL: `http://127.0.0.1:${apiPort}`,
});
console.log(`[run] Aplikasi : http://localhost:${webPort}`);
console.log(`[run] API docs : http://localhost:${apiPort}/docs  (Ctrl+C untuk berhenti)`);
