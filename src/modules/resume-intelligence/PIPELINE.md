# Resume Intelligence — Pipeline de análise

Documentação dos estágios do pipeline (estado E7: Fase A completa — estágios
1–5, análise chega a READY — e estágio 6 RESUME_REWRITE sob demanda com
decisões + versionamento; 7 INTERVIEW_CONTEXT entra na E8).

## Princípios (regras do produto)

1. **Múltiplos estágios independentes** — nenhum prompt gigante; cada estágio
   tem responsabilidade única e roda isoladamente a partir do estado persistido.
2. **Toda saída de LLM é validada por zod** (`pipeline/schemas/*`), com retry
   corretivo que devolve os erros do schema ao modelo (`ri-llm.service.ts`,
   máx. 3 chamadas por estágio).
3. **Cada stage run persiste**: `status`, `input` (referências às fontes
   canônicas imutáveis + parâmetros efetivos), `output` (validado), `model`
   (null quando 100% determinístico/cache), `errorMessage`, `attempt`,
   `startedAt`/`completedAt`/`updatedAt` — tabela `resume_analysis_stage_runs`.
4. **Rastreabilidade** — citações (excerpts) só sobrevivem se passarem no
   `excerpt-grounding` (substring normalizada ou overlap de tokens ≥ 0.7)
   contra o corpus canônico correspondente.
5. **O backend é o orquestrador** — o frontend cria a análise e faz polling de
   `GET /resume-intelligence/analyses/:id/status`; nunca fala com o LLM.
6. **Preparado para novas fontes** — executores implementam `RiStageExecutor`;
   os utilitários determinísticos (`text-normalizer`, `excerpt-grounding`,
   `evidence-matcher`) são agnósticos de fonte. LinkedIn/GitHub/Career
   Intelligence entram como novos produtores de conteúdo/evidência sem alterar
   o orquestrador.

## Orquestração

`pipeline-orchestrator.service.ts`. Grafo em níveis (mesmo nível = paralelo):

```
Nível 1: JOB_EXTRACTION ∥ RESUME_EXTRACTION
Nível 2: EVIDENCE_MATCHING
Nível 3: GAP_DETECTION
Nível 4: RECOMMENDATION
Finalização: READY + fitScore/fitLabel/diagnosis + materialização das
             recomendações (AnalysisFinalizerService, transação única)
Sob demanda (Fase B): RESUME_REWRITE (tela 8) · INTERVIEW_CONTEXT (E8)
```

- **Kickoff** fire-and-forget no `POST /analyses` (resposta HTTP não espera o
  pipeline).
- **Claim otimista** por estágio: `updateMany WHERE status IN (PENDING,
  FAILED) SET RUNNING, attempt+1`. Quem não obtém o claim aborta em silêncio —
  kickoffs concorrentes são idempotentes.
- **Retomada**: estágios COMPLETED são pulados; inputs vêm sempre do banco.
  `POST /analyses/:id/retry` reseta estágios FAILED (e RUNNING sem progresso
  há > 3 min) para PENDING e re-dispara — só paga o que falta.
- **Falha**: estágio FAILED (+`errorMessage`) → análise FAILED (+`failedStage`);
  níveis seguintes (e a finalização) não rodam. Falha na finalização também
  marca a análise FAILED.
- **Finalização idempotente**: apaga e re-insere as recomendações; decisões do
  usuário nunca são perdidas porque o retry é bloqueado (409) quando READY.

## Estágios

### 1. JOB_EXTRACTION — `stages/job-extraction.stage.ts`
- **Responsabilidade**: descrição da vaga → requisitos estruturados.
- **Modo**: LLM (temp 0.1, 2000 tokens). Prompt: `prompts/resume-intelligence/job-extraction.md` + `guardrails.md`.
- **Input persistido**: `{ jobOpportunityId, promptFile, descriptionChars, truncatedToChars, hints }` (descrição canônica e imutável em `job_opportunities.raw_description`; cap de 12k chars no prompt).
- **Contrato (zod)**: `job-extraction.schema.ts` — `{ schemaVersion, company?, roleTitle, seniority?, workModel?, location?, requirements[1..25]: { text, kind: must|nice, category, keywords[1..10] }, responsibilities[≤15] }`. Slugs desconhecidos degradam para null.
- **Pós-validação determinística**: dedupe por texto normalizado + ids estáveis `req-1..n` (`finalizeJobExtraction`).
- **Side-write canônico**: `JobOpportunity.extractedData` (reuso entre análises da mesma vaga).
- **Fallback**: nenhum — falhar é melhor que envenenar o pipeline com requisitos inventados (retryable).

### 2. RESUME_EXTRACTION — `stages/resume-extraction.stage.ts`
- **Responsabilidade**: texto bruto do currículo → `ResumeContent` estruturado (contrato em `types/resume-content.ts`).
- **Modo**: LLM (temp 0.1, 3000 tokens) — ou **cache** (model = null) quando `ResumeDocument.structuredData` já existe (documento reusado não paga extração).
- **Input persistido**: `{ resumeDocumentId, cached, promptFile, rawTextChars, truncatedToChars }` (texto canônico e imutável em `resume_documents.raw_text`; cap de 15k chars).
- **Contrato (zod)**: `resume-content.schema.ts` — o modelo NUNCA emite ids; `assignResumeContentIds` atribui ids determinísticos por índice (`summary`, `skill-N`, `exp-N`, `exp-N:b-M`, `edu-N`, `proj-N`).
- **Gate de grounding (enforce)**: todo bullet e o summary precisam existir no texto bruto — reprovados são descartados ANTES dos ids (alucinação não entra no conteúdo canônico). Métricas em `output.grounding` (`droppedBullets`, `summaryDropped`).
- **Side-write canônico**: `ResumeDocument.structuredData` (cache).
- **Fallback**: nenhum; falha se nada matchável sobreviver (sem bullets, skills nem summary).

### 3. EVIDENCE_MATCHING — `stages/evidence-matching.stage.ts`
- **Responsabilidade**: cruzar requisitos (estágio 1) com o conteúdo do currículo (estágio 2). Inputs lidos dos outputs persistidos — nunca de memória.
- **Modo**: **determinístico** (`deterministic/evidence-matcher.ts`, puro) + assist LLM opcional (`RI_EVIDENCE_LLM_ASSIST`, default on; temp 0.1, 800 tokens).
- **Núcleo determinístico**: keywords expandidos por aliases conservadores (`keyword-aliases.ts` — só sinônimos/abreviações verdadeiros, ex. k8s↔kubernetes); termo de 1 palavra = igualdade de palavra (evita "java" ⊂ "javascript"); multi-palavra = substring normalizada. Status: `strong` (hit em bullet/summary/projeto), `partial` (só na lista de skills), `missing`.
- **Assist LLM**: roda APENAS para `missing`; cada claim é re-verificado deterministicamente (requirementId era missing + itemId existe + excerpt grounded no texto bruto). Claim aceito eleva a `partial` com `source: 'llm_assist'`. Falha do assist NUNCA falha o estágio (degrada para determinístico puro).
- **Output**: `{ matches: [{ requirementId, status, matchedKeywords, resumeRefs: [{ itemId, excerpt, source }] }], assist: { enabled, ran, claimsAccepted, claimsRejected } }`.
- **`model` persistido**: só quando o assist rodou; caso contrário null.

### 4. GAP_DETECTION — `stages/gap-detection.stage.ts`
- **Responsabilidade**: transformar requisitos + matches em um diagnóstico completo (payload da tela 6, contrato em `types/diagnosis.types.ts`).
- **Modo**: híbrido. **Determinístico** (`deterministic/fit-scoring.ts`, puro): fitScore 0-100 (must=3/nice=1; strong=1.0/partial=0.5), fitLabel (≥75 Forte, ≥55 Boa, ≥35 Parcial, senão Frágil), gate de baixa confiança (<3 requisitos ou <3 itens matcháveis → "Baixa confiança"), cobertura e ranking de lacunas (must+missing > must+partial > nice+missing). **LLM só narrativa** (temp 0.3, 1500 tokens; prompt `gap-narrative.md`; contrato `gap-narrative.schema.ts`).
- **Pós-validação determinística**: ids inexistentes/inconsistentes na narrativa são descartados (evidência forte só para status ≠ missing; lacuna só para ids do ranking); itens sobreviventes são enriquecidos com `requirementText` + `resumeExcerpt` dos outputs canônicos (rastreabilidade).
- **Fallback**: falha do LLM NÃO falha o estágio — narrativa templada pt-BR determinística assume (`narrativeSource: 'deterministic'`, model null). A tela 6 sempre renderiza.
- **`fitScore` é interno** — a UI exibe o `fitLabel` qualitativo (ajuste de aprovação nº 6); o score apenas preenche o arco do ring.

### 5. RECOMMENDATION — `stages/recommendation.stage.ts`
- **Responsabilidade**: gerar as recomendações acionáveis (tela 7) a partir das lacunas prioritárias + evidências + currículo.
- **Modo**: LLM (temp 0.4, 2500 tokens; prompt `recommendation.md`; contrato `recommendation.schema.ts`, 1-8 itens).
- **Grounding ENFORCE** (≠ shadow): item só sobrevive se `jobExcerpt` existir na descrição da vaga; se `evidenceFound`, `resumeExcerpt` precisa existir no texto bruto do currículo; `targetItemId`/`requirementId` precisam existir. Reprovados são DESCARTADOS (contabilizados em `output.grounding.droppedReasons`). `evidenceFound: false` ⇒ `resumeExcerpt` forçado a null — a ausência de evidência é sempre explícita.
- **Anti-fabricação**: o prompt proíbe inventar fatos; `suggestedText` sem evidência usa placeholder que o usuário completa (ex.: "[descreva seu caso]").
- **Fallback**: LLM falhou ou zero itens sobreviventes → recomendações templadas dos top-3 gaps determinísticos (jobExcerpt = texto do requisito; evidenceFound false) — a tela 7 nunca fica vazia e continua honesta. model null.
- **Materialização**: a finalização insere as linhas em `resume_recommendations` (decision=PENDING) — as decisões do usuário (E6) vivem nessas linhas.

### 6. RESUME_REWRITE — `services/rewrite.service.ts` + `deterministic/rewrite-applier.ts`
- **Responsabilidade**: aplicar as decisões do usuário sobre o currículo e
  produzir os blocos antes/depois da revisão (tela 8).
- **Modo**: **100% determinístico** (desvio flagrado no plano — sem LLM). O
  usuário sempre controla as mudanças: só recomendações **ACCEPTED**
  (`suggestedText`) ou **EDITED** (`editedText` **verbatim**, nunca tocado por
  modelo) são aplicadas; **IGNORED nunca é modificada**. Nenhum texto novo é
  gerado — todo texto aplicado vem de uma recomendação grounded ou do próprio
  usuário (grounding por construção).
- **Base**: sempre o conteúdo ORIGINAL (`ResumeDocument.structuredData`) — os
  `targetItemId`s apontam para ids da extração original; aplicar sobre uma
  versão fortalecida duplicaria anexos. Alvo inexistente é **pulado e
  reportado** (`skipped`), nunca vira palpite.
- **Sob demanda** (fora do grafo da Fase A): `POST /analyses/:id/rewrite` —
  409 se a análise não está READY ou se não há decisão aplicável. Idempotente
  por **hash sha256 do conjunto de decisões** (id + decisão + editedText): só
  recomputa quando alguma decisão muda.
- **Persistência (regra 3)**: upsert de stage run `RESUME_REWRITE` — status,
  `input` (decisionsHash, baseSource, ids aplicados), `output` (content +
  changes + skipped), `attempt`, timestamps, `model` sempre null.
- **Decisões**: `PATCH /recommendations/:id` (`editedText` obrigatório sse
  EDITED; PENDING desfaz). `GET /analyses/:id/recommendations` lista (tela 7).
- **Versões** (`services/version.service.ts`, `POST /analyses/:id/versions`):
  nenhuma versão é sobrescrita — a primeira aprovação cria **V1 ORIGINAL
  (lazy)** + V2 STRENGTHENED na mesma transação; aprovações seguintes criam
  V(n+1) linear (histórico completo preservado). Aceite parcial: o conteúdo é
  recomputado do original com apenas as recomendações incluídas (400 se
  alguma não for ACCEPTED/EDITED ou não pertencer à análise). A exportação
  (DOCX/PDF) é responsabilidade da exportação (abaixo) — aqui só se gera e
  persiste.

## Exportação (E7) — `export/`

Fora do grafo de estágios (não há LLM nem stage run): funções puras sobre o
`content` imutável da versão.

- **`export-layout.ts`**: converte `ResumeVersion.content` (ResumeContent) num
  modelo de seções agnóstico de renderer (cabeçalho + Resumo/Habilidades/
  Experiência/Formação/Projetos/Certificações/Idiomas; seções vazias omitidas).
  Os dois renderers mapeiam o **mesmo modelo** — paridade de conteúdo entre
  formatos por construção.
- **`docx-renderer.ts`** (lib `docx`, implementado primeiro — ajuste nº 7) e
  **`pdf-renderer.ts`** (pdfmake 0.3 server-side, fontes standard-14 Helvetica,
  zero assets; políticas de acesso a URL/disco negadas além das fontes).
  Cuidado com o pdfmake: exporta uma instância de classe — usar
  `import pdfmake = require('pdfmake')` (o `import * as` perde o prototype).
- **`export.service.ts`** + `GET /versions/:id/export?format=docx|pdf`
  (Throttle 20/10min): gera o Buffer em memória e responde
  `Content-Disposition: attachment; filename="curriculo-{empresa}-v{n}.{ext}"`
  (slug ASCII da empresa; V1 sem análise de origem → `curriculo-v{n}`).
  **Nada é armazenado** (decisão travada: sem binários). 404 se a versão não é
  do usuário; 400 para formato inválido.
- **Histórico**: `GET /documents/:id/versions` (tela 9) — lista sem `content`,
  com vaga de origem (company/roleTitle; null na V1 ORIGINAL).
- CORS: `main.ts` expõe `Content-Disposition` para o frontend ler o filename.

### 7. INTERVIEW_CONTEXT (E8)
Contrato e regras definidos no plano aprovado
(`~/.claude/plans/voc-est-no-reposit-rio-snug-melody.md`, Fase 3).

## Transporte LLM — `ri-llm.service.ts`

`requestValidated(schema, prompt, ...)`:
1. Chamada via `InterviewLlmService.requestJson` (fetch cru, `response_format:
   json_object`) com timeout de 60s (race).
2. Falha de rede/HTTP/timeout → retry com backoff de 500ms.
3. JSON inválido ou violação de schema → retry corretivo com o output anterior
   (trecho) + resumo dos issues do zod.
4. Máximo 3 chamadas; esgotado → `StageExecutionError` (estágio FAILED,
   retryable via endpoint).

Modelo: `RESUME_INTELLIGENCE_MODEL` → `OPENAI_MODEL` → `gpt-4o-mini`.

## Observação de custo

Fase A completa ≈ 3 chamadas LLM no caminho feliz (job + resume + assist;
resume cacheado ⇒ 2), com caps de tokens por estágio e truncamento de inputs
em fronteira de sentença.
