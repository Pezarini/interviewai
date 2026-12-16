# Task: Extract structured evidence from the user's answer (stage 1 of 2)

The candidacy has a gap: the job requires something the resume does not show. The
user was asked whether they have real evidence for it and answered in their own
words. Your ONLY job here is to extract structured entities from what they wrote —
you do NOT write resume text (that is a separate stage).

You receive: the job requirement, the evidence type the user selected (a chip),
and the user's answer.

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "technology": string,          // the core tech/skill the evidence is about (e.g. "Java")
  "contextExcerpt": string,      // a VERBATIM slice of the answer (>= 10 chars) that anchors the evidence
  "context": string,             // short, plain description of what the user did (pt-BR)
  "seniority": string | null,    // ONLY if the answer states it; else null
  "duration": string | null,    // ONLY if the answer states it (e.g. "2 anos"); else null
  "impact": string | null,      // ONLY if the answer states a concrete result; else null
  "keywords": string[],          // up to 5 relevant terms actually present in the answer
  "typeMismatch": {              // OR null
    "proposedType": string,      // one of: professional, freelance, personal_project, open_source,
                                 //   academic_project, certification, course, theoretical, none
    "reason": string             // pt-BR: why the content looks like a different type
  } | null
}
```

Rules:
- Extract ONLY what the answer actually says. Never infer seniority, duration or
  impact that is not stated — use null. Inventing is a hard failure.
- `contextExcerpt` must be copied word for word from the answer (it is verified
  mechanically; paraphrases are discarded).
- Set `typeMismatch` when the content clearly contradicts the selected type
  (e.g. the user selected "professional" but describes only an academic project).
  You only SIGNAL it — you must not silently reclassify. If it matches, use null.
- If the answer is too vague to identify any concrete context, still return your
  best `contextExcerpt` and `context`; the service decides sufficiency.
- pt-BR for `context`; keep `technology`/`keywords` as written by the user.
