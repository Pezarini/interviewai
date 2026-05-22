import { RoleCatalogService } from '../catalog/role-catalog.service';
import { InterviewPlannerService } from './interview-planner.service';

describe('InterviewPlannerService', () => {
  let catalog: RoleCatalogService;
  let planner: InterviewPlannerService;

  beforeAll(() => {
    catalog = new RoleCatalogService();
    catalog.onModuleInit();
    planner = new InterviewPlannerService(catalog);
  });

  it('includes only junior-floor themes for a junior candidate', () => {
    const plan = planner.buildPlan('backend-node', 'junior', 'seed-1');

    expect(plan.roleSlug).toBe('backend-node');
    expect(plan.status).toBe('IN_PROGRESS');
    expect(plan.currentTopicIndex).toBe(0);
    expect(plan.topics.map((t) => t.slug)).toEqual([
      'apis',
      'banco-de-dados',
      'clean-code',
    ]);
  });

  it('includes every theme for a senior candidate', () => {
    const plan = planner.buildPlan('backend-node', 'senior', 'seed-1');

    expect(plan.topics).toHaveLength(6);
    expect(plan.topics.map((t) => t.slug)).toContain('system-design');
  });

  it('orders topics by their catalog order', () => {
    const plan = planner.buildPlan('devops', 'lideranca', 'seed-1');

    expect(plan.topics.map((t) => t.slug)).toEqual([
      'ci-cd',
      'containers',
      'infra-as-code',
      'observabilidade',
      'redes-seguranca',
      'confiabilidade',
    ]);
  });

  it('initializes every topic with zero questions asked and not covered', () => {
    const plan = planner.buildPlan('frontend-react', 'pleno', 'seed-1');

    plan.topics.forEach((topic) => {
      expect(topic.questionsAsked).toBe(0);
      expect(topic.covered).toBe(false);
      expect(topic.maxQuestions).toBeGreaterThanOrEqual(1);
    });
  });

  it('throws for an unknown role', () => {
    expect(() => planner.buildPlan('unknown-role', 'senior', 'seed-1')).toThrow();
  });

  it('selects a valid angle for every v2 topic', () => {
    const plan = planner.buildPlan('backend-node', 'senior', 'seed-1');

    plan.topics.forEach((topic) => {
      expect(topic.selectedAngle).toBeDefined();
      const theme = catalog
        .getRole('backend-node')
        .themes.find((t) => t.slug === topic.slug);
      const angleIds = theme?.angles?.map((a) => a.id) ?? [];
      expect(angleIds).toContain(topic.selectedAngle!.id);
    });
  });

  it('is deterministic — the same seed yields the same angles', () => {
    const a = planner.buildPlan('backend-node', 'senior', 'seed-1');
    const b = planner.buildPlan('backend-node', 'senior', 'seed-1');

    expect(a.topics.map((t) => t.selectedAngle?.id)).toEqual(
      b.topics.map((t) => t.selectedAngle?.id),
    );
  });

  it('varies angles across different seeds', () => {
    const seeds = ['s1', 's2', 's3', 's4', 's5', 's6'];
    const firstTopicAngles = new Set(
      seeds.map(
        (seed) =>
          planner.buildPlan('backend-node', 'senior', seed).topics[0]
            .selectedAngle?.id,
      ),
    );

    expect(firstTopicAngles.size).toBeGreaterThan(1);
  });
});
