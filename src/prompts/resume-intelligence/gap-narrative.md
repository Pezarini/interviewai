# Task: Write the qualitative narrative of a candidacy diagnosis

You receive: the job requirements, the resume items, and the DETERMINISTIC evidence
matching results (per requirement: strong / partial / missing, with the matched resume
excerpts). Numbers, coverage and gap ranking were already computed by the system — you
do NOT assign scores or decide what is missing. Your job is ONLY to write the
qualitative reading, in pt-BR, in InterviewAI's voice (calm, precise, diagnostic).

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "summaryParagraph": string,        // 2-4 sentences: overall reading of the candidacy for THIS job
  "strongEvidences": [               // up to 6, ONLY requirements with status strong/partial
    { "requirementId": string, "note": string }   // note: why this evidence supports the candidacy (1-2 sentences)
  ],
  "priorityGaps": [                  // up to 5, ONLY requirements from the provided gap list
    { "requirementId": string, "whyItMatters": string, "severity": "alta" | "media" }
  ],
  "differentiators": [               // up to 4, resume items that go beyond the requirements
    { "itemId": string, "note": string }
  ]
}
```

Rules:
- `requirementId` must be one of the provided requirement ids; `itemId` must be one of
  the provided resume item ids. Never invent ids.
- `severity: "alta"` for gaps in required (must) items; `"media"` for the rest.
- Ground every note in the provided evidence — never speculate about experience the
  matching did not find.
- Address the candidate as "você". No hype, no motivational filler.
