# ProcureShield AI

Know your vendors. Control your risk. Procure with confidence.

A synthetic procurement workspace for the Zero to Launch final. Start at [the dashboard](https://ztl-final-2026.vercel.app/app) or [the interactive feature guide](https://ztl-final-2026.vercel.app/features). No sign-in is required. Use synthetic information only.

## Quick review

- Open /demo-user or /demo-admin and select Start walkthrough. The banner links the steps.
- Run Assessment for V001. Its starting scores are 69 inherent and 62 residual. Open the questionnaires and check the missing security and continuity evidence.
- In /app?view=approvals choose Compliance reviewer, document a reason and approve V005. Try V002. Expired insurance blocks it even though residual risk is low.
- As Demo administrator review V017 with a documented exception, then inspect /audit. A policy change requires reassessment.
- Select Analyze Contract or Explain Risks and Next Actions. The result identifies its actual source. Use Reset demo in the footer to restore the original records.

## Run and deploy

No application dependencies, build command, migrations or source edits are required. Node 22 or newer can serve the site and both API endpoints locally with `npm start`. Open http://127.0.0.1:4173 in a browser. Opening index.html directly does not serve the routes or modules.

Vercel project ztl-final-2026 uses the Other preset, repository root, public output directory and the Node functions in api/. The main branch is the intended production branch. The root-level archive can be extracted directly into the existing checkout at `C:\A. ztl-final-2026`. No .git directory or deployment credentials are included. Preserve the checkout's .git directory.

The optional Meta integration reads MODEL_API_KEY from the server environment. META_MODEL defaults to muse-spark-1.3 and META_BASE_URL to https://api.meta.ai/v1. The allowed origin and path are fixed. The environment example contains no secret. A configured key does not prove provider access. Unavailable providers, unsupported responses and changed local inputs use deterministic analysis. No real supplier document or free-form prompt is sent. The API accepts a known action, vendor ID and matching contract ID. A named live result requires a provider response that passes the supervisor.

## Pages

| Route | Content |
| --- | --- |
| / | Landing page |
| /app | Dashboard and eight operational views |
| /demo-user, /demo-admin | Guided workspace flows |
| /features | F1–F10 links, instructions and test outcomes |
| /admin | Risk, evidence, exception and notice settings |
| /data | Schemas, references and CSV or JSON exports |
| /security, /architecture | Control limits, data flow and production roadmap |
| /presentation, /pitchdeck | 10 product slides and 12 business slides |
| /audit | Local decisions, integrity check, exports and verification report |
| /api/health | Service identity and configuration status |
| /api/intelligence | POST risk or contract requests using vendorId, contractId and action |

## Scoring and data

The 18 fixtures use synthetic names, assessments, agreements, responses and evidence. Dates are relative to the browser's first initialization in UTC. Five approved suppliers and one rejection are labeled fixture imports. The policy register is internal demo logic. Production users need authenticated roles, tenant isolation, encrypted evidence storage, durable audit retention and external review.

Risk weights are 25% cyber, 20% evidence, 15% financial, 15% continuity, 15% data and 10% dependency. Maturity inputs are inverted. Evidence averages the mandatory checks. A supported check is 0, an unverified check 50 and a missing, expired, contradictory or otherwise unsupported mandatory check 100. Data access maps to 5, 35, 65 and 90. The engine rounds the weighted sum, credits each distinct tested and verified non-identity control by 10% up to 35%, then rounds residual risk. V017 has no tested control credit. Missing documents have reserved slots. Confirming a claim requires both a MET answer and current verified support. Follow-up completion never waives this gate.

The browser holds local demo state with a 500-event limit and up to 500 vendor records. Use one tab and export before resetting. The language toggle covers primary workspace navigation. Role switching is a simulation. Hash links check local consistency only. Review notifications do not contact suppliers or execute contracts. Slides use illustrative assumptions and projections.

## Verification

- `node tests/domain.test.mjs` runs deterministic checks with built-in Node modules. Provider scenarios use local test doubles.
- Browser checks require a development-only Playwright installation and Chromium. Run `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium` in a test checkout, or provide CHROME_BIN pointing to an installed Chromium. Then run `npm test`. No testing dependencies ship in the archive.
- The suite starts its own local server, runs without a model key, tests content and refreshes, checks state transitions and parses downloaded files. docs/test-report.json is copied to public/test-report.json for the UI. The report distinguishes browser results from live provider availability.
- For an optional public run, set SMOKE_URL to the deployed origin before running tests/smoke-test.mjs. The suite uses an isolated browser context, synthetic local storage and a bounded pair of analysis requests. Remote results go to docs/remote-test-report.json.


## Publishing from the existing Windows checkout

At packaging time, the GitHub integration denied writes. The original Vercel deployment returned 404 for all 12 routes. The included test report records this separately from the successful local run.

Extract the archive contents directly into the existing main-branch checkout. In PowerShell, inspect the current branch, remote and changes first.

```powershell
Set-Location -LiteralPath 'C:\A. ztl-final-2026'
git branch --show-current
git remote get-url origin
git status --short
```

The intended branch is main. The intended origin is https://github.com/sadia-zannat/-ztl-final-2026.git or the SSH equivalent. If these match and there are no unrelated staged changes, stage the 22 project files and push the commit.

```powershell
git add -- .env.example .gitignore README.md package.json vercel.json api/health.js api/intelligence.js docs/domain-results.json docs/test-report.json public/app.js public/data.mjs public/engine.mjs public/favicon.svg public/guide.mjs public/index.html public/logo.svg public/network.svg public/styles.css public/test-report.json tests/domain.test.mjs tests/server.mjs tests/smoke-test.mjs
git diff --cached --stat
git commit -m "Build ProcureShield AI procurement workspace and add verified test results"
git push origin main
```

The deployment should start through the existing GitHub integration. Verify the public home, /app, /features and /api/health after deployment. No build or secret is required to use the rule-based demo.
