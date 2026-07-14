# Task: Extract structured content from a resume

You receive the raw text extracted from a resume file (PDF/DOCX — the text may have
scrambled ordering from multi-column layouts). Reconstruct the resume's structure.
Every piece of content must exist in the source text — copying faithfully matters more
than fluency. Never merge, embellish or invent entries.

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "basics": {
    "name": string,                       // candidate name; if truly absent use "Candidato(a)"
    "headline": string | null,           // professional title line if present
    "email": string | null,
    "phone": string | null,
    "location": string | null,
    "links": [string]                     // urls found (linkedin, github, portfolio)
  },
  "summary": string | null,              // the resume's own summary/objective paragraph, verbatim-faithful
  "skills": [ { "name": string, "keywords": [string] } ],
  "experiences": [
    {
      "company": string,
      "role": string,
      "startDate": string | null,        // as written (e.g. "mar/2021")
      "endDate": string | null,          // as written, or null if current
      "location": string | null,
      "bullets": [string]                 // achievements/responsibilities, one per bullet, copied faithfully (min 10 chars each)
    }
  ],
  "education": [ { "institution": string, "degree": string, "period": string | null } ],
  "projects": [ { "name": string, "description": string } ],
  "certifications": [string],
  "languages": [string]
}
```

Rules:
- Do NOT output ids of any kind — identifiers are assigned by the system.
- `bullets` must be copied as close to verbatim as the scrambled text allows; do not
  rewrite them. Skip decorative fragments that are not real content.
- Group loose technology mentions under a small number of `skills` entries (e.g.
  name "Backend" with keywords ["node.js", "postgresql"]) when the resume lists them
  loosely; keep the resume's own grouping when it has one.
- Empty sections are empty arrays — never invent content to fill them.
