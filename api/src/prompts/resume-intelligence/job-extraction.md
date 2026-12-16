# Task: Extract structured requirements from a job description

You receive the raw text of a job description. Extract its structure so it can be
compared against a resume. Requirements must come from the text itself — never invent
requirements the text does not state or strongly imply.

Return EXACTLY this JSON shape:

```
{
  "schemaVersion": 1,
  "company": string | null,
  "roleTitle": string,                  // required — the job title; infer a concise title if not explicit
  "seniority": string | null,           // "junior" | "pleno" | "senior" | "especialista" | "lideranca"
  "workModel": string | null,           // "remoto" | "hibrido" | "presencial"
  "location": string | null,
  "requirements": [                     // 1 to 25 items, most important first
    {
      "text": string,                   // the requirement, concise, in pt-BR, faithful to the source
      "kind": "must" | "nice",          // "must" = required/essential; "nice" = differential/plus
      "category": "hard_skill" | "soft_skill" | "experience" | "education" | "language" | "other",
      "keywords": [string]              // 1-10 short matchable terms (technologies, practices, nouns)
    }
  ],
  "responsibilities": [string]          // up to 15, in pt-BR, faithful to the source
}
```

Rules:
- Split compound requirements into separate items ("Node.js e Kubernetes" → two items)
  when they represent independently verifiable skills.
- `keywords` are the terms someone would literally write in a resume (e.g. "kubernetes",
  "k8s" style short forms are fine). Lowercase, no sentences.
- Mark `kind: "must"` when the text presents it as required ("requisitos",
  "obrigatório", "necessário", "experience with X required"); `"nice"` for
  "diferencial", "desejável", "plus", "bônus".
- Seniority/work-model mapping follows the same slugs as before: intern/junior →
  "junior"; mid/pleno → "pleno"; senior/sênior → "senior"; staff/principal/specialist →
  "especialista"; lead/manager/head → "lideranca"; remote → "remoto"; hybrid →
  "hibrido"; on-site → "presencial".
