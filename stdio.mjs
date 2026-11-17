#!/usr/bin/env node
// kcc-bridge · stdio.mjs — the same MCP server, over stdio, so any MCP client can run it locally:
//   npx -y github:sjgant80-hub/kcc-bridge
// Each line on stdin is one JSON-RPC message; each answer is one line on stdout (MCP's stdio transport). It drives the
// worker's own fetch handler, so the local server and the hosted one are the same code. Logs go to stderr only.
import { createInterface } from 'node:readline';
import worker from './worker.js';

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
let pending = Promise.resolve();
rl.on('line', (line) => {
  if (line.trim() === '') return;
  // answer in order, one message at a time
  pending = pending.then(async () => {
    const res = await worker.fetch(new Request('http://stdio.local/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: line }));
    if (res.status === 202) return; // a notification: no answer
    process.stdout.write(JSON.stringify(await res.json()) + '\n');
  }).catch((e) => { process.stderr.write('kcc-bridge: ' + (e && e.message ? e.message : String(e)) + '\n'); });
});
rl.on('close', () => { pending.then(() => process.exit(0)); });
