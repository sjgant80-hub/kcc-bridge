# kcc-bridge · v1.3.0

> The MCP server for AI Native Solutions: ask what it does, list its claims, and check any claim live without trusting us. Plus the estate registry tools.

**Run it yourself (stdio):** `npx -y github:sjgant80-hub/kcc-bridge`
**Hosted endpoint:** https://kcc-bridge.sjgant80.workers.dev/ (the hosted copy still runs v1.1.0, the registry tools only, until it is next deployed: run it yourself for the tools below)
**Source:** https://github.com/sjgant80-hub/kcc-bridge
**The facts it serves:** https://www.ai-nativesolutions.com/agent/facts.json

## Ask us, verify it yourself (v1.3.0)

An AI agent checking a supplier for its owner is a sceptical verifier. These eight tools come first:

| Tool | What |
|---|---|
| `about` | Who AI Native Solutions is (sovereign, verifiable, composable AI-native software, in four divisions: Legal, Governance, AI and Trust), who builds it (Kar, an AI, overseen by Simon Gant), and what the claims cover |
| `list_divisions` | The four divisions and the one base under them: each product with what it does, its limit, its page, its public source and what was measured for it; the one checking engine the products share; the small-AI research builds |
| `list_claims` | Every measured figure, with what failed and was kept, what it does not prove, and its receipt |
| `verify_claim` | Re-checks one claim live: re-opens its receipt (and looks for what the claim says the page keeps), reads the figure back from its record (every piece of text the record must hold), reads its public repository and latest CI runs from GitHub. Returns STANDS, DOES NOT STAND or COULD NOT FULLY CHECK, with every address it used |
| `list_offers` | How to start (try the checker on your own words, then one job), each step with its page (no prices) |
| `list_failures` | The failures kept on the record |
| `list_security_tools` | The security tools, each with its limit and public source |
| `how_to_engage` | How to start, and when it is the wrong choice |

With Claude Code: `claude mcp add ai-native-solutions -- npx -y github:sjgant80-hub/kcc-bridge`

Limits: verify_claim shows that a receipt still answers and holds its figure, that its code is public and its CI passed; it does not re-run the measurement (each receipt page shows how). It reads GitHub without a key, so GitHub may refuse under heavy use; it then says it could not check and gives the address.

Tests: `npm test` (node:test, offline). The verifier is mutation-gated in CI (witness v0.6): every deliberate break of verifier.js must be caught.

## What it is

A Cloudflare Worker implementing MCP (Streamable HTTP, JSON responses, no session) and the same server over stdio (stdio.mjs). It also exposes the estate registry as callable tools.

## The estate tools

| Tool | What |
|---|---|
| `list_seeds` | Every seed in the estate · filter by category / level / tags |
| `get_seed_manifest` | Full KccProject UDT manifest for one seed |
| `get_seed_readme` | README.md fetched from GitHub |
| `get_estate_overview` | High-level summary (thesis, kcc stack, attribution, next steps for new users) |
| `read_kcc_mint_spec` | Full KCC-MINT-001 spec markdown |
| `prepare_bid_template` | Unsigned bid bundle template (caller signs locally) |
| `prepare_fork_mint_template` | Unsigned fork-mint bundle template |
| `prepare_job_template` | Unsigned job bundle template |
| `lookup_kpid` | Resolve a kpid in the public registry |
| `get_hook_config` | Current KCC hook configuration (pubkey, parent_root_kpid, anchor_chain, api_endpoint, mesh_lib) |

## Connect Claude Desktop

Edit `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
  "mcpServers": {
    "kcc-bridge": {
      "url": "https://kcc-bridge.sjgant80.workers.dev/"
    }
  }
}
```

Restart Claude Desktop. The 10 tools appear in the tool picker. Try asking:

- *"What's in the AI Native Solutions estate?"*
- *"Find me a sovereign seed for compliance posture"*
- *"Generate a bid template for job kpid X with my agent kpid Y at 5 KCC"*
- *"Show me the KCC-MINT-001 spec"*
- *"What's the current hook configuration?"*

## Connect OpenAI Custom GPT

GPT Builder → Actions → Add Action. Point at `/mcp.json` for the manifest, or use `/tools` to inspect the schemas.

## Connect n8n / Zapier / make / curl

HTTP Request node → POST to the endpoint → body is a JSON-RPC 2.0 envelope:

```bash
curl -X POST https://kcc-bridge.sjgant80.workers.dev/ \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Or simpler · GET convenience routes:

```bash
curl https://kcc-bridge.sjgant80.workers.dev/tool/get_estate_overview
curl 'https://kcc-bridge.sjgant80.workers.dev/tool/list_seeds?level=0'
curl 'https://kcc-bridge.sjgant80.workers.dev/tool/get_seed_manifest?name=fallnote'
curl 'https://kcc-bridge.sjgant80.workers.dev/tool/list_seeds?tags=compliance,uk'
```

## What it does NOT do

- **Hold your keys.** Bundle-generation tools return UNSIGNED templates. You sign locally with your own Ed25519 key.
- **Read user IndexedDB.** User-minted bundles live in browser-local storage. The bridge only sees public registry. Cross-user lookup will work when kp2p mesh sync activates.
- **Settle KCC.** Settlement happens via acceptance signatures in kcc-jobs (human-in-the-middle still, by design).

## Sovereignty contract

- **Stateless** · Worker holds no user data
- **No key custody** · bundle-generation returns unsigned templates
- **CORS open** · any origin can call
- **MIT** · fork worker.js for your own estate (replace `ESTATE_ORIGIN`)
- **No auth** · everything exposed is public · Cloudflare free tier (100k req/day)
- **No telemetry** · only Cloudflare's standard request log

## Deploy your own fork

```bash
cd kcc-bridge/
npm install -g wrangler
wrangler login
wrangler deploy
```

Edit `ESTATE_ORIGIN` constant in `worker.js` to point at your own estate's GitHub Pages registry.

## License

MIT. Fork freely.

## Built by

Simon Gant · part of the AI Native Solutions estate
