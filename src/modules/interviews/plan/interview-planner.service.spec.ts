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

  it('caps maxQuestions at the breadth-first ceiling of 2 per topic', () => {
    const plan = planner.buildPlan('backend-node', 'senior', 'seed-1');

    plan.topics.forEach((topic) => {
      expect(topic.maxQuestions).toBeLessThanOrEqual(2);
      expect(topic.maxQuestions).toBeGreaterThanOrEqual(1);
    });
  });

  it('selects a valid scenario for every v2 topic', () => {
    const plan = planner.buildPlan('backend-node', 'senior', 'seed-1');

    plan.topics.forEach((topic) => {
      expect(topic.selectedScenario).toBeDefined();
      const theme = catalog
        .getRole('backend-node')
        .themes.find((t) => t.slug === topic.slug);
      const scenarioIds = theme?.scenarios?.map((s) => s.id) ?? [];
      expect(scenarioIds).toContain(topic.selectedScenario!.id);
    });
  });

  it('selects a follow-up strategy for every topic', () => {
    const plan = planner.buildPlan('backend-node', 'senior', 'seed-1');

    plan.topics.forEach((topic) => {
      expect(topic.followUpStrategy).toBeDefined();
    });
  });

  it('selects a target seniority level clamped to candidate seniority', () => {
    const juniorPlan = planner.buildPlan('backend-node', 'junior', 'seed-1');
    juniorPlan.topics.forEach((topic) => {
      expect(topic.targetSeniorityLevel).toBeDefined();
    });

    const seniorPlan = planner.buildPlan('backend-node', 'senior', 'seed-1');
    const apisTopicSenior = seniorPlan.topics.find((t) => t.slug === 'apis');
    expect(apisTopicSenior?.targetSeniorityLevel).toBe('senior');

    const apisTopicJunior = juniorPlan.topics.find((t) => t.slug === 'apis');
    expect(apisTopicJunior?.targetSeniorityLevel).toBe('junior');
  });

  it('varies scenarios and follow-up strategies across different seeds', () => {
    const seeds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
    const firstTopicScenarios = new Set(
      seeds.map(
        (seed) =>
          planner.buildPlan('backend-node', 'senior', seed).topics[0]
            .selectedScenario?.id,
      ),
    );
    const firstTopicStrategies = new Set(
      seeds.map(
        (seed) =>
          planner.buildPlan('backend-node', 'senior', seed).topics[0]
            .followUpStrategy,
      ),
    );

    expect(firstTopicScenarios.size).toBeGreaterThan(1);
    expect(firstTopicStrategies.size).toBeGreaterThan(1);
  });
});
