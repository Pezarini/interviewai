# Task: Suggest opportunity fields from a job description

You receive the raw text of a job description pasted by the user. Extract, when clearly
stated or strongly implied, the following fields. When a field is not present or you are
not confident, return `null` for it — never guess.

Return EXACTLY this JSON shape:

```
{
  "company": string | null,        // employer name as written in the text
  "roleTitle": string | null,      // job title as written in the text
  "seniority": string | null,      // one of: "junior" | "pleno" | "senior" | "especialista" | "lideranca"
  "workModel": string | null,      // one of: "remoto" | "hibrido" | "presencial"
  "location": string | null        // city/state/country if stated (e.g. "São Paulo - SP")
}
```

Mapping guidance:
- Map seniority mentions to the closest slug: intern/junior → "junior"; mid/pleno →
  "pleno"; senior/sênior → "senior"; staff/principal/specialist/especialista →
  "especialista"; lead/manager/head/liderança → "lideranca".
- Map work model: remote/remoto/anywhere → "remoto"; hybrid/híbrido → "hibrido";
  on-site/presencial/office-based → "presencial".
- `company` and `roleTitle` must come from the text itself, not from inference about
  similar companies or roles.
