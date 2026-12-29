# Invoice Check

An agent-assisted TypeScript demo for Nigerian teams checking supplier invoices. The implementation and synthetic examples were generated with Codex. This is a review aid. It never approves or pays an invoice.

## Run locally

Use Node 24.12+ and npm. From this folder run:

    npm ci
    npm run build
    npm test
    npm start

Open http://127.0.0.1:4137. The web app has no key, upload control or live inference route. The Netlify function serves three simulated extractions. It uses the same checker as the private Bridge client. Fixtures and PDFs share one synthetic source, so this tests validation and presentation only. It does not measure extraction accuracy.

| Sample | Expected result |
| --- | --- |
| IC-001 | Both totals equal NGN 16,500.75 and a due date is present |
| IC-002 | Review the absent due date |
| IC-003 | Review NGN 9,500.75 printed versus NGN 9,200.75 computed |

## Bridge adapter

The adapter uses [Gemini 4 Hydrogen](https://bridge.wekoya.tech/models/gemini-4-hydrogen) with [inline PDF input](https://bridge.wekoya.tech/docs/images). This avoids a separate OCR service for short documents. The [OpenAI-compatible API](https://bridge.wekoya.tech/docs) receives a file part in a chat completion. The adapter asks for nullable fields, validates the response using Zod and sums integer kobo. The model reads the printed total separately. Malformed results, provider errors and transport failures have distinct statuses. Never treat a failure as a match.

**One live extraction verified on December 29, 2026.** A single Gemini 4 Hydrogen call matched IC-001 exactly, including the ID, due date, currency, both line amounts and NGN 16,500.75 total. The test used NGN 4.56 of welcome credit. IC-002 and IC-003 remain simulated. One correct document provides no estimate of general accuracy. Tests inject a fake transport and inspect the outgoing PDF, endpoint, model and attempt count.

The optional local server-side script once.ts only accepts the generated balanced sample. Do not run unless you have explicit approval for one request and independently verified that a provider-enforced spending cap and short expiry protect a free-credit-only balance with no paid fallback. The script cannot verify a balance. Keep BRIDGE_API_KEY in a private process environment, never in source, browser, hosted settings or chat. Only after approval, supply BRIDGE_FREE_ONLY_APPROVED=yes to that process and run node once.ts --once from the project root. The script creates an exclusive .live-attempt marker before contacting Bridge, including on failure. It disables redirects and retries. A timeout does not prove the provider did no work. Keep the marker. This guard applies to one working directory only. Revoke the key after use.

## Hosting and limits

netlify.toml builds and tests the app, publishes public/ and bundles the replay endpoint. Check free capacity and obtain publication approval before deploying. No live credential is needed. The three PDFs have two lines each, no tax, discount or currency conversion. A consistent but incorrectly extracted invoice can pass. Next steps include grounding each field in a page region, testing synthetic scans and measuring false matches against human labels.

## Integration status and offline reproduction

The initial Gemini 3.5 Flash-Lite request for IC-001 reached Bridge. The adapter returned model-error and did not accept the invoice. Only the status was retained, so the exact response shape and cause remain unknown. The arithmetic check produces review for discrepancies.

Following the [Bridge integration guide](https://bridge.wekoya.tech/skills/bridge/SKILL.md), the revision requests JSON object mode and accepts either plain JSON or one complete JSON code block. The strict schema still applies. Errors distinguish malformed envelopes, refusal, incomplete generation, empty content, JSON syntax and schema failure without logging the response. A schema-valid amount may still be wrong. Compare all extracted fields against the fixture before concluding that extraction works.

Both the parser and the model changed before the successful test, so the result cannot isolate the reason for the original failure. For the [hosted replay](https://regal-vacherin-0dad9c.netlify.app/), run node static.ts after the build and tests in a clean checkout. It decodes synthetic completions, verifies the three expected results and writes a new static-replay directory. Publish only its contents for manual Netlify hosting. Visitors cannot initiate model requests.
