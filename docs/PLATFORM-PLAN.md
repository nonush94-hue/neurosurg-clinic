# Neurosurg platform: decision record

Status: draft, living document. Update when a decision changes.

## Vision
The best workspace for neurosurgeons at every stage: learning (anatomy, approaches), guidelines, classifications, scores, predictive models, prospective validation of those models, a search engine, and later a grounded AI assistant. Website plus phone app from one codebase.

## Decisions taken
| # | Decision | Consequence |
|---|---|---|
| 1 | Audience: residents and practising surgeons equally | Two experience tracks (learn vs point-of-care) over one content base; more content and design work |
| 2 | Moat: prospective validation registry | Validate is a first-class product, not an add-on; design data model and consent early |
| 3 | Validate data: anonymous, no identifiers | Only clinical variables, prediction and outcome. Follow-up is by a centre-local study code, never by identity. Lowest GDPR risk |
| 4 | Content: named editorial board, per-entry sign-off | Every entry has owner, source, version, review date and status (draft, reviewed, published, retired) |
| 5 | Business: free core, paid pro tier | Scores, guidelines and calculators free. Pro: full Learn library, Validate analytics, exports. Accounts and billing are needed |
| 6 | Ownership: founder-owned now, structured for partners | Clean legal entity and IP assignment for every contributor before outside content is added |
| 7 | Scope: spine, cranial, functional, paediatric, multilingual, adjacent specialties, global with regional guideline sets | Content model carries language and region tags on every entry from day one |
| 8 | AI: navigator plus grounded answers with citations | Answers only from reviewed content, always cites the entry, refuses when unsure. No free-form clinical advice |

## Working assumption pending the disclaimers
Positioned as education and reference, not medical advice or a medical device; the clinician remains responsible. To be checked against the existing Neurosurg Predict and Neurosurgery Plus disclaimers and a regulatory opinion before any patient-specific prediction is offered as decision support.

## Architecture principles
1. One typed content model (score, classification, guideline, anatomy, approach, model, case, quiz) with source, version, language, region, review date.
2. Define each score once. Clinic forms, Predict calculators, the Scores browser and the AI all read the same definition.
3. Offline-first web app, wrapped with Capacitor for iOS and Android.
4. Content zone (public, cached) and data zone (Validate, anonymous) are separate systems.
5. Search over the content model comes before AI. The AI is a layer over search, never a separate knowledge source.
6. Versioned content: a result shown to a user can always be traced to the exact version of the score or model used.

## Modules
Learn, Guidelines, Scores and Classifications, Predict, Validate, Clinic, Search, Assistant (later).

## Build order
1. Foundation: shell, content model, search, accounts, port Clinic unchanged
2. Scores and Classifications library
3. Predict and Learn ported in
4. Guidelines with editorial workflow
5. Validate registry
6. Assistant

## Status (2026-12-03, overnight build)
Built in `platform/` (see `platform/README.md`). All content is in draft.
- Scores and classifications library: 241 entries, 16 categories, calculators, favourites, recent, search. PMIDs checked against PubMed; 160 entries carry review flags.
- Guidelines hub: 79 guidelines (75 current, 4 superseded), paraphrased key points, official links. Includes Italian SINch/SIAARTI documents.
- Literature: PubMed search with query builder, abstracts, MeSH, similar articles, citation copy, RIS export; personalised feed by topic, journal and article type; saved searches as alerts with new-article counts; ClinicalTrials.gov trial finder.
- Congress calendar: 59 events to 2028, iCal export.
- Validate v0: prospective validation of any library score on the device (AUC, CI, event rate by score value, CSV export).
- Editorial queue for the board, with CSV export.
- Bilingual interface (IT/EN), light and dark themes, offline, installable.
- Competitor analysis: `docs/research/competitors.md`.

## Roadmap after research (ranked)
1. Editorial pass on the 160 flagged entries, starting with the most-used calculators.
2. "Validated where?" metadata per score: derivation cohort, external validations, calibration notes. No competitor shows this.
3. Validate v1 in the cloud: multi-centre pooling, ethics and DPIA templates, centre dashboards.
4. Original offline on-call handbook (EVD, ICP, SAH, TBI, cauda equina, shunt failure). This fills the gap left by the retired Survival Guide.
5. Bring Predict and Learn in as modules once their code is accessible.
6. Logbook with competence tracking, linked to learning content.
7. Spaced-repetition exam engine (EANS exam).
8. Grounded AI navigator over our own content and PubMed abstracts, with citations.
9. Journal-club toolkit, ECM/EACCME credits, institutional dashboard.
10. Content in Italian, then ES/FR/DE.

## Open questions
- Hosting region and backend provider (EU hosting assumed)
- Regulatory classification of Predict and Validate (MDR)
- Language priority after Italian and English
- Name and domain of the unified platform
- Source code access for Predict and Learn (blocked until repos are readable)
- Contributor and author model beyond the editorial board
