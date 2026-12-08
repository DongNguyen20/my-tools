// macOS / Linux scanning: `ps` for processes, `lsof` for listening TCP ports. Pure parsers are exported for tests.
import { execFile } from 'node:child_process';

const run = (cmd, args) => new Promise((resolve) => {
  execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, env: { ...process.env, LC_ALL: 'C' } },
    // lsof exits 1 when nothing matches: treat as empty, not as a failure
    (err, out) => resolve(err && !out ? '' : String(out)));
});

/** `ps -axww -o pid=,ppid=,uid=,rss=,lstart=,command=`; lstart is always 5 words (e.g. "Mon Dec  8 10:07:23 2026") */
export function parsePs(out) {
  const procs = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\w{3}\s+\w{3}\s+\d+\s+[\d:]+\s+\d{4})\s+(.*)$/);
    if (!m) continue;
    const d = new Date(m[5].replace(/\s+/g, ' '));
    procs.push({
      pid: Number(m[1]), ppid: Number(m[2]), uid: Number(m[3]), mem: Number(m[4]) * 1024,
      started: isNaN(d) ? null : d.toISOString(), cmd: m[6].trim(), name: '', exe: '',
    });
  }
  return procs;
}

/** `ps -axww -o pid=,comm=`: comm is the executable path (may contain spaces) */
export function parseComm(out) {
  const map = new Map();
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(\d+)\s+(.*)$/);
    if (m) map.set(Number(m[1]), m[2].trim());
  }
  return map;
}

/** `lsof -nP -iTCP -sTCP:LISTEN -F pn`: "p<pid>" lines, then "n<addr>:<port>" lines for that pid */
export function parseLsof(out) {
  const ports = [];
  let pid = 0;
  for (const line of out.split('\n')) {
    if (line.startsWith('p')) pid = Number(line.slice(1));
    else if (line.startsWith('n') && pid) {
      const m = line.slice(1).match(/^(.*):(\d+)$/);
      if (!m) continue;
      let addr = m[1].replace(/^\[|\]$/g, '');
      if (addr === '*') addr = '0.0.0.0';
      ports.push({ port: Number(m[2]), addr, pid });
    }
  }
  return ports;
}

export async function scanPosix() {
  const [ps, comm, lsof] = await Promise.all([
    run('ps', ['-axww', '-o', 'pid=,ppid=,uid=,rss=,lstart=,command=']),
    run('ps', ['-axww', '-o', 'pid=,comm=']),
    run('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-F', 'pn']),
  ]);
  const names = parseComm(comm);
  const procs = parsePs(ps);
  for (const p of procs) {
    const exe = names.get(p.pid) ?? p.cmd.split(' ')[0];
    p.exe = exe;
    p.name = exe.split('/').pop();
  }
  return { procs, ports: parseLsof(lsof) };
}
