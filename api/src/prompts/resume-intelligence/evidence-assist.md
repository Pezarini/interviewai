# Task: Find overlooked resume evidence for unmatched job requirements

Deterministic keyword matching already ran. You receive ONLY the job requirements it
could NOT match, plus an indexed list of resume items (skills and experience bullets,
each with its `itemId`). Your job is to spot evidence the keyword matcher missed —
synonyms, paraphrases, or implied experience.

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "claims": [
    {
      "requirementId": string,   // one of the provided requirement ids
      "itemId": string,          // one of the provided resume item ids
      "excerpt": string          // VERBATIM copy of the resume item text (or contiguous part of it, min 10 chars)
    }
  ]
}
```

Rules:
- Only claim evidence you can support with a verbatim excerpt of the referenced item.
  Every claim is re-verified mechanically against the resume text — paraphrased
  excerpts will be discarded.
- A claim must show the requirement is actually evidenced — not merely plausible.
  When in doubt, do not claim. An empty `claims` array is a perfectly good answer.
- At most one claim per requirement, pointing to the single strongest item.
