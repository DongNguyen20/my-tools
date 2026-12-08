// Classifies a process/port snapshot: which rows are dev, which are protected, what to stop for each row.
// Pure (no I/O) so it can be tested with captured snapshots from either OS.

// process names compared lower-case without ".exe"
export const DEV_NAMES = new Set([
  'node', 'python', 'python3', 'pythonw', 'py', 'java', 'javaw', 'deno', 'bun', 'ruby', 'php', 'go',
  'dotnet', 'nginx', 'postgres', 'redis-server', 'mysqld', 'mongod', 'caddy', 'ngrok', 'cloudflared',
  'uvicorn', 'gunicorn', 'gradle',
]);
export const SHELLS = new Set(['cmd', 'sh', 'bash', 'zsh', 'dash', 'fish']);
export const BROWSER = /^(msedge|chrome|chromium|chrome-headless-shell|firefox|google chrome|microsoft edge)( helper.*)?$/;
export const SYSTEM_NAMES = new Set([
  // Windows
  'system', 'idle', 'smss', 'csrss', 'wininit', 'winlogon', 'services', 'lsass', 'svchost', 'explorer',
  'dwm', 'spoolsv', 'fontdrvhost', 'registry', 'memcompression',
  // macOS
  'launchd', 'kernel_task', 'windowserver', 'loginwindow', 'finder', 'dock', 'systemuiserver', 'controlcenter',
]);
export const LAUNCHER = /\b(npm|npx|pnpm|yarn|bunx|nodemon|concurrently|turbo|vite|next|nest|ts-node|tsx)(-cli)?(\.js|\.cmd|\.exe)?\b/i;
// Claude Code / VS Code helpers and other AI agents' runtimes (Codex): never offered for stopping from here
export const PROTECT_CMD = /anthropic|claude[-_ ]?code|[\\/]\.claude[\\/]|[\\/]\.vscode[\\/]extensions[\\/]|Microsoft VS Code|Visual Studio Code\.app|[\\/]OpenAI[\\/]Codex[\\/]|Codex\.app/i;

export const base = (name) => name.toLowerCase().replace(/\.exe$/, '');

export const isAutomationBrowser = (p) =>
  BROWSER.test(base(p.name)) && /--headless|--remote-debugging|scoped_dir|playwright|puppeteer|--enable-automation/i.test(p.cmd);

/** opts: selfPid (the hub), myUid (posix: processes of other users are protected; null on Windows) */
export function build(snapshot, { selfPid = process.pid, myUid = null } = {}) {
  const MY_UID = myUid;
  const byPid = new Map(snapshot.procs.map((p) => [p.pid, p]));
  const children = new Map();
  for (const p of snapshot.procs) {
    if (!children.has(p.ppid)) children.set(p.ppid, []);
    children.get(p.ppid).push(p);
  }
  // the hub itself and the shell(s) that launched it
  const self = new Set([selfPid]);
  for (let p = byPid.get(selfPid); p && byPid.get(p.ppid) && !self.has(p.ppid); p = byPid.get(p.ppid)) {
    const parent = byPid.get(p.ppid);
    if (!SHELLS.has(base(parent.name).replace(/^-/, '')) && !/^(powershell|pwsh|conhost|node)$/.test(base(parent.name))) break;
    self.add(parent.pid);
  }

  const isProtected = (p) => p.pid <= 4 || self.has(p.pid) || SYSTEM_NAMES.has(base(p.name))
    || (MY_UID !== null && p.uid !== undefined && p.uid !== MY_UID)
    || PROTECT_CMD.test(p.cmd + ' ' + p.exe);
  const isShell = (p) => SHELLS.has(base(p.name));
  const isDev = (p) => DEV_NAMES.has(base(p.name)) || isAutomationBrowser(p) || (isShell(p) && LAUNCHER.test(p.cmd));

  // the process to stop for a row: climb through npm/npx/vite launchers (and headless-browser parents) so the whole thing goes
  function rootOf(p) {
    let cur = p;
    for (;;) {
      const parent = byPid.get(cur.ppid);
      if (!parent || isProtected(parent)) return cur;
      const grand = byPid.get(parent.ppid);
      const isLauncher = (q) => !!q && !isProtected(q) && LAUNCHER.test(q.cmd) && (DEV_NAMES.has(base(q.name)) || isShell(q));
      // npx/npm run a package through "cmd.exe /d /s /c serve ." or "sh -c serve ." — climb that shell too
      const launcher = isLauncher(parent) || (isShell(parent) && isLauncher(grand));
      const browserParent = isAutomationBrowser(cur) && isAutomationBrowser(parent);
      if (!launcher && !browserParent) return cur;
      cur = parent;
    }
  }
  const descendants = (pid, out = []) => {
    if (out.includes(pid)) return out;
    out.push(pid);
    for (const c of children.get(pid) ?? []) descendants(c.pid, out);
    return out;
  };
  const view = (p) => ({
    pid: p.pid, ppid: p.ppid, name: p.name, cmd: p.cmd, started: p.started, mem: p.mem, cpu: p.cpu ?? null,
    dev: isDev(p), protected: isProtected(p), automation: isAutomationBrowser(p),
  });
  /** CPU % and RAM of what "Tắt" would stop: the whole tree. A protected root (services.exe…) counts only the process itself. */
  const usage = (root, own) => {
    const pids = root.protected ? [own.pid] : descendants(root.pid);
    let mem = 0, cpu = null;
    for (const pid of pids) {
      const q = byPid.get(pid);
      if (!q) continue;
      mem += q.mem || 0;
      if (q.cpu != null) cpu = (cpu ?? 0) + q.cpu;
    }
    return { mem, cpu };
  };

  // ports: merge IPv4/IPv6 rows of the same port + pid
  const portMap = new Map();
  for (const r of snapshot.ports) {
    const key = r.port + ':' + r.pid;
    if (!portMap.has(key)) portMap.set(key, { port: r.port, pid: r.pid, addrs: [] });
    const e = portMap.get(key);
    if (!e.addrs.includes(r.addr)) e.addrs.push(r.addr);
  }
  const portPids = new Set();
  const ports = [...portMap.values()].map((e) => {
    const p = byPid.get(e.pid) ?? { pid: e.pid, ppid: 0, name: e.pid === 4 ? 'System' : '?', cmd: '', exe: '', started: null, mem: 0 };
    const root = rootOf(p);
    for (let c = p; c; c = c === root ? null : byPid.get(c.ppid)) portPids.add(c.pid);
    const local = e.addrs.every((a) => a === '127.0.0.1' || a === '::1' || a === 'localhost');
    const rootView = view(root);
    return { port: e.port, addrs: e.addrs, local, proc: view(p), root: rootView, tree: descendants(root.pid).length, usage: usage(rootView, p) };
  }).sort((a, b) => a.port - b.port);

  // dev processes that do not own a port, collapsed to the top of each group
  const loose = snapshot.procs.filter((p) => isDev(p) && !portPids.has(p.pid));
  const looseSet = new Set(loose.map((p) => p.pid));
  const rootsSeen = new Set();
  const processes = [];
  for (const p of loose) {
    let r = rootOf(p);
    // a child of a port's launcher belongs to that port row
    if (portPids.has(r.pid)) continue;
    while (looseSet.has(r.ppid) && !portPids.has(r.ppid)) r = byPid.get(r.ppid);
    if (rootsSeen.has(r.pid)) continue;
    rootsSeen.add(r.pid);
    const v = view(r);
    processes.push({ ...v, tree: descendants(r.pid).length, usage: usage(v, r) });
  }
  processes.sort((a, b) => (a.protected - b.protected) || String(b.started).localeCompare(String(a.started)));

  return { ports, processes, byPid, isProtected, descendants };
}

