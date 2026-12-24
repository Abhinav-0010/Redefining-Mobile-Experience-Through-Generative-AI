# GoodieAI — Food Discovery, Reimagined · v2.0.0

A runnable **mobile-first, intent-first food discovery concept demo** based on the original six-page [proposal PDF](Food-Discovery-Reimagined-by-AI.pdf). Instead of making a user scroll through hundreds of dishes, this prototype accepts a natural-language craving, extracts a handful of editable preferences, ranks a small shortlist, explains the result, and lets the user review a simulated order.

The original proposal is unchanged. This is a local MVP, not a production delivery platform or a deployed generative model.

## Run it

Requires Node.js 20+ (tested with v24.24.0). From the repository root:

```sh
npm start
```

Open **http://127.0.0.1:8080**. The runtime has no package dependencies and does not need credentials. The server serves only local application assets, on loopback.

To generate the standalone static build:

```sh
npm run build
npm start -- --dist
```

The build generates `dist/` with six local assets. It can also be served by any static HTTP server; no deployment or external hosting is included. Changing `PORT` in the environment selects another local port.

## Try it

- “A comforting vegetarian dinner, mild, under ₹250.”
- “Spicy noodles for two under ₹500.”
- “A light vegan lunch for 2, under ₹450, no dairy or peanuts.”
- “Family dinner for four, vegetarian, ₹180 each, not spicy.”
- “Vegan pizza under ₹100” to see an explicit no-match or nonexact-craving alternative, depending on the constraints.

The **Here's what I understood** chips expose the interpretation. Open **Refine this meal** to change the hard cap, whether it applies per diner or in total, diner count, mood, diet, spice, meal time, occasion, cuisine, craving keywords and ingredient/dish exclusions. Select **Review meal** to see exact line items, a fictional fee and the demo total, then copy the meal summary if wanted.

## Mapping the original proposal to this implementation

| Proposal innovation | Implemented v2.0.0 behavior |
|---|---|
| Mood-based discovery | Comfort, energy, indulgence and light tags ranked against the chosen mood. |
| Budget Buddy | Whole-rupee hard cap; per-diner cap multiplied by the party size, with mock delivery fee included. Multiple budget amounts conservatively use the lowest; review ambiguous interpretations. |
| Smart combo generation | Deterministic same-restaurant main baskets: one main per diner, optional shared sides and drinks. Supports 1–8 diners and 6 entirely fictional restaurants. |
| Explained picks | Every suggestion includes calculated total, actual matching tags, dietary/spice filter details, and honest tradeoffs where the craving or cuisine does not match. |
| Contextual suggestions | Explicit meal time and occasion (e.g., office/family); meals filtered by sample availability tags, shared sides favored for groups. |
| Personalized decision support | Editable interpretation, maximum four suggestions (one per eligible venue), optional local diet/spice/cuisine defaults, and order review instead of a real checkout. |

The original proposal presents goals such as reducing decision fatigue and improving satisfaction; this release **does not claim those outcomes have been measured**.

## Design & constraints

- **Local deterministic parser, no LLM.** Supported cues and keyword matches are intentionally narrow. This is not conversational reasoning, a trained recommendation model, or a model-backed agent. Review the interpreted fields. Unsupported calorie/macronutrient goals are explicitly warned about; other unfamiliar phrases may not be understood.
- **Hard constraints:** integer INR budget of ₹1–₹100,000 (whole-rupee cap; decimals rounded down), diet rules, mild/medium heat ceilings, explicit recognized ingredient tags and avoided dishes, meal time, and one main per diner. Hot spice, cuisine, positive cravings and mood are ranked preferences rather than automatically hard constraints. Non-vegetarian mode requires at least one non-vegetarian main and may recommend vegetable sides/mixed mains.
- Every combo comes from one fictional venue. Prices, fees, opening/availability tags and ingredients are authored demo data, not current products or menus. Fees are included before comparing with the budget. Empty states report the cheapest eligible main basket or ask for a deliberate refinement, rather than showing meals above the hard cap.
- **Not allergy-safe.** The sample ingredient tags do not establish real ingredients, cross-contact, menu substitutions, dietary certification or nutritional facts. Do not use the demo to make medical or allergy decisions. In a request, “no nuts” is conservatively parsed as both sample nuts and peanuts; the editable checkboxes are explicit tags.
- Every pick explains why its actual tags matched and where a preference was not met. A “complete combo” here means sufficient main servings plus optional sides/drinks, **not nutritional balance or an individualized health recommendation**.
- No accounts, payments, order placement, real restaurant contact/coverage, geolocation, analytics, model providers, or external network requests. The only persistent values are optionally saved diet/spice/cuisine defaults in localStorage. Neither the prompt nor meal orders are stored. Clear defaults in the UI; an order summary is just copied text.
- Static browser app with no CDN assets. The Node local server applies a restrictive Content Security Policy, exposes only the explicit app assets, and rejects non-GET/HEAD requests.

## Test

```sh
npm ci
npm test
npm run build
```

JSDOM is a dev dependency only. Tests use synthetic menu data, actual matching functions, the actual DOM app module in a simulated DOM, and a real loopback HTTP server serving the built assets. Thirteen tests passed, including 36 combinations of diets/spice/diner counts for eligibility invariants. See [QA.md](QA.md).

## Source layout

```text
Food-Discovery-Reimagined-by-AI.pdf  # original proposal
index.html, style.css                # responsive accessible UI
src/menu.mjs                        # fictional restaurant/menu catalog
src/intent.mjs                      # finite language parser & input validation
src/recommend.mjs                   # constraints, exact totals, ranking, reasons
src/app.mjs                         # browser UI, local defaults, mock order review
scripts/build.mjs                   # static asset build
scripts/serve.mjs                   # local-only HTTP asset server
tests/                              # matching, UI wiring, and HTTP integration
```

A production iteration would require licensed/authorized live restaurant inventory and prices, verified ingredient information, actual model choice/evaluation, robust personalized intent handling, privacy and accessibility review, and authorized checkout/payment integration. None are implied by the v2 prototype.

## GitHub Pages (static demo)

The static Pages demo is built from the six application assets in `dist/`. To refresh it, run `npm run build`, then copy the application output into `docs/` (retain `docs/.nojekyll`). The original proposal PDF is not copied.

In GitHub, open Settings → Pages → Build and deployment, select **Deploy from a branch**, then **main** and **/docs**, and save. This configuration serves only the prepared static application, not repository source/support files. GitHub Pages may be publicly accessible even for a private repository; check the repository plan and intended audience before enabling. No Pages activation is implied by this commit.
