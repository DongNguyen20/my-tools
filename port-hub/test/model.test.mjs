// node --test test/model.test.mjs — what the hub shows / protects / stops, on hand-made snapshots
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../agent/model.mjs';

const P = (pid, ppid, name, cmd, extra = {}) => ({ pid, ppid, name, cmd, exe: '', started: null, mem: 0, ...extra });

test('macOS: npm run dev in Terminal stops at the interactive shell; other users are protected', () => {
  const procs = [
    P(1, 0, 'launchd', '/sbin/launchd', { uid: 0 }),
    P(500, 1, 'Terminal', '/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal', { uid: 501 }),
    P(600, 500, '-zsh', '-zsh', { uid: 501 }),
    P(700, 600, 'node', 'npm run dev', { uid: 501 }),
    P(701, 700, 'sh', 'sh -c vite', { uid: 501 }),
    P(702, 701, 'node', 'node /Users/me/app/node_modules/.bin/vite', { uid: 501 }),
    P(800, 1, 'postgres', '/opt/homebrew/opt/postgresql/bin/postgres -D /opt/homebrew/var/postgres', { uid: 501 }),
    P(900, 1, 'mysqld', '/usr/local/mysql/bin/mysqld', { uid: 74 }),
  ];
  const ports = [
    { port: 5173, addr: '::1', pid: 702 },
    { port: 5432, addr: '127.0.0.1', pid: 800 },
    { port: 3306, addr: '0.0.0.0', pid: 900 },
  ];
  const s = build({ procs, ports }, { selfPid: 99999, myUid: 501 });
  const vite = s.ports.find((p) => p.port === 5173);
  assert.equal(vite.root.pid, 700, 'climbs vite → sh -c → npm, not into the -zsh');
  assert.equal(vite.tree, 3);
  assert.equal(vite.local, true);
  assert.equal(s.ports.find((p) => p.port === 5432).root.protected, false);
  assert.equal(s.ports.find((p) => p.port === 3306).root.protected, true, 'owned by another user');
  assert.equal(s.processes.length, 0, 'npm/sh belong to the 5173 row');
});

test('macOS: headless Chrome left by automation collapses to one row; Claude Code and the hub are protected', () => {
  const procs = [
    P(1, 0, 'launchd', '/sbin/launchd', { uid: 0 }),
    P(300, 1, 'node', 'node /Users/me/.claude/local/claude', { uid: 501 }),
    P(400, 1, 'Google Chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new --remote-debugging-pipe', { uid: 501 }),
    P(401, 400, 'Google Chrome Helper (Renderer)', '/Applications/Google Chrome.app/.../Google Chrome Helper (Renderer) --type=renderer --headless=new', { uid: 501 }),
    P(402, 400, 'Google Chrome Helper (GPU)', '/Applications/Google Chrome.app/.../Google Chrome Helper (GPU) --type=gpu-process --headless=new', { uid: 501 }),
    P(410, 1, 'Google Chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', { uid: 501 }),
    P(1000, 600, 'node', 'node server.mjs', { uid: 501 }),
    P(600, 1, 'bash', '/bin/bash /Users/me/tools/port-hub/start-hub.command', { uid: 501 }),
  ];
  const s = build({ procs, ports: [{ port: 7777, addr: '127.0.0.1', pid: 1000 }] }, { selfPid: 1000, myUid: 501 });
  const chrome = s.processes.filter((p) => p.automation);
  assert.equal(chrome.length, 1);
  assert.equal(chrome[0].pid, 400);
  assert.equal(chrome[0].tree, 3);
  assert.ok(!s.processes.some((p) => p.pid === 410), 'the normal Chrome is not a dev process');
  assert.equal(s.processes.find((p) => p.pid === 300).protected, true, 'Claude Code');
  assert.equal(s.ports[0].root.protected, true, 'the hub');
});

test('Windows: npx serve through cmd /c groups under npx', () => {
  const procs = [
    P(16400, 1, 'powershell.exe', 'powershell'),
    P(26940, 16400, 'node.exe', '"C:\\Program Files\\nodejs\\node.exe" "C:\\Program Files\\nodejs/node_modules/npm/bin/npx-cli.js" serve .'),
    P(3764, 26940, 'cmd.exe', 'C:\\WINDOWS\\system32\\cmd.exe /d /s /c serve .'),
    P(33204, 3764, 'node.exe', '"node" "C:\\Users\\me\\AppData\\Local\\npm-cache\\_npx\\x\\node_modules\\serve\\build\\main.js" .'),
    P(1112, 548, 'svchost.exe', ''),
  ];
  const s = build({ procs, ports: [{ port: 3000, addr: '::', pid: 33204 }, { port: 135, addr: '0.0.0.0', pid: 1112 }] }, { selfPid: 1, myUid: null });
  const serve = s.ports.find((p) => p.port === 3000);
  assert.equal(serve.root.pid, 26940);
  assert.equal(serve.tree, 3);
  assert.equal(serve.local, false);
  assert.equal(s.ports.find((p) => p.port === 135).root.protected, true);
});
