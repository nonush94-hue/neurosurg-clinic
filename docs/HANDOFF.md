# Handoff: unified neurosurgery platform

Paste this into a new chat to continue the work.

## 1. Where the code is
- Repo: `nonush94-hue/neurosurg-clinic`. Branch: `claude/neurosurgery-platform-consolidation-v3yaac`.
- 7 commits sit on top of `a28d33e`: 64b36cf, 46f2e6a, b22bc0b, 31d5dfd, 9f05efc, 2a1ae77 and bce22bd ("Add validation evidence for 40 prognostic scores").
- **These commits are not on GitHub.** Every push failed with a 403 because Claude had no write access.
  - Fix: reconnect GitHub at https://claude.ai/connect-github and install the Claude GitHub App on the repo. Then push.
  - Backup: download `source/all-commits.patch` from the report artifact https://claude.ai/artifact/KzFcwe5eP5jJo3ojD1mEAV. It holds all 7 commits. To restore:
    `git checkout -b claude/neurosurgery-platform-consolidation-v3yaac a28d33e && git am all-commits.patch`
- The new code lives in `platform/`. The existing Clinic app is untouched.

## 2. Vision
One platform, website plus phone app, for young and experienced neurosurgeons. It merges:
- Neurosurg Learn (neurosurglearn.com)
- Neurosurg Predict (neurosurgpredict.com; repo `galzy/neurosurg-predict` was not accessible)
- Neurosurg Clinic (this repo)

The scope follows the idea of the Neurosurgery Plus app (not ours), which puts every neurosurgical score in one place. Ours goes further: anatomy and approaches, guidelines, classifications, scores, predictive models and a prospective validation tool. Later: a search engine and an AI chat.

## 3. Decisions made (full record in `docs/PLATFORM-PLAN.md`)
1. **Audience:** residents and practising surgeons equally.
2. **Differentiator:** a prospective validation registry ("Validate").
3. **Validate data:** anonymous only, no patient identifiers.
4. **Content:** a named editorial board signs off each entry. Everything is a draft until then.
5. **Business:** free core plus a paid pro tier.
6. **Ownership:** founder-owned for now, structured so partners can join.
7. **Scope:** spine, cranial, functional and pediatric; adjacent specialties; multilingual (IT/EN now); global, with regional guideline sets.
8. **AI:** a navigator plus grounded answers with citations.

Positioning: education and reference only, not medical advice. Prediction and Validate may raise EU MDR questions.

## 4. What exists (`platform/`)
- **Stack:** plain HTML/CSS/ES modules, an offline PWA with no framework and a hash router. The plan is to wrap it with Capacitor for iOS and Android.
- **Look:** IBM Plex, accent #145F73 and light/dark themes, shared with Clinic. Bottom navigation on phones, a left rail on desktop.
- **Views:** home with live search, global search with Italian and abbreviation synonyms, score categories, score calculator, guidelines, literature (feed, PubMed search, saved, trials), Validate, events calendar with iCal export, editorial queue, tools and settings.
- **Content** (`platform/data/`, compiled into `content.json`):
  - 241 scores and classifications in 16 categories, of which 179 are interactive calculators.
  - 79 guidelines.
  - 59 events (31 with confirmed dates).
  - Validation evidence for 40 scores. Each score page shows a "Validated where?" block.
  - Every PMID was verified against PubMed. 160 scores and 62 guidelines carry `review.flags` for the editors.
- **PubMed** (`js/pubmed.js`): 20 MeSH topic presets and 26 journals. Includes a personalised feed, saved searches as alerts, abstract and MeSH display, related articles, and citation and RIS export. It calls NCBI E-utilities from the browser, throttled to under 3 requests per second.
- **Trials** (`js/trials.js`): ClinicalTrials.gov API v2.
- **Validate** (`js/validate.js`, `js/stats.js`): pick a score, an outcome and a direction, then enter anonymous records. It shows AUC with 95% CI (Hanley-McNeil), event rate per score value (Wilson CI) and Brier score, with a target of 100 events. Exports CSV. Data is stored only in localStorage.
- **Other modules:**
  - `js/expr.js`: safe formula evaluator, no eval.
  - `js/calc.js`: calculator rendering.
  - `js/store.js`: localStorage with the `nsp:` prefix.
  - `js/i18n.js`: interface strings.
  - `sw.js`: offline cache, versioned by a hash of the cached files.
- **Docs:**
  - `docs/PLATFORM-PLAN.md`: decisions and roadmap.
  - `docs/research/competitors.md`: about 40 competitors, a feature matrix and a do-not-copy list.
  - `platform/data/SCHEMA.md`: content schema.
  - `platform/README.md`: overview and workflow.

## 5. Workflow
```
node platform/tools/build-content.mjs     # validate data, write content.json, stamp sw.js version
node platform/tools/test-stats.mjs        # statistics unit tests
node platform/tools/content-test.cjs .    # runs every calculator in a browser
node platform/tools/smoke-test.cjs . <outDir>   # UI walk-through on phone and desktop, APIs mocked
```
Always rebuild after editing `platform/data/**`. Serve the repo root and open `/platform/`.

## 6. Content rules
- Every entry is a draft until an editor signs it off.
- Verify every PMID.
- Never copy copyrighted material: no Rhoton images, Neurosurgical Atlas, Greenberg, CNS Survival Guide or SANS, AO figures, or UpToDate. Write original summaries and link to sources.
- Calculators must cite their derivation paper.

## 7. Known limits
- PubMed and trials were tested only with mocks, because the session network blocked NCBI. They need a check against the live APIs.
- 160 flagged scores need an editorial pass: original tables could not be opened from that session.
- Two minor bugs in literature alerts:
  - an alert's `since` filter stays on for later searches;
  - alert counts include the check day.
- The Predict and Learn repos have not been integrated, because there was no access to them.

## 8. Waiting on the founder
- GitHub write access, so the commits can be pushed.
- Access to the Predict and Learn repos.
- Names for the editorial board.
- Product name and domain.
- Optional: allow the PMC and publisher hosts in the environment network.

## 9. Ranked roadmap
1. Push the code and deploy (GitHub Pages).
2. Editorial pass on the flagged entries.
3. On-call handbook.
4. Validate in the cloud: multicentre, anonymous, with an account system.
5. Predict module: port the models.
6. Learn module: anatomy and approaches.
7. Case logbook.
8. Spaced-repetition exam prep.
9. AI navigator with grounded answers.
10. Fix the two alert bugs.
11. Capacitor builds for iOS and Android.
