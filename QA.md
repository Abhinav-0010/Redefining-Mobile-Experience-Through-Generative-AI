# GoodieAI v2.0.0 verification

Original proposal inspected using pdftotext: six sections/pages covering intent-first discovery, natural language input, mood/budget/diet/occasion and the six listed innovations. No proposal scripts were executed. The PDF's original Git blob is retained.

## Completed

Node v24.24.0; JSDOM dev dependency 26.1.0 in lockfile.

- 13/13 named tests passed (`npm test`).
- Natural-language cues: explicit total/per-person budgets, ranges, Indian thousands separators, mixed/multiple budget limits, invalid amounts, diner counts, mood, diet, spice, meal times, and cuisine.
- Negative dish/ingredient lists; conservative lexical nuts/peanuts behavior; unsupported nutrition/allergy warnings.
- Deterministic ranking, same-restaurant composition, exact line-item/fee totals, budget-bound outcomes, one main per diner, 36 combinations of diet/spice/diner count with ingredient, meal-time, dish and budget invariants, empty-state behavior and explicit tradeoffs.
- Actual browser module mounted in simulated JSDOM: prompt → recommendations → budget refinement with no match → restored shortlist → order preview → copy fallback → explicit local default storage and clearing → reset. Native dialog rendering is shimmed for this test.
- Static build copies all six runtime files; real loopback HTTP test fetches built page and all modules, validates content security policy, rejects unrelated files and POST. No external API calls involved.
- Runtime scripts do not use any third-party libraries or services. No sample account, payment/billing operation, location data, user data, private history, raw prompt storage, or production deployment.

## Not verified / not claimed

No physical phone or real browser visual/performance assessment; simulated DOM test is not that. No real menus, food prices, allergy or nutritional verification. No GenAI training/inference or LLM quality benchmark. Not an actual order platform. User retention, conversion, reduced decision time, and customer satisfaction have not been measured. The original proposal remains reference material; the v2 implementation is an explicitly scope-limited working prototype.
