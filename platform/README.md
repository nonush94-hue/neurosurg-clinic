# Neurosurg platform

The unified workspace: scores and classifications, guidelines, literature (PubMed search, personalised feed, alerts, trials), congresses, Validate, and links to Neurosurg Clinic, Predict and Learn. It is plain HTML, CSS and ES modules with no build framework, works offline, and installs as an app. The same code is meant to be wrapped with Capacitor for the App Store and Google Play.

Open `platform/index.html` through any static server, for example GitHub Pages at `/neurosurg-clinic/platform/`.

## What's inside
| Area | Where | Notes |
|---|---|---|
| Scores & classifications | `data/scores/*.json` | 241 entries in 16 categories: sum, select, formula and reference types (see `data/SCHEMA.md`) |
| Guidelines | `data/guidelines.json` | 79 entries, paraphrased key points, link to the official source |
| Congresses | `data/events.json` | 59 events Dec 2026–2028; `confirmed:false` marks provisional dates |
| Literature | `js/pubmed.js` | NCBI E-utilities from the browser: search, abstracts, MeSH, similar articles, RIS export, saved searches with new-article counts |
| Trials | `js/trials.js` | ClinicalTrials.gov API v2 |
| Validate | `js/validate.js`, `js/stats.js` | Prospective validation of any score: anonymous study codes, outcome at follow-up, AUC with 95% CI, event rate by score value, CSV export. Data stays on the device |
| Editorial queue | `#/editorial` | Every draft and its review flags, with CSV export for the editorial board |

All content is **draft pending editorial review**. Each entry lists its references with PubMed IDs that were checked against PubMed, and `review.flags` says exactly what still needs checking against the original paper. Use `#/editorial` to export the review worksheet; record reviewer, date, decision and notes in the source JSON, and mark an entry reviewed only after checking its source and content. See `data/SCHEMA.md` for the decision rules.

## Workflow
```sh
node platform/tools/build-content.mjs        # validate content and write data/content.json
node platform/tools/test-stats.mjs           # unit tests: statistics and formula evaluator
node platform/tools/content-test.cjs .       # open every score/guideline page in Chromium and exercise each calculator
sh platform/tools/prepare-test-site.sh <dir> && node platform/tools/smoke-test.cjs <dir>/site <dir>/shots   # UI flows with mocked PubMed
```
Bump `VERSION` in `sw.js` when cached files change.

## Privacy
- PubMed and ClinicalTrials.gov are called directly from the user's browser, with no API key or email.
- Preferences, saved items and Validate records live in the device's local storage.
- There is no server and no tracking.
