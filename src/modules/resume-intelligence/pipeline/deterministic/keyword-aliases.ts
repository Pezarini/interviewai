import { normalizeText } from './text-normalizer';

/**
 * Grupos de termos equivalentes para o matching de keywords. Conservador de
 * propósito: apenas sinônimos/abreviações verdadeiros — nunca relações
 * semânticas (ex.: "mensageria" ≠ "kafka"), que são papel do assist LLM.
 */
const ALIAS_GROUPS: string[][] = [
  ['javascript', 'js'],
  ['typescript', 'ts'],
  ['kubernetes', 'k8s'],
  ['node.js', 'nodejs', 'node'],
  ['react', 'reactjs', 'react.js'],
  ['postgresql', 'postgres'],
  ['amazon web services', 'aws'],
  ['google cloud platform', 'google cloud', 'gcp'],
  ['ci/cd', 'cicd', 'ci cd'],
  ['microsserviços', 'microsservicos', 'microservicos', 'microservices'],
  ['observabilidade', 'observability'],
  ['golang', 'go'],
  ['.net', 'dotnet'],
  ['restful', 'rest'],
];

const groupByTerm = new Map<string, string[]>();
for (const group of ALIAS_GROUPS) {
  const normalizedGroup = group.map(normalizeText);
  for (const term of normalizedGroup) {
    groupByTerm.set(term, normalizedGroup);
  }
}

/** Expande um keyword normalizado para o conjunto de termos equivalentes. */
export function expandKeyword(normalizedKeyword: string): string[] {
  return groupByTerm.get(normalizedKeyword) ?? [normalizedKeyword];
}
