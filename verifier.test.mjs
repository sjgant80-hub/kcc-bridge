// kcc-bridge · verifier.test.mjs — the verifier tools, driven through a fake network so every verdict path runs offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VTOOLS, FACTS_URL, PROTOCOLS, DEFAULT_PROTOCOL, negotiate, repoOf, claimVerdict, makeHandlers, visible } from './verifier.js';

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
// the same facts with the four-division shape: divisions and their products, the base, the engine, the research builds,
// and a figure whose record must hold more than one piece of text and whose receipt page must still show a kept red
const LAW = { id: 'law', title: 'Quotes made up', figure: '0', plain: 'Read.', failed: 'Two reds.', notProve: 'Test papers.', receipt: 'https://sjgant80-hub.github.io/sovereign-law/', pageSays: 'We show the reds.',
  check: { url: 'https://sjgant80-hub.github.io/sovereign-law/data/run.json', has: '"citations": 70', and: ['"docs": 54', '"invented": 0'] } };
const DIVIDED = { ...FACTS, figures: [LAW, ...FACTS.figures], pillars: ['Own it.', 'Check it.'], divisionsTitle: 'Four divisions, on one base',
  divisions: [
    { id: 'legal', n: '01', name: 'Legal', line: 'Law that quotes.', products: [{ id: 'sovereign-law', name: 'Sovereign Law', page: 'https://sjgant80-hub.github.io/sovereign-law/', src: 'https://github.com/sjgant80-hub/sovereign-law', mustSay: 'x', says: 'Quotes or refuses.', limit: 'Words only.', figures: ['law', 'slm', 'gone'] }] },
    { id: 'trust', n: '04', name: 'Trust', line: 'Proof.', products: [{ id: 'witness', name: 'witness', page: 'https://sjgant80-hub.github.io/witness/', src: 'https://github.com/sjgant80-hub/witness', says: 'Breaks code.', limit: 'Tests only.' }] },
    { id: 'empty', n: '05', name: 'Empty', line: 'Nothing.' },
  ],
  base: { says: 'One base.', parts: [{ name: 'Checks', says: 'Checked.', url: 'https://sjgant80-hub.github.io/the-verifier-set/' }] },
  engine: { id: 'ab12', files: 25, lists: ['https://a.example/list.json'] },
  research: { title: 'More builds', says: 'Research.', notProve: 'Our own tests.', builds: [{ id: 'the-climb', name: 'The Climb', url: 'https://sjgant80-hub.github.io/the-climb/', says: 'Score.', failed: '' }] } };
const withFacts = (facts, routes) => [['agent/facts.json', { status: 200, body: facts }], ...routes.filter(([k]) => k !== 'agent/facts.json')];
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

test('the eight tools are described for an agent, verify_claim needs an id', () => {
  assert.deepEqual(VTOOLS.map((t) => t.name), ['about', 'list_divisions', 'list_claims', 'verify_claim', 'list_offers', 'list_failures', 'list_security_tools', 'how_to_engage']);
  assert.ok(VTOOLS.every((t) => t.description.length > 60 && t.inputSchema.type === 'object'));
  assert.deepEqual(VTOOLS[3].inputSchema.required, ['id']);
  assert.match(VTOOLS[0].description, /Start here/);
  assert.match(VTOOLS[0].description, /four divisions on one base: Legal, Governance, AI and Trust/);
  assert.match(VTOOLS[1].description, /^The four divisions of AI Native Solutions and the one base under them\./);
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

test('about and list_divisions: the four divisions, each product with its limit and what was measured for it, the base, the engine', async () => {
  const H = makeHandlers(net(withFacts(DIVIDED, GOOD)));
  const about = await H.about();
  assert.deepEqual(about.pillars, ['Own it.', 'Check it.']);
  assert.deepEqual(about.divisions, ['Legal', 'Trust', 'Empty']);
  assert.match(about.howToVerify, /^list_divisions for the four divisions/);
  const d = await H.list_divisions();
  assert.equal(d.title, 'Four divisions, on one base');
  assert.deepEqual(d.pillars, ['Own it.', 'Check it.']);
  assert.deepEqual(d.divisions, [
    { number: '01', name: 'Legal', does: 'Law that quotes.', products: [{ name: 'Sovereign Law', says: 'Quotes or refuses.', limit: 'Words only.', page: 'https://sjgant80-hub.github.io/sovereign-law/', source: 'https://github.com/sjgant80-hub/sovereign-law',
      measured: [{ id: 'law', claim: 'Quotes made up: 0' }, { id: 'slm', claim: 'Small model: 86.3% against 1.3%' }] }] },
    { number: '04', name: 'Trust', does: 'Proof.', products: [{ name: 'witness', says: 'Breaks code.', limit: 'Tests only.', page: 'https://sjgant80-hub.github.io/witness/', source: 'https://github.com/sjgant80-hub/witness', measured: [] }] },
    { number: '05', name: 'Empty', does: 'Nothing.', products: [] },
  ], 'a figure the facts no longer hold is left out; a product with nothing measured says so with an empty list');
  assert.deepEqual(d.base, DIVIDED.base);
  assert.deepEqual(d.engine, DIVIDED.engine);
  assert.deepEqual(d.research, DIVIDED.research);
  assert.match(d.howToVerify, /verify_claim/);
  assert.deepEqual(d.source, { facts: FACTS_URL, asOf: '2026-11-17', version: 'agent-facts/1' });
  // facts written before the divisions: nothing is made up, and nothing throws
  const old = makeHandlers(net(GOOD));
  assert.deepEqual((await old.about()).pillars, []);
  assert.deepEqual((await old.about()).divisions, []);
  const none = await old.list_divisions();
  assert.deepEqual([none.title, none.pillars, none.divisions, none.base, none.engine, none.research], [undefined, [], [], undefined, undefined, undefined]);
  assert.deepEqual((await makeHandlers(net(withFacts({ ...DIVIDED, figures: 'x', divisions: [{ n: '01', name: 'L', line: 'l', products: [{ name: 'P', figures: ['law'] }] }] }, GOOD))).list_divisions()).divisions[0].products[0].measured, [], 'facts with no list of figures measure nothing');
});

const RUN = '{"sample":{"docs": 54,"citations": 70,"invented": 0}}';
const LAWFUL = [['sovereign-law/data/run.json', { status: 200, body: RUN }], ['sjgant80-hub.github.io/sovereign-law/', { status: 200, body: '<p>We <b>show</b> the reds.</p>' }]];
test('verify_claim: a record must hold every piece of text the claim names, and the receipt page what the claim says it keeps', async () => {
  const verify = async (routes) => makeHandlers(net(withFacts(DIVIDED, [...routes, ...GOOD]))).verify_claim({ id: 'law' });
  const v = await verify(LAWFUL);
  assert.equal(v.verdict, 'STANDS');
  assert.equal(v.claim, 'Quotes made up: 0');
  assert.deepEqual(v.steps.map((s) => [s.what, s.passed]), [['the receipt page answers', true], ['the receipt page still shows what the claim says it keeps', true], ['the record still holds the figure', true], ['its source is public', true], ['its latest CI run of each workflow passed', true]]);
  assert.equal(v.steps[1].lookingFor, 'We show the reds.');
  assert.equal(v.steps[1].url, 'https://sjgant80-hub.github.io/sovereign-law/');
  assert.equal(v.steps[1].result, 'found', 'found in the words the page shows, though a tag splits them');
  assert.deepEqual(v.steps[2].lookingFor, ['"citations": 70', '"docs": 54', '"invented": 0']);
  assert.equal(v.steps[2].result, 'found');
  // the phrase whole in the page's own text is found too
  assert.equal((await verify([LAWFUL[0], ['sjgant80-hub.github.io/sovereign-law/', { status: 200, body: 'We show the reds.' }]])).steps[1].result, 'found');
  // one piece gone: it does not stand, and the piece is named
  const lost = await verify([['sovereign-law/data/run.json', { status: 200, body: '{"docs": 54,"citations": 70,"invented": 1}' }], LAWFUL[1]]);
  assert.equal(lost.verdict, 'DOES NOT STAND');
  assert.equal(lost.steps[2].result, 'not found: "invented": 0');
  assert.equal(lost.steps[2].passed, false);
  const two = await verify([['sovereign-law/data/run.json', { status: 200, body: '{"citations": 70}' }], LAWFUL[1]]);
  assert.equal(two.steps[2].result, 'not found: "docs": 54 · "invented": 0');
  const first = await verify([['sovereign-law/data/run.json', { status: 200, body: '{"docs": 54,"invented": 0}' }], LAWFUL[1]]);
  assert.equal(first.steps[2].result, 'not found: "citations": 70', 'the first piece counts as much as the others');
  // the page no longer shows the red it is said to keep
  const hidden = await verify([LAWFUL[0], ['sjgant80-hub.github.io/sovereign-law/', { status: 200, body: '<p>All green.</p>' }]]);
  assert.equal(hidden.verdict, 'DOES NOT STAND');
  assert.deepEqual([hidden.steps[1].result, hidden.steps[1].passed], ['not found', false]);
  // a page that answers badly cannot show it; a page that cannot be reached is said, never counted
  const broken = await verify([LAWFUL[0], ['sjgant80-hub.github.io/sovereign-law/', { status: 500, body: 'We show the reds.' }]]);
  assert.deepEqual([broken.steps[1].result, broken.steps[1].passed], ['answered 500', false]);
  const down = await makeHandlers(net(withFacts(DIVIDED, [['sjgant80-hub.github.io', 'throw'], ...GOOD]))).verify_claim({ id: 'law' });
  assert.equal(down.verdict, 'COULD NOT FULLY CHECK');
  assert.match(down.steps[1].result, /network down/);
  assert.equal(down.steps[1].passed, 'could not check');
  // a claim that names one piece of text, and keeps nothing on its page, is checked as before
  const slm = await makeHandlers(net(withFacts(DIVIDED, GOOD))).verify_claim({ id: 'slm' });
  assert.deepEqual(slm.steps.map((s) => s.what), ['the receipt page answers', 'the record still holds the figure', 'its source is public', 'its latest CI run of each workflow passed']);
  assert.equal(slm.steps[1].lookingFor, '69/80');
  const one = await makeHandlers(net(withFacts(DIVIDED, [['sjgant80-hub.github.io/slm-suite/data', { status: 200, body: '{}' }], ...GOOD]))).verify_claim({ id: 'slm' });
  assert.equal(one.steps[1].result, 'not found', 'one piece, not found: nothing more to name');
  const andNotList = await makeHandlers(net(withFacts({ ...DIVIDED, figures: [{ ...LAW, pageSays: '', check: { ...LAW.check, and: 'x' } }] }, [...LAWFUL, ...GOOD]))).verify_claim({ id: 'law' });
  assert.equal(andNotList.steps[1].lookingFor, '"citations": 70', 'pieces that are not a list are no pieces');
  assert.equal(andNotList.steps.length, 4);
});

test('visible: the words a page shows, with scripts, styles and tags taken out', () => {
  assert.equal(visible('<p>We <b>show</b>\n the&nbsp;reds &amp; more.</p><script>var x = "hidden";</script><style>p{color:red}</style>'), ' We show the reds & more. ');
  assert.equal(visible('<script type="x">a</script>b<script>c</script>d'), ' b d');
  assert.equal(visible(7), '7');
});
