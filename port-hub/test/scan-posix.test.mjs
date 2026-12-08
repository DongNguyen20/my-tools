// node --test test/  — parsers of the macOS scanner, on captured ps / lsof output
import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePs, parseComm, parseLsof, parseCpuTime } from '../agent/scan-posix.mjs';

test('ps lines with lstart and spaces in the command', () => {
  const out = [
    '    1     0     0  12288 123:45.67 Mon Dec  1 08:00:01 2026 /sbin/launchd',
    '  812     1   501  45056   0:01.50 Mon Dec  8 10:07:23 2026 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new',
    ' 9001   812   501   2048 1:02:03.45 Tue Dec 16 21:15:00 2026 node /Users/me/code/app/node_modules/.bin/vite --port 5173',
    'garbage line',
  ].join('\n');
  const p = parsePs(out);
  assert.equal(p.length, 3);
  assert.deepEqual([p[1].pid, p[1].ppid, p[1].uid, p[1].mem], [812, 1, 501, 45056 * 1024]);
  assert.equal(p[1].cmd, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new');
  assert.equal(new Date(p[2].started).getDate(), 16);
  assert.equal(p[1].cpuTime, 1.5);
  assert.ok(Math.abs(p[0].cpuTime - 7425.67) < 1e-6);
  assert.ok(Math.abs(p[2].cpuTime - 3723.45) < 1e-6);
});

test('comm keeps paths with spaces', () => {
  const m = parseComm('  812 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome\n 9001 node\n');
  assert.equal(m.get(812), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  assert.equal(m.get(9001), 'node');
});

test('lsof -F pn: ipv4, ipv6, wildcard', () => {
  const out = 'p9001\nn127.0.0.1:5173\nn[::1]:5173\np77\nn*:3000\nn*:*\n';
  assert.deepEqual(parseLsof(out), [
    { port: 5173, addr: '127.0.0.1', pid: 9001 },
    { port: 5173, addr: '::1', pid: 9001 },
    { port: 3000, addr: '0.0.0.0', pid: 77 },
  ]);
});

test('cpu time formats', () => {
  assert.equal(parseCpuTime('0:00.04'), 0.04);
  assert.equal(parseCpuTime('2-01:00:00'), 2 * 86400 + 3600);
});
