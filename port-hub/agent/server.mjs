// Port Hub agent: the local half of the Port Hub tool page (https://my-tools-omega-sand.vercel.app/port-hub/).
// Lists listening ports + background dev processes (stop) and saved apps (start/stop) through a small JSON API
// that only the tool page may call. Windows and macOS. No dependencies. Listens on 127.0.0.1 only.
import http from 'node:http';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanPosix } from './scan-posix.mjs';
import { build as buildModel } from './model.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.HUB_PORT) || 7777;
const WIN = process.platform === 'win32';
const APPS_FILE = path.join(DIR, 'apps.json');
const LOG_DIR = path.join(DIR, 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });
const VERSION = '3';
// files the agent is made of, as served by the site under /port-hub/agent/ (used by the installer and by /api/update)
const AGENT_FILES = WIN ? ['server.mjs', 'model.mjs', 'scan.ps1', 'scan-posix.mjs'] : ['server.mjs', 'model.mjs', 'scan-posix.mjs'];
const SITE = 'https://my-tools-omega-sand.vercel.app';
// pages allowed to call the API: the tool site, and the site served locally (`npx serve .` in the repo) for testing
const ORIGINS = new Set([SITE, 'http://localhost:3000', 'http://127.0.0.1:3000',
  ...(process.env.HUB_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)]);
// started on demand from the page, so it leaves by itself once nobody has looked for a while (0 = never)
const IDLE_MIN = process.env.HUB_IDLE_MIN === undefined ? 30 : Number(process.env.HUB_IDLE_MIN);

// ---------- scanning ----------
const MY_UID = WIN ? null : process.getuid();

function scanWindows() {
  return new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(DIR, 'scan.ps1')],
      { maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (err, out) => {
        if (err) return reject(err);
        try {
          const j = JSON.parse(out.replace(/^﻿/, ''));
          resolve({ ports: [].concat(j.ports ?? []), procs: [].concat(j.procs ?? []) });
        } catch (e) { reject(e); }
      });
  });
}
// CPU %: change of each process's total CPU time since the previous scan, over the elapsed time and all cores
// (100% = the whole machine busy, like Task Manager). The first scan has nothing to compare with: cpu = null.
const CORES = os.cpus().length || 1;
let cpuBase = { at: 0, times: new Map() };
let cpuLast = new Map();
function addCpu(snapshot) {
  const now = Date.now();
  const dt = (now - cpuBase.at) / 1000;
  // scans closer than 1.5 s (two tabs, a click right after a refresh) reuse the last figures instead of noisy ones
  if (cpuBase.at && dt < 1.5) {
    for (const p of snapshot.procs) p.cpu = cpuLast.get(p.pid) ?? null;
    return snapshot;
  }
  const times = new Map();
  const last = new Map();
  for (const p of snapshot.procs) {
    if (p.cpuTime == null) { p.cpu = null; continue; }
    times.set(p.pid, p.cpuTime);
    const before = cpuBase.times.get(p.pid);
    p.cpu = cpuBase.at && before != null ? Math.min(100, Math.max(0, ((p.cpuTime - before) / dt / CORES) * 100)) : null;
    last.set(p.pid, p.cpu);
  }
  cpuBase = { at: now, times };
  cpuLast = last;
  return snapshot;
}
const scan = async () => addCpu(await (WIN ? scanWindows() : scanPosix()));
const build = (snapshot) => buildModel(snapshot, { selfPid: process.pid, myUid: MY_UID });

// ---------- stopping / starting ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

/** stop a process and all its children. Windows: taskkill /T /F. macOS: SIGTERM children-first, SIGKILL whatever is left. */
async function killTree(pid, s) {
  if (WIN) {
    return new Promise((resolve) => {
      execFile('taskkill.exe', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, (err, out, errOut) =>
        resolve({ ok: !err, out: (out + errOut).trim() }));
    });
  }
  const pids = s.descendants(pid).reverse();
  for (const p of pids) { try { process.kill(p, 'SIGTERM'); } catch { /* already gone */ } }
  for (let i = 0; i < 15 && pids.some(alive); i++) await sleep(100);
  const stubborn = pids.filter(alive);
  for (const p of stubborn) { try { process.kill(p, 'SIGKILL'); } catch { /* gone */ } }
  await sleep(100);
  const left = pids.filter(alive);
  return { ok: left.length === 0, out: left.length ? `Còn ${left.length} tiến trình không tắt được: ${left.join(', ')}` : `Đã tắt ${pids.length} tiến trình.` };
}

// a missing file is an empty list; a broken one is an error (so a later save never wipes it)
const readApps = () => {
  if (!fs.existsSync(APPS_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(APPS_FILE, 'utf8').replace(/^﻿/, '')); }
  catch (e) { throw new Error('apps.json bị lỗi cú pháp: ' + e.message); }
};
const writeApps = (apps) => fs.writeFileSync(APPS_FILE, JSON.stringify(apps, null, 2) + '\n');
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
const expandHome = (p) => (!WIN && p.startsWith('~/') ? path.join(process.env.HOME ?? '', p.slice(2)) : p);

function startApp(app) {
  const cwd = expandHome(app.cwd);
  if (!fs.existsSync(cwd)) throw new Error('Không thấy thư mục: ' + app.cwd);
  const log = path.join(LOG_DIR, app.id + '.log');
  const fd = fs.openSync(log, 'a');
  fs.writeSync(fd, `\n===== ${new Date().toLocaleString('vi-VN')} · ${app.cmd} =====\n`);
  // macOS: a login shell, so PATH has Homebrew / nvm like in Terminal
  const [shell, args] = WIN ? ['cmd.exe', ['/d', '/s', '/c', app.cmd]] : [process.env.SHELL || '/bin/zsh', ['-lc', app.cmd]];
  const child = spawn(shell, args, {
    cwd, detached: true, windowsHide: true, stdio: ['ignore', fd, fd],
    env: { ...process.env, FORCE_COLOR: '0', BROWSER: 'none' },
  });
  child.unref();
  fs.closeSync(fd);
  return child.pid;
}

// ---------- http ----------
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((resolve, reject) => {
  let s = '';
  req.on('data', (c) => { s += c; if (s.length > 1e6) req.destroy(); });
  req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } });
});

const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
let lastSeen = Date.now();

const server = http.createServer(async (req, res) => {
  // Guards:
  // - Host must be us (no DNS rebinding);
  // - a request from a web page (it carries Origin) must come from the tool site; CORS only answers that origin;
  // - POSTs need the custom x-hub header, which forces a CORS preflight that other origins fail.
  // Requests without Origin (curl, the installer) are local programs, allowed like before.
  if (!ALLOWED_HOSTS.has(req.headers.host)) return send(res, 403, { error: 'host' });
  const origin = req.headers.origin;
  if (origin) {
    if (!ORIGINS.has(origin)) return send(res, 403, { error: 'origin' });
    res.setHeader('access-control-allow-origin', origin);
    res.setHeader('vary', 'origin');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-methods': 'GET, POST',
      'access-control-allow-headers': 'content-type, x-hub',
      'access-control-allow-private-network': 'true',
      'access-control-max-age': '600',
    });
    return res.end();
  }
  if (req.method === 'POST' && req.headers['x-hub'] !== '1') return send(res, 403, { error: 'header' });
  const url = new URL(req.url, 'http://x');
  lastSeen = Date.now();

  try {
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(302, { location: SITE + '/port-hub/' });
      return res.end();
    }

    if (req.method === 'GET' && url.pathname === '/api/ping') {
      return send(res, 200, { ok: true, version: VERSION, platform: process.platform });
    }

    if (req.method === 'POST' && url.pathname === '/api/shutdown') {
      send(res, 200, { ok: true });
      setTimeout(() => process.exit(0), 100);
      return;
    }

    // self-update: fetch the agent files from the site, swap them in, start the new agent, leave
    if (req.method === 'POST' && url.pathname === '/api/update') {
      const fresh = [];
      for (const f of AGENT_FILES) {
        const r = await fetch(`${SITE}/port-hub/agent/${f}`, { cache: 'no-store' });
        const text = r.ok ? await r.text() : '';
        if (!text.trim()) return send(res, 502, { error: `Không tải được ${f} (${r.status}).` });
        fresh.push([f, text]);
      }
      for (const [f, text] of fresh) fs.writeFileSync(path.join(DIR, f + '.new'), text);
      for (const [f] of fresh) fs.renameSync(path.join(DIR, f + '.new'), path.join(DIR, f));
      send(res, 200, { ok: true });
      // the new agent waits for this one to free the port (HUB_RETRY), so there is no gap the page would notice
      setTimeout(() => {
        spawn(process.execPath, [path.join(DIR, 'server.mjs')], {
          cwd: DIR, detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, HUB_RETRY: '1' },
        }).unref();
        server.close();
        setTimeout(() => process.exit(0), 200);
      }, 100);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/state') {
      const s = build(await scan());
      const listening = new Map(s.ports.map((p) => [p.port, p]));
      const apps = readApps().map((a) => {
        const row = a.port ? listening.get(Number(a.port)) : null;
        return { ...a, running: !!row, pid: row?.root.pid ?? null };
      });
      return send(res, 200, {
        ports: s.ports, processes: s.processes, apps, platform: process.platform, version: VERSION, idleMin: IDLE_MIN,
        totalMem: os.totalmem(), cores: CORES, at: new Date().toISOString(),
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/kill') {
      const { pid } = await readBody(req);
      const s = build(await scan());
      const p = s.byPid.get(Number(pid));
      if (!p) return send(res, 404, { error: 'Tiến trình không còn chạy.' });
      if (s.isProtected(p)) return send(res, 400, { error: 'Tiến trình hệ thống / công cụ AI / hub: không tắt từ đây.' });
      return send(res, 200, await killTree(p.pid, s));
    }

    if (req.method === 'POST' && url.pathname === '/api/apps/start') {
      const { id } = await readBody(req);
      const app = readApps().find((a) => a.id === id);
      if (!app) return send(res, 404, { error: 'Không có app này.' });
      return send(res, 200, { ok: true, pid: startApp(app) });
    }

    if (req.method === 'POST' && url.pathname === '/api/apps/stop') {
      const { id } = await readBody(req);
      const app = readApps().find((a) => a.id === id);
      if (!app?.port) return send(res, 404, { error: 'App không có cổng để tìm tiến trình.' });
      const s = build(await scan());
      const row = s.ports.find((p) => p.port === Number(app.port));
      if (!row) return send(res, 200, { ok: true, out: 'Đã tắt sẵn.' });
      if (row.root.protected) return send(res, 400, { error: 'Cổng này thuộc tiến trình được bảo vệ.' });
      return send(res, 200, await killTree(row.root.pid, s));
    }

    if (req.method === 'POST' && url.pathname === '/api/apps/save') {
      const b = await readBody(req);
      const name = String(b.name ?? '').trim(), cwd = String(b.cwd ?? '').trim(), cmd = String(b.cmd ?? '').trim();
      if (!name || !cwd || !cmd) return send(res, 400, { error: 'Cần tên, thư mục và lệnh.' });
      const port = b.port ? Number(b.port) : null;
      if (port !== null && !(port > 0 && port < 65536)) return send(res, 400, { error: 'Cổng không hợp lệ.' });
      const apps = readApps();
      let id = b.id && apps.some((a) => a.id === b.id) ? b.id : slug(name);
      if (!b.id) while (apps.some((a) => a.id === id)) id += '-2';
      const app = { id, name, cwd, cmd, port, url: String(b.url ?? '').trim() || null };
      const i = apps.findIndex((a) => a.id === id);
      if (i >= 0) apps[i] = app; else apps.push(app);
      writeApps(apps);
      return send(res, 200, { ok: true, app });
    }

    if (req.method === 'POST' && url.pathname === '/api/apps/remove') {
      const { id } = await readBody(req);
      writeApps(readApps().filter((a) => a.id !== id));
      return send(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/open-folder') {
      const { id } = await readBody(req);
      const app = readApps().find((a) => a.id === id);
      const cwd = app && expandHome(app.cwd);
      if (!cwd || !fs.existsSync(cwd)) return send(res, 404, { error: 'Không thấy thư mục.' });
      spawn(WIN ? 'explorer.exe' : 'open', [cwd], { detached: true, stdio: 'ignore' }).unref();
      return send(res, 200, { ok: true });
    }

    if (req.method === 'GET' && url.pathname === '/api/log') {
      const id = url.searchParams.get('id') ?? '';
      if (!readApps().some((a) => a.id === id)) return send(res, 404, { error: 'Không có app này.' });
      const file = path.join(LOG_DIR, id + '.log');
      if (!fs.existsSync(file)) return send(res, 200, { text: '(chưa có log)' });
      const text = fs.readFileSync(file, 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
      return send(res, 200, { text: text.split(/\r?\n/).slice(-300).join('\n') });
    }

    send(res, 404, { error: 'not found' });
  } catch (e) {
    send(res, 500, { error: String(e?.message ?? e) });
  }
});

// started twice (button pressed again): the first one keeps the port, this one just leaves
// After an update (HUB_RETRY) wait up to ~6 s for the old agent to free the port; otherwise the first agent keeps it.
let retries = process.env.HUB_RETRY ? 20 : 0;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && retries-- > 0) { setTimeout(() => server.listen(PORT, '127.0.0.1'), 300); return; }
  if (e.code === 'EADDRINUSE') { console.log(`Port Hub already running on ${PORT}.`); process.exit(0); }
  throw e;
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Port Hub agent ${VERSION}: http://127.0.0.1:${PORT} (idle exit: ${IDLE_MIN || 'never'} min)`);
});
if (IDLE_MIN > 0) {
  setInterval(() => { if (Date.now() - lastSeen > IDLE_MIN * 60_000) process.exit(0); }, 30_000).unref();
}
