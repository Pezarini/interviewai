import type { ResumeContent } from '../../types/resume-content';
import type { JobRequirement } from '../schemas/job-extraction.schema';
import { expandKeyword } from './keyword-aliases';
import { normalizeText } from './text-normalizer';

/**
 * Núcleo determinístico do Evidence Matching (estágio 3). Puro: requisitos +
 * ResumeContent entram, matches saem. Nenhum LLM aqui — o assist LLM roda em
 * cima deste resultado (apenas para `missing`) e é re-verificado.
 *
 * Semântica de status:
 * - `strong`  — keyword encontrado em evidência contextual (bullet de
 *   experiência, summary ou descrição de projeto);
 * - `partial` — keyword encontrado apenas na lista de skills (declarado, sem
 *   contexto);
 * - `missing` — nenhuma ocorrência.
 */

export type EvidenceMatchStatus = 'strong' | 'partial' | 'missing';
export type EvidenceRefSource = 'deterministic' | 'llm_assist';

export interface EvidenceRef {
  itemId: string;
  excerpt: string;
  source: EvidenceRefSource;
}

export interface EvidenceMatch {
  requirementId: string;
  status: EvidenceMatchStatus;
  matchedKeywords: string[];
  resumeRefs: EvidenceRef[];
}

const EXCERPT_MAX_CHARS = 200;
const MAX_REFS_PER_REQUIREMENT = 3;

interface IndexedItem {
  itemId: string;
  text: string;
  normalized: string;
  words: Set<string>;
  contextual: boolean;
}

/**
 * Itens indexáveis do currículo: bullets/summary/projetos (contextuais) e
 * skills (declarativos). Exportado para o assist LLM reutilizar o mesmo índice.
 */
export function indexResumeItems(resume: ResumeContent): IndexedItem[] {
  const items: IndexedItem[] = [];

  const push = (itemId: string, text: string, contextual: boolean) => {
    const normalized = normalizeText(text);
    if (!normalized) return;
    items.push({
      itemId,
      text,
      normalized,
      words: new Set(normalized.split(' ')),
      contextual,
    });
  };

  if (resume.summary) {
    push(resume.summary.id, resume.summary.text, true);
  }
  for (const experience of resume.experiences) {
    for (const bullet of experience.bullets) {
      push(bullet.id, bullet.text, true);
    }
  }
  for (const project of resume.projects ?? []) {
    push(project.id, `${project.name}: ${project.description}`, true);
  }
  for (const skill of resume.skills) {
    push(skill.id, [skill.name, ...skill.keywords].join(' '), false);
  }

  return items;
}

/**
 * Um keyword (já expandido em termos equivalentes) atinge um item quando:
 * - termo de uma palavra: igualdade de palavra (evita "java" ⊂ "javascript");
 * - termo multi-palavra: substring do texto normalizado.
 */
function keywordHits(term: string, item: IndexedItem): boolean {
  if (!term) return false;
  return term.includes(' ')
    ? item.normalized.includes(term)
    : item.words.has(term);
}

function toExcerpt(text: string): string {
  return text.length > EXCERPT_MAX_CHARS
    ? `${text.slice(0, EXCERPT_MAX_CHARS)}…`
    : text;
}

export function matchEvidence(
  requirements: JobRequirement[],
  resume: ResumeContent,
): EvidenceMatch[] {
  const items = indexResumeItems(resume);

  return requirements.map((requirement) => {
    const matchedKeywords: string[] = [];
    const refs: EvidenceRef[] = [];
    const usedItems = new Set<string>();
    let hasContextual = false;

    for (const keyword of requirement.keywords) {
      const terms = expandKeyword(normalizeText(keyword));
      let keywordMatched = false;

      for (const item of items) {
        if (!terms.some((term) => keywordHits(term, item))) continue;
        keywordMatched = true;
        if (item.contextual) hasContextual = true;
        if (!usedItems.has(item.itemId) && refs.length < MAX_REFS_PER_REQUIREMENT) {
          usedItems.add(item.itemId);
          refs.push({
            itemId: item.itemId,
            excerpt: toExcerpt(item.text),
            source: 'deterministic',
          });
        }
      }

      if (keywordMatched) {
        matchedKeywords.push(keyword);
      }
    }

    const status: EvidenceMatchStatus =
      refs.length === 0 ? 'missing' : hasContextual ? 'strong' : 'partial';

    return {
      requirementId: requirement.id,
      status,
      matchedKeywords,
      resumeRefs: refs,
    };
  });
}
