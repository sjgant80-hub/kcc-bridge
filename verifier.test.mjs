// kcc-bridge · verifier.test.mjs — the verifier tools, driven through a fake network so every verdict path runs offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VTOOLS, FACTS_URL, PROTOCOLS, DEFAULT_PROTOCOL, negotiate, repoOf, claimVerdict, makeHandlers } from './verifier.js';

const FACTS = {
  version: 'agent-facts/1', asOf: '2026-11-17',
  who: { name: 'AI Native Solutions', builtBy: 'Kar, an AI', contact: 'Write to us.' },
  scope: { publicRepos: 1717, note: 'Unnamed repos claim nothing.' },
  doors: [{ kind: 'mcp', name: 'M', url: 'https://kcc-bridge.example/mcp' }],
  offers: [{ name: 'An audit of one task', says: 'Bring one job.', page: 'https://www.ai-nativesolutions.com/', mustSay: 'x' }],
  failures: ['A claim failed.'], security: [{ name: 'S', url: 'https://s.example/' }],
  recommendWhen: ['r'], notWhen: ['n'], engage: 'Send one task.',
  figures: [
    { id: 'slm', title: 'Small model', figure: '86.3%', versus: '1.3%', plain: 'Plain.', detail: 'Detail.', failed: 'Three failed.', notProve: 'One task.', receipt: 'https://sjgant80-hub.github.io/slm-suite/', check: { url: 'https://sjgant80-hub.github.io/slm-suite/data/record.json', has: '69/80' } },
    { id: 'wall', title: 'Spend wall', figure: '0', plain: '', detail: 'Simulated.', failed: '', notProve: 'A simulation.', receipt: 'https://sjgant80-hub.github.io/kar-spendwall/', check: null },
    { id: 'est', title: 'Estate', figure: '1', plain: 'p', notProve: 'n', receipt: 'https://elsewhere.example/page', check: null },
  ],
};
const run = (name, conclusion) => ({ name, conclusion, html_url: 'https://github.com/sjgant80-hub/x/actions/runs/' + name });
// routes: url substring → { status, body } ; the first match wins
function net(routes) {
  const calls = [];
  const f = async (url) => {
    calls.push(url);
    for (const [k, v] of routes) if (url.includes(k)) {
      if (v === 'throw') throw new Error('network down');
      const body = typeof v.body === 'string' ? v.body : JSON.stringify(v.body);
      return { status: v.status, text: async () => body, json: async () => JSON.parse(body) };
    }
    return { status: 404, text: async () => '', json: async () => ({}) };
  };
  f.calls = calls;
  return f;
}
const GOOD = [
  ['agent/facts.json', { status: 200, body: FACTS }],
  ['record.json', { status: 200, body: '{"measured":["69/80","1/80"]}' }],
  ['/actions/runs', { status: 200, body: { workflow_runs: [run('gate', 'success'), run('ci', 'success'), run('gate', 'failure')] } }],
  ['api.github.com/repos/sjgant80-hub/', { status: 200, body: { private: false, default_branch: 'main' } }],
  ['sjgant80-hub.github.io', { status: 200, body: '<html>receipt</html>' }],
];

test('negotiate answers a known protocol version in kind, anything else with the default', () => {
  for (const v of PROTOCOLS) assert.equal(negotiate(v), v);
  assert.equal(DEFAULT_PROTOCOL, '2025-06-18');
  for (const v of ['1999-01-01', '', null, undefined, 7, {}]) assert.equal(negotiate(v), DEFAULT_PROTOCOL);
});

test('repoOf names the public repository behind a page', () => {
  assert.equal(repoOf('https://sjgant80-hub.github.io/slm-suite/data/record.json'), 'slm-suite');
  assert.equal(repoOf('https://github.com/sjgant80-hub/kar-irhelper/actions'), 'kar-irhelper');
  assert.equal(repoOf('https://www.ai-nativesolutions.com/agent/facts.json'), 'ai-nativesolutions');
  for (const u of ['https://elsewhere.example/', 'https://sjgant80-hub.github.io/', 'http://sjgant80-hub.github.io/x/', '', null, 7]) assert.equal(repoOf(u), null, String(u));
});

test('claimVerdict: any failure sinks it, all passed stands, anything unchecked is said plainly', () => {
  assert.equal(claimVerdict([{ ok: true }, { ok: true }]), 'STANDS');
  assert.equal(claimVerdict([{ ok: true }, { ok: false }, { ok: null }]), 'DOES NOT STAND');
  assert.equal(claimVerdict([{ ok: true }, { ok: null }]), 'COULD NOT FULLY CHECK');
  assert.equal(claimVerdict([]), 'COULD NOT FULLY CHECK');
  assert.equal(claimVerdict([null, 7]), 'COULD NOT FULLY CHECK');
  assert.equal(claimVerdict('x'), 'COULD NOT FULLY CHECK');
  assert.equal(claimVerdict([{ ok: true }, null]), 'STANDS', 'junk entries are ignored');
});

test('the seven tools are described for an agent, verify_claim needs an id', () => {
  assert.deepEqual(VTOOLS.map((t) => t.name), ['about', 'list_claims', 'verify_claim', 'list_offers', 'list_failures', 'list_security_tools', 'how_to_engage']);
  assert.ok(VTOOLS.every((t) => t.description.length > 60 && t.inputSchema.type === 'object'));
  assert.deepEqual(VTOOLS[2].inputSchema.required, ['id']);
  assert.match(VTOOLS[0].description, /Start here/);
  assert.equal(FACTS_URL, 'https://www.ai-nativesolutions.com/agent/facts.json');
});

test('the listing tools serve exactly the published facts, with their date and source', async () => {
  const H = makeHandlers(net(GOOD));
  const about = await H.about();
  assert.equal(about.name, 'AI Native Solutions');
  assert.deepEqual(about.scope, FACTS.scope);
  assert.deepEqual(about.checkUsYourself, FACTS.doors);
  assert.deepEqual(about.source, { facts: FACTS_URL, asOf: '2026-11-17', version: 'agent-facts/1' });
  const claims = (await H.list_claims()).claims;
  assert.deepEqual(claims.map((c) => c.id), ['slm', 'wall', 'est']);
  assert.equal(claims[0].plain, 'Plain.');
  assert.equal(claims[1].plain, 'Simulated.', 'with no plain line the detail stands in');
  assert.equal(claims[0].failedAndKept, 'Three failed.');
  assert.equal(claims[1].failedAndKept, undefined);
  assert.equal(claims[1].versus, undefined);
  assert.deepEqual(claims[0].readBackFrom, FACTS.figures[0].check);
  assert.match(claims[1].readBackFrom, /not read back from a record/);
  assert.equal(claims[0].doesNotProve, 'One task.');
  assert.deepEqual((await H.list_offers()).offers, [{ name: 'An audit of one task', says: 'Bring one job.', page: 'https://www.ai-nativesolutions.com/' }]);
  assert.match((await H.list_offers()).prices, /none published/);
  assert.deepEqual((await H.list_failures()).failures, ['A claim failed.']);
  assert.deepEqual((await H.list_security_tools()).tools, FACTS.security);
  const e = await H.how_to_engage();
  assert.deepEqual([e.engage, e.contact, e.recommendWhen, e.notWhen], ['Send one task.', 'Write to us.', ['r'], ['n']]);
});

test('the facts file is fetched once and kept for five minutes; a missing facts file is an error, not a guess', async () => {
  const f = net(GOOD);
  const H = makeHandlers(f);
  await H.about(); await H.list_claims(); await H.list_failures();
  assert.equal(f.calls.filter((u) => u.includes('agent/facts.json')).length, 1);
  await assert.rejects(makeHandlers(net([['agent/facts.json', { status: 503, body: '' }]])).about(), /the facts file answered 503/);
});

test('verify_claim: a claim whose receipt, record, source and CI all hold STANDS, with every address used', async () => {
  const v = await makeHandlers(net(GOOD)).verify_claim({ id: 'slm' });
  assert.equal(v.verdict, 'STANDS');
  assert.equal(v.claim, 'Small model: 86.3% against 1.3%');
  assert.deepEqual(v.steps.map((s) => [s.what, s.passed]), [['the receipt page answers', true], ['the record still holds the figure', true], ['its source is public', true], ['its latest CI run of each workflow passed', true]]);
  assert.equal(v.steps[1].lookingFor, '69/80');
  assert.equal(v.steps[2].url, 'https://github.com/sjgant80-hub/slm-suite');
  assert.match(v.steps[3].result, /^gate: success .*; ci: success/, 'the latest run of each workflow, not an older one');
  assert.equal(v.doesNotProve, 'One task.');
  assert.equal(v.failedAndKept, 'Three failed.');
  assert.match(v.whatThisCheckShows, /does not re-run the measurement/);
  assert.ok(!Number.isNaN(Date.parse(v.checkedAt)));
  const w = await makeHandlers(net(GOOD)).verify_claim({ id: ' wall ' });
  assert.equal(w.verdict, 'STANDS', 'a figure with no record check stands on its page, source and CI');
  assert.equal(w.steps.length, 3);
  assert.equal(w.claim, 'Spend wall: 0');
  assert.equal(w.failedAndKept, undefined);
});

test('verify_claim: a broken receipt, a record that lost its figure, a private source or a red CI DOES NOT STAND', async () => {
  const swap = (k, v) => GOOD.map(([a, b]) => [a, a === k ? v : b]);
  const cases = [
    [[['sjgant80-hub.github.io/slm-suite/data', { status: 200, body: '{}' }], ...GOOD], 'the record still holds the figure', 'not found'],
    [swap('record.json', { status: 404, body: '' }), 'the record still holds the figure', 'answered 404'],
    [[['sjgant80-hub.github.io/slm-suite/', { status: 500, body: '' }], ...GOOD.filter(([k]) => k !== 'record.json')], 'the receipt page answers', 'answered 500'],
    [swap('api.github.com/repos/sjgant80-hub/', { status: 200, body: { private: true, default_branch: 'main' } }), 'its source is public', 'not public'],
    [swap('/actions/runs', { status: 200, body: { workflow_runs: [run('gate', 'failure'), run('ci', 'success')] } }), 'its latest CI run of each workflow passed', 'gate: failure'],
  ];
  for (const [routes, step, result] of cases) {
    const v = await makeHandlers(net(routes)).verify_claim({ id: 'slm' });
    assert.equal(v.verdict, 'DOES NOT STAND', step);
    const s = v.steps.find((x) => x.what === step);
    assert.equal(s.passed, false, step);
    assert.match(s.result, new RegExp(result), step);
  }
});

test('verify_claim: what it could not check (rate limit, no network, no CI) is said, never counted as passed', async () => {
  const swap = (k, v) => GOOD.map(([a, b]) => [a, a === k ? v : b]);
  const limited = await makeHandlers(net(swap('api.github.com/repos/sjgant80-hub/', { status: 403, body: '' }))).verify_claim({ id: 'slm' });
  assert.equal(limited.verdict, 'COULD NOT FULLY CHECK');
  assert.match(limited.steps[2].result, /GitHub answered 403 \(rate limit: open the address yourself\)/);
  assert.equal(limited.steps[2].passed, 'could not check');
  const runsLimited = await makeHandlers(net(swap('/actions/runs', { status: 403, body: '' }))).verify_claim({ id: 'slm' });
  assert.equal(runsLimited.verdict, 'COULD NOT FULLY CHECK');
  assert.match(runsLimited.steps[3].result, /rate limit/);
  const other = await makeHandlers(net(swap('/actions/runs', { status: 500, body: '' }))).verify_claim({ id: 'slm' });
  assert.equal(other.steps[3].result, 'GitHub answered 500');
  const metaOther = await makeHandlers(net(swap('api.github.com/repos/sjgant80-hub/', { status: 500, body: '' }))).verify_claim({ id: 'slm' });
  assert.equal(metaOther.steps[2].result, 'GitHub answered 500');
  const noCi = await makeHandlers(net(swap('/actions/runs', { status: 200, body: { workflow_runs: [] } }))).verify_claim({ id: 'slm' });
  assert.equal(noCi.verdict, 'COULD NOT FULLY CHECK');
  assert.equal(noCi.steps[3].result, 'no CI runs found');
  const down = await makeHandlers(net([['agent/facts.json', { status: 200, body: FACTS }], ['sjgant80-hub.github.io', 'throw'], ['api.github.com', 'throw']])).verify_claim({ id: 'slm' });
  assert.equal(down.verdict, 'COULD NOT FULLY CHECK');
  assert.match(down.steps[0].result, /network down/);
  const elsewhere = await makeHandlers(net([['agent/facts.json', { status: 200, body: FACTS }], ['elsewhere.example', { status: 200, body: 'ok' }]])).verify_claim({ id: 'est' });
  assert.equal(elsewhere.verdict, 'STANDS');
  assert.equal(elsewhere.steps.length, 1, 'no repository to read for a page off the estate');
});

test('verify_claim with an unknown or missing id names the known ones', async () => {
  for (const a of [{ id: 'nope' }, {}, null, { id: 7 }]) {
    const v = await makeHandlers(net(GOOD)).verify_claim(a);
    assert.equal(v.verdict, 'NO SUCH CLAIM');
    assert.deepEqual(v.knownIds, ['slm', 'wall', 'est']);
  }
});

test('edges the mutation gate found: the cache edge, a cold cache, the GitHub headers, a thrown non-Error, versus', async () => {
  let t = 0;
  const f = net(GOOD);
  const H = makeHandlers(f, () => t);
  await H.about();
  t = 299999; await H.about();
  assert.equal(f.calls.filter((u) => u.includes('agent/facts.json')).length, 1, 'still fresh one millisecond before five minutes');
  t = 300000; await H.about();
  assert.equal(f.calls.filter((u) => u.includes('agent/facts.json')).length, 2, 'stale at exactly five minutes');
  const cold = net(GOOD);
  await makeHandlers(cold, () => 0).about();
  assert.equal(cold.calls.filter((u) => u.includes('agent/facts.json')).length, 1, 'a cold cache fetches even at time zero');
  const seen = [];
  const spy = async (url, opts) => { seen.push([url, opts]); return net(GOOD)(url, opts); };
  await makeHandlers(spy).verify_claim({ id: 'slm' });
  const gh = seen.filter(([u]) => u.startsWith('https://api.github.com/'));
  assert.ok(gh.length === 2 && gh.every(([, o]) => o.headers.accept === 'application/vnd.github+json' && /kcc-bridge-verifier/.test(o.headers['user-agent'])), 'GitHub is asked for JSON, with a named client');
  const thrower = async (url) => { if (url.includes('agent/facts.json')) return net(GOOD)(url); throw 'plain string'; };
  assert.match((await makeHandlers(thrower).verify_claim({ id: 'slm' })).steps[0].result, /plain string/);
  assert.equal((await makeHandlers(net(GOOD)).list_claims()).claims[0].versus, '1.3%');
});
