import type { ResumeContent } from '../../types/resume-content';
import { PROJECT_TEXT_SEPARATOR } from './proportionality';
import {
  applyRecommendations,
  type ApplicableRecommendation,
} from './rewrite-applier';

function buildContent(): ResumeContent {
  return {
    schemaVersion: 1,
    basics: { name: 'Ana Souza', links: [] },
    summary: { id: 'summary', text: 'Desenvolvedora backend com 5 anos.' },
    skills: [
      { id: 'skill-1', name: 'Node.js', keywords: [] },
      { id: 'skill-2', name: 'PostgreSQL', keywords: [] },
    ],
    experiences: [
      {
        id: 'exp-1',
        company: 'Acme',
        role: 'Dev Backend',
        bullets: [
          { id: 'exp-1:b-1', text: 'Construí APIs REST em Node.js.' },
          { id: 'exp-1:b-2', text: 'Mantive integrações de pagamento.' },
        ],
      },
      {
        id: 'exp-2',
        company: 'Beta',
        role: 'Dev Júnior',
        bullets: [{ id: 'exp-2:b-1', text: 'Suporte a sistemas legados.' }],
      },
    ],
    education: [],
  };
}

function rec(
  overrides: Partial<ApplicableRecommendation> & { id: string },
): ApplicableRecommendation {
  return {
    order: 1,
    targetSection: 'experience',
    targetItemId: null,
    text: 'Texto sugerido com detalhes.',
    ...overrides,
  };
}

describe('applyRecommendations', () => {
  it('substitui o bullet exato apontado por targetItemId', () => {
    const result = applyRecommendations(buildContent(), [
      rec({
        id: 'r1',
        targetItemId: 'exp-1:b-2',
        text: 'Mantive integrações de pagamento processando 10k tx/dia.',
      }),
    ]);

    const bullets = result.content.experiences[0].bullets;
    expect(bullets).toHaveLength(2);
    expect(bullets[1].text).toBe(
      'Mantive integrações de pagamento processando 10k tx/dia.',
    );
    expect(result.changes).toEqual([
      {
        recommendationId: 'r1',
        targetSection: 'experience',
        targetRef: 'exp-1:b-2',
        targetLabel: 'Experiência · Dev Backend — Acme',
        kind: 'replace',
        before: 'Mantive integrações de pagamento.',
        after: 'Mantive integrações de pagamento processando 10k tx/dia.',
      },
    ]);
    expect(result.skipped).toEqual([]);
  });

  it('anexa bullet novo quando o alvo é a experiência (exp-N)', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r1', targetItemId: 'exp-2', text: 'Novo bullet grounded.' }),
    ]);

    const bullets = result.content.experiences[1].bullets;
    expect(bullets).toHaveLength(2);
    expect(bullets[1]).toEqual({ id: 'exp-2:b-2', text: 'Novo bullet grounded.' });
    expect(result.changes[0]).toMatchObject({
      kind: 'append',
      before: null,
      targetRef: 'exp-2:b-2',
    });
  });

  it('sem alvo, anexa na experiência mais recente (primeira)', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r1', targetItemId: null, text: 'Bullet sem alvo explícito.' }),
    ]);

    expect(result.content.experiences[0].bullets).toHaveLength(3);
    expect(result.changes[0].targetRef).toBe('exp-1:b-3');
  });

  it('substitui o summary preservando o texto anterior no change', () => {
    const result = applyRecommendations(buildContent(), [
      rec({
        id: 'r1',
        targetSection: 'summary',
        text: 'Resumo alinhado à vaga.',
      }),
    ]);

    expect(result.content.summary).toEqual({
      id: 'summary',
      text: 'Resumo alinhado à vaga.',
    });
    expect(result.changes[0]).toMatchObject({
      kind: 'replace',
      before: 'Desenvolvedora backend com 5 anos.',
      targetRef: 'summary',
    });
  });

  it('cria o summary quando não existia (kind append, before null)', () => {
    const base = buildContent();
    delete base.summary;

    const result = applyRecommendations(base, [
      rec({ id: 'r1', targetSection: 'summary', text: 'Resumo novo.' }),
    ]);

    expect(result.content.summary?.text).toBe('Resumo novo.');
    expect(result.changes[0]).toMatchObject({ kind: 'append', before: null });
  });

  it('anexa habilidade nova com id sequencial e não toca as existentes', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r1', targetSection: 'skills', text: 'Kubernetes' }),
    ]);

    expect(result.content.skills).toHaveLength(3);
    expect(result.content.skills[2]).toEqual({
      id: 'skill-3',
      name: 'Kubernetes',
      keywords: [],
    });
    expect(result.content.skills[0].name).toBe('Node.js');
  });

  it('substitui a habilidade quando targetItemId aponta para uma existente', () => {
    const result = applyRecommendations(buildContent(), [
      rec({
        id: 'r1',
        targetSection: 'skills',
        targetItemId: 'skill-2',
        text: 'PostgreSQL (tuning e replicação)',
      }),
    ]);

    expect(result.content.skills[1].name).toBe('PostgreSQL (tuning e replicação)');
    expect(result.changes[0]).toMatchObject({
      kind: 'replace',
      before: 'PostgreSQL',
    });
  });

  it('aplica texto EDITED verbatim (nunca normaliza/reescreve)', () => {
    const edited = '  Texto DO usuário — com espaços e ênfase!  ';
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r1', targetItemId: 'exp-1:b-1', text: edited }),
    ]);

    expect(result.content.experiences[0].bullets[0].text).toBe(edited);
    expect(result.changes[0].after).toBe(edited);
  });

  it('alvo inexistente é pulado e reportado — nunca vira palpite', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r1', targetItemId: 'exp-9:b-1', text: 'Não deve aplicar.' }),
      rec({ id: 'r2', order: 2, targetItemId: 'exp-9', text: 'Nem este.' }),
    ]);

    expect(result.changes).toEqual([]);
    expect(result.skipped).toEqual([
      { recommendationId: 'r1', reason: 'target_item_not_found' },
      { recommendationId: 'r2', reason: 'target_item_not_found' },
    ]);
    expect(result.content).toEqual(buildContent());
  });

  it('sem experiências, anexo sem alvo é pulado com razão específica', () => {
    const base = buildContent();
    base.experiences = [];

    const result = applyRecommendations(base, [
      rec({ id: 'r1', targetItemId: null, text: 'Sem onde anexar.' }),
    ]);

    expect(result.skipped).toEqual([
      { recommendationId: 'r1', reason: 'no_experience_to_append' },
    ]);
  });

  it('aplica em ordem canônica: o segundo change vê o resultado do primeiro', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'r2', order: 2, targetItemId: 'exp-1:b-1', text: 'Versão final.' }),
      rec({ id: 'r1', order: 1, targetItemId: 'exp-1:b-1', text: 'Versão intermediária.' }),
    ]);

    expect(result.changes.map((c) => c.recommendationId)).toEqual(['r1', 'r2']);
    expect(result.changes[1].before).toBe('Versão intermediária.');
    expect(result.content.experiences[0].bullets[0].text).toBe('Versão final.');
  });

  it('não muta o conteúdo-base e mantém ids estáveis nos itens não tocados', () => {
    const base = buildContent();
    const snapshot = structuredClone(base);

    const result = applyRecommendations(base, [
      rec({ id: 'r1', targetItemId: 'exp-1', text: 'Bullet novo.' }),
    ]);

    expect(base).toEqual(snapshot);
    expect(result.content.experiences[0].bullets.slice(0, 2)).toEqual(
      snapshot.experiences[0].bullets,
    );
    expect(result.content.skills).toEqual(snapshot.skills);
  });

  it('cria um projeto novo a partir de "nome — descrição" e inicializa projects ausente', () => {
    const result = applyRecommendations(buildContent(), [
      rec({
        id: 'p1',
        targetSection: 'projects',
        targetItemId: null,
        text: `Projeto pessoal em Java${PROJECT_TEXT_SEPARATOR}Desenvolvi uma API em Java com Spring.`,
      }),
    ]);

    expect(result.content.projects).toEqual([
      {
        id: 'proj-1',
        name: 'Projeto pessoal em Java',
        description: 'Desenvolvi uma API em Java com Spring.',
      },
    ]);
    expect(result.changes[0]).toMatchObject({
      recommendationId: 'p1',
      targetSection: 'projects',
      targetRef: 'proj-1',
      kind: 'append',
      before: null,
    });
  });

  it('projeto sem separador vira o nome inteiro (descrição vazia)', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'p1', targetSection: 'projects', text: 'Sistema de estoque' }),
    ]);

    expect(result.content.projects).toEqual([
      { id: 'proj-1', name: 'Sistema de estoque', description: '' },
    ]);
  });

  it('substitui um projeto existente apontado por targetItemId', () => {
    const base = buildContent();
    base.projects = [{ id: 'proj-1', name: 'Antigo', description: 'desc antiga' }];

    const result = applyRecommendations(base, [
      rec({
        id: 'p1',
        targetSection: 'projects',
        targetItemId: 'proj-1',
        text: `Novo nome${PROJECT_TEXT_SEPARATOR}nova descrição`,
      }),
    ]);

    expect(result.content.projects).toEqual([
      { id: 'proj-1', name: 'Novo nome', description: 'nova descrição' },
    ]);
    expect(result.changes[0]).toMatchObject({
      kind: 'replace',
      before: `Antigo${PROJECT_TEXT_SEPARATOR}desc antiga`,
    });
  });

  it('pula seção desconhecida como unsupported_section — nunca aplica no lugar errado', () => {
    const result = applyRecommendations(buildContent(), [
      rec({ id: 'x1', targetSection: 'certifications', text: 'Certificação AWS' }),
    ]);

    expect(result.changes).toEqual([]);
    expect(result.skipped).toEqual([
      { recommendationId: 'x1', reason: 'unsupported_section' },
    ]);
    expect(result.content).toEqual(buildContent());
  });
});
