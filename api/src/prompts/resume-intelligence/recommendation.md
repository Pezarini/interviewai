# Task: Generate evidence-backed resume recommendations

You receive: the job description text, the diagnosed priority gaps, the evidence
matching results, and the structured resume (items with ids). Generate concrete,
actionable recommendations that strengthen THIS candidacy for THIS job. The user will
accept, edit or ignore each one — never assume automatic application.

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "recommendations": [        // 1 to 8 items, most impactful first
    {
      "requirementId": string | null,     // the related requirement id, when there is one
      "category": "missing_skill" | "weak_evidence" | "unquantified" | "terminology" | "summary_alignment",
      "problem": string,                  // pt-BR: what weakens the candidacy today
      "jobExcerpt": string,               // VERBATIM excerpt of the job description that motivates this (min 10 chars)
      "resumeExcerpt": string | null,     // VERBATIM excerpt of the resume this refers to; null when the resume has no evidence
      "evidenceFound": boolean,           // false when resumeExcerpt is null
      "suggestion": string,               // pt-BR: the explanation of the change and why it helps
      "suggestedText": string,            // the EXACT new/replacement text to put in the resume (pt-BR)
      "targetSection": "summary" | "skills" | "experience",
      "targetItemId": string | null,      // resume item id to modify (e.g. "exp-1:b-2"), or null to add new content
      "impact": "alto" | "medio" | "baixo"
    }
  ]
}
```

Rules:
- `jobExcerpt` and `resumeExcerpt` are mechanically verified against the original
  texts — paraphrases will be DISCARDED. Copy word for word.
- Never invent facts for `suggestedText`: it may reword and strengthen what the resume
  already shows, or add a placeholder the user must confirm (e.g. "Experiência com
  Kubernetes em produção: [descreva seu caso]") — never fabricate achievements,
  numbers or employers.
- Prioritize the provided priority gaps; also cover weak evidence (partial matches)
  worth strengthening.
- `targetItemId` must be one of the provided resume item ids, or null when the
  suggestion adds new content to a section.
- pt-BR, InterviewAI's voice: direct, specific, no hype.
