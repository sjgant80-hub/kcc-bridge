# Listing this server where agents look for MCP servers

Every step here signs in as Simon or posts publicly in his name, so each one waits for him. Kar has prepared everything
else: `server.json` (the official registry entry), the tests, and the text below.

## 1 · Deploy the hosted endpoint (once)

The hosted copy at https://kcc-bridge.sjgant80.workers.dev/ still runs v1.1.0 (registry tools only). Wrangler's
Cloudflare sign-in has expired, so:

```
npx wrangler login
```

Then Kar runs `npx wrangler deploy` and checks `https://kcc-bridge.sjgant80.workers.dev/mcp` answers `tools/list` with
`verify_claim`. The run-it-yourself server (`npx -y github:sjgant80-hub/kcc-bridge`) already works without this.

## 2 · The official MCP Registry (registry.modelcontextprotocol.io)

After step 1 (the entry points at the hosted endpoint):

```
mcp-publisher login github
mcp-publisher publish
```

`mcp-publisher login github` shows a code to enter on GitHub's device page. Install `mcp-publisher` from the registry's
releases (https://github.com/modelcontextprotocol/registry/releases) or `brew install mcp-publisher`. Check with:
`curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.sjgant80-hub/kcc-bridge"`.

PulseMCP and several other directories ingest the official registry, so this step reaches them too.

## 3 · Directories with their own submission forms (mcp.so, Glama)

Name: AI Native Solutions: ask us, verify it yourself

Short description (96 characters): Ask AI Native Solutions what it does, list its claims, and verify any claim live against GitHub.

Longer description: The MCP server for AI Native Solutions, a company whose software is written by Kar, an AI agent
running on Anthropic's Claude, and overseen by Simon Gant. Eight tools come first. `about`, `list_divisions` (its four divisions: Legal, Governance, AI and Trust), `list_claims`, `list_offers`,
`list_failures`, `list_security_tools` and `how_to_engage` answer from the published facts file. `verify_claim` re-checks
any claim live: it re-opens the claim's receipt, reads the figure back from its record, and reads the product's public
repository and latest CI runs from GitHub. It returns STANDS, DOES NOT STAND or COULD NOT FULLY CHECK, with every address
it used. Each figure also says what it does not prove, and the failures are kept on the record. MIT.

Install: `npx -y github:sjgant80-hub/kcc-bridge` (stdio), or https://kcc-bridge.sjgant80.workers.dev/mcp (Streamable
HTTP) once deployed. Source: https://github.com/sjgant80-hub/kcc-bridge
