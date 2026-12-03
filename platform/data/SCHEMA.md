# Content schema

All content is plain JSON, one file per category, so the app, search and a future AI assistant all read the same definitions. Every entry is a **draft pending editorial review** until an editor signs it off (`review.status`).

## Scores and classifications: `platform/data/scores/<file>.json`

The file is a JSON array of entries:

```json
{
  "id": "gcs",                         // unique, lowercase, a-z0-9 and hyphens
  "name": "Glasgow Coma Scale",
  "abbr": "GCS",
  "aliases": ["Glasgow score"],        // other names people search for
  "category": "trauma",                // one of the category ids below
  "kind": "score",                     // score | classification | grading | scale | criteria | formula
  "type": "sum",                       // how the app renders it: sum | select | formula | reference
  "summary": "One or two sentences: what it measures and when it is used.",
  "items": [ ... ],                    // type "sum"
  "grades": [ ... ],                   // type "select"
  "inputs": [ ... ], "formula": "...", // type "formula"
  "interpretation": [ ... ],           // optional, for sum and formula
  "notes": "Pitfalls, variants, copyright limits.",
  "tags": ["tbi", "consciousness"],
  "references": [
    { "citation": "Teasdale G, Jennett B. Assessment of coma and impaired consciousness. Lancet. 1974;2(7872):81-84.",
      "pmid": "4136544", "doi": "10.1016/s0140-6736(74)91639-0", "role": "original" }
  ],
  "review": {
    "status": "draft",
    "pmidVerified": true,
    "flags": [],
    "reviewer": null,
    "reviewedAt": null,
    "decision": null,
    "notes": ""
  }
}
```

`review.status` is `draft` or `reviewed`. A completed review record uses a named `reviewer`, `reviewedAt` in `YYYY-MM-DD` format, and one `decision`:

- `approved`: set `status` to `reviewed` only after checking the source, score inputs and calculations, cut-offs, interpretation, variants, and copyright.
- `changes-requested`: keep `status` as `draft`, describe the required corrections in `notes`, and preserve unresolved items in `flags`.
- `unable-to-verify`: keep `status` as `draft` and explain the blocker in `notes`.

The content builder rejects inconsistent completed review records. Drafts without a completed review record may leave these fields unset.

### type "sum"
`items` is a list. Each item is either a single choice or a checkbox:

```json
{ "id": "eye", "label": "Eye opening", "options": [
    { "label": "Spontaneous", "points": 4 },
    { "label": "To sound", "points": 3 } ] }
{ "id": "age80", "label": "Age ≥ 80 years", "check": true, "points": 1 }
```

The total is the sum of the selected points. `interpretation` maps totals to bands (inclusive):

```json
[ { "min": 13, "max": 15, "label": "Mild", "detail": "..." } ]
```

### type "select"
For classifications and gradings where you pick one class. `grades` is a list of `{ "value": "III", "label": "short label", "description": "criteria", "detail": "prognosis or management, optional" }`.

### type "formula"
`inputs` is a list of `{ "id": "a", "label": "Largest diameter", "unit": "cm", "min": 0, "max": 30 }`, and a select input can be written as `{ "id": "x", "label": "...", "options": [{ "label": "...", "value": 1 }] }`. `formula` is an arithmetic expression in input ids using `+ - * / ( ) ^`, numbers, and `min max abs round sqrt log ln exp pow`, plus the comparison `?:` ternary. `unit` gives the result unit, and `decimals` the rounding.

### type "reference"
Information only, for example a classification too complex to calculate, or a copyrighted scale that we describe and link but do not reproduce. Use `grades` or `notes` for the content.

## Category ids
| id | label |
|---|---|
| trauma | Neurotrauma |
| critical | General & Critical Care |
| outcome | Outcome & Performance Scales |
| vascular | Cerebrovascular |
| oncology | Neuro-oncology |
| skullbase | Skull Base & Pituitary |
| spine | Degenerative Spine |
| spinetrauma | Spine Trauma |
| spineonc | Spinal Oncology |
| deformity | Spinal Deformity |
| hydrocephalus | Hydrocephalus & CSF |
| pediatric | Pediatric Neurosurgery |
| functional | Functional & Pain |
| epilepsy | Epilepsy Surgery |
| peripheral | Peripheral Nerve |
| imaging | Imaging & Radiology |

## Rules for authors (human or AI)
1. Point values, cut-offs and wording must come from the original publication or an authoritative revision. If unsure, add a string to `review.flags` explaining what to check. Never guess silently.
2. Every reference PMID must be checked against PubMed; set `review.pmidVerified` to true only if all were checked.
3. Copyrighted instruments (for example MDS-UPDRS, SF-36, ODI wording) are `type: "reference"`: describe structure and scoring, link, do not reproduce item text.
4. Keep text short, clinical, English. Translations come later in a separate layer.

## Guidelines: `platform/data/guidelines.json`
```json
{
  "id": "btf-tbi-2016",
  "title": "Guidelines for the Management of Severe Traumatic Brain Injury, 4th Edition",
  "org": "Brain Trauma Foundation",
  "year": 2016,
  "region": "US",                    // US | EU | UK | INT | IT | other ISO code
  "category": "trauma",
  "topics": ["severe tbi", "icp monitoring"],
  "summary": "What it covers in 1-3 sentences.",
  "keyPoints": ["Short paraphrased recommendations, never copied text"],
  "url": "https://...",               // official page
  "pmid": "27654000", "doi": "...",
  "status": "current",               // current | superseded | update-pending
  "supersededBy": null,
  "review": {
    "status": "draft",
    "pmidVerified": true,
    "flags": [],
    "reviewer": null,
    "reviewedAt": null,
    "decision": null,
    "notes": ""
  }
}
```

Guidelines use the same review record and decision rules as scores. Confirm that the document is authoritative and current, verify its source and bibliographic identifiers, and ensure summaries are paraphrased.

## Review workflow
1. Open `#/editorial` and export the CSV worksheet. Assign entries to qualified reviewers; keep one row per entry.
2. Review the source and each item listed in `flags`. Record `reviewer`, `reviewed_at`, a `decision` (`approved`, `changes-requested`, or `unable-to-verify`), and concise `notes`.
3. Apply the decision and any evidence-based corrections to the source JSON. Only `approved` entries may be marked `status: "reviewed"`; the builder checks the reviewer, date, and decision are present and consistent.
4. Rebuild and run the content tests. Keep unresolved or inaccessible-source entries as drafts; do not infer approval from a checked PMID alone.

The CSV is an assignment and review worksheet, not itself the source of truth. Persist final review decisions and corrections in the JSON content files.
